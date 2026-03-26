import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from organization.models import ProgramacionHembra
from organization.serializers import ProgramacionHembraSerializer

try:
    qs = ProgramacionHembra.objects.filter(sugerencias__isnull=False).distinct().prefetch_related('sugerencias', 'sugerencias__macho')[:1]
    serializer = ProgramacionHembraSerializer(qs, many=True)
    data = serializer.data
    if data and data[0]['sugerencias']:
        print("Sugerencia Keys:")
        for k, v in data[0]['sugerencias'][0].items():
            print(f"  {k}: {v}")
    else:
        print("No sugerencias found.")
except Exception as e:
    import traceback
    traceback.print_exc()
