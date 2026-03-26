import React, { useState } from 'react';
import {
    Users,
    Settings,
    ChevronDown,
    ChevronRight,
    LayoutDashboard,
    Building2,
    UserPlus,
    UserCheck,
    Briefcase,
    Tractor,
    Dna
} from 'lucide-react';

const SidebarItem = ({ icon: Icon, label, children, isOpen, onToggle, onClick }) => {
    const hasChildren = children && children.length > 0;

    return (
        <div className="mb-1">
            <button
                onClick={hasChildren ? onToggle : onClick}
                className={`w-full flex items-center justify-between p-3 rounded-lg transition-colors duration-200 ${isOpen ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                    }`}
            >
                <div className="flex items-center space-x-3">
                    <Icon size={20} />
                    <span className="font-medium">{label}</span>
                </div>
                {hasChildren && (
                    isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />
                )}
            </button>

            {hasChildren && isOpen && (
                <div className="ml-9 mt-1 space-y-1 animate-fadeIn">
                    {children.map((child, index) => (
                        <button
                            key={index}
                            onClick={() => child.onClick && child.onClick()}
                            className="w-full text-left p-2 rounded-md text-sm text-slate-500 hover:text-emerald-400 hover:bg-slate-800/50 transition-colors"
                        >
                            {child.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

const Sidebar = ({ onNavigate, selectedUnit }) => {
    const [openMenus, setOpenMenus] = useState({
        animales: false,
        genetica: false,
        usuarios: false,
        organizacion: false,
    });

    const isPorcina = selectedUnit?.especie?.toLowerCase() === 'porcina';

    const toggleMenu = (menu) => {
        setOpenMenus(prev => ({
            ...prev,
            [menu]: !prev[menu]
        }));
    };

    return (
        <aside className="w-64 bg-slate-900 border-r border-slate-800 min-h-screen flex flex-col shadow-xl">
            <div className="p-6 border-b border-slate-800">
                <div className="flex items-center space-x-3 text-white">
                    <div className="p-2 bg-emerald-600 rounded-lg">
                        <Building2 size={24} />
                    </div>
                    <div>
                        <h2 className="font-bold text-lg tracking-tight">ERP AGRO</h2>
                        <p className="text-xs text-slate-500 font-medium">Genetica Tunal</p>
                    </div>
                </div>
            </div>

            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                <SidebarItem
                    icon={LayoutDashboard}
                    label="Dashboard"
                    onClick={() => onNavigate('dashboard')}
                />

                <div className="pt-4 pb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-600">
                    Módulos Principales
                </div>

                <SidebarItem
                    icon={Tractor}
                    label="Animales"
                    isOpen={openMenus.animales}
                    onToggle={() => toggleMenu('animales')}
                    children={[
                        { label: 'Gestión de Animales', onClick: () => onNavigate('gestion-animales') },
                        { label: 'Cargar Pedigree (Excel)', onClick: () => onNavigate('cargar-pedigree') },
                        { label: 'Historial Clínico' },
                        { label: 'Movimientos' },
                    ]}
                />

                <SidebarItem
                    icon={Dna}
                    label="Genética"
                    isOpen={openMenus.genetica}
                    onToggle={() => toggleMenu('genetica')}
                    children={[
                        { label: 'Programa de Reproducción', onClick: () => onNavigate('programa-reproduccion') },
                        { label: 'Consanguinidad', onClick: () => onNavigate('reporte-consanguinidad') },
                        { label: 'Composición Racial', onClick: () => onNavigate('reporte-composicion') },
                        { label: 'Apareamiento Proyectado', onClick: () => onNavigate('apareamiento-proyectado') },
                    ]}
                />

                <SidebarItem
                    icon={Users}
                    label="Usuarios"
                    isOpen={openMenus.usuarios}
                    onToggle={() => toggleMenu('usuarios')}
                    children={[
                        { label: 'Lista de Usuarios', onClick: () => onNavigate('lista-usuarios') },
                        { label: 'Roles y Permisos', onClick: () => onNavigate('roles-permisos') },
                    ]}
                />

                <SidebarItem
                    icon={Settings}
                    label="Configuración"
                    isOpen={openMenus.organizacion}
                    onToggle={() => toggleMenu('organizacion')}
                    children={[
                        { label: 'Registro de Empresa', onClick: () => onNavigate('registro-empresa') },
                        { label: 'Registro de Especies', onClick: () => onNavigate('registro-especie') },
                        { label: 'Registro de Razas', onClick: () => onNavigate('registro-raza') },
                        { label: 'Registro Sistema de Producción', onClick: () => onNavigate('registro-sistema') },
                        { label: 'Registro Unidad de Producción', onClick: () => onNavigate('registro-unidad') },
                    ]}
                />

                <SidebarItem
                    icon={Briefcase}
                    label="Reportes"
                />
            </nav>

            <div className="p-4 border-t border-slate-800 bg-slate-900/50">
                <div className="flex items-center space-x-3 p-2">
                    <div className="h-8 w-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-300 font-bold border border-slate-600">
                        AD
                    </div>
                    <div className="flex-1 overflow-hidden">
                        <p className="text-sm font-medium text-slate-200 truncate">Administrador</p>
                        <p className="text-xs text-slate-500 truncate">admin@genetica.com</p>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
