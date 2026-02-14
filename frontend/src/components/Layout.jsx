import React from 'react';
import Sidebar from './Sidebar';

const Layout = ({ children, onNavigate, currentPath }) => {
    return (
        <div className="flex min-h-screen bg-slate-950 text-slate-100 font-sans antialiased">
            {/* Sidebar - Fixed/Persistent */}
            <Sidebar onNavigate={onNavigate} />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Top Header */}
                <header className="h-16 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between px-8">
                    <div className="flex items-center space-x-2 text-slate-400 text-sm">
                        <span>Home</span>
                        <span>/</span>
                        <span className="text-emerald-400 font-medium">
                            {currentPath === 'dashboard' ? 'Dashboard Principal' : 'Configuración Organizacional'}
                        </span>
                    </div>
                    <div className="flex items-center space-x-4">
                        <button className="p-2 hover:bg-slate-800 rounded-full transition-colors relative">
                            <span className="absolute top-2 right-2 h-2 w-2 bg-emerald-500 rounded-full border border-slate-900"></span>
                            <div className="w-5 h-5 border-2 border-slate-400 rounded-sm"></div>
                        </button>
                        <div className="h-8 w-[1px] bg-slate-800 mx-2"></div>
                        <button className="text-sm font-medium hover:text-emerald-400 transition-colors">Soporte</button>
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
