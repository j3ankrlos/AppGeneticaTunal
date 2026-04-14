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
    Core entity for genetic evaluation (Base Model).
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
    ubicacion = models.CharField(max_length=100, null=True, blank=True, verbose_name="Ubicación (Corral/Lote)")
    
    # Common Metrics/Flags
    composicion_racial = models.CharField(max_length=255, null=True, blank=True, verbose_name="Composición Racial")
    proveedor = models.CharField(max_length=100, null=True, blank=True, verbose_name="Proveedor")
    composicion_proveedor = models.CharField(max_length=255, null=True, blank=True, verbose_name="Composición por Proveedor")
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
        return self.id_animal or f"Animal {self.id}"

    class Meta:
        verbose_name = "Animal"
        verbose_name_plural = "Animales"

class Porcino(Animal):
    """
    Porcine-specific data.
    """
    piara = models.CharField(max_length=100, null=True, blank=True, verbose_name="Piara")
    raza_padre = models.CharField(max_length=100, null=True, blank=True, verbose_name="Raza del Padre")
    raza_madre = models.CharField(max_length=100, null=True, blank=True, verbose_name="Raza de la Madre")
    nivel_piramidal = models.CharField(
        max_length=100, 
        null=True, 
        blank=True, 
        verbose_name="Nivel Piramidal",
        choices=[
            ('GGP', 'Bisabuelas (GGP)'),
            ('GP', 'Abuelas (GP)'),
            ('Comercial', 'Comercial'),
            ('Transición', 'Transición'),
            ('Otros', 'Otros')
        ],
        default='Otros'
    )

    class Meta:
        verbose_name = "Porcino"
        verbose_name_plural = "Porcinos"

class Bovino(Animal):
    """
    Bovine-specific data (Placeholder for expansion).
    """
    # Specific bovine fields will be added here later
    pass

    class Meta:
        verbose_name = "Bovino"
        verbose_name_plural = "Bovinos"

class Caprino(Animal):
    """
    Caprine-specific data (Placeholder for expansion).
    """
    # Specific caprine fields will be added here later
    pass

    class Meta:
        verbose_name = "Caprino"
        verbose_name_plural = "Caprinos"

class ApareamientoFuturo(models.Model):
    """
    Persists hypothetical crosses for mating inbreeding analysis.
    Exclusive to the porcine unit and pure breeds (Yorkshire, Duroc, Landrace).
    """
    padre = models.ForeignKey(Animal, on_delete=models.CASCADE, related_name='apareamientos_como_padre')
    madre = models.ForeignKey(Animal, on_delete=models.CASCADE, related_name='apareamientos_como_madre')
    raza = models.ForeignKey(Raza, on_delete=models.CASCADE, related_name='apareamientos_futuros')
    unidad_produccion = models.ForeignKey(UnidadProduccion, on_delete=models.CASCADE, related_name='apareamientos_futuros')
    consanguinidad = models.DecimalField(max_digits=7, decimal_places=6)
    es_factible = models.BooleanField(default=True)
    fecha_calculo = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Apareamiento Futuro"
        verbose_name_plural = "Apareamientos Futuros"
        unique_together = ('padre', 'madre')

    def __str__(self):
        return f"Cruce: {self.padre} x {self.madre} (F={self.consanguinidad})"

class ProgramacionHembra(models.Model):
    """
    Stores females programmed for breeding in a specific week.
    Data is loaded from an Excel file provided by the user.
    """
    unidad_produccion = models.ForeignKey(UnidadProduccion, on_delete=models.CASCADE, related_name='programaciones_hembras')
    lote = models.CharField(max_length=50, null=True, blank=True)
    id_animal = models.CharField(max_length=50, verbose_name="ID Hembra")
    fecha_celo = models.DateField(null=True, blank=True)
    n_celos = models.IntegerField(null=True, blank=True)
    edad = models.IntegerField(null=True, blank=True, help_text="Edad al celo")
    peso = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    ubicacion = models.CharField(max_length=100, null=True, blank=True)
    raza = models.CharField(max_length=100, null=True, blank=True)
    madre = models.CharField(max_length=50, null=True, blank=True)
    padre = models.CharField(max_length=50, null=True, blank=True)
    sem_prog = models.CharField(max_length=10, help_text="Formato: XX-SS (ej. 01-04)")
    fecha_registro = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Programación Hembra"
        verbose_name_plural = "Programación Hembras"
        ordering = ['-fecha_registro', 'id_animal']

    def __str__(self):
        return f"{self.id_animal} - Sem: {self.sem_prog}"

class SugerenciaCruce(models.Model):
    """
    Stores multiple male suggestions for a programmed female.
    """
    programacion = models.ForeignKey(ProgramacionHembra, on_delete=models.CASCADE, related_name='sugerencias')
    macho = models.ForeignKey(Animal, on_delete=models.CASCADE, related_name='sugerencias_como_macho')
    consanguinidad_esperada = models.DecimalField(max_digits=7, decimal_places=6)
    rank = models.IntegerField(help_text="Orden de sugerencia (1-3)")

    class Meta:
        verbose_name = "Sugerencia de Cruce"
        verbose_name_plural = "Sugerencias de Cruces"
        ordering = ['programacion', 'rank']

    def __str__(self):
        return f"Sug {self.rank}: {self.macho.id_animal} para {self.programacion.id_animal} (F={self.consanguinidad_esperada})"
class UbicacionGranja(models.Model):
    """
    Mapping table to associate specific locations into standard farms (EST or EXP).
    """
    GRANJA_CHOICES = (
        ('EST', 'Establecida (EST)'),
        ('EXP', 'Expansión (EXP)')
    )
    ubicacion = models.CharField(max_length=50, unique=True)
    granja = models.CharField(max_length=3, choices=GRANJA_CHOICES)

    def __str__(self):
        return f"{self.ubicacion} -> {self.granja}"
