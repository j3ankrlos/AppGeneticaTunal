from rest_framework import serializers
from .models import Empresa, Especie, SistemaProduccion, UnidadProduccion, Animal, Raza

class EmpresaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Empresa
        fields = '__all__'

class EspecieSerializer(serializers.ModelSerializer):
    class Meta:
        model = Especie
        fields = '__all__'

class SistemaProduccionSerializer(serializers.ModelSerializer):
    especie_nombre = serializers.ReadOnlyField(source='especie.nombre')
    
    class Meta:
        model = SistemaProduccion
        fields = '__all__'

class UnidadProduccionSerializer(serializers.ModelSerializer):
    sistema_nombre = serializers.ReadOnlyField(source='sistema.nombre')
    empresa_nombre = serializers.ReadOnlyField(source='empresa.nombre')
    
    class Meta:
        model = UnidadProduccion
        fields = '__all__'

class RazaSerializer(serializers.ModelSerializer):
    especie_nombre = serializers.ReadOnlyField(source='especie.nombre')

    class Meta:
        model = Raza
        fields = '__all__'

class AnimalSerializer(serializers.ModelSerializer):
    unidad_nombre = serializers.ReadOnlyField(source='unidad.nombre')
    raza_nombre = serializers.ReadOnlyField(source='raza.nombre')
    especie_nombre = serializers.ReadOnlyField(source='raza.especie.nombre')
    padre_id_animal = serializers.ReadOnlyField(source='padre.id_animal')
    madre_id_animal = serializers.ReadOnlyField(source='madre.id_animal')
    raza_padre = serializers.ReadOnlyField(source='padre.raza.nombre')
    raza_madre = serializers.ReadOnlyField(source='madre.raza.nombre')
    
    class Meta:
        model = Animal
        fields = '__all__'
