import React, { useState, useEffect } from 'react';
import { Activity, Download, Filter, Search, Play, CheckCircle, AlertTriangle } from 'lucide-react';
// Assuming alertService is available based on project structure
// import { alertService } from '../../utils/alert'; 

const InbreedingReport = ({ unitId, setUnitId }) => {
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

    // Debounce search term
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setCurrentPage(1); // Reset to first page on search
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
            // Force estatus=Activo as requested
            let url = `${BASE_URL}/animales/?estatus=Activo&page=${currentPage}&page_size=${pageSize}`;

            if (selectedUnitId !== 'all') {
                url += `&unidad_produccion=${selectedUnitId}`;
            }
            if (debouncedSearch) {
                url += `&search=${encodeURIComponent(debouncedSearch)}`;
            }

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
                    setTimeout(() => setTaskInfo(null), 3000); // Clear after 3s
                    fetchStats();
                    fetchAnimals();
                } else if (data.status === 'failed') {
                    setIsCalculating(false);
                    alert(data.message || 'Error en el cálculo');
                    setTimeout(() => setTaskInfo(null), 5000);
                } else {
                    // Continue polling
                    setTimeout(checkStatus, 1000);
                }
            } catch (error) {
                console.error('Error polling status:', error);
                setIsCalculating(false);
            }
        };

        checkStatus();
    };

    const handleCalculate = async () => {
        if (selectedUnitId === 'all') {
            alert('Por favor seleccione una unidad de producción específica para realizar el cálculo.');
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
            alert('Error de conexión con el servidor');
        }
    };

    return (
        <div className="space-y-6 animate-fadeIn p-4 md:p-8">
            {/* Context & Filters */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
                <div className="flex items-center space-x-3">
                    <div className="p-2 bg-slate-800 rounded-lg text-slate-400">
                        <Filter size={18} />
                    </div>
                    <div className="flex flex-col">
                        <h2 className="text-sm font-bold text-white uppercase tracking-wider">Filtro de Análisis</h2>
                        <p className="text-[10px] text-slate-500 font-medium tracking-tight">Cálculo genético para la unidad seleccionada</p>
                    </div>
                </div>

                <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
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
                        className="w-full md:w-72 p-2.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    >
                        <option value="all">Ver Todas las Unidades</option>
                        {units.map(u => (
                            <option key={u.id} value={u.id}>
                                {u.nombre} {u.especie_nombre ? `(${u.especie_nombre})` : ''}
                            </option>
                        ))}
                    </select>

                    <button
                        onClick={handleCalculate}
                        disabled={selectedUnitId === 'all' || isCalculating}
                        className={`flex items-center justify-center space-x-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all shadow-lg
                            ${selectedUnitId === 'all' || isCalculating
                                ? 'bg-slate-800 text-slate-600 border border-slate-700 cursor-not-allowed opacity-50'
                                : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-emerald-900/20 active:scale-95'}`}
                    >
                        {isCalculating ? (
                            <Activity className="animate-spin" size={18} />
                        ) : (
                            <Play size={18} fill="currentColor" />
                        )}
                        <span>{isCalculating ? 'Calculando...' : 'Ejecutar Cálculo'}</span>
                    </button>
                </div>
            </div>

            {/* Calculation Progress Overlay/Bar */}
            {taskInfo && (
                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl animate-slideDown">
                    <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center space-x-3">
                            <div className={`p-2 rounded-lg ${taskInfo.status === 'failed' ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                                {taskInfo.status === 'success' ? <CheckCircle size={20} /> : <Activity className={taskInfo.status === 'in_progress' ? "animate-spin" : ""} size={20} />}
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                                    {taskInfo.status === 'success' ? 'Cálculo Completado' :
                                        taskInfo.status === 'failed' ? 'Error en el Cálculo' :
                                            `Procesando: Fase ${taskInfo.phase}`}
                                </h3>
                                <p className="text-xs text-slate-500 font-medium">{taskInfo.message}</p>
                            </div>
                        </div>
                        <span className="text-2xl font-black text-emerald-400">{taskInfo.progress}%</span>
                    </div>

                    <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700">
                        <div
                            className={`h-full transition-all duration-500 ease-out ${taskInfo.status === 'failed' ? 'bg-rose-500' : 'bg-gradient-to-r from-emerald-600 to-emerald-400'}`}
                            style={{ width: `${taskInfo.progress}%` }}
                        >
                            <div className="w-full h-full animate-progressPulse opacity-30 bg-white"></div>
                        </div>
                    </div>

                    {taskInfo.total_animals > 0 && (
                        <div className="mt-3 flex justify-between items-center">
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                                Progreso de animales: {taskInfo.processed_animals} / {taskInfo.total_animals}
                            </p>
                            {taskInfo.status === 'in_progress' && (
                                <div className="flex space-x-1">
                                    <div className="w-1 h-1 bg-emerald-500 rounded-full animate-bounce"></div>
                                    <div className="w-1 h-1 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                                    <div className="w-1 h-1 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Calculation Errors Section */}
                    {taskInfo.errors && taskInfo.errors.length > 0 && (
                        <div className="mt-6 border-t border-slate-800 pt-4">
                            <h4 className="text-[10px] font-black text-rose-400 uppercase tracking-[0.2em] mb-3 flex items-center">
                                <AlertTriangle size={12} className="mr-2" />
                                Detalle de Inconsistencias ({taskInfo.errors.length})
                            </h4>
                            <div className="max-h-40 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                                {taskInfo.errors.map((err, idx) => (
                                    <div key={idx} className="bg-rose-500/5 border border-rose-500/10 p-2 rounded flex justify-between items-center">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-bold text-white uppercase">{err.animal}</span>
                                            <span className="text-[9px] text-slate-500">{err.error}</span>
                                        </div>
                                        <span className="text-[9px] text-rose-400/80 font-mono">{err.detalle}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {selectedUnitId === 'all' && !taskInfo && (
                <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl flex items-center space-x-3 text-amber-500">
                    <AlertTriangle size={20} />
                    <p className="text-xs font-medium tracking-tight">Nota: Debe seleccionar una <b>Unidad de Producción</b> específica para habilitar el motor de cálculo genético.</p>
                </div>
            )}

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl group hover:border-emerald-500/50 transition-all shadow-lg">
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">Promedio de Consanguinidad</p>
                    <p className="text-3xl font-bold text-emerald-400">
                        {stats ? (stats.selectedUnit ? (stats.selectedUnit.consanguinidad * 100).toFixed(2) : (stats.global.avgConsanguinity * 100).toFixed(2)) : '0.00'}%
                    </p>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl group hover:border-rose-500/50 transition-all shadow-lg">
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">Total Animales Activos</p>
                    <p className="text-3xl font-bold text-rose-400">
                        {totalResults}
                    </p>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl group hover:border-amber-500/50 transition-all shadow-lg">
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">Estatus del Sistema</p>
                    <p className="text-xl font-bold text-amber-400 flex items-center">
                        <CheckCircle size={20} className="mr-2" />
                        Sincronizado
                    </p>
                </div>
            </div>

            {/* Table Section */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col h-full">
                <div className="p-6 border-b border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                        <input
                            type="text"
                            placeholder="Búsqueda inteligente por ID, Raza..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-slate-200 focus:outline-none focus:border-emerald-500 transition-all text-sm"
                        />
                    </div>
                    <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest mr-2">Resultados: {totalResults}</span>
                        <button className="flex items-center space-x-2 px-4 py-2 bg-slate-800 text-slate-300 rounded-lg hover:bg-slate-700 transition-all text-xs font-bold border border-slate-700">
                            <Download size={14} />
                            <span>Exportar</span>
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-800/50 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                                <th className="px-6 py-4">Información Animal</th>
                                <th className="px-6 py-4">Raza / Especie</th>
                                <th className="px-6 py-4">Sexo</th>
                                <th className="px-6 py-4">Consanguinidad (F)</th>
                                <th className="px-6 py-4">Indicador de Riesgo</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {isLoading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                                        <Activity className="animate-spin mx-auto mb-2 text-emerald-500" size={32} />
                                        <p className="text-sm font-bold">Procesando registros...</p>
                                    </td>
                                </tr>
                            ) : animals.length > 0 ? (
                                animals.map(animal => {
                                    const f = parseFloat(animal.consanguinidad);
                                    let riskColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                                    let riskText = "Excelente";
                                    if (f > 0.125) { riskColor = "bg-rose-500/10 text-rose-400 border-rose-500/20"; riskText = "Crítico"; }
                                    else if (f > 0.0625) { riskColor = "bg-amber-500/10 text-amber-400 border-amber-500/20"; riskText = "Alerta"; }
                                    else if (f > 0.03125) { riskColor = "bg-sky-500/10 text-sky-400 border-sky-500/20"; riskText = "Moderado"; }

                                    return (
                                        <tr key={animal.id} className="hover:bg-slate-800/30 transition-all group">
                                            <td className="px-6 py-4">
                                                <p className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors uppercase">{animal.id_animal}</p>
                                                <p className="text-[10px] text-slate-500 font-medium">{animal.unidad_nombre || 'Sin Unidad'}</p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-xs font-bold text-slate-300">{animal.raza_nombre}</p>
                                                <p className="text-[10px] text-slate-500">{animal.especie_nombre}</p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${animal.sexo === 'M' ? 'bg-blue-500/10 text-blue-400' : 'bg-pink-500/10 text-pink-400'}`}>
                                                    {animal.sexo === 'M' ? 'MACHO' : 'HEMBRA'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <p className="text-sm font-mono font-bold text-emerald-400">
                                                    {(f * 100).toFixed(3)}%
                                                </p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${riskColor}`}>
                                                    <div className={`w-1.5 h-1.5 rounded-full mr-1.5 ${riskColor.split(' ')[1].replace('text-', 'bg-')}`}></div>
                                                    {riskText}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="5" className="px-6 py-20 text-center">
                                        <Activity size={48} className="mx-auto mb-4 opacity-10 text-slate-500" />
                                        <p className="text-sm font-medium text-slate-500">No se encontraron animales activos con los filtros actuales.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Modern Pagination Footer */}
                <div className="p-4 bg-slate-900/80 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
                    <p className="text-xs text-slate-500 font-medium">
                        Mostrando <span className="text-slate-300">{(currentPage - 1) * pageSize + 1}</span> a <span className="text-slate-300">{Math.min(currentPage * pageSize, totalResults)}</span> de <span className="text-slate-300 font-bold">{totalResults}</span> registros
                    </p>

                    <div className="flex items-center space-x-1">
                        <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className={`p-2 rounded-lg transition-all ${currentPage === 1 ? 'text-slate-700 cursor-not-allowed' : 'text-slate-400 hover:bg-slate-800 active:scale-90'}`}
                        >
                            <Play className="rotate-180" size={14} fill="currentColor" />
                        </button>

                        <div className="flex items-center space-x-1 px-2">
                            {[...Array(Math.min(5, totalPages))].map((_, i) => {
                                // Simple sliding window for pagination
                                let pageNum = currentPage;
                                if (totalPages <= 5) pageNum = i + 1;
                                else {
                                    if (currentPage <= 3) pageNum = i + 1;
                                    else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                    else pageNum = currentPage - 2 + i;
                                }

                                return (
                                    <button
                                        key={pageNum}
                                        onClick={() => setCurrentPage(pageNum)}
                                        className={`w-8 h-8 rounded-lg text-xs font-bold transition-all
                                            ${currentPage === pageNum
                                                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
                                                : 'text-slate-500 hover:bg-slate-800 active:scale-95'}`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className={`p-2 rounded-lg transition-all ${currentPage === totalPages ? 'text-slate-700 cursor-not-allowed' : 'text-slate-400 hover:bg-slate-800 active:scale-90'}`}
                        >
                            <Play size={14} fill="currentColor" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InbreedingReport;
