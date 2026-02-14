# ERP Agropecuario - Estructura del Proyecto

Este repositorio contiene la arquitectura base y la implementación inicial del sistema ERP Agropecuario.

## Estructura de Directorios

```text
/backend
│   ├── /authentication (Modelos de Usuario y Roles)
│   ├── /organization   (Modelos Jerárquicos: Empresa -> Especies -> Sistemas -> Unidades)
│   ├── /api            (Configuración de API REST)
│   └── /core           (Configuración del Proyecto)
/frontend
│   ├── /src
│   │   ├── /features
│   │   │   └── /configuration (Wizard de Configuración Jerárquica)
│   │   └── /components       (Componentes UI Compartidos)
```

## Tecnologías Implementadas

- **Backend**: Python con Django 4.2+.
  - Soporte para migraciones de SQLite a MySQL.
  - Modelos de datos con relaciones de integridad estrictas.
- **Frontend**: React con Tailwind CSS (Prototipo).
  - Interfaz de configuración organizacional basada en pasos (Wizard/Accordion).
  - Diseño moderno con enfoque en experiencia de usuario.

## Pasos Siguientes

1.  Configurar el entorno virtual de Python.
2.  Instalar dependencias (`django`, `djangorestframework`, `mysqlclient`).
3.  Ejecutar migraciones iniciales.
4.  Continuar con el desarrollo de la lógica de negocio en el frontend.
