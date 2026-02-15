from django.db import models

class Empresa(models.Model):
    """
    The top-level organizational entity (Empresa Principal).
    """
    nombre = models.CharField(max_length=255, verbose_name="Nombre de la Empresa")
    nit = models.CharField(max_length=20, unique=True, verbose_name="NIT / RUC")
    direccion = models.TextField(verbose_name="Dirección Principal")
    telefono = models.CharField(max_length=20, verbose_name="Teléfono de Contacto")
    correo = models.EmailField(verbose_name="Correo Electrónico")

    def __str__(self):
        return self.nombre

    class Meta:
        verbose_name = "Empresa"
        verbose_name_plural = "Empresas"

class Especie(models.Model):
    """
    Base catalog for species (Bovina, Porcina, etc.).
    """
    nombre = models.CharField(max_length=100, unique=True)
    descripcion = models.TextField(blank=True)

    def __str__(self):
        return self.nombre

class SistemaProduccion(models.Model):
    """
    Linked to exactly ONE species (e.g., "Bovina Lechera").
    """
    nombre = models.CharField(max_length=100)
    especie = models.ForeignKey(
        Especie, 
        on_delete=models.CASCADE, 
        related_name='sistemas',
        verbose_name="Especie Vinculada"
    )

    def __str__(self):
        return f"{self.especie.nombre} - {self.nombre}"

    class Meta:
        unique_together = ('nombre', 'especie')
        verbose_name = "Sistema de Producción"
        verbose_name_plural = "Sistemas de Producción"

class UnidadProduccion(models.Model):
    """
    Physical locations, linked to exactly ONE Production System and ONE Company.
    """
    nombre = models.CharField(max_length=100, unique=True, verbose_name="Nombre de la Unidad")
    sistema = models.ForeignKey(
        SistemaProduccion, 
        on_delete=models.CASCADE, 
        related_name='unidades',
        verbose_name="Sistema de Producción"
    )
    empresa = models.ForeignKey(
        Empresa, 
        on_delete=models.CASCADE, 
        related_name='unidades',
        verbose_name="Empresa"
    )
    
    # Metadata
    area_hectareas = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    ubicacion_gps = models.CharField(max_length=255, null=True, blank=True, help_text="Formato: Lat, Long")

    def __str__(self):
        return f"{self.nombre} ({self.sistema})"

    class Meta:
        verbose_name = "Unidad de Producción"
        verbose_name_plural = "Unidades de Producción"

class Raza(models.Model):
    """
    Breed definition linked to a Species.
    """
    nombre = models.CharField(max_length=100)
    especie = models.ForeignKey(
        Especie, 
        on_delete=models.CASCADE, 
        related_name='razas',
        verbose_name="Especie"
    )

    def __str__(self):
        return f"{self.nombre} ({self.especie.nombre})"

    class Meta:
        verbose_name = "Raza"
        verbose_name_plural = "Razas"
        unique_together = ('nombre', 'especie')

class Animal(models.Model):
    """
    Core entity for genetic evaluation.
    """
    id_animal = models.CharField(max_length=50, unique=True, verbose_name="IdAnimal", null=True, blank=True)
    raza = models.ForeignKey(
        Raza, 
        on_delete=models.PROTECT, 
        related_name='animales',
        verbose_name="Raza",
        null=True,
        blank=True
    )
    sexo = models.CharField(max_length=1, choices=[('M', 'Macho'), ('H', 'Hembra')], default='M', verbose_name="Sexo")
    fecha_nacimiento = models.DateField(null=True, blank=True, verbose_name="FechaNacimiento")
    
    # Parentage (Recursive relationships)
    padre = models.ForeignKey(
        'self', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='hijos_padre',
        verbose_name="IdPadre",
        limit_choices_to={'sexo': 'M'}
    )
    madre = models.ForeignKey(
        'self', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name='hijos_madre',
        verbose_name="IdMadre",
        limit_choices_to={'sexo': 'H'}
    )
    
    # Location & Context
    unidad_produccion = models.ForeignKey(
        UnidadProduccion, 
        on_delete=models.PROTECT, 
        related_name='animales',
        verbose_name="Unidad de Producción",
        null=True,
        blank=True
    )
    piara = models.CharField(max_length=100, null=True, blank=True, verbose_name="Piara")
    ubicacion = models.CharField(max_length=100, null=True, blank=True, verbose_name="Ubicación (Corral/Lote)")
    
    # New Fields
    composicion_racial = models.CharField(max_length=255, null=True, blank=True, verbose_name="Composición Racial")
    raza_padre = models.CharField(max_length=100, null=True, blank=True, verbose_name="Raza del Padre")
    raza_madre = models.CharField(max_length=100, null=True, blank=True, verbose_name="Raza de la Madre")
    estado = models.CharField(max_length=100, null=True, blank=True, verbose_name="Estado")

    # Status
    estatus = models.CharField(
        max_length=20, 
        default='Activo', 
        choices=[
            ('Activo', 'Activo'), 
            ('Inactivo', 'Inactivo'), 
            ('Vendido', 'Vendido'), 
            ('Muerto', 'Muerto'),
            ('Descarte', 'Descarte')
        ],
        verbose_name="Estatus"
    )
    
    # Genetics
    consanguinidad = models.DecimalField(max_digits=7, decimal_places=6, default=0.0, verbose_name="Consanguinidad")
    
    def __str__(self):
        return self.id_animal

    class Meta:
        verbose_name = "Animal"
        verbose_name_plural = "Animales"
