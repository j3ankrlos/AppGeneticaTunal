import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from organization.models import ProgramacionHembra, Animal
from organization.serializers import ProgramacionHembraSerializer

try:
    qs = ProgramacionHembra.objects.prefetch_related('sugerencias', 'sugerencias__macho').all()[:100]
    serializer = ProgramacionHembraSerializer(qs, many=True)
    data = serializer.data
    print("Serialization OK! Length:", len(data))
except Exception as e:
    import traceback
    traceback.print_exc()

print("Check if any sugerencia macho has null raza:")
from organization.models import SugerenciaCruce
sugs = SugerenciaCruce.objects.all()
bad_machos = []
for s in sugs:
    if s.macho.raza is None:
        bad_machos.append(s.macho.id_animal)
print("Machos con raza NULL en sugerencias:", set(bad_machos))
