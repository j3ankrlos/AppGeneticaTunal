from django.contrib import admin
from .models import Empresa, Especie, SistemaProduccion, UnidadProduccion

@admin.register(Empresa)
class EmpresaAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'nit', 'correo')
    search_fields = ('nombre', 'nit')

@admin.register(Especie)
class EspecieAdmin(admin.ModelAdmin):
    list_display = ('nombre',)

@admin.register(SistemaProduccion)
class SistemaProduccionAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'especie')
    list_filter = ('especie',)

@admin.register(UnidadProduccion)
class UnidadProduccionAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'sistema', 'empresa')
    list_filter = ('sistema', 'empresa')
    search_fields = ('nombre',)
