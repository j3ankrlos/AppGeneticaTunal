from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
import openpyxl
from django.http import FileResponse, StreamingHttpResponse
import io
import json
import time
from .models import Empresa, Especie, SistemaProduccion, UnidadProduccion, Animal, Raza
from .serializers import (
    EmpresaSerializer, 
    EspecieSerializer, 
    SistemaProduccionSerializer, 
    UnidadProduccionSerializer, 
    AnimalSerializer,
    RazaSerializer
)

class RazaViewSet(viewsets.ModelViewSet):
    queryset = Raza.objects.all()
    serializer_class = RazaSerializer

class EmpresaViewSet(viewsets.ModelViewSet):
    queryset = Empresa.objects.all()
    serializer_class = EmpresaSerializer

class EspecieViewSet(viewsets.ModelViewSet):
    queryset = Especie.objects.all()
    serializer_class = EspecieSerializer

class SistemaProduccionViewSet(viewsets.ModelViewSet):
    queryset = SistemaProduccion.objects.all()
    serializer_class = SistemaProduccionSerializer

class UnidadProduccionViewSet(viewsets.ModelViewSet):
    queryset = UnidadProduccion.objects.all()
    serializer_class = UnidadProduccionSerializer

    @action(detail=False, methods=['GET'])
    def stats(self, request):
        from django.db.models import Count, Avg
        unit_id = request.query_params.get('unit_id')
        
        # Base querysets
        units_qs = UnidadProduccion.objects.all()
        animals_qs = Animal.objects.all()
        
        if unit_id and unit_id != 'all':
            animals_qs = animals_qs.filter(unidad_produccion_id=unit_id)
            selected_unit = units_qs.filter(id=unit_id).first()
        else:
            selected_unit = None

        # Calculate metrics
        total_animals = animals_qs.count()
        avg_consanguinity = animals_qs.aggregate(Avg('consanguinidad'))['consanguinidad__avg'] or 0.0
        
        # Species count (distinct through Raza)
        total_species = animals_qs.values('raza__especie').distinct().count()

        # Units summary for the dropdown/table
        units_data = []
        for u in units_qs:
            u_animals = u.animales.count()
            u_avg_c = u.animales.aggregate(Avg('consanguinidad'))['consanguinidad__avg'] or 0.0
            units_data.append({
                'id': u.id,
                'nombre': u.nombre,
                'especie': u.sistema.especie.nombre,
                'sistema': u.sistema.nombre,
                'animales': u_animals,
                'consanguinidad': float(u_avg_c)
            })

        return Response({
            'global': {
                'totalUnits': units_qs.count(),
                'totalAnimals': total_animals,
                'totalSpecies': total_species,
                'avgConsanguinity': float(avg_consanguinity)
            },
            'units': units_data,
            'selectedUnit': {
                'id': selected_unit.id,
                'nombre': selected_unit.nombre,
                'especie': selected_unit.sistema.especie.nombre,
                'sistema': selected_unit.sistema.nombre,
                'animales': total_animals,
                'consanguinidad': float(avg_consanguinity)
            } if selected_unit else None
        })

from rest_framework.pagination import PageNumberPagination

class AnimalPagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = 'page_size'
    max_page_size = 1000

