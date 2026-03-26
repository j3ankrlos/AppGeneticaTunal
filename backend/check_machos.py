import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from organization.models import Animal
from django.db.models import Count

machos = Animal.objects.filter(sexo='M', estatus='Activo', ubicacion__istartswith='STUD')
print(f"Total Machos en STUD activos: {machos.count()}")

counts = machos.values('raza__nombre').annotate(count=Count('id')).order_by('-count')
for c in counts:
    print(f"Raza: {c['raza__nombre']} -> {c['count']} machos")
