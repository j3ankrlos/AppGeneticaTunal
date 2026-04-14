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
    especie_nombre = serializers.ReadOnlyField(source='sistema.especie.nombre')
    
    class Meta:
        model = UnidadProduccion
        fields = '__all__'

class RazaSerializer(serializers.ModelSerializer):
    especie_nombre = serializers.ReadOnlyField(source='especie.nombre')

    class Meta:
        model = Raza
        fields = '__all__'

class AnimalSerializer(serializers.ModelSerializer):
    unidad_nombre = serializers.ReadOnlyField(source='unidad_produccion.nombre')
    raza_nombre = serializers.ReadOnlyField(source='raza.nombre')
    especie_nombre = serializers.ReadOnlyField(source='raza.especie.nombre')
    padre_id_animal = serializers.ReadOnlyField(source='padre.id_animal')
    madre_id_animal = serializers.ReadOnlyField(source='madre.id_animal')
    padre_raza_nombre = serializers.ReadOnlyField(source='padre.raza.nombre')
    madre_raza_nombre = serializers.ReadOnlyField(source='madre.raza.nombre')
    padre_composicion = serializers.ReadOnlyField(source='padre.composicion_racial')
    madre_composicion = serializers.ReadOnlyField(source='madre.composicion_racial')
    padre_proveedor = serializers.ReadOnlyField(source='padre.composicion_proveedor')
    madre_proveedor = serializers.ReadOnlyField(source='madre.composicion_proveedor')
    
    # Porcine specific fields (polymorphic-like access via hasattr or try/except in model)
    piara = serializers.SerializerMethodField()
    raza_padre = serializers.SerializerMethodField()
    raza_madre = serializers.SerializerMethodField()
    nivel_piramidal = serializers.SerializerMethodField()

    class Meta:
        model = Animal
        fields = '__all__'

    def get_piara(self, obj):
        return getattr(obj, 'porcino', obj).piara if hasattr(obj, 'porcino') else None
    
    def get_raza_padre(self, obj):
        return getattr(obj, 'porcino', obj).raza_padre if hasattr(obj, 'porcino') else None
        
    def get_raza_madre(self, obj):
        return getattr(obj, 'porcino', obj).raza_madre if hasattr(obj, 'porcino') else None
        
    def get_nivel_piramidal(self, obj):
        return getattr(obj, 'porcino', obj).nivel_piramidal if hasattr(obj, 'porcino') else None

from .models import Porcino, Bovino, Caprino, ProgramacionHembra, SugerenciaCruce

class PorcinoSerializer(AnimalSerializer):
    class Meta:
        model = Porcino
        fields = '__all__'

class SugerenciaCruceSerializer(serializers.ModelSerializer):
    macho_id_animal = serializers.ReadOnlyField(source='macho.id_animal')
    macho_raza = serializers.ReadOnlyField(source='macho.raza.nombre')

    class Meta:
        model = SugerenciaCruce
        fields = '__all__'

class ProgramacionHembraSerializer(serializers.ModelSerializer):
    sugerencias = SugerenciaCruceSerializer(many=True, read_only=True)

    class Meta:
        model = ProgramacionHembra
        fields = '__all__'
