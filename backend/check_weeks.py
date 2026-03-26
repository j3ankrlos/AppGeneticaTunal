import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from organization.models import ProgramacionHembra
from django.db.models.functions import ExtractYear

res = ProgramacionHembra.objects.annotate(year=ExtractYear('fecha_registro')).values('year', 'sem_prog').distinct().order_by('year', 'sem_prog')

print("--- AVAILABLE WEEKS BY YEAR ---")
for r in res:
    print(f"Year: {r['year']}, Week: {r['sem_prog']}")
print("-------------------------------")
