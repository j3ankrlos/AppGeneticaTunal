import React, { useState, useMemo } from 'react';
import {
    Database,
    PawPrint,
    MapPin,
    Dna,
    TrendingUp,
    Filter,
    Activity,
    ChevronRight,
    PieChart as PieChartIcon,
    BarChart3
} from 'lucide-react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Cell
} from 'recharts';
import GeneticDistributionCharts from './GeneticDistributionCharts';
import PopulationAuditPanel from './PopulationAuditPanel';

const StatCard = ({ title, value, icon: Icon, color, trend }) => (
    <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg hover:border-slate-700 transition-all group">
        <div className="flex justify-between items-start mb-4">
            <div className={`p-3 rounded-xl ${color} bg-opacity-10`}>
                <Icon className={color.replace('bg-', 'text-')} size={24} />
            </div>
            {trend && (
                <span className="text-xs font-bold text-emerald-500 flex items-center bg-emerald-500/10 px-2 py-1 rounded-full">
                    <TrendingUp size={12} className="mr-1" /> {trend}
                </span>
            )}
        </div>
        <h3 className="text-slate-400 text-sm font-medium mb-1">{title}</h3>
        <p className="text-3xl font-bold text-white tracking-tight">{value}</p>
    </div>
);

const Dashboard = ({ units, selectedUnit, selectedUnitId, setSelectedUnitId }) => {
    const [stats, setStats] = useState({
        totalUnits: 0,
        totalAnimals: 0,
        activeAnimals: 0,
        discardedAnimals: 0,
        totalSpecies: 0,
        avgConsanguinity: 0
    });
    const [providerStats, setProviderStats] = useState([]);
    const [providerByBreed, setProviderByBreed] = useState({});
    const [distributionData, setDistributionData] = useState(null);
    const [auditData, setAuditData] = useState(null);
    const [showAudit, setShowAudit] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const BASE_URL = 'http://localhost:8000/api';

    const fetchStats = async () => {
        setIsLoading(true);
        try {
            const [statsRes, distRes] = await Promise.all([
                fetch(`${BASE_URL}/unidades-produccion/stats/?unit_id=${selectedUnitId}`),
                fetch(`${BASE_URL}/unidades-produccion/genetic_distribution/?unit_id=${selectedUnitId}`)
            ]);

            const statsData = await statsRes.json();
            const distData = await distRes.json();

            setStats(statsData.global);
            setProviderStats(statsData.providerDistribution || []);
            setProviderByBreed(statsData.providerByBreed || {});
            setDistributionData(distData);

            // Auto-hide audit when changing unit to avoid stale data
            setShowAudit(false);
            setAuditData(null);
        } catch (error) {
            console.error('Error fetching dashboard stats:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchAudit = async () => {
        if (!selectedUnitId || selectedUnitId === 'all') return;

        try {
            const response = await fetch(`${BASE_URL}/unidades-produccion/${selectedUnitId}/population_audit/`);
            const data = await response.json();
            setAuditData(data);
            setShowAudit(true);
        } catch (error) {
            console.error('Error fetching population audit:', error);
        }
    };

    React.useEffect(() => {
        fetchStats();
    }, [selectedUnitId]);

    if (isLoading) {
        return (
            <div className="flex h-[60vh] items-center justify-center">
                <div className="text-slate-400 font-bold animate-pulse">Cargando estadísticas...</div>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Filters Section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
                <div className="flex items-center space-x-3">
                    <div className="p-2 bg-slate-800 rounded-lg text-slate-400">
                        <Filter size={18} />
                    </div>
                    <h2 className="text-lg font-semibold text-white">Filtros de Análisis</h2>
                </div>

                <div className="flex items-center space-x-4 w-full md:w-auto">
                    <select
                        value={selectedUnitId}
                        onChange={(e) => setSelectedUnitId(e.target.value)}
                        className="flex-1 md:w-64 p-2.5 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    >
                        <option value="all">Todas las Unidades</option>
                        {units.map(u => (
                            <option key={u.id} value={u.id}>{u.nombre} ({u.especie})</option>
                        ))}
                    </select>

                    {selectedUnit && selectedUnit.especie?.toLowerCase() === 'porcina' && (
                        <button
                            onClick={fetchAudit}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black py-2.5 px-6 rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center space-x-2 border border-emerald-400/30 uppercase tracking-tighter"
                        >
                            <BarChart3 size={16} />
                            <span>Auditoría de Pirámide</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
                <StatCard
                    title="Unidades de Producción"
                    value={stats.totalUnits}
                    icon={MapPin}
                    color="bg-blue-500"
                />
                <StatCard
                    title="Animales Registrados"
                    value={stats.totalAnimals.toLocaleString()}
                    icon={PawPrint}
                    color="bg-emerald-500"
                    trend="+12%"
                />
                <StatCard
                    title="Especies Activas"
                    value={stats.totalSpecies}
                    icon={Database}
                    color="bg-purple-500"
                />
                <StatCard
                    title="Consanguinidad Promedio"
                    value={`${(stats.avgConsanguinity * 100).toFixed(3)}%`}
                    icon={Dna}
                    color="bg-orange-500"
                />
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg hover:border-slate-700 transition-all group flex flex-col justify-between">
                    <div className="flex justify-between items-start mb-2">
                        <div className="p-3 rounded-xl bg-rose-500 bg-opacity-10 text-rose-500">
                            <Activity size={24} />
                        </div>
                    </div>
                    <h3 className="text-slate-400 text-sm font-medium mb-2">Estado de Población</h3>
                    <div className="space-y-2">
                        <div className="flex justify-between items-center text-xs">
                            <span className="text-emerald-400 font-bold">ACTIVOS</span>
                            <span className="text-white font-mono">{(stats.activeAnimals || 0).toLocaleString()}</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden flex">
                            <div
                                className="h-full bg-emerald-500 transition-all duration-1000"
                                style={{ width: `${(stats.activeAnimals / (stats.totalAnimals || 1)) * 100}%` }}
                            ></div>
                            <div
                                className="h-full bg-rose-500 transition-all duration-1000"
                                style={{ width: `${(stats.discardedAnimals / (stats.totalAnimals || 1)) * 100}%` }}
                            ></div>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                            <span className="text-rose-400 font-bold">DESCARTE</span>
                            <span className="text-white font-mono">{(stats.discardedAnimals || 0).toLocaleString()}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Population Audit Panel (Conditional) */}
            {showAudit && auditData && (
                <PopulationAuditPanel data={auditData} unitName={selectedUnit?.nombre} />
            )}

            {/* Genetic Health Analytics Panel — includes provider progress chart */}
            <GeneticDistributionCharts data={distributionData} providerStats={providerStats} providerByBreed={providerByBreed} />

            {/* Main Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Unit Details or General Info */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                        <div className="p-6 border-b border-slate-800 bg-slate-800/30 flex justify-between items-center">
                            <h3 className="font-bold text-white flex items-center">
                                <Activity size={18} className="mr-2 text-emerald-400" />
                                {selectedUnit ? `Detalle de Unidad: ${selectedUnit.nombre}` : 'Resumen General del Sistema'}
                            </h3>
                            <button className="text-xs font-bold text-emerald-400 hover:underline">Ver Reporte Completo</button>
                        </div>

                        <div className="p-8">
                            {selectedUnit ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-6">
                                        <div>
                                            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Información Base</p>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-800">
                                                    <p className="text-xs text-slate-400 mb-1">Especie</p>
                                                    <p className="font-bold text-slate-200">{selectedUnit.especie}</p>
                                                </div>
                                                <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-800">
                                                    <p className="text-xs text-slate-400 mb-1">Sistema</p>
                                                    <p className="font-bold text-slate-200">{selectedUnit.sistema}</p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-emerald-500/5 border border-emerald-500/20 p-6 rounded-2xl">
                                            <h4 className="text-emerald-400 font-bold mb-4 flex items-center">
                                                <TrendingUp size={16} className="mr-2" />
                                                Potencial de Mejora
                                            </h4>
                                            <p className="text-sm text-slate-300 leading-relaxed">
                                                Los cálculos genéticos indican un potencial de crecimiento del 15% en producción optimizando los cruces actuales.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Métricas de Población</p>
                                        <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl">
                                            <span className="text-slate-300">Animales Totales</span>
                                            <span className="text-xl font-bold text-white">{selectedUnit.animales}</span>
                                        </div>
                                        <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl">
                                            <span className="text-slate-300">F. Consanguinidad</span>
                                            <span className="text-xl font-bold text-orange-400">{(selectedUnit.consanguinidad * 100).toFixed(3)}%</span>
                                        </div>
                                        <div className="pt-4">
                                            <button className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-900/20 flex items-center justify-center">
                                                Simular Apareamientos <ChevronRight size={18} className="ml-1" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="w-full overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-slate-800">
                                                <th className="pb-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Unidad</th>
                                                <th className="pb-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Especie</th>
                                                <th className="pb-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Sistema</th>
                                                <th className="pb-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Animales</th>
                                                <th className="pb-4 text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Consang.</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800/50">
                                            {units.map((u) => (
                                                <tr key={u.id} className="group hover:bg-slate-800/30 transition-colors">
                                                    <td className="py-4 font-bold text-slate-200">{u.nombre}</td>
                                                    <td className="py-4 text-slate-400 text-sm">
                                                        <span className="px-2 py-1 bg-slate-800 rounded-md border border-slate-700">{u.especie}</span>
                                                    </td>
                                                    <td className="py-4 text-slate-400 text-sm">{u.sistema}</td>
                                                    <td className="py-4">
                                                        <span className="font-bold text-white">{u.animales}</span>
                                                    </td>
                                                    <td className="py-4 text-right">
                                                        <span className={`font-medium ${u.consanguinidad > 0.03 ? 'text-orange-400' : 'text-emerald-400'}`}>
                                                            {(u.consanguinidad * 100).toFixed(3)}%
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Quick View / Notifications */}
                <div className="space-y-6">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                        <h3 className="font-bold text-white mb-6 flex items-center">
                            <Activity size={18} className="mr-2 text-blue-400" />
                            Notificaciones de Sistema
                        </h3>
                        <div className="space-y-4">
                            {[
                                { title: 'Nueva Unidad', msg: 'Lechera4 ha sido registrada.', time: 'Hace 5m', color: 'bg-blue-500' },
                                { title: 'Control Genético', msg: 'Consanguinidad alta en Sector1.', time: 'Hace 1h', color: 'bg-orange-500' },
                                { title: 'Backup Completo', msg: 'Base de datos sincronizada.', time: 'Hace 3h', color: 'bg-emerald-500' }
                            ].map((notif, i) => (
                                <div key={i} className="flex space-x-3 group cursor-pointer">
                                    <div className={`mt-1 h-2 w-2 rounded-full ${notif.color} shrink-0 shadow-[0_0_8px_rgba(0,0,0,0.5)]`}></div>
                                    <div className="flex-1">
                                        <p className="text-xs font-bold text-slate-200 group-hover:text-emerald-400 transition-colors">{notif.title}</p>
                                        <p className="text-[11px] text-slate-500 leading-tight">{notif.msg}</p>
                                        <p className="text-[10px] text-slate-600 mt-1">{notif.time}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
