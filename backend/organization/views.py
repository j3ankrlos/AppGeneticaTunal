from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
import openpyxl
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

class AnimalViewSet(viewsets.ModelViewSet):
    queryset = Animal.objects.all()
    serializer_class = AnimalSerializer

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

                stats = {'total_processed': 0, 'created': 0, 'updated': 0, 'errors': []}
                idx = {h: headers.index(h) for h in headers}

                # Yield progress info
                yield json.dumps({'status': 'processing', 'total_rows': total_rows, 'message': f'Iniciando procesamiento de {total_rows} filas...'}) + '\n'

                for row_num, row in enumerate(sheet.iter_rows(min_row=2, values_only=True), 1):
                    stats['total_processed'] += 1
                    try:
                        id_animal = row[idx['IdAnimal']]
                        if not id_animal: 
                            continue

                        # Progress update every 5 rows or if it's a small file
                        if row_num % 5 == 0 or row_num == total_rows:
                            yield json.dumps({
                                'status': 'processing', 
                                'current_row': row_num, 
                                'total_rows': total_rows,
                                'message': f'Procesando animal: {id_animal} ({row_num}/{total_rows})'
                            }) + '\n'

                        # 1. Get/Create Breed
                        raza_name = row[idx['Raza']] if 'Raza' in idx else 'Desconocida'
                        specie_name = row[idx['Especie']] if 'Especie' in idx else 'Bovina'
                        
                        especie, _ = Especie.objects.get_or_create(nombre=specie_name)
                        raza, _ = Raza.objects.get_or_create(nombre=raza_name, defaults={'especie': especie})

                        # 2. Get/Create Unit
                        unidad = None
                        if 'UnidadProduccion' in idx and row[idx['UnidadProduccion']]:
                            unidad = UnidadProduccion.objects.filter(nombre=row[idx['UnidadProduccion']]).first()

                        # 3. Create/Update Animal
                        animal_data = {
                            'raza': raza,
                            'sexo': row[idx['Sexo']],
                            'fecha_nacimiento': row[idx['FechaNacimiento']],
                            'unidad_produccion': unidad,
                            'piara': row[idx['Piara']] if 'Piara' in idx else None,
                            'ubicacion': row[idx['Ubicacion']] if 'Ubicacion' in idx else None,
                            'estatus': row[idx['Estatus']] if 'Estatus' in idx else 'Activo',
                            'consanguinidad': row[idx['Consanguinidad']] if 'Consanguinidad' in idx else 0.0,
                        }
                        
                        animal_data = {k: v for k, v in animal_data.items() if v is not None}

                        obj, created = Animal.objects.update_or_create(
                            id_animal=id_animal,
                            defaults=animal_data
                        )
                        
                        if created: stats['created'] += 1
                        else: stats['updated'] += 1
                        
                        # 4. Handle Parents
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

                # Final stats yield
                yield json.dumps({'status': 'complete', 'stats': stats}) + '\n'
            
            except Exception as e:
                yield json.dumps({'status': 'error', 'message': str(e)}) + '\n'

        return StreamingHttpResponse(progress_generator(), content_type='application/x-ndjson')
