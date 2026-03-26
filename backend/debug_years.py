import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from organization.models import ProgramacionHembra
from datetime import date

# Check what happens when filtering by fecha_celo__year=2026
qs = ProgramacionHembra.objects.filter(fecha_celo__year=2026)
print(f"Records with fecha_celo in 2026: {qs.count()}")

# Check records with NULL fecha_celo
null_celo = ProgramacionHembra.objects.filter(fecha_celo__isnull=True)
print(f"Records with NULL fecha_celo: {null_celo.count()}")

# Sample null ones
for h in null_celo[:5]:
    print(f"  id={h.id}, id_animal={h.id_animal}, sem_prog={h.sem_prog}, fecha_registro={h.fecha_registro.date()}")

# What years exist in fecha_celo?
from django.db.models.functions import ExtractYear
years = (ProgramacionHembra.objects
         .filter(fecha_celo__isnull=False)
         .annotate(y=ExtractYear('fecha_celo'))
         .values_list('y', flat=True)
         .distinct()
         .order_by('y'))
print(f"\nYears in fecha_celo: {list(years)}")

# Check sugerencias count
from organization.models import SugerenciaCruce
print(f"\nTotal sugerencias: {SugerenciaCruce.objects.count()}")
