import React, { useState } from 'react';
import Layout from './components/Layout';
import Dashboard from './features/dashboard/Dashboard';
import CompanyRegistration from './features/organization/CompanyRegistration';
import ProductionSystemRegistration from './features/organization/ProductionSystemRegistration';
import SpeciesRegistration from './features/organization/SpeciesRegistration';
import ProductionUnitRegistration from './features/organization/ProductionUnitRegistration';
import UserManagement from './features/authentication/UserManagement';
import RoleManagement from './features/authentication/RoleManagement';
import AnimalManagement from './features/animals/AnimalManagement';
import PedigreeUpload from './features/animals/PedigreeUpload';
import BreedRegistration from './features/organization/BreedRegistration';
import Login from './features/authentication/Login';
import InbreedingReport from './features/genetics/InbreedingReport';
import BreedCompositionReport from './features/genetics/BreedCompositionReport';
import MatingInbreedingDashboard from './features/genetics/MatingInbreedingDashboard';
import BreedingProgram from './features/genetics/BreedingProgram';

/**
 * App Component
 * Entry point that manages the main navigation state (Dashboard vs Config).
 */
function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('isLoggedIn') === 'true';
  });
  const [currentPath, setCurrentPath] = useState('dashboard');
  const [units, setUnits] = useState([]);
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [selectedUnitId, setSelectedUnitId] = useState('all');

  const BASE_URL = 'http://localhost:8000/api';

  React.useEffect(() => {
    if (isAuthenticated) {
      fetch(`${BASE_URL}/unidades-produccion/stats/`)
        .then(res => res.json())
        .then(data => {
          setUnits(data.units);
          if (selectedUnitId !== 'all') {
            setSelectedUnit(data.units.find(u => u.id == selectedUnitId));
          } else {
            setSelectedUnit(null);
          }
        });
    }
  }, [isAuthenticated, selectedUnitId]);

  const handleLogout = () => {
    localStorage.removeItem('isLoggedIn');
    setIsAuthenticated(false);
    setCurrentPath('dashboard'); // Reset path on logout
  };

  const renderContent = () => {
    switch (currentPath) {
      case 'dashboard':
        return <Dashboard
          units={units}
          selectedUnit={selectedUnit}
          selectedUnitId={selectedUnitId}
          setSelectedUnitId={setSelectedUnitId}
        />;
      case 'registro-empresa':
        return <CompanyRegistration />;
      case 'registro-sistema':
        return <ProductionSystemRegistration />;
      case 'registro-especie':
        return <SpeciesRegistration />;
      case 'registro-unidad':
        return <ProductionUnitRegistration />;
      case 'lista-usuarios':
        return <UserManagement />;
      case 'roles-permisos':
        return <RoleManagement />;
      case 'gestion-animales':
        return <AnimalManagement
          unitId={selectedUnitId}
          setUnitId={setSelectedUnitId}
        />;
      case 'cargar-pedigree':
        return <PedigreeUpload
          unitId={selectedUnitId}
          setUnitId={setSelectedUnitId}
        />;
      case 'registro-raza':
        return <BreedRegistration />;
      case 'reporte-consanguinidad':
        return <InbreedingReport
          unitId={selectedUnitId}
          setUnitId={setSelectedUnitId}
        />;
      case 'reporte-composicion':
        return <BreedCompositionReport
          unitId={selectedUnitId}
          setUnitId={setSelectedUnitId}
        />;
      case 'apareamiento-proyectado':
        return <MatingInbreedingDashboard unitId={selectedUnitId} />;
      case 'programa-reproduccion':
        return <BreedingProgram unitId={selectedUnitId} units={units} />;
      default:
        return <Dashboard
          units={units}
          selectedUnit={selectedUnit}
          selectedUnitId={selectedUnitId}
          setSelectedUnitId={setSelectedUnitId}
        />;
    }
  };

  if (!isAuthenticated) {
    return <Login onLogin={() => setIsAuthenticated(true)} />;
  }

  return (
    <Layout
      onNavigate={setCurrentPath}
      currentPath={currentPath}
      onLogout={handleLogout}
      selectedUnit={selectedUnit}
    >
      <header className="mb-8">
        <div className="flex items-center space-x-2 text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2">
          <div className="h-1 w-8 bg-emerald-500 rounded-full"></div>
          <span>Acceso Profesional</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mb-2">
          {currentPath === 'dashboard' ? 'Panel de Control' :
            currentPath === 'registro-empresa' ? 'Registro de Empresa' :
              currentPath === 'registro-sistema' ? 'Sistemas de Producción' :
                currentPath === 'registro-especie' ? 'Gestión de Especies' :
                  currentPath === 'registro-unidad' ? 'Unidades de Producción' :
                    currentPath === 'gestion-animales' ? 'Gestión de Animales' :
                      currentPath === 'cargar-pedigree' ? 'Carga Masiva de Pedigree' :
                        currentPath === 'registro-raza' ? 'Gestión de Razas' :
                          currentPath === 'lista-usuarios' ? 'Gestión de Usuarios' :
                            currentPath === 'roles-permisos' ? 'Roles y Permisos' :
                              currentPath === 'reporte-consanguinidad' ? 'Análisis de Consanguinidad' :
                                currentPath === 'reporte-composicion' ? 'Composición Racial Detallada' :
                                  currentPath === 'apareamiento-proyectado' ? 'Consanguinidad de Apareamiento' :
                                    currentPath === 'programa-reproduccion' ? 'Programa de Reproducción' :
                                      'Panel de Control'}
        </h1>
        <p className="text-slate-400 w-full text-sm leading-relaxed">
          {currentPath === 'dashboard'
            ? 'Monitoreo en tiempo real de unidades de producción, métricas animales y proyecciones de evaluación genética.'
            : currentPath === 'registro-empresa'
              ? 'Gestione la información legal y de contacto de la empresa principal del grupo.'
              : currentPath === 'registro-sistema'
                ? 'Configure los modelos productivos (Lechería, Ceba, etc.) vinculados a sus especies catálogadas.'
                : currentPath === 'registro-especie'
                  ? 'Administre el catálogo de especies animales disponibles en el sistema.'
                  : currentPath === 'registro-unidad'
                    ? 'Gestione las unidades físicas de producción y su vinculación organizacional.'
                    : currentPath === 'lista-usuarios'
                      ? 'Administre los perfiles de acceso, roles y permisos de los usuarios del sistema.'
                      : currentPath === 'gestion-animales'
                        ? 'Administre el inventario detallado de animales y su ubicación en las unidades productivas.'
                        : currentPath === 'cargar-pedigree'
                          ? 'Importe registros genealógicos y productivos desde archivos Excel.'
                          : currentPath === 'roles-permisos'
                            ? 'Defina los niveles de autorización y capacidades para cada perfil de usuario.'
                            : currentPath === 'registro-raza'
                              ? 'Administre el catálogo de razas y su vinculación con las especies productivas.'
                              : currentPath === 'reporte-consanguinidad'
                                ? 'Monitoreo de coeficientes de endogamia y riesgos genéticos en la población.'
                                : currentPath === 'reporte-composicion'
                                  ? 'Análisis detallado de la pureza racial y cruces basados en genealogía.'
                                  : currentPath === 'apareamiento-proyectado' ? 'Proyecciones de consanguinidad para apareamientos futuros entre animales puros del hato.' :
                                    currentPath === 'programa-reproduccion' ? 'Planificación de cruces semanales basada en disponibilidad de semen y optimización genética.' :
                                      'Monitoreo en tiempo real de unidades de producción, métricas animales y proyecciones de evaluación genética.'}
        </p>
      </header>

      {renderContent()}
    </Layout>
  );
}

export default App;
