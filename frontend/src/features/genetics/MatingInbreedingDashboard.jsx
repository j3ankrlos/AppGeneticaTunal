import React, { useState, useEffect } from 'react';
import {
    Heart,
    ShieldCheck,
    AlertTriangle,
    Calendar,
    ChevronRight,
    ChevronLeft,
    ChevronsLeft,
    ChevronsRight,
    Dna,
    Filter
} from 'lucide-react';

const MatingInbreedingDashboard = ({ unitId }) => {
    const [units, setUnits] = useState([]);
    const [selectedUnitId, setSelectedUnitId] = useState(unitId || 'all');
    const [stats, setStats] = useState([]);
    const [matingList, setMatingList] = useState([]);
    const [totalCount, setTotalCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isListLoading, setIsListLoading] = useState(false);

    // Search & Filter State
    const [sireSearch, setSireSearch] = useState('');
    const [damSearch, setDamSearch] = useState('');
    const [debouncedSire, setDebouncedSire] = useState('');
    const [debouncedDam, setDebouncedDam] = useState('');
    const [selectedBreed, setSelectedBreed] = useState('all');
    const [page, setPage] = useState(0);
    const [limit, setLimit] = useState(15);

    // Debounce filters
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSire(sireSearch);
            setDebouncedDam(damSearch);
            setPage(0); // Reset page on search
        }, 500);
        return () => clearTimeout(timer);
    }, [sireSearch, damSearch]);

    const BASE_URL = 'http://localhost:8000/api';

    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const res = await fetch(`${BASE_URL}/unidades-produccion/stats/`);
                const data = await res.json();
                const porcineUnits = data.units.filter(u => u.especie.toLowerCase() === 'porcina');
                setUnits(porcineUnits);

                if (!unitId && porcineUnits.length > 0) {
                    setSelectedUnitId(porcineUnits[0].id);
                }
            } catch (error) {
                console.error('Error fetching units:', error);
            }
        };
        fetchInitialData();
    }, [unitId]);

    useEffect(() => {
        if (selectedUnitId !== 'all') {
            fetchMatingStats();
        }
    }, [selectedUnitId]);

    useEffect(() => {
        if (selectedUnitId !== 'all') {
            fetchMatingList();
        }
    }, [selectedUnitId, debouncedSire, debouncedDam, selectedBreed, page, limit]);

    // Reset page when breed or limit change (search is handled by debounce effect)
    useEffect(() => {
        setPage(0);
    }, [selectedBreed, limit]);

    const fetchMatingStats = async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`${BASE_URL}/unidades-produccion/${selectedUnitId}/mating_stats/`);
            if (res.ok) {
                const data = await res.json();
                setStats(data);
            }
        } catch (error) {
            console.error('Error fetching mating stats:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchMatingList = async () => {
        setIsListLoading(true);
        try {
            const breedParam = selectedBreed !== 'all' ? `&raza=${encodeURIComponent(selectedBreed)}` : '';
            const sireParam = debouncedSire ? `&padre=${encodeURIComponent(debouncedSire)}` : '';
            const damParam = debouncedDam ? `&madre=${encodeURIComponent(debouncedDam)}` : '';
            const offset = page * limit;
            const res = await fetch(`${BASE_URL}/unidades-produccion/${selectedUnitId}/mating_list/?limit=${limit}&offset=${offset}${breedParam}${sireParam}${damParam}`);
            if (res.ok) {
                const data = await res.json();
                setMatingList(data.results || []);
                setTotalCount(data.count || 0);
            }
        } catch (error) {
            console.error('Error fetching mating list:', error);
        } finally {
            setIsListLoading(false);
        }
    };

    const totalPages = Math.ceil(totalCount / limit);

    // Calculate visible page buttons
    const getPageNumbers = () => {
        const pages = [];
        const maxVisible = 5;
        let start = Math.max(0, page - Math.floor(maxVisible / 2));
        let end = Math.min(totalPages, start + maxVisible);

        if (end - start < maxVisible) {
            start = Math.max(0, end - maxVisible);
        }

        for (let i = start; i < end; i++) {
            pages.push(i);
        }
        return pages;
    };

    const BreedCard = ({ data }) => {
        const { raza, total_cruces, factible, no_recomendado, ultima_actualizacion } = data;
        const percentFactible = total_cruces > 0 ? (factible / total_cruces * 100).toFixed(1) : 0;

        return (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl hover:border-slate-700 transition-all group">
                <div className="p-6">
                    <div className="flex justify-between items-start mb-6">
                        <div className="p-3 bg-emerald-500/10 rounded-xl">
                            <Heart className="text-emerald-500" size={24} />
                        </div>
                        <div className="text-right">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Cruces Totales</span>
                            <p className="text-2xl font-black text-white">{total_cruces.toLocaleString()}</p>
                        </div>
                    </div>

                    <h3 className="text-xl font-bold text-white mb-1">{raza}</h3>
                    <p className="text-slate-500 text-xs mb-6 uppercase tracking-wider font-semibold">Proyección Genética Porcina</p>

                    <div className="space-y-4">
                        <div className="flex justify-between items-center text-sm">
                            <div className="flex items-center text-emerald-400 font-bold">
                                <ShieldCheck size={16} className="mr-2" />
                                Factibles
                            </div>
                            <span className="text-white font-black">{factible.toLocaleString()}</span>
                        </div>
                        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: `${percentFactible}%` }}
                            ></div>
                        </div>

                        <div className="flex justify-between items-center text-sm">
                            <div className="flex items-center text-rose-400 font-bold">
                                <AlertTriangle size={16} className="mr-2" />
                                No Recomendados
                            </div>
                            <span className="text-white font-black">{no_recomendado.toLocaleString()}</span>
                        </div>
                    </div>
                </div>

                <div className="bg-slate-800/50 p-4 border-t border-slate-700/50 flex justify-between items-center">
                    <div className="flex items-center text-[10px] text-slate-500 font-bold uppercase tracking-tighter">
                        <Calendar size={12} className="mr-1" />
                        Actualizado: {ultima_actualizacion ? new Date(ultima_actualizacion).toLocaleDateString() : 'N/A'}
                    </div>
                    <button
                        onClick={() => setSelectedBreed(raza)}
                        className="text-emerald-400 hover:text-emerald-300 transition-colors"
                    >
                        <ChevronRight size={18} />
                    </button>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-8 animate-fadeIn pb-20">
            {/* Header / Select */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
                <div className="flex items-center space-x-3">
                    <div className="p-2 bg-emerald-600/10 rounded-lg text-emerald-500">
                        <Dna size={18} />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white leading-tight">Consanguinidad de Apareamiento</h2>
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Proyecciones de Cruces Futuros</p>
                    </div>
                </div>

                <div className="flex items-center space-x-4 w-full md:w-auto">
                    <select
                        value={selectedUnitId}
                        onChange={(e) => setSelectedUnitId(e.target.value)}
                        className="flex-1 md:w-64 p-2.5 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-sm font-medium"
                    >
                        {units.length === 0 && <option value="all">Cargando unidades porcinas...</option>}
                        {units.map(u => (
                            <option key={u.id} value={u.id}>{u.nombre}</option>
                        ))}
                    </select>
                </div>
            </div>

            {isLoading ? (
                <div className="h-64 flex items-center justify-center">
                    <div className="text-slate-500 font-bold animate-pulse uppercase tracking-widest text-xs">Analizando cruces proyectados...</div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {stats.map((item, idx) => (
                        <BreedCard key={idx} data={item} />
                    ))}
                    {stats.length === 0 && !isLoading && (
                        <div className="col-span-full py-20 text-center bg-slate-900/30 rounded-3xl border border-dashed border-slate-800">
                            <Heart className="mx-auto text-slate-800 mb-4" size={48} />
                            <p className="text-slate-500 font-bold uppercase tracking-widest text-sm">Sin datos de apareamiento para esta unidad</p>
                            <p className="text-slate-600 text-xs mt-2">Dispare un cálculo genético en el Dashboard para generar proyecciones.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Detailed Table Section */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl mt-12">
                <div className="p-6 border-b border-slate-800 bg-slate-800/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h3 className="text-white font-bold text-lg flex items-center">
                            <Filter size={18} className="mr-2 text-emerald-400" />
                            Detalle de Apareamientos Posibles
                        </h3>
                        <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mt-1">Filtrados por raza y parentesco proyectado</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                        <select
                            value={limit}
                            onChange={(e) => setLimit(parseInt(e.target.value))}
                            className="bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs font-bold text-slate-300 outline-none min-w-[100px]"
                        >
                            <option value={10}>10 por pág.</option>
                            <option value={20}>20 por pág.</option>
                            <option value={50}>50 por pág.</option>
                            <option value={100}>100 por pág.</option>
                        </select>

                        <select
                            value={selectedBreed}
                            onChange={(e) => setSelectedBreed(e.target.value)}
                            className="bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs font-bold text-slate-300 outline-none min-w-[120px]"
                        >
                            <option value="all">Todas las Razas</option>
                            <option value="Yorkshire">Yorkshire</option>
                            <option value="Duroc">Duroc</option>
                            <option value="Landrace">Landrace</option>
                        </select>

                        <div className="flex items-center gap-2 flex-col sm:flex-row flex-1 focus-within:z-10">
                            <div className="relative flex-1 group">
                                <input
                                    type="text"
                                    placeholder="Buscar Macho..."
                                    value={sireSearch}
                                    onChange={(e) => setSireSearch(e.target.value)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 pl-10 text-xs font-bold text-slate-200 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                                />
                                <div className="absolute left-3 top-2.5 text-blue-500">
                                    <div className="h-4 w-4 rounded-sm bg-blue-500/10 flex items-center justify-center text-[8px] font-black">M</div>
                                </div>
                            </div>

                            <div className="relative flex-1 group">
                                <input
                                    type="text"
                                    placeholder="Buscar Hembra..."
                                    value={damSearch}
                                    onChange={(e) => setDamSearch(e.target.value)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 pl-10 text-xs font-bold text-slate-200 outline-none focus:ring-2 focus:ring-rose-500 transition-all"
                                />
                                <div className="absolute left-3 top-2.5 text-rose-500">
                                    <div className="h-4 w-4 rounded-sm bg-rose-500/10 flex items-center justify-center text-[8px] font-black">H</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto min-h-[400px]">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-800/50 text-[10px] uppercase font-black tracking-widest text-slate-400">
                                <th className="px-6 py-4 border-b border-slate-800">Padre</th>
                                <th className="px-6 py-4 border-b border-slate-800">Madre</th>
                                <th className="px-6 py-4 border-b border-slate-800">Fi (%)</th>
                                <th className="px-6 py-4 border-b border-slate-800">Raza</th>
                                <th className="px-6 py-4 border-b border-slate-800">Estado</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/50">
                            {isListLoading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-20 text-center">
                                        <div className="animate-pulse text-slate-600 font-bold text-xs uppercase tracking-widest">Consultando base de datos genética...</div>
                                    </td>
                                </tr>
                            ) : matingList.length > 0 ? (
                                matingList.map((m, i) => (
                                    <tr key={i} className="hover:bg-slate-800/30 transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center space-x-2">
                                                <div className="h-6 w-6 rounded bg-blue-500/10 flex items-center justify-center text-blue-400 font-black text-[10px]">M</div>
                                                <span className="text-white font-bold text-sm tracking-tight">{m.padre}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center space-x-2">
                                                <div className="h-6 w-6 rounded bg-rose-500/10 flex items-center justify-center text-rose-400 font-black text-[10px]">H</div>
                                                <span className="text-white font-bold text-sm tracking-tight">{m.madre}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`font-black text-sm ${m.es_factible ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                {(m.consanguinidad * 100).toFixed(3)}%
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="px-2 py-1 bg-slate-800 rounded text-[10px] font-bold text-slate-400 border border-slate-700">
                                                {m.raza}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            {m.es_factible ? (
                                                <div className="flex items-center text-emerald-500 text-[10px] font-black uppercase tracking-tighter">
                                                    <ShieldCheck size={14} className="mr-1" />
                                                    Factible
                                                </div>
                                            ) : (
                                                <div className="flex items-center text-rose-500 text-[10px] font-black uppercase tracking-tighter">
                                                    <AlertTriangle size={14} className="mr-1" />
                                                    Limitado
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5" className="px-6 py-20 text-center">
                                        <p className="text-slate-600 font-bold uppercase tracking-widest text-xs">No se encontraron cruces con estos filtros.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="bg-slate-800/30 px-6 py-5 border-t border-slate-800 flex flex-col lg:flex-row justify-between items-center gap-6">
                    <div className="flex items-center space-x-4">
                        <div className="px-3 py-1.5 bg-slate-800/50 rounded-lg border border-slate-700/50">
                            <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest whitespace-nowrap">
                                <span className="text-emerald-500 mr-1">{totalCount.toLocaleString()}</span> Cruces Encontrados
                            </span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter italic hidden sm:block">
                            Mostrando {page * limit + 1} - {Math.min((page + 1) * limit, totalCount)}
                        </div>
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center gap-1.5">
                            {/* First Page */}
                            <button
                                onClick={() => setPage(0)}
                                disabled={page === 0 || isListLoading}
                                title="Primera Página"
                                className="w-10 h-10 flex items-center justify-center bg-slate-800 hover:bg-slate-700 disabled:opacity-20 disabled:hover:bg-slate-800 rounded-xl text-slate-300 transition-all border border-slate-700/50 hover:border-slate-600 active:scale-95"
                            >
                                <ChevronsLeft size={18} />
                            </button>

                            {/* Previous */}
                            <button
                                onClick={() => setPage(prev => Math.max(0, prev - 1))}
                                disabled={page === 0 || isListLoading}
                                title="Anterior"
                                className="w-10 h-10 flex items-center justify-center bg-slate-800 hover:bg-slate-700 disabled:opacity-20 disabled:hover:bg-slate-800 rounded-xl text-slate-300 transition-all border border-slate-700/50 hover:border-slate-600 active:scale-95"
                            >
                                <ChevronLeft size={18} />
                            </button>

                            <div className="flex items-center gap-1 bg-slate-900/50 p-1 rounded-xl border border-slate-800 mx-1">
                                {getPageNumbers().map((pageNum) => (
                                    <button
                                        key={pageNum}
                                        onClick={() => setPage(pageNum)}
                                        className={`w-10 h-10 rounded-lg text-xs font-black transition-all flex items-center justify-center ${page === pageNum
                                            ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 scale-105'
                                            : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'
                                            }`}
                                    >
                                        {pageNum + 1}
                                    </button>
                                ))}
                                {totalPages > 5 && getPageNumbers()[getPageNumbers().length - 1] < totalPages - 1 && (
                                    <div className="w-8 flex items-center justify-center">
                                        <span className="text-slate-700 font-black tracking-widest text-[10px]">...</span>
                                    </div>
                                )}
                            </div>

                            {/* Next */}
                            <button
                                onClick={() => setPage(prev => (prev + 1) < totalPages ? prev + 1 : prev)}
                                disabled={(page + 1) >= totalPages || isListLoading}
                                title="Siguiente"
                                className="w-10 h-10 flex items-center justify-center bg-slate-800 hover:bg-slate-700 disabled:opacity-20 disabled:hover:bg-slate-800 rounded-xl text-slate-300 transition-all border border-slate-700/50 hover:border-slate-600 active:scale-95"
                            >
                                <ChevronRight size={18} />
                            </button>

                            {/* Last Page */}
                            <button
                                onClick={() => setPage(totalPages - 1)}
                                disabled={page === totalPages - 1 || isListLoading}
                                title="Última Página"
                                className="w-10 h-10 flex items-center justify-center bg-slate-800 hover:bg-slate-700 disabled:opacity-20 disabled:hover:bg-slate-800 rounded-xl text-slate-300 transition-all border border-slate-700/50 hover:border-slate-600 active:scale-95"
                            >
                                <ChevronsRight size={18} />
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="bg-emerald-500/5 border border-emerald-500/10 p-6 rounded-2xl mt-12">
                <h4 className="text-emerald-400 font-bold text-sm mb-2 uppercase tracking-wide flex items-center">
                    <ShieldCheck size={16} className="mr-2" />
                    Nota Técnica sobre Proyecciones
                </h4>
                <p className="text-slate-400 text-xs leading-relaxed">
                    Estos resultados son **estáticos** y se basan en la última evaluación genética completa del hato. Un cruce se clasifica como **"Factible"** si su coeficiente de consanguinidad proyectado es inferior al **6.25% (1/16)**, límite estándar para evitar efectos depresivos por endogamia en producciones comerciales de raza pura. Los datos no representan animales existentes, sino la viabilidad de aparear cada macho activo con cada hembra activa de su misma raza dentro de la unidad seleccionada.
                </p>
            </div>
        </div>
    );
};

export default MatingInbreedingDashboard;
