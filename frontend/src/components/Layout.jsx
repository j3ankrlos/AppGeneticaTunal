import { LogOut, Bell, HelpCircle } from 'lucide-react';
import Sidebar from './Sidebar';
import React from 'react';

import Swal from 'sweetalert2';

const Layout = ({ children, onNavigate, currentPath, onLogout, selectedUnit }) => {
    const handleLogoutClick = () => {
        Swal.fire({
            title: '¿Cerrar Sesión?',
            text: "Se cerrará su acceso actual al sistema.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#059669',
            cancelButtonColor: '#1e293b',
            confirmButtonText: 'Sí, Salir',
            cancelButtonText: 'Cancelar',
            background: '#0f172a',
            color: '#f8fafc'
        }).then((result) => {
            if (result.isConfirmed) {
                onLogout();
            }
        });
    };

    return (
        <div className="flex min-h-screen bg-slate-950 text-slate-100 font-sans antialiased">
            {/* Sidebar - Fixed/Persistent */}
            <Sidebar onNavigate={onNavigate} selectedUnit={selectedUnit} />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Top Header */}
                <header className="h-16 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between px-8">
                    <div className="flex items-center space-x-2 text-slate-400 text-sm">
                        <span>Home</span>
                        <span>/</span>
                        <span className="text-emerald-400 font-medium">
                            {currentPath === 'dashboard' ? 'Dashboard Principal' :
                                currentPath === 'gestion-animales' ? 'Gestión de Animales' :
                                    'Configuración Organizacional'}
                        </span>
                    </div>

                    <div className="flex items-center space-x-4">
                        <button className="p-2 hover:bg-slate-800 rounded-full transition-colors relative group">
                            <Bell size={18} className="text-slate-400 group-hover:text-emerald-400" />
                            <span className="absolute top-2 right-2 h-2 w-2 bg-emerald-500 rounded-full border border-slate-900"></span>
                        </button>

                        <div className="h-8 w-[1px] bg-slate-800 mx-2"></div>

                        <button className="flex items-center space-x-2 text-sm font-bold text-slate-400 hover:text-emerald-400 transition-colors">
                            <HelpCircle size={18} />
                            <span>Soporte</span>
                        </button>

                        <div className="h-8 w-[1px] bg-slate-800 mx-2"></div>

                        <button
                            onClick={handleLogoutClick}
                            className="flex items-center space-x-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-4 py-2 rounded-xl border border-rose-500/20 transition-all font-bold text-sm group"
                        >
                            <LogOut size={16} className="group-hover:translate-x-0.5 transition-transform" />
                            <span>Cerrar Sesión</span>
                        </button>
                    </div>
                </header>

                {/* Scrollable Content Container */}
                <main className="flex-1 overflow-y-auto p-8 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]">
                    <div className="w-full">
                        {children}
                    </div>
                </main>

                {/* Footer */}
                <footer className="h-12 border-t border-slate-800 bg-slate-900/50 flex items-center justify-center text-xs text-slate-500">
                    &copy; 2026 Genetica Tunal. ERP Agropecuario Professional Edition.
                </footer>
            </div>
        </div>
    );
};

export default Layout;
