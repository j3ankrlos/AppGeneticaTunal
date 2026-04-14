from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
import openpyxl
from django.http import FileResponse, StreamingHttpResponse
import io
import json
import time
import threading
import uuid
import datetime
from .models import Empresa, Especie, SistemaProduccion, UnidadProduccion, Animal, Raza, ApareamientoFuturo, ProgramacionHembra, SugerenciaCruce, Porcino, Bovino, Caprino
from .serializers import (
    EmpresaSerializer, 
    EspecieSerializer, 
    SistemaProduccionSerializer, 
    UnidadProduccionSerializer, 
    AnimalSerializer,
    RazaSerializer,
    ProgramacionHembraSerializer,
    SugerenciaCruceSerializer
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
    
    # Global task registry (for demonstration/local use. Production should use Celery/Redis)
    GENETIC_TASKS = {}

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
        active_animals = animals_qs.filter(estatus='Activo').count()
        discarded_animals = animals_qs.filter(estatus='Descarte').count()
        avg_consanguinity = animals_qs.aggregate(Avg('consanguinidad'))['consanguinidad__avg'] or 0.0
        
        # Species count (distinct through Raza)
        total_species = animals_qs.values('raza__especie').distinct().count()

        # Units summary for the dropdown/table
        units_data = []
        for u in units_qs:
            u_animals = u.animales.all()
            u_count = u_animals.count()
            u_active = u_animals.filter(estatus='Activo').count()
            u_discarded = u_animals.filter(estatus='Descarte').count()
            u_avg_c = u_animals.aggregate(Avg('consanguinidad'))['consanguinidad__avg'] or 0.0
            
            units_data.append({
                'id': u.id,
                'nombre': u.nombre,
                'especie': u.sistema.especie.nombre,
                'sistema': u.sistema.nombre,
                'animales': u_count,
                'active': u_active,
                'discarded': u_discarded,
                'consanguinidad': float(u_avg_c)
            })

        active_qs = animals_qs.filter(estatus='Activo')
        return Response({
            'global': {
                'totalUnits': units_qs.count(),
                'totalAnimals': total_animals,
                'activeAnimals': active_animals,
                'discardedAnimals': discarded_animals,
                'totalSpecies': total_species,
                'avgConsanguinity': float(avg_consanguinity)
            },
            'providerDistribution': self._calculate_provider_dist(active_qs),
            'providerByBreed': self._calculate_provider_by_breed(active_qs),
            'units': units_data,
            'selectedUnit': {
                'id': selected_unit.id,
                'nombre': selected_unit.nombre,
                'especie': selected_unit.sistema.especie.nombre,
                'sistema': selected_unit.sistema.nombre,
                'animales': total_animals,
                'active': active_animals,
                'discarded': discarded_animals,
                'consanguinidad': float(avg_consanguinity)
            } if selected_unit else None
        })

    def _calculate_provider_dist(self, queryset):
        """
        Overall provider composition for the 4 pedigree target breeds:
        Yorkshire, Duroc, Landrace, F1-T.
        """
        import json

        TARGET_BREEDS = ['Yorkshire', 'Duroc', 'Landrace', 'F1-T']
        queryset = queryset.filter(raza__nombre__in=TARGET_BREEDS)
        total_in_scope = queryset.count()
        if total_in_scope == 0:
            return []

        dist = {}
        total_weight = 0.0

        for animal in queryset.only('composicion_proveedor', 'proveedor'):
            if animal.composicion_proveedor:
                try:
                    comp = json.loads(animal.composicion_proveedor)
                    for prov, frac in comp.items():
                        if prov and prov != 'None':
                            dist[prov] = dist.get(prov, 0.0) + frac
                    total_weight += 1.0
                except Exception:
                    prov = animal.proveedor if animal.proveedor else 'Desconocido'
                    dist[prov] = dist.get(prov, 0.0) + 1.0
                    total_weight += 1.0
            elif animal.proveedor:
                dist[animal.proveedor] = dist.get(animal.proveedor, 0.0) + 1.0
                total_weight += 1.0

        if total_weight == 0:
            return []

        results = []
        for prov, accumulated in dist.items():
            percentage = (accumulated / total_weight) * 100
            results.append({
                'name': prov,
                'value': round(accumulated, 2),
                'percentage': round(percentage, 1),
                'animals_scope': total_in_scope
            })

        results.sort(key=lambda x: (not x['name'].lower().startswith('danbred'), -x['percentage']))
        return results

    def _calculate_provider_by_breed(self, queryset):
        """
        Per-breed provider composition breakdown for Yorkshire, Duroc, Landrace, F1-T.
        Returns: {"Yorkshire": [{name, percentage, count}, ...], ...}
        """
        import json

        TARGET_BREEDS = ['Yorkshire', 'Duroc', 'Landrace', 'F1-T']
        result = {}

        for breed in TARGET_BREEDS:
            breed_qs = queryset.filter(raza__nombre=breed)
            total = breed_qs.count()
            if total == 0:
                continue

            dist = {}
            weight = 0.0

            for animal in breed_qs.only('composicion_proveedor', 'proveedor'):
                if animal.composicion_proveedor:
                    try:
                        comp = json.loads(animal.composicion_proveedor)
                        for prov, frac in comp.items():
                            if prov and prov != 'None':
                                dist[prov] = dist.get(prov, 0.0) + frac
                        weight += 1.0
                    except Exception:
                        prov = animal.proveedor if animal.proveedor else 'Desconocido'
                        dist[prov] = dist.get(prov, 0.0) + 1.0
                        weight += 1.0
                elif animal.proveedor:
                    dist[animal.proveedor] = dist.get(animal.proveedor, 0.0) + 1.0
                    weight += 1.0

            if weight == 0:
                continue

            entries = []
            for prov, acc in dist.items():
                entries.append({
                    'name': prov,
                    'percentage': round((acc / weight) * 100, 1),
                    'count': total
                })
            entries.sort(key=lambda x: (not x['name'].lower().startswith('danbred'), -x['percentage']))
            result[breed] = entries

        return result

    @action(detail=False, methods=['GET'])
    def genetic_distribution(self, request):
        unit_id = request.query_params.get('unit_id')
        # Restriction: Only specific breeds and ACTIVE animals
        target_breeds = ['Yorkshire', 'Duroc', 'Landrace', 'F1-T']
        animals_qs = Animal.objects.filter(
            raza__nombre__in=target_breeds,
            estatus='Activo'
        )
        
        if unit_id and unit_id != 'all':
            animals_qs = animals_qs.filter(unidad_produccion_id=unit_id)

        # 1. Histogram Data (Bins) - Scale ready for Log display if needed
        histogram_bins = [
            {'range': '0%', 'count': animals_qs.filter(consanguinidad=0).count()},
            {'range': '0-1%', 'count': animals_qs.filter(consanguinidad__gt=0, consanguinidad__lte=0.01).count()},
            {'range': '1-5%', 'count': animals_qs.filter(consanguinidad__gt=0.01, consanguinidad__lte=0.05).count()},
            {'range': '5-10%', 'count': animals_qs.filter(consanguinidad__gt=0.05, consanguinidad__lte=0.10).count()},
            {'range': '10-25%', 'count': animals_qs.filter(consanguinidad__gt=0.10, consanguinidad__lt=0.25).count()},
            {'range': '25%+', 'count': animals_qs.filter(consanguinidad__gte=0.25).count()},
        ]

        # 2. Boxplot Summary Data per Breed
        breeds = ['Yorkshire', 'Duroc', 'Landrace', 'F1-T']
        boxplot_data = []
        for b in breeds:
            values = list(animals_qs.filter(raza__nombre=b).values_list('consanguinidad', flat=True))
            if values:
                values.sort()
                n = len(values)
                boxplot_data.append({
                    'breed': b,
                    'min': float(values[0] * 100),
                    'q1': float(values[int(n*0.25)] * 100),
                    'median': float(values[int(n*0.5)] * 100),
                    'q3': float(values[int(n*0.75)] * 100),
                    'max': float(values[-1] * 100),
                    # Highlighting extreme outliers for the boxplot visualization
                    'outliers': [float(v * 100) for v in values if v >= 0.125]
                })

        # 3. Category Data (Semaphore)
        categories = [
            {'name': 'Nulo (0%)', 'value': animals_qs.filter(consanguinidad=0).count(), 'color': '#10b981'},
            {'name': 'Leve (<5%)', 'value': animals_qs.filter(consanguinidad__gt=0, consanguinidad__lt=0.05).count(), 'color': '#fbbf24'},
            {'name': 'Moderado (5-10%)', 'value': animals_qs.filter(consanguinidad__gte=0.05, consanguinidad__lt=0.10).count(), 'color': '#f97316'},
            {'name': 'Crítico (>10%)', 'value': animals_qs.filter(consanguinidad__gte=0.10).count(), 'color': '#ef4444'}
        ]

        return Response({
            'histogram': histogram_bins,
            'boxplot': boxplot_data,
            'categories': categories
        })

    @action(detail=True, methods=['GET'])
    def population_audit(self, request, pk=None):
        unit = self.get_object()
        # Audit is specific to Swine (Porcina)
        if unit.sistema.especie.nombre.lower() != 'porcina':
            return Response({'error': 'La auditoría de pirámide es exclusiva para especies porcinas.'}, status=400)

        # Real Data (Active Females)
        females_qs = Animal.objects.filter(
            unidad_produccion=unit,
            sexo='H',
            estatus='Activo'
        )
        total_females = females_qs.count()
        
        # Inferred Counts by Breed & Consanguinity (User criteria)
        pure_breeds = ['Yorkshire', 'Landrace', 'Duroc']
        real_ggp = females_qs.filter(raza__nombre__in=pure_breeds, consanguinidad=0).count()
        real_gp = females_qs.filter(raza__nombre__in=pure_breeds, consanguinidad__gt=0).count()
        real_f1 = females_qs.filter(raza__nombre='F1-T').count()

        # Ideal Model (Fixed benchmark of 5,500 mothers)
        IDEAL_BENCHMARK = 5500
        ideal_ggp = int(IDEAL_BENCHMARK * 0.01)
        ideal_gp = int(IDEAL_BENCHMARK * 0.11)
        ideal_f1 = int(IDEAL_BENCHMARK * 0.88)

        # Inbreeding Risk (Critical alerts at F >= 25%)
        # Filter for animals that contribute to the GGP/GP levels (Purebreds)
        purebreds_active = Animal.objects.filter(
            unidad_produccion=unit,
            raza__nombre__in=['Yorkshire', 'Landrace', 'Duroc'],
            estatus='Activo'
        )
        high_inbreeding_count = purebreds_active.filter(consanguinidad__gte=0.25).count()

        return Response({
            'total_females': total_females,
            'ideal_benchmark': IDEAL_BENCHMARK,
            'ideal': {
                'ggp': {'count': ideal_ggp, 'percent': 1},
                'gp': {'count': ideal_gp, 'percent': 11},
                'f1': {'count': ideal_f1, 'percent': 88}
            },
            'real': {
                'ggp': {'count': real_ggp, 'percent': round((real_ggp/total_females*100),1) if total_females > 0 else 0},
                'gp': {'count': real_gp, 'percent': round((real_gp/total_females*100),1) if total_females > 0 else 0},
                'f1': {'count': real_f1, 'percent': round((real_f1/total_females*100),1) if total_females > 0 else 0}
            },
            'alerts': {
                'inbreeding_risk_count': high_inbreeding_count,
                'ggp_deficit': real_ggp < ideal_ggp,
                'gp_deficit': real_gp < ideal_gp
            }
        })

    @action(detail=True, methods=['GET'])
    def mating_stats(self, request, pk=None):
        unit = self.get_object()
        from django.db.models import Count, Q
        
        # Only for Porcina
        if unit.sistema.especie.nombre.lower() != 'porcina':
            return Response({'error': 'La consanguinidad de apareamiento es exclusiva para porcinos.'}, status=400)
            
        breeds_data = []
        target_breeds = Raza.objects.filter(especie__nombre__iexact='Porcina', nombre__in=['Yorkshire', 'Duroc', 'Landrace'])
        
        for raza in target_breeds:
            qs = ApareamientoFuturo.objects.filter(unidad_produccion=unit, raza=raza)
            total = qs.count()
            factible = qs.filter(es_factible=True).count()
            no_recomendado = total - factible
            
            breeds_data.append({
                'raza': raza.nombre,
                'total_cruces': total,
                'factible': factible,
                'no_recomendado': no_recomendado,
                'ultima_actualizacion': qs.first().fecha_calculo if total > 0 else None
            })
            
        return Response(breeds_data)

    @action(detail=True, methods=['GET'])
    def mating_list(self, request, pk=None):
        unit = self.get_object()
        raza_name = request.query_params.get('raza')
        padre_search = request.query_params.get('padre')
        madre_search = request.query_params.get('madre')
        
        # Pagination params
        try:
            limit = int(request.query_params.get('limit', 15))
            offset = int(request.query_params.get('offset', 0))
        except (ValueError, TypeError):
            limit = 15
            offset = 0

        qs = ApareamientoFuturo.objects.filter(unidad_produccion=unit).select_related('padre', 'madre', 'raza')
        
        if raza_name and raza_name != 'all':
            qs = qs.filter(raza__nombre=raza_name)
        
        if padre_search:
            padre_search = padre_search.strip()
            if padre_search:
                qs = qs.filter(padre__id_animal=padre_search)
                
        if madre_search:
            madre_search = madre_search.strip()
            if madre_search:
                qs = qs.filter(madre__id_animal=madre_search)
            
        total_count = qs.count()
        qs = qs.order_by('consanguinidad')[offset : offset + limit]
        
        data = []
        for m in qs:
            data.append({
                'padre': m.padre.id_animal,
                'madre': m.madre.id_animal,
                'consanguinidad': float(m.consanguinidad),
                'raza': m.raza.nombre,
                'es_factible': m.es_factible
            })
            
        return Response({
            'count': total_count,
            'results': data
        })

    @action(detail=True, methods=['POST'])
    def calculate_genetics(self, request, pk=None):
        unit = self.get_object()
        specie = unit.sistema.especie
        task_id = str(uuid.uuid4())
        
        self.GENETIC_TASKS[task_id] = {
            'status': 'in_progress',
            'progress': 0,
            'message': 'Iniciando proceso...',
            'total_animals': 0,
            'processed_animals': 0,
            'phase': 'Configuración'
        }
        
        # Start background thread
        thread = threading.Thread(
            target=self._run_genetic_calculation, 
            args=(task_id, unit, specie)
        )
        thread.start()
        
        return Response({
            'status': 'started',
            'task_id': task_id,
            'message': 'Cálculo genético iniciado en segundo plano.'
        })

    @action(detail=False, methods=['GET'])
    def task_status(self, request):
        task_id = request.query_params.get('task_id')
        if not task_id:
            return Response({'error': 'task_id es requerido'}, status=400)
            
        task = self.GENETIC_TASKS.get(task_id)
        if not task:
            return Response({'error': 'Tarea no encontrada'}, status=404)
            
        return Response(task)

    def _run_genetic_calculation(self, task_id, unit, specie):
        from .genetics_engine import GeneticEngine
        
        try:
            task = self.GENETIC_TASKS[task_id]
            
            # PHASE 1: Fetching ancestors
            task['message'] = "Recolectando genealogía recursiva..."
            task['phase'] = "Ancestros"
            task['progress'] = 10
            
            # Scoped to Unit (ignoring species string variations like Porcino vs Porcina)
            animals_qs = Animal.objects.filter(unidad_produccion=unit)
            
            # For Porcina, we only focus on certain breeds for the proactive mating table
            # but for GENERAL inbreeding coefficients, we calculate for ALL animals in the unit
            if not animals_qs.exists():
                task['status'] = 'failed'
                task['message'] = f"No se encontraron animales para la especie {specie.nombre} en esta unidad."
                return

            initial_ids = set(animals_qs.values_list('id', flat=True))
            all_included_ids = set(initial_ids)
            new_ids = list(initial_ids)
            
            # Recursive pedigree fetching - STILL SCOPED to avoid massive matrix
            # IMPORTANT: We only fetch ancestors that are relevant. 
            # If an ancestor belongs to another unit/specie (unlikely but possible), 
            # we still include it for Matrix A correctness.
            while new_ids:
                CHUNK_SIZE = 900
                parent_ids = set()
                for i in range(0, len(new_ids), CHUNK_SIZE):
                    chunk = new_ids[i:i + CHUNK_SIZE]
                    parents_info = Animal.objects.filter(id__in=chunk).values_list('padre_id', 'madre_id')
                    for p, m in parents_info:
                        if p: parent_ids.add(p)
                        if m: parent_ids.add(m)
                
                new_ids = list(parent_ids - all_included_ids)
                all_included_ids.update(new_ids)
                task['message'] = f"Recolectando genealogía... {len(all_included_ids)} animales encontrados."
            
            # PHASE 2: Building Engine
            task['progress'] = 30
            task['message'] = "Construyendo motor genético y validando fechas..."
            task['phase'] = "Motor"
            
            all_ids_list = list(all_included_ids)
            full_pedigree_raw = []
            for i in range(0, len(all_ids_list), 900):
                chunk = all_ids_list[i:i + 900]
                full_pedigree_raw.extend(list(Animal.objects.filter(id__in=chunk).select_related('raza', 'raza__especie')))
            
            # Rule: Sort by Birth Date (Chronological) + ID for stability
            # Animals with no date go first (assumed founders)
            full_pedigree_raw.sort(key=lambda x: (x.fecha_nacimiento or datetime.date.min, x.id))
            
            animals_data = []
            calculation_errors = [] # To store error details
            
            # Map for quick date lookup
            dates_map = {a.id: a.fecha_nacimiento for a in full_pedigree_raw}
            
            for a in full_pedigree_raw:
                s_id = a.padre_id
                m_id = a.madre_id
                
                # Rule: Age Validation (No animal can be older than its parents)
                if a.fecha_nacimiento:
                    # Validate Sire
                    if s_id and dates_map.get(s_id):
                        if a.fecha_nacimiento < dates_map[s_id]:
                            calculation_errors.append({
                                'animal': a.id_animal,
                                'error': 'Inconsistencia de edad: Hijo mayor que el Padre',
                                'detalle': f"Nac: {a.fecha_nacimiento} < Padre Nac: {dates_map[s_id]}"
                            })
                            s_id = None # Ignore invalid parent for matrix
                    
                    # Validate Dam
                    if m_id and dates_map.get(m_id):
                        if a.fecha_nacimiento < dates_map[m_id]:
                            calculation_errors.append({
                                'animal': a.id_animal,
                                'error': 'Inconsistencia de edad: Hijo mayor que la Madre',
                                'detalle': f"Nac: {a.fecha_nacimiento} < Madre Nac: {dates_map[m_id]}"
                            })
                            m_id = None # Ignore invalid parent for matrix

                animals_data.append({'id': a.id, 'sire': s_id, 'dam': m_id})
            
            # Update task with errors if any
            task['errors'] = calculation_errors
            
            engine = GeneticEngine()
            engine.load_pedigree(animals_data)
            
            # PHASE 3: Calculating
            task['progress'] = 40
            task['message'] = "Calculando coeficientes de consanguinidad..."
            task['phase'] = "Consanguinidad"
            results_f = engine.calculate_all_inbreeding()
            
            # PHASE 4: Calculating Breed Composition
            task['progress'] = 60
            task['message'] = "Calculando composición racial..."
            task['phase'] = "Composición"
            
            # Prepare primary breeds map
            primary_breeds = {}
            for a in full_pedigree_raw:
                primary_breeds[a.id] = a.raza.nombre if a.raza else "Desconocido"
            
            results_breed = engine.calculate_breed_composition(primary_breeds)
            
            # PHASE 4.5: Calculating Provider Composition
            task['message'] = "Calculando composición por proveedor..."
            task['phase'] = "Proveedores"
            
            # Prepare initial providers map
            initial_providers = {}
            for a in full_pedigree_raw:
                initial_providers[a.id] = a.proveedor # Might be None, engine handles it as "Desconocido"
            
            results_provider = engine.calculate_provider_composition(initial_providers)
            
            # PHASE 5: Saving results
            task['progress'] = 80
            task['phase'] = "Guardado"
            task['total_animals'] = len(results_f)
            
            updated_count = 0
            for animal_id in results_f:
                f_val = results_f[animal_id]
                breed_comp = results_breed.get(animal_id, {})
                prov_comp = results_provider.get(animal_id, {})
                
                # Convert comps to JSON for storage
                comp_str = json.dumps(breed_comp)
                prov_str = json.dumps(prov_comp)
                
                Animal.objects.filter(id=animal_id).update(
                    consanguinidad=f_val,
                    composicion_racial=comp_str,
                    composicion_proveedor=prov_str
                )
                updated_count += 1
                
                if updated_count % 50 == 0:
                    task['processed_animals'] = updated_count
                    task['progress'] = 80 + int((updated_count / len(results_f)) * 15)
                    task['message'] = f"Guardando resultados... {updated_count} de {len(results_f)} animales."
            
            task['message'] = f"Cálculo completo (Consanguinidad + Composición) para {updated_count} animales."
            
            # PHASE 6: Mating Inbreeding (Hypothetical Crosses) - Only for Porcina
            if specie.nombre.lower() in ['porcina', 'porcino']:
                task['progress'] = 95
                task['phase'] = "Apareamientos"
                task['message'] = "Calculando consanguinidad de apareamientos futuros..."
                
                # Clean old projections for this unit
                ApareamientoFuturo.objects.filter(unidad_produccion=unit).delete()
                
                target_breeds_names = ['Yorkshire', 'Duroc', 'Landrace']
                mating_objects = []
                
                for breed_name in target_breeds_names:
                    raza = Raza.objects.filter(nombre=breed_name, especie=specie).first()
                    if not raza: continue
                    
                    machos = Animal.objects.filter(unidad_produccion=unit, raza=raza, sexo='M', estatus='Activo')
                    hembras = Animal.objects.filter(unidad_produccion=unit, raza=raza, sexo='H', estatus='Activo')
                    
                    for m in machos:
                        for h in hembras:
                            f_offspring = 0.5 * engine.get_relationship(m.id, h.id)
                            # Threshold for "Factible": F < 6.25% (0.0625)
                            is_factible = f_offspring < 0.0625
                            
                            mating_objects.append(ApareamientoFuturo(
                                padre=m,
                                madre=h,
                                raza=raza,
                                unidad_produccion=unit,
                                consanguinidad=f_offspring,
                                es_factible=is_factible
                            ))
                
                # Bulk create for efficiency
                if mating_objects:
                    ApareamientoFuturo.objects.bulk_create(mating_objects)
                
                task['message'] = f"Cálculo y apareamientos proactivos completados ({len(mating_objects)} cruces)."

            # Success
            task['status'] = 'success'
            task['progress'] = 100
            
        except Exception as e:
            self.GENETIC_TASKS[task_id]['status'] = 'failed'
            self.GENETIC_TASKS[task_id]['message'] = f"Error: {str(e)}"

from rest_framework.pagination import PageNumberPagination

class AnimalPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 1000

class AnimalViewSet(viewsets.ModelViewSet):
    serializer_class = AnimalSerializer
    pagination_class = AnimalPagination

    def get_queryset(self):
        from django.db.models import Q
        queryset = Animal.objects.all().select_related(
            'raza', 'raza__especie', 'unidad_produccion', 'padre', 'madre', 'porcino'
        ).order_by('-id')
        
        # 1. Unit Filter
        unidad_id = self.request.query_params.get('unidad_produccion')
        if unidad_id and unidad_id != 'all':
            queryset = queryset.filter(unidad_produccion_id=unidad_id)
            
        # 2. Status Filter
        status = self.request.query_params.get('estatus')
        if status:
            queryset = queryset.filter(estatus=status)

        # 3. Smart Search
        search_query = self.request.query_params.get('search')
        if search_query:
            queryset = queryset.filter(
                Q(id_animal=search_query) |
                Q(raza__nombre__icontains=search_query) |
                Q(raza__especie__nombre__icontains=search_query) |
                Q(ubicacion__icontains=search_query) |
                Q(porcino__piara__icontains=search_query)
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
                
                headers = [str(cell.value).strip() if cell.value else '' for cell in sheet[1]]
                required_headers = ['IdAnimal', 'Raza', 'Sexo', 'FechaNacimiento']
                
                # Check required
                for h in required_headers:
                    if h not in headers:
                        yield json.dumps({'status': 'error', 'message': f'Columna requerida faltante: {h}'}) + '\n'
                        return

                total_rows = sheet.max_row - 1
                if total_rows <= 0:
                    yield json.dumps({'status': 'error', 'message': 'El archivo excel está vacío.'}) + '\n'
                    return

                stats = {'total_processed': 0, 'created': 0, 'updated': 0, 'linked': 0, 'deactivated': 0, 'errors': []}
                idx = {h: headers.index(h) for h in headers if h}
                processed_ids = set()
                involved_units = set()

                yield json.dumps({'status': 'processing', 'total_rows': total_rows * 2, 'message': f'Fase 1: Creando animales ({total_rows} filas)...'}) + '\n'

                # Mem-Cache rows
                rows_data = []
                for row in sheet.iter_rows(min_row=2, values_only=True):
                    rows_data.append(row)

                # ==========================
                # FASE 1: CREACION DE ANIMALES
                # ==========================
                for row_num, row in enumerate(rows_data, 1):
                    try:
                        if 'IdAnimal' not in idx: continue
                        raw_id = row[idx['IdAnimal']]
                        if raw_id is None or str(raw_id).strip().lower() in ['', 'none', 'nan']:
                            continue
                            
                        id_animal = str(raw_id).strip()
                        stats['total_processed'] += 1
                        processed_ids.add(id_animal)

                        if row_num % 10 == 0 or row_num == total_rows:
                            yield json.dumps({
                                'status': 'processing', 
                                'current_row': row_num, 
                                'total_rows': total_rows * 2,
                                'message': f'Fase 1 - Procesando animal: {id_animal} ({row_num}/{total_rows})'
                            }) + '\n'

                        raza_name = str(row[idx['Raza']]).strip() if 'Raza' in idx and row[idx['Raza']] else 'Desconocida'
                        specie_name = str(row[idx['Especie']]).strip() if 'Especie' in idx and row[idx['Especie']] else 'Bovina'
                        
                        especie, _ = Especie.objects.get_or_create(nombre=specie_name)
                        raza, _ = Raza.objects.get_or_create(nombre=raza_name, defaults={'especie': especie})

                        unidad = None
                        if 'SistemaProduccion' in idx and row[idx['SistemaProduccion']]:
                            system_name = str(row[idx['SistemaProduccion']]).strip()
                            unidad = UnidadProduccion.objects.filter(sistema__nombre__iexact=system_name).first()

                        if unidad:
                            involved_units.add(unidad.id)
                        else:
                            system_name = row[idx['SistemaProduccion']] if 'SistemaProduccion' in idx else "Desconocido"
                            stats['errors'].append(f"Fila {row_num}: Sistema '{system_name}' no encontrado. Se cargará sin unidad.")

                        animal_data = {
                            'raza': raza,
                            'sexo': row[idx['Sexo']],
                            'fecha_nacimiento': row[idx['FechaNacimiento']],
                            'unidad_produccion': unidad,
                            'piara': row[idx['Piara']] if 'Piara' in idx else None,
                            'ubicacion': row[idx['Ubicacion']] if 'Ubicacion' in idx else (row[idx['Ubicación']] if 'Ubicación' in idx else None),
                            'estatus': row[idx['Estatus']] if 'Estatus' in idx else 'Activo',
                            'proveedor': str(row[idx['Proveedor']]).strip() if 'Proveedor' in idx and row[idx['Proveedor']] else None,
                            'raza_padre': str(row[idx['RazaPadre']]).strip() if 'RazaPadre' in idx and row[idx['RazaPadre']] else None,
                            'raza_madre': str(row[idx['RazaMadre']]).strip() if 'RazaMadre' in idx and row[idx['RazaMadre']] else None,
                        }
                        
                        animal_data = {k: v for k, v in animal_data.items() if v is not None}

                        existing_animal = Animal.objects.filter(id_animal=id_animal).first()
                        
                        SpeciesModel = Animal
                        species_check = specie_name.lower()
                        if species_check in ['porcina', 'porcino']: SpeciesModel = Porcino
                        elif species_check in ['bovina', 'bovino']: SpeciesModel = Bovino
                        elif species_check in ['caprina', 'caprino']: SpeciesModel = Caprino
                        
                        allowed_fields = {f.name for f in SpeciesModel._meta.get_fields()}
                        filtered_data = {k: v for k, v in animal_data.items() if k in allowed_fields}

                        if not existing_animal:
                            obj = SpeciesModel.objects.create(id_animal=id_animal, **filtered_data)
                            stats['created'] += 1
                        else:
                            # Update Porcino related fields if exists, otherwise basic update
                            if SpeciesModel == Porcino:
                                p_obj, created = Porcino.objects.get_or_create(animal_ptr=existing_animal)
                                p_changed = False
                                for k, v in filtered_data.items():
                                    if hasattr(p_obj, k) and getattr(p_obj, k) != v:
                                        setattr(p_obj, k, v)
                                        p_changed = True
                                if p_changed or created:
                                    p_obj.save()
                                    stats['updated'] += 1
                            else:
                                changed = False
                                for k, v in filtered_data.items():
                                    if getattr(existing_animal, k) != v:
                                        setattr(existing_animal, k, v)
                                        changed = True
                                if changed:
                                    existing_animal.save()
                                    stats['updated'] += 1

                    except Exception as e:
                        stats['errors'].append(f"Fila {row_num} (Fase 1): {str(e)}")

                # ==========================
                # FASE 2: PADRES (PEDIGRI)
                # ==========================
                yield json.dumps({'status': 'processing', 'message': f'Fase 2: Vinculando pedigrí...'}) + '\n'

                for row_num, row in enumerate(rows_data, 1):
                    try:
                        if 'IdAnimal' not in idx: continue
                        raw_id = row[idx['IdAnimal']]
                        if raw_id is None or str(raw_id).strip().lower() in ['', 'none', 'nan']:
                            continue
                            
                        id_animal = str(raw_id).strip()
                        obj = Animal.objects.filter(id_animal=id_animal).first()
                        if not obj: continue

                        if row_num % 10 == 0 or row_num == total_rows:
                            yield json.dumps({
                                'status': 'processing', 
                                'current_row': total_rows + row_num, 
                                'total_rows': total_rows * 2,
                                'message': f'Fase 2 - Vinculando árbol de: {id_animal}'
                            }) + '\n'

                        linked = False
                        if 'IdPadre' in idx and row[idx['IdPadre']]:
                            padre = Animal.objects.filter(id_animal=str(row[idx['IdPadre']]).strip()).first()
                            if padre and obj.padre != padre: 
                                obj.padre = padre
                                linked = True
                        
                        if 'IdMadre' in idx and row[idx['IdMadre']]:
                            madre = Animal.objects.filter(id_animal=str(row[idx['IdMadre']]).strip()).first()
                            if madre and obj.madre != madre:
                                obj.madre = madre
                                linked = True
                        
                        if linked:
                            obj.save(update_fields=['padre', 'madre'])
                            stats['linked'] += 1

                    except Exception as e:
                        stats['errors'].append(f"Fila {row_num} (Fase 2): {str(e)}")

                # ==========================
                # FASE 3: LIMPIEZA
                # ==========================
                if stats['total_processed'] > 0 and involved_units:
                    deactivated_qs = Animal.objects.filter(
                        unidad_produccion_id__in=involved_units,
                        estatus='Activo'
                    ).exclude(id_animal__in=processed_ids)
                    
                    stats['deactivated'] = deactivated_qs.count()
                    deactivated_qs.update(estatus='Descarte')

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
        buffer.seek(0)
        return FileResponse(buffer, as_attachment=True, filename="inventario_animales.pdf")

class ProgramacionHembraViewSet(viewsets.ModelViewSet):
    queryset = ProgramacionHembra.objects.all().prefetch_related('sugerencias', 'sugerencias__macho')
    serializer_class = ProgramacionHembraSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        unidad_id = self.request.query_params.get('unidad_produccion')
        sem_prog = self.request.query_params.get('sem_prog')
        year = self.request.query_params.get('year')
        granja = self.request.query_params.get('granja')
        
        if year:
            # Filtrar por el año de fecha_celo (fecha real de programación del Excel)
            qs = qs.filter(fecha_celo__year=year)
        else:
            # Por defecto: año actual
            from datetime import date
            qs = qs.filter(fecha_celo__year=date.today().year)
        
        if unidad_id:
            qs = qs.filter(unidad_produccion_id=unidad_id)
        if sem_prog:
            qs = qs.filter(sem_prog=sem_prog)
            
        if granja and granja != 'all':
            from .models import UbicacionGranja
            ubicaciones = UbicacionGranja.objects.filter(granja=granja).values_list('ubicacion', flat=True)
            qs = qs.filter(ubicacion__in=ubicaciones)
            
        return qs

    @action(detail=False, methods=['GET'])
    def available_weeks(self, request):
        unidad_id = request.query_params.get('unidad_produccion')
        year = request.query_params.get('year')
        granja = request.query_params.get('granja')
        
        if not unidad_id:
            return Response({'error': 'unidad_produccion es requerido'}, status=400)
            
        qs = ProgramacionHembra.objects.filter(unidad_produccion_id=unidad_id)
        if year:
            # Filtrar por año de fecha_celo (fecha real de programación)
            qs = qs.filter(fecha_celo__year=year)
        else:
            from datetime import date
            qs = qs.filter(fecha_celo__year=date.today().year)

        if granja and granja != 'all':
            from .models import UbicacionGranja
            ubicaciones = UbicacionGranja.objects.filter(granja=granja).values_list('ubicacion', flat=True)
            qs = qs.filter(ubicacion__in=ubicaciones)
        
        weeks = qs.values_list('sem_prog', flat=True).distinct().order_by('sem_prog')
        return Response(sorted([w for w in weeks if w]))

    @action(detail=False, methods=['GET'])
    def available_years(self, request):
        unidad_id = request.query_params.get('unidad_produccion')
        if not unidad_id:
            return Response({'error': 'unidad_produccion es requerido'}, status=400)
        from django.db.models.functions import ExtractYear
        years = (
            ProgramacionHembra.objects
            .filter(unidad_produccion_id=unidad_id, fecha_celo__isnull=False)
            .annotate(yr=ExtractYear('fecha_celo'))
            .values_list('yr', flat=True)
            .distinct()
            .order_by('-yr')
        )
        return Response(list(years))

    @action(detail=False, methods=['POST'])
    def upload_excel(self, request):
        file = request.FILES.get('file')
        unidad_id = request.data.get('unidad_produccion')
        
        if not file or not unidad_id:
            return Response({'error': 'Archivo y unidad_produccion son requeridos'}, status=400)

        try:
            unidad = UnidadProduccion.objects.get(id=unidad_id)
            if unidad.sistema.especie.nombre.lower() != 'porcina':
                return Response({'error': 'La programación de hembras es exclusiva para especies porcinas.'}, status=400)
            
            rows = []
            filename = file.name.lower()
            
            if filename.endswith('.csv'):
                import csv
                import io
                content = file.read().decode('utf-8')
                # Try to detect delimiter
                dialect = csv.Sniffer().sniff(content[:1024])
                reader = csv.DictReader(io.StringIO(content), dialect=dialect)
                # Normalize headers: remove quotes and strip
                headers = [h.strip().replace('"', '').upper() for h in reader.fieldnames]
                # Rebuild rows with normalized headers
                for row_raw in reader:
                    row_dict = {k.strip().replace('"', '').upper(): v for k, v in row_raw.items() if k}
                    rows.append(row_dict)
            else:
                # Excel handling
                wb = openpyxl.load_workbook(file, data_only=True)
                sheet = wb.active
                headers = [str(cell.value).strip().replace('"', '').upper() for cell in sheet[1]]
                for row_data in sheet.iter_rows(min_row=2, values_only=True):
                    row_dict = {}
                    for idx, h in enumerate(headers):
                        if idx < len(row_data):
                            row_dict[h] = row_data[idx]
                    rows.append(row_dict)

            header_map = {
                'LOTE': 'lote',
                'ID': 'id_animal',
                'FECHA': 'fecha_celo',
                'N_CELOS': 'n_celos',
                'EDAD': 'edad',
                'PESO': 'peso',
                'UBICACION': 'ubicacion',
                'RAZA': 'raza',
                'MADRE': 'madre',
                'PADRE': 'padre',
                'SEM_PROG': 'sem_prog'
            }
            
            # Check requirements
            if 'ID' not in headers or 'SEM_PROG' not in headers:
                return Response({'error': f'El archivo debe contener al menos las columnas ID y SEM_PROG. Detectadas: {headers}'}, status=400)

            created_count = 0
            errors_count = 0
            from datetime import datetime
            
            for row_dict in rows:
                try:
                    data = {'unidad_produccion': unidad}
                    for h_user, field_name in header_map.items():
                        val = row_dict.get(h_user)
                        if val is not None and str(val).strip() != "":
                            # Format cleaning
                            str_val = str(val).strip()
                            
                            if field_name == 'fecha_celo':
                                # Try to parse DD/MM/YYYY
                                try:
                                    # Handle common formats
                                    for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y"):
                                        try:
                                            parsed_date = datetime.strptime(str_val, fmt).date()
                                            val = parsed_date
                                            break
                                        except ValueError:
                                            continue
                                except Exception:
                                    val = None
                            
                            elif field_name in ['n_celos', 'edad']:
                                try:
                                    val = int(float(str_val))
                                except:
                                    val = None
                            
                            elif field_name == 'peso':
                                try:
                                    val = float(str_val.replace(',', '.'))
                                except:
                                    val = None
                            
                            elif field_name == 'sem_prog':
                                # Normalizar formato: 1-4 o 01-4 -> 01-04
                                parts = str_val.split('-')
                                if len(parts) == 2:
                                    p1 = parts[0].strip().zfill(2)
                                    p2 = parts[1].strip().zfill(2)
                                    val = f"{p1}-{p2}"
                                else:
                                    val = str_val
                                
                            data[field_name] = val
                    
                    if data.get('id_animal'):
                        ProgramacionHembra.objects.create(**data)
                        created_count += 1
                except Exception as row_error:
                    print(f"Error en fila: {row_error}")
                    errors_count += 1
            
            msg = f'Proceso completado: {created_count} hembras cargadas.'
            if errors_count > 0:
                msg += f' Se omitieron {errors_count} registros por errores de formato o datos faltantes.'
            
            return Response({'message': msg})
            
        except Exception as e:
            return Response({'error': str(e)}, status=500)

    @action(detail=False, methods=['POST'])
    def sugerir_cruces_semana(self, request):
        unidad_id = request.data.get('unidad_produccion')
        sem_prog = request.data.get('sem_prog')
        year = request.data.get('year')
        
        if not unidad_id or not sem_prog:
            return Response({'error': 'unidad_produccion y sem_prog son requeridos'}, status=400)
            
        try:
            unidad = UnidadProduccion.objects.get(id=unidad_id)
            
            from django.db.models import Q
            from datetime import date
            filter_year = int(year) if year else date.today().year
            base_qs = ProgramacionHembra.objects.filter(
                unidad_produccion=unidad,
                fecha_celo__year=filter_year
            )
            
            if str(sem_prog).isdigit():
                hembras_prog = base_qs.filter(Q(sem_prog__regex=rf'-0?{sem_prog}$') | Q(sem_prog=sem_prog))
            else:
                hembras_prog = base_qs.filter(sem_prog=sem_prog)
            
            if not hembras_prog.exists():
                return Response({'error': f'No hay hembras programadas para la semana {sem_prog}'}, status=404)
                
            success_count = self._procesar_sugerencias_masivas(unidad, hembras_prog)
            return Response({'message': f'Se procesaron {success_count} hembras exitosamente.'})
        except Exception as e:
            return Response({'error': str(e)}, status=500)

    @action(detail=True, methods=['POST'])
    def sugerir_cruces(self, request, pk=None):
        programacion = self.get_object()
        unidad = programacion.unidad_produccion
        count = self._procesar_sugerencias_masivas(unidad, [programacion])
        if count > 0:
            return Response({'message': 'Sugerencias calculadas exitosamente.'})
        return Response({'error': 'No se pudo procesar la sugerencia.'}, status=400)

    def _procesar_sugerencias_masivas(self, unidad, programaciones):
        from .genetics_engine import GeneticEngine
        
        id_animals = [p.id_animal for p in programaciones]
        whitelist_razas = ['YORKSHIRE', 'DUROC', 'LANDRACE']
        
        # Filtrar solo hembras que pertenezcan a las razas permitidas (case-insensitive)
        from django.db.models import Q
        raza_filter = Q()
        for r in whitelist_razas:
            raza_filter |= Q(raza__nombre__iexact=r)

        hembras_reales = Animal.objects.filter(
            raza_filter,
            id_animal__in=id_animals, 
            unidad_produccion=unidad, 
            sexo='H'
        ).select_related('raza')
        
        if not hembras_reales.exists():
            return 0

        hembra_map = {h.id_animal: h for h in hembras_reales}
        machos_stud = Animal.objects.filter(unidad_produccion=unidad, sexo='M', estatus='Activo', ubicacion__istartswith='STUD')
        
        if not machos_stud.exists():
            return 0

        pedigree_raw = Animal.objects.filter(unidad_produccion=unidad).values('id', 'padre_id', 'madre_id')
        engine_data = [{'id': a['id'], 'sire': a['padre_id'], 'dam': a['madre_id']} for a in pedigree_raw]
        
        engine = GeneticEngine()
        engine.load_pedigree(engine_data)
        
        success_count = 0
        for prog in programaciones:
            h_real = hembra_map.get(prog.id_animal)
            if not h_real: continue
            
            machos = machos_stud.filter(raza=h_real.raza)
            if not machos.exists(): continue
                
            suggestions = []
            for m in machos:
                try:
                    f_val = 0.5 * engine.get_relationship(m.id, h_real.id)
                    suggestions.append({'macho': m, 'f': f_val})
                except: continue
            
            if not suggestions: continue
            suggestions.sort(key=lambda x: x['f'])
            
            SugerenciaCruce.objects.filter(programacion=prog).delete()
            for idx, s in enumerate(suggestions[:4]):
                SugerenciaCruce.objects.create(
                    programacion=prog,
                    macho=s['macho'],
                    consanguinidad_esperada=s['f'],
                    rank=idx + 1
                )
            success_count += 1
        return success_count
