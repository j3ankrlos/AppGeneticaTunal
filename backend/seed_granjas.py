import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from organization.models import UbicacionGranja

data = [
    ("PUB1", "EST"), ("MP1", "EST"), ("G1", "EST"), ("G2", "EST"),
    ("G3", "EST"), ("G4", "EST"), ("G5", "EST"),
    ("PUB2", "EXP"), ("MP2", "EXP"), ("G6", "EXP"), ("G7", "EXP"),
    ("G8", "EXP"), ("G9", "EXP")
]

for ubicacion, granja in data:
    obj, created = UbicacionGranja.objects.get_or_create(ubicacion=ubicacion, defaults={'granja': granja})
    if not created and obj.granja != granja:
        obj.granja = granja
        obj.save()

print(f"Total UbicacionGranja records: {UbicacionGranja.objects.count()}")
