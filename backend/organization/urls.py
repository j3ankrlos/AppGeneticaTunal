from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    EmpresaViewSet, 
    EspecieViewSet, 
    SistemaProduccionViewSet, 
    UnidadProduccionViewSet, 
    AnimalViewSet,
    RazaViewSet,
    ProgramacionHembraViewSet
)

router = DefaultRouter()
router.register(r'empresas', EmpresaViewSet)
router.register(r'especies', EspecieViewSet)
router.register(r'sistemas-produccion', SistemaProduccionViewSet)
router.register(r'unidades-produccion', UnidadProduccionViewSet)
router.register(r'animales', AnimalViewSet, basename='animal')
router.register(r'razas', RazaViewSet)
router.register(r'programacion-hembras', ProgramacionHembraViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
