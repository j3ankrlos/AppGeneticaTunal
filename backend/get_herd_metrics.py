import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from organization.models import Animal
from django.db.models import Count

def run():
    active = Animal.objects.filter(estatus='Activo')
    females = active.filter(sexo='H')
    
    levels = females.values('nivel_piramidal').annotate(total=Count('id'))
    breeds = females.values('raza__nombre').annotate(total=Count('id'))
    inbred = active.filter(consanguinidad__gt=0.24).count() # Using 24% to be safe
    
    print("--- METRICS ---")
    print(f"TOTAL_FEMALES: {females.count()}")
    print(f"LEVELS: {list(levels)}")
    print(f"BREEDS: {list(breeds)}")
    print(f"INBRED_ACTIVE: {inbred}")

if __name__ == "__main__":
    run()
