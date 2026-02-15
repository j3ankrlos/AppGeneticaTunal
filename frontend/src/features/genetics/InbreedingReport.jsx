import React, { useState, useEffect } from 'react';
import { Activity, Download, Filter, Search } from 'lucide-react';

const InbreedingReport = () => {
    const [units, setUnits] = useState([]);
    const [selectedUnitId, setSelectedUnitId] = useState('all');
    const [isLoading, setIsLoading] = useState(false);

    const BASE_URL = 'http://localhost:8000/api';

    useEffect(() => {
        const fetchUnits = async () => {
            try {
                const response = await fetch(`${BASE_URL}/unidades-produccion/`);
                const data = await response.json();
                setUnits(data.results || data);
            } catch (error) {
                console.error('Error fetching units:', error);
            }
        };
        fetchUnits();
    }, []);

    return (
        <div className="space-y-6 animate-fadeIn">
            {/* Context & Filters */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
                <div className="flex items-center space-x-3">
                    <div className="p-2 bg-slate-800 rounded-lg text-slate-400">
                        <Filter size={18} />
                    </div>
                    <div className="flex flex-col">
                        <h2 className="text-sm font-bold text-white uppercase tracking-wider">Filtro de Análisis</h2>
                        <p className="text-[10px] text-slate-500 font-medium">Seleccione la unidad para realizar el cálculo genético</p>
                    </div>
                </div>

                <div className="w-full md:w-auto">
                    <select
                        value={selectedUnitId}
                        onChange={(e) => setSelectedUnitId(e.target.value)}
                        className="w-full md:w-72 p-2.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    >
                        <option value="all">Ver Todas las Unidades</option>
                        {units.map(u => (
                            <option key={u.id} value={u.id}>
                                {u.nombre} {u.especie_nombre ? `(${u.especie_nombre})` : ''}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl">
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-2xl font-bold text-white flex items-center">
                            <Activity className="mr-3 text-emerald-400" size={28} />
                            Análisis de Consanguinidad
                        </h2>
                        <p className="text-slate-400 mt-1">Estimación de coeficientes de endogamia y riesgos genéticos.</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
                    <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-1">Promedio General</p>
                    <p className="text-3xl font-bold text-emerald-400">0.0245</p>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
                    <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-1">Máximo Detectado</p>
                    <p className="text-3xl font-bold text-rose-400">0.1250</p>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
                    <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-1">Casos Críticos</p>
                    <p className="text-3xl font-bold text-amber-400">12</p>
                </div>
            </div>

            {/* Placeholder Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                    <div className="relative w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                        <input
                            type="text"
                            placeholder="Buscar animal..."
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-emerald-500 transition-all text-sm"
                        />
                    </div>
                    <div className="flex space-x-3">
                        <button className="flex items-center space-x-2 px-4 py-2 bg-slate-800 text-slate-300 rounded-xl hover:bg-slate-700 transition-all text-sm font-medium border border-slate-700">
                            <Filter size={18} />
                            <span>Filtros</span>
                        </button>
                        <button className="flex items-center space-x-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-500 transition-all text-sm font-bold shadow-lg shadow-emerald-900/20">
                            <Download size={18} />
                            <span>Exportar</span>
                        </button>
                    </div>
                </div>
                <div className="p-8 text-center py-20">
                    <div className="p-4 bg-slate-800/50 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 border border-slate-700">
                        <Activity className="text-slate-500" size={32} />
                    </div>
                    <h3 className="text-white font-bold text-lg">Módulo en Desarrollo</h3>
                    <p className="text-slate-500 max-w-sm mx-auto mt-2">
                        Estamos integrando los motores de cálculo genético para mostrar los coeficientes de consanguinidad en tiempo real.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default InbreedingReport;