class AnimalViewSet(viewsets.ModelViewSet):
    serializer_class = AnimalSerializer
    pagination_class = AnimalPagination

    def get_queryset(self):
        from django.db.models import Q
        queryset = Animal.objects.all().order_by('-id')
        
        # 1. Unit Filter
        unidad_id = self.request.query_params.get('unidad_produccion')
        if unidad_id and unidad_id != 'all':
            queryset = queryset.filter(unidad_produccion_id=unidad_id)
            
        # 2. Smart Search
        search_query = self.request.query_params.get('search')
        if search_query:
            queryset = queryset.filter(
                Q(id_animal__icontains=search_query) |
                Q(raza__nombre__icontains=search_query) |
                Q(raza__especie__nombre__icontains=search_query) |
                Q(ubicacion__icontains=search_query) |
                Q(piara__icontains=search_query)
            )
            
        return queryset

    @action(detail=False, methods=['POST'])
    def upload_excel(self, request):
        from django.http import StreamingHttpResponse
        import json
        import time

        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'No file provided'}, status=400)

        def progress_generator():
            try:
                # Yield initial loading state
                yield json.dumps({'status': 'loading', 'message': 'Abriendo archivo Excel...'}) + '\n'
                
                wb = openpyxl.load_workbook(file, data_only=True)
                sheet = wb.active
                
                headers = [cell.value for cell in sheet[1]]
                required_headers = ['IdAnimal', 'Raza', 'Sexo', 'FechaNacimiento']
                
                for h in required_headers:
                    if h not in headers:
                        yield json.dumps({'status': 'error', 'message': f'Columna requerida faltante: {h}'}) + '\n'
                        return

                # Calculate total rows for progress
                total_rows = sheet.max_row - 1
                if total_rows <= 0:
                    yield json.dumps({'status': 'error', 'message': 'El archivo excel está vacío.'}) + '\n'
                    return

                stats = {'total_processed': 0, 'created': 0, 'updated': 0, 'deactivated': 0, 'errors': []}
                idx = {h: headers.index(h) for h in headers}
                processed_ids = set()
                involved_units = set()

                # Yield progress info
                yield json.dumps({'status': 'processing', 'total_rows': total_rows, 'message': f'Iniciando procesamiento de {total_rows} filas...'}) + '\n'

                for row_num, row in enumerate(sheet.iter_rows(min_row=2, values_only=True), 1):
                    stats['total_processed'] += 1
                    try:
                        id_animal = str(row[idx['IdAnimal']]).strip()
                        if not id_animal: 
                            continue

                        processed_ids.add(id_animal)

                        # Progress update every 5 rows or if it's a small file
                        if row_num % 5 == 0 or row_num == total_rows:
                            yield json.dumps({
                                'status': 'processing', 
                                'current_row': row_num, 
                                'total_rows': total_rows,
                                'message': f'Procesando animal: {id_animal} ({row_num}/{total_rows})'
                            }) + '\n'

                        # 1. Get/Create Breed
                        raza_name = str(row[idx['Raza']]).strip() if 'Raza' in idx else 'Desconocida'
                        specie_name = str(row[idx['Especie']]).strip() if 'Especie' in idx else 'Bovina'
                        
                        especie, _ = Especie.objects.get_or_create(nombre=specie_name)
                        raza, _ = Raza.objects.get_or_create(nombre=raza_name, defaults={'especie': especie})

                        # 2. Get/Create Unit
                        unidad = None
                        if 'UnidadProduccion' in idx and row[idx['UnidadProduccion']]:
                            unit_name = str(row[idx['UnidadProduccion']]).strip()
                            unidad = UnidadProduccion.objects.filter(nombre__iexact=unit_name).first()
                            if unidad:
                                involved_units.add(unidad.id)
                            else:
                                stats['errors'].append(f"Fila {row_num}: Unidad '{unit_name}' no encontrada. Se cargará sin unidad.")

                        # 3. Preparation of Animal Data
                        animal_data = {
                            'raza': raza,
                            'sexo': row[idx['Sexo']],
                            'fecha_nacimiento': row[idx['FechaNacimiento']],
                            'unidad_produccion': unidad,
                            'piara': row[idx['Piara']] if 'Piara' in idx else None,
                            'ubicacion': row[idx['Ubicación']] if 'Ubicación' in idx else (row[idx['Ubicacion']] if 'Ubicacion' in idx else None),
                            'estatus': row[idx['Estatus']] if 'Estatus' in idx else 'Activo',
                            'consanguinidad': row[idx['consnguinidad']] if 'consnguinidad' in idx else (row[idx['Consanguinidad']] if 'Consanguinidad' in idx else 0.0),
                            'composicion_racial': row[idx['ComposicionRacial']] if 'ComposicionRacial' in idx else None,
                            'raza_padre': row[idx['RazaPadre']] if 'RazaPadre' in idx else None,
                            'raza_madre': row[idx['RazaMadre']] if 'RazaMadre' in idx else None,
                            'estado': row[idx['Estado']] if 'Estado' in idx else None,
                        }
                        
                        animal_data = {k: v for k, v in animal_data.items() if v is not None}

                        # 4. Create/Update Logic (Sync Business Rule)
                        existing_animal = Animal.objects.filter(id_animal=id_animal).first()
                        
                        if not existing_animal:
                            # New animal: Full registration
                            obj = Animal.objects.create(id_animal=id_animal, **animal_data)
                            stats['created'] += 1
                        else:
                            # Existing animal: Update only Status, State and Location as requested
                            if 'estatus' in animal_data: existing_animal.estatus = animal_data['estatus']
                            if 'estado' in animal_data: existing_animal.estado = animal_data['estado']
                            if 'ubicacion' in animal_data: existing_animal.ubicacion = animal_data['ubicacion']
                            existing_animal.save()
                            obj = existing_animal
                            stats['updated'] += 1
                        
                        # 5. Handle Parents (Always update links if provided)
                        if 'IdPadre' in idx and row[idx['IdPadre']]:
                            padre = Animal.objects.filter(id_animal=row[idx['IdPadre']]).first()
                            if padre: 
                                obj.padre = padre
                                obj.save()
                        
                        if 'IdMadre' in idx and row[idx['IdMadre']]:
                            madre = Animal.objects.filter(id_animal=row[idx['IdMadre']]).first()
                            if madre:
                                obj.madre = madre
                                obj.save()

                    except Exception as e:
                        stats['errors'].append(f"Fila {row_num}: {str(e)}")

                # 6. Final Synchronization: Deactivate missing active animals
                if stats['total_processed'] > 0 and involved_units:
                    deactivated_qs = Animal.objects.filter(
                        unidad_produccion_id__in=involved_units,
                        estatus='Activo'
                    ).exclude(id_animal__in=processed_ids)
                    
                    stats['deactivated'] = deactivated_qs.count()
                    deactivated_qs.update(estatus='Descarte')

                # Final stats yield
                yield json.dumps({'status': 'complete', 'stats': stats}) + '\n'
            
            except Exception as e:
                yield json.dumps({'status': 'error', 'message': str(e)}) + '\n'

        return StreamingHttpResponse(progress_generator(), content_type='application/x-ndjson')

    @action(detail=False, methods=['GET'])
    def export_excel(self, request):
        queryset = self.get_queryset()
        
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Inventario Animal"
        
        headers = [
            'ID Animal', 'Raza', 'Especie', 'Sexo', 'Fecha Nacimiento', 
            'Unidad de Producción', 'Ubicación', 'Estatus', 'Estado', 
            'Comp. Racial', 'Consanguinidad'
        ]
        ws.append(headers)
        
        for animal in queryset:
            ws.append([
                animal.id_animal,
                animal.raza.nombre if animal.raza else '',
                animal.raza.especie.nombre if animal.raza and animal.raza.especie else '',
                animal.sexo,
                animal.fecha_nacimiento.strftime('%Y-%m-%d') if animal.fecha_nacimiento else '',
                animal.unidad_produccion.nombre if animal.unidad_produccion else '',
                animal.ubicacion or '',
                animal.estatus,
                animal.estado or '',
                animal.composicion_racial or '',
                float(animal.consanguinidad)
            ])
            
        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        
        return FileResponse(buffer, as_attachment=True, filename="inventario_animales.xlsx")

    @action(detail=False, methods=['GET'])
    def export_pdf(self, request):
        from reportlab.lib.pagesizes import landscape, letter
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib import colors
        
        queryset = self.get_queryset()
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=landscape(letter))
        styles = getSampleStyleSheet()
        elements = []
        
        # Header
        elements.append(Paragraph("Reporte de Inventario Animal", styles['Title']))
        elements.append(Paragraph(f"Fecha de generación: {time.strftime('%Y-%m-%d %H:%M:%S')}", styles['Normal']))
        elements.append(Spacer(1, 20))
        
        # Table Data
        data = [[
            'ID Animal', 'Raza', 'Sexo', 'F. Nac.', 'Unidad', 'Estatus', 'C. Racial', 'Cons.'
        ]]
        
        for animal in queryset:
            data.append([
                animal.id_animal,
                animal.raza.nombre[:15] if animal.raza else '',
                animal.sexo[0] if animal.sexo else '',
                animal.fecha_nacimiento.strftime('%d/%m/%y') if animal.fecha_nacimiento else '',
                animal.unidad_produccion.nombre[:15] if animal.unidad_produccion else '',
                animal.estatus,
                animal.composicion_racial[:15] if animal.composicion_racial else '',
                f"{float(animal.consanguinidad)*100:.1f}%"
            ])
            
        # Style
        t = Table(data, repeatRows=1)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1e293b')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (1, 1), (-1, -1), colors.whitesmoke),
            ('GRID', (0, 0), (-1, -1), 1, colors.grey),
            ('FONTSIZE', (0, 1), (-1, -1), 8),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ]))
        
        elements.append(t)
        doc.build(elements)
        
        buffer.seek(0)
        return FileResponse(buffer, as_attachment=True, filename="inventario_animales.pdf")
