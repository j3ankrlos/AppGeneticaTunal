import React, { useState, useEffect } from 'react';
import { Dna, Download, Search, Play, Activity, CheckCircle, Percent, ChevronRight } from 'lucide-react';

const BreedCompositionReport = ({ unitId, setUnitId }) => {
    const [units, setUnits] = useState([]);
    const [selectedUnitId, setSelectedUnitId] = useState(unitId || 'all');
    const [isLoading, setIsLoading] = useState(false);
    const [stats, setStats] = useState(null);
    const [animals, setAnimals] = useState([]);
    const [isCalculating, setIsCalculating] = useState(false);
    const [taskInfo, setTaskInfo] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalResults, setTotalResults] = useState(0);
    const pageSize = 15;

    const BASE_URL = 'http://localhost:8000/api';

    useEffect(() => {
        fetchUnits();
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setCurrentPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    useEffect(() => {
        fetchStats();
    }, [selectedUnitId]);

    useEffect(() => {
        fetchAnimals();
    }, [selectedUnitId, debouncedSearch, currentPage]);

    // Sync local state with prop when prop changes
    useEffect(() => {
        if (unitId !== undefined) {
            setSelectedUnitId(unitId || 'all');
        }
    }, [unitId]);

    const fetchUnits = async () => {
        try {
            const response = await fetch(`${BASE_URL}/unidades-produccion/`);
            const data = await response.json();
            setUnits(data.results || data);
        } catch (error) {
            console.error('Error fetching units:', error);
        }
    };

    const fetchStats = async () => {
        try {
            const url = selectedUnitId === 'all'
                ? `${BASE_URL}/unidades-produccion/stats/`
                : `${BASE_URL}/unidades-produccion/stats/?unit_id=${selectedUnitId}`;
            const response = await fetch(url);
            const data = await response.json();
            setStats(data);
        } catch (error) {
            console.error('Error fetching stats:', error);
        }
    };

    const fetchAnimals = async () => {
        setIsLoading(true);
        try {
            let url = `${BASE_URL}/animales/?estatus=Activo&page=${currentPage}&page_size=${pageSize}`;
            if (selectedUnitId !== 'all') url += `&unidad_produccion=${selectedUnitId}`;
            if (debouncedSearch) url += `&search=${encodeURIComponent(debouncedSearch)}`;

            const response = await fetch(url);
            const data = await response.json();
            setAnimals(data.results || []);
            setTotalResults(data.count || 0);
            setTotalPages(Math.ceil((data.count || 0) / pageSize));
        } catch (error) {
            console.error('Error fetching animals:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const pollTaskStatus = async (taskId) => {
        const checkStatus = async () => {
            try {
                const response = await fetch(`${BASE_URL}/unidades-produccion/task_status/?task_id=${taskId}`);
                const data = await response.json();
                setTaskInfo(data);
                if (data.status === 'success') {
                    setIsCalculating(false);
                    setTimeout(() => setTaskInfo(null), 3000);
                    fetchStats();
                    fetchAnimals();
                } else if (data.status === 'failed') {
                    setIsCalculating(false);
                    setTimeout(() => setTaskInfo(null), 5000);
                } else {
                    setTimeout(checkStatus, 1000);
                }
            } catch (error) {
                setIsCalculating(false);
            }
        };
        checkStatus();
    };

    const handleCalculate = async () => {
        if (selectedUnitId === 'all') {
            alert('Seleccione una unidad específica.');
            return;
        }
        setIsCalculating(true);
        setTaskInfo({ progress: 0, message: 'Iniciando...', phase: 'Preparación' });
        try {
            const response = await fetch(`${BASE_URL}/unidades-produccion/${selectedUnitId}/calculate_genetics/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            const data = await response.json();
            if (response.ok && data.task_id) {
                pollTaskStatus(data.task_id);
            } else {
                setIsCalculating(false);
                alert(data.error || 'Error al iniciar cálculo');
            }
        } catch (error) {
            setIsCalculating(false);
        }
    };

    const renderContribution = (compStr, label) => {
        if (!compStr) return <span className="text-slate-600 text-[10px] italic">Sin datos</span>;
        try {
            const comp = JSON.parse(compStr);
            const entries = Object.entries(comp);
            if (entries.length === 0) return <span className="text-slate-600 text-[10px] italic">Sin datos</span>;

            return (
                <div className="space-y-1">
                    {entries.map(([breed, percent]) => (
                        <div key={breed} className="flex flex-col">
                            <div className="flex justify-between text-[9px] mb-0.5">
                                <span className="text-slate-400 font-medium">{breed}</span>
                                <span className="text-slate-200 font-bold">{(percent * 50).toFixed(1)}%</span>
                            </div>
                            <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden">
                                <div
                                    className={`h-full ${label === 'padre' ? 'bg-blue-500' : 'bg-pink-500'} opacity-60`}
                                    style={{ width: `${percent * 100}%` }}
                                ></div>
                            </div>
                        </div>
                    ))}
                </div>
            );
        } catch (e) {
            return <span className="text-rose-400 text-[10px]">Error</span>;
        }
    };

    const renderFinalComposition = (compStr) => {
        if (!compStr) return <span className="text-slate-600 text-[10px] italic">Sin datos</span>;
        try {
            const comp = JSON.parse(compStr);
            const entries = Object.entries(comp).sort((a, b) => b[1] - a[1]);

            // Detección de Hembra F1-T (50% Yorkshire, 50% Landrace)
            let isF1T = false;
            if (entries.length === 2) {
                const hasYork = entries.find(([b, p]) => b.toLowerCase().includes('yorkshire') && Math.abs(p - 0.5) < 0.01);
                const hasLand = entries.find(([b, p]) => b.toLowerCase().includes('landrace') && Math.abs(p - 0.5) < 0.01);
                if (hasYork && hasLand) isF1T = true;
            }

            return (
                <div className="space-y-2">
                    {isF1T && (
                        <div className="mb-2">
                            <span className="inline-block px-2 py-1 bg-amber-500/20 text-amber-500 border border-amber-500/30 rounded text-[10px] font-black uppercase tracking-widest shadow-sm">
                                F1-T (Cruce Puro)
                            </span>
                        </div>
                    )}
                    {entries.map(([breed, percent]) => (
                        <div key={breed} className="flex items-center space-x-3">
                            <span className="text-[10px] font-bold text-white w-16 truncate">{breed}</span>
                            <div className="flex-1 flex items-center space-x-2">
                                <div className="flex-1 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                    <div className="bg-emerald-500 h-full" style={{ width: `${percent * 100}%` }}></div>
                                </div>
                                <span className="text-[10px] font-black text-emerald-400 min-w-[35px] text-right">
                                    {(percent * 100).toFixed(1)}%
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            );
        } catch (e) {
            return <span className="text-rose-400 text-[10px]">Error</span>;
        }
    };

    const renderProviderComposition = (compStr) => {
        if (!compStr) return <span className="text-slate-600 text-[10px] italic">Sin datos</span>;
        try {
            const comp = JSON.parse(compStr);
            const entries = Object.entries(comp).sort((a, b) => b[1] - a[1]);

            return (
                <div className="space-y-1.5">
                    {entries.map(([provider, percent]) => (
                        <div key={provider} className="flex items-center space-x-2">
                            <span className="text-[9px] font-bold text-slate-400 w-14 truncate">{provider}</span>
                            <div className="flex-1 flex items-center space-x-1.5">
                                <div className="flex-1 bg-slate-800 h-1 rounded-full overflow-hidden">
                                    <div 
                                        className={`h-full ${provider.toLowerCase().includes('danbred') ? 'bg-orange-500' : 'bg-slate-500'}`} 
                                        style={{ width: `${percent * 100}%` }}
                                    ></div>
                                </div>
                                <span className="text-[9px] font-black text-slate-200 min-w-[30px] text-right">
                                    {(percent * 100).toFixed(0)}%
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            );
        } catch (e) {
            return <span className="text-rose-400 text-[10px]">Error</span>;
        }
    };

    const getNivelBadge = (nivel) => {
        const styles = {
            'GGP': 'bg-amber-500/20 text-amber-500 border-amber-500/30',
            'GP': 'bg-blue-500/20 text-blue-500 border-blue-500/30',
            'Comercial': 'bg-slate-700/50 text-slate-400 border-slate-700',
            'Transición': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
            'Otros': 'bg-slate-800 text-slate-500 border-slate-700'
        };
        const labelMap = {
            'GGP': 'Bisabuelas (GGP)',
            'GP': 'Abuelas (GP)',
            'Comercial': 'Comercial',
            'Transición': 'Transición',
            'Otros': 'Otros'
        };
        return (
            <span className={`px-2 py-1 rounded-lg text-[9px] font-bold border ${styles[nivel] || styles['Otros']}`}>
                {labelMap[nivel] || nivel || 'Otros'}
            </span>
        );
    };

    return (
        <div className="space-y-6 animate-fadeIn p-4 md:p-6">
            {/* Header & Main Filter */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-slate-900 shadow-xl p-5 rounded-2xl border border-slate-800">
                <div className="flex items-center space-x-4">
                    <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl shadow-inner">
                        <Dna size={24} />
                    </div>
                    <div>
                        <h2 className="text-xl font-black text-white uppercase tracking-tight">Composición Genética</h2>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Análisis de pureza y herencia por pedigrí</p>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                    <select
                        value={selectedUnitId}
                        onChange={(e) => {
                            const val = e.target.value;
                            setSelectedUnitId(val);
                            if (setUnitId) {
                                setUnitId(val);
                            }
                            setCurrentPage(1);
                        }}
                        className="w-full sm:w-64 p-3 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all shadow-lg"
                    >
                        <option value="all">Todas las Unidades</option>
                        {units.map(u => <option key={u.id} value={u.id}>{u.nombre}</option>)}
                    </select>

                    <button
                        onClick={handleCalculate}
                        disabled={selectedUnitId === 'all' || isCalculating}
                        className={`flex items-center justify-center space-x-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-xl
                            ${selectedUnitId === 'all' || isCalculating
                                ? 'bg-slate-800 text-slate-600 border border-slate-700 cursor-not-allowed'
                                : 'bg-emerald-600 text-white hover:bg-emerald-500 active:scale-95 shadow-emerald-900/20'}`}
                    >
                        {isCalculating ? <Activity className="animate-spin" size={16} /> : <Percent size={16} />}
                        <span>{isCalculating ? 'Procesando...' : 'Actualizar Cálculos'}</span>
                    </button>
                </div>
            </div>

            {/* Summary Dashboard - Provider & Brand Distribution */}
            {stats && stats.providerDistribution && stats.providerDistribution.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-slideDown">
                    <div className="md:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-center">
                        <div className="flex justify-between items-end mb-4">
                            <div>
                                <h3 className="text-white font-black text-sm uppercase tracking-tighter">Progreso de Mejora Genética (DanBred)</h3>
                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Transición de Sangre Danish a DanBred</p>
                            </div>
                            <div className="text-right">
                                <span className="text-2xl font-black text-orange-500">
                                    {stats.providerDistribution.find(p => p.name.toLowerCase().includes('danbred'))?.percentage || 0}%
                                </span>
                            </div>
                        </div>
                        <div className="w-full bg-slate-800 h-4 rounded-full overflow-hidden flex shadow-inner">
                            {stats.providerDistribution.map((prov, idx) => (
                                <div
                                    key={prov.name}
                                    className={`h-full transition-all duration-1000 ${
                                        prov.name.toLowerCase().includes('danbred') ? 'bg-gradient-to-r from-orange-600 to-orange-400' : 
                                        prov.name.toLowerCase().includes('danish') ? 'bg-slate-500' : 'bg-slate-700'
                                    }`}
                                    style={{ width: `${prov.percentage}%` }}
                                    title={`${prov.name}: ${prov.percentage}%`}
                                ></div>
                            ))}
                        </div>
                        <div className="flex flex-wrap gap-4 mt-4">
                            {stats.providerDistribution.map(prov => (
                                <div key={prov.name} className="flex items-center space-x-2">
                                    <div className={`w-2 h-2 rounded-full ${
                                        prov.name.toLowerCase().includes('danbred') ? 'bg-orange-500' : 
                                        prov.name.toLowerCase().includes('danish') ? 'bg-slate-500' : 'bg-slate-700'
                                    }`}></div>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{prov.name}: {prov.percentage}%</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col items-center justify-center text-center">
                        <Activity className="text-emerald-500 mb-2 opacity-50" size={32} />
                        <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Índice de Retención</h4>
                        <p className="text-2xl font-black text-white mt-1">{(stats.selectedUnit ? (stats.selectedUnit.active / stats.selectedUnit.animales * 100).toFixed(1) : 0)}%</p>
                        <p className="text-[9px] text-slate-600 font-bold uppercase mt-1">Eficiencia Poblacional</p>
                    </div>
                </div>
            )}

            {/* Task Progress (if active) */}
            {taskInfo && (
                <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-6 shadow-2xl animate-slideDown">
                    <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center space-x-3">
                            <CheckCircle className={`text-emerald-400 ${taskInfo.status === 'in_progress' ? 'animate-pulse' : ''}`} size={20} />
                            <div>
                                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Fase: {taskInfo.phase}</h3>
                                <p className="text-xs text-white font-medium">{taskInfo.message}</p>
                            </div>
                        </div>
                        <span className="text-2xl font-black text-emerald-400">{taskInfo.progress}%</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div className="bg-emerald-500 h-full transition-all duration-700 ease-out" style={{ width: `${taskInfo.progress}%` }}></div>
                    </div>

                    {/* New: Error details */}
                    {taskInfo.errors && taskInfo.errors.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-slate-800">
                            <h4 className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-2">Errores Detectados ({taskInfo.errors.length})</h4>
                            <div className="max-h-32 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
                                {taskInfo.errors.map((err, idx) => (
                                    <div key={idx} className="flex justify-between items-center text-[9px] bg-rose-500/5 p-1.5 rounded border border-rose-500/10">
                                        <span className="font-bold text-white uppercase">{err.animal}</span>
                                        <span className="text-slate-500 italic">{err.error}</span>
                                        <span className="text-rose-400 font-mono">{err.detalle}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Main Content Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
                <div className="p-6 border-b border-slate-800 flex flex-col sm:flex-row justify-between items-center bg-slate-900/50 gap-4">
                    <div className="relative w-full sm:w-80">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                        <input
                            type="text"
                            placeholder="Buscar ID, Padre, Madre..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-emerald-500 transition-all text-xs"
                        />
                    </div>
                    <div className="flex items-center space-x-4">
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Registros: {totalResults}</span>
                        <button className="flex items-center space-x-2 px-4 py-2 bg-slate-800 text-slate-300 rounded-lg hover:bg-slate-700 transition-all text-[10px] font-bold border border-slate-700 uppercase tracking-wider">
                            <Download size={14} />
                            <span>Reporte PDF</span>
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-800/30 text-slate-500 text-[9px] font-black uppercase tracking-wider border-b border-slate-800">
                                <th className="px-6 py-4">ID</th>
                                <th className="px-4 py-4 text-center">Sexo</th>
                                <th className="px-4 py-4">Raza (Etiqueta)</th>
                                <th className="px-6 py-4">Padre (ID / Raza)</th>
                                <th className="px-6 py-4">Madre (ID / Raza)</th>
                                <th className="px-6 py-4 w-40">% Aporte Padre</th>
                                <th className="px-6 py-4 w-40">% Aporte Madre</th>
                                <th className="px-6 py-4 w-52">Composición Genética (%)</th>
                                <th className="px-6 py-4 w-40">Marca / Proveedor (%)</th>
                                <th className="px-6 py-4 text-right">Nivel Piramidal</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/50">
                            {isLoading ? (
                                <tr>
                                    <td colSpan="9" className="px-6 py-24 text-center">
                                        <Activity className="animate-spin mx-auto text-emerald-500 mb-2" size={32} />
                                        <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Sincronizando base de datos genética...</p>
                                    </td>
                                </tr>
                            ) : animals.map(animal => (
                                <tr key={animal.id} className="hover:bg-slate-800/20 transition-all group border-b border-slate-800/30 last:border-0 text-[11px]">
                                    <td className="px-6 py-4">
                                        <span className="font-black text-white group-hover:text-emerald-400 transition-colors uppercase bg-slate-800 px-2 py-1 rounded">
                                            {animal.id_animal}
                                        </span>
                                    </td>
                                    <td className="px-4 py-4 text-center">
                                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-black
                                            ${animal.sexo === 'H' ? 'bg-pink-500/10 text-pink-500' : 'bg-blue-500/10 text-blue-500'}`}>
                                            {animal.sexo}
                                        </span>
                                    </td>
                                    <td className="px-4 py-4 font-bold text-slate-300">
                                        {animal.raza_nombre}
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="font-bold text-slate-400">{animal.padre_id_animal || 'None'}</p>
                                        <p className="text-[9px] text-blue-500 font-bold uppercase">{animal.padre_raza_nombre || 'None'}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="font-bold text-slate-400">{animal.madre_id_animal || 'None'}</p>
                                        <p className="text-[9px] text-pink-500 font-bold uppercase">{animal.madre_raza_nombre || 'None'}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        {renderContribution(animal.padre_composicion, 'padre')}
                                    </td>
                                    <td className="px-6 py-4">
                                        {renderContribution(animal.madre_composicion, 'madre')}
                                    </td>
                                    <td className="px-6 py-4">
                                        {renderFinalComposition(animal.composicion_racial)}
                                    </td>
                                    <td className="px-6 py-4">
                                        {renderProviderComposition(animal.composicion_proveedor)}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {getNivelBadge(animal.nivel_piramidal)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Simplified Footer / Pagination */}
                <div className="p-4 bg-slate-900/80 border-t border-slate-800 flex justify-between items-center text-[10px] font-black text-slate-500 uppercase tracking-widest">
                    <p>Total Activos: {totalResults}</p>
                    <div className="flex items-center space-x-2">
                        <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-1.5 hover:bg-slate-800 rounded disabled:opacity-20 transition-all">
                            <Play className="rotate-180" size={10} fill="currentColor" />
                        </button>
                        <span className="flex items-center px-4 py-1 bg-slate-800 text-white rounded font-black">{currentPage} / {totalPages}</span>
                        <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-1.5 hover:bg-slate-800 rounded disabled:opacity-20 transition-all">
                            <Play size={10} fill="currentColor" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BreedCompositionReport;
