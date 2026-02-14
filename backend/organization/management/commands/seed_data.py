from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from organization.models import Especie

User = get_user_model()

class Command(BaseCommand):
    help = 'Seeds essential data: Admin user and main species'

    def handle(self, *args, **kwargs):
        self.stdout.write('Iniciando carga de datos esenciales...')

        # 1. Crear Administrador
        if not User.objects.filter(username='admin').exists():
            User.objects.create_superuser(
                username='admin',
                email='admin@geneticatunal.com',
                password='admin',
                first_name='Admin',
                last_name='Sistema'
            )
            self.stdout.write(self.style.SUCCESS('Usuario administrador creado (admin/admin)'))
        else:
            self.stdout.write('El usuario administrador ya existe.')

        # 2. Crear Especies Principales
        especies_nombres = ['Porcina', 'Bovina', 'Caprina']
        for nombre in especies_nombres:
            obj, created = Especie.objects.get_or_create(nombre=nombre)
            if created:
                self.stdout.write(f'Especie creada: {nombre}')
            else:
                self.stdout.write(f'La especie {nombre} ya existe.')

        self.stdout.write(self.style.SUCCESS('¡Semilla de datos completada con éxito!'))
