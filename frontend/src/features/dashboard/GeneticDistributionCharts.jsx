import React from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, Legend
} from 'recharts';
import { Activity, ShieldCheck } from 'lucide-react';

const GeneticDistributionCharts = ({ data, providerStats, providerByBreed }) => {
    const hasGeneticData = data && data.histogram && data.boxplot && data.categories;
    const { histogram, categories } = hasGeneticData ? data : { histogram: [], categories: [] };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8 animate-fadeIn">
            {/* 1. Histogram - Distribution */}
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-3xl rounded-full translate-x-10 -translate-y-10 group-hover:bg-emerald-500/10 transition-all duration-700"></div>

                <h3 className="text-white font-bold mb-6 flex items-center text-sm uppercase tracking-wider">
                    <Activity size={16} className="mr-2 text-emerald-400" />
                    Distribución de Consanguinidad
                </h3>

                {hasGeneticData ? (
                    <>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                                <BarChart data={histogram}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                                    <XAxis dataKey="range" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} dy={10} />
                                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                                    <Tooltip
                                        cursor={{ fill: '#1e293b' }}
                                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', fontSize: '12px' }}
                                        itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
                                    />
                                    <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="mt-4 pt-4 border-t border-slate-800">
                            <p className="text-[10px] text-slate-400 leading-relaxed italic">
                                <span className="text-emerald-400 font-bold">Interpretación:</span> Este gráfico muestra la "fotografía" de parentesco de la población. Las barras a la izquierda (0-1%) indican una base genética fresca.
                            </p>
                        </div>
                    </>
                ) : (
                    <div className="h-64 flex items-center justify-center">
                        <p className="text-slate-600 text-sm italic text-center">Sin datos de consanguinidad disponibles.</p>
                    </div>
                )}
            </div>

            {/* 2. Category Pie Chart - Health Status */}
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 blur-3xl rounded-full translate-x-10 -translate-y-10 group-hover:bg-orange-500/10 transition-all duration-700"></div>

                <h3 className="text-white font-bold mb-6 flex items-center text-sm uppercase tracking-wider">
                    <ShieldCheck size={16} className="mr-2 text-orange-400" />
                    Estado Sanitario Genético
                </h3>

                {hasGeneticData ? (
                    <>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                                <PieChart>
                                    <Pie data={categories} cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={5} dataKey="value" stroke="none">
                                        {categories.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', fontSize: '12px' }} />
                                    <Legend verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '20px', textTransform: 'uppercase', fontWeight: 'bold' }} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="mt-4 pt-4 border-t border-slate-800">
                            <p className="text-[10px] text-slate-400 leading-relaxed italic">
                                <span className="text-orange-400 font-bold">Diagnóstico:</span> Clasifica el hato por nivel de riesgo. El objetivo es mantener el segmento verde como el predominante.
                            </p>
                        </div>
                    </>
                ) : (
                    <div className="h-64 flex items-center justify-center">
                        <p className="text-slate-600 text-sm italic text-center">Sin datos de clasificación disponibles.</p>
                    </div>
                )}
            </div>

            {/* 3. Provider Progress Chart (Global) */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-orange-500/5 blur-3xl rounded-full translate-x-12 -translate-y-12 pointer-events-none"></div>
                <div className="flex items-start justify-between mb-6">
                    <div>
                        <h3 className="text-white font-bold flex items-center text-sm uppercase tracking-wider">
                            <Activity size={16} className="mr-2 text-orange-400" />
                            Transición Genética hacia DanBred (Global)
                        </h3>
                        {providerStats && providerStats.length > 0 && providerStats[0].animals_scope && (
                            <p className="text-[10px] text-slate-500 mt-1 ml-6">
                                Basado en <span className="text-orange-400 font-bold">{providerStats[0].animals_scope.toLocaleString()}</span> animales de razas Yorkshire · Duroc · Landrace · F1-T
                            </p>
                        )}
                    </div>
                </div>

                {providerStats && providerStats.length > 0 ? (
                    <>
                        {/* Summary Cards */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
                            {providerStats.map((entry) => (
                                <div
                                    key={entry.name}
                                    className={`p-4 rounded-xl border ${
                                        entry.name.toLowerCase().includes('danbred')
                                            ? 'bg-orange-500/10 border-orange-500/30'
                                            : 'bg-slate-800/50 border-slate-700'
                                    }`}
                                >
                                    <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${
                                        entry.name.toLowerCase().includes('danbred') ? 'text-orange-400' : 'text-slate-400'
                                    }`}>{entry.name}</p>
                                    <p className="text-3xl font-black text-white">
                                        {entry.percentage.toFixed(1)}
                                        <span className="text-base font-normal text-slate-400 ml-1">%</span>
                                    </p>
                                    <div className="mt-2 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full rounded-full transition-all duration-1000 ${
                                                entry.name.toLowerCase().includes('danbred') ? 'bg-orange-400' : 'bg-slate-500'
                                            }`}
                                            style={{ width: `${entry.percentage}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Bar Chart */}
                        <div className="h-48">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={providerStats} layout="vertical" margin={{ left: 10, right: 50, top: 4, bottom: 4 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                                    <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} stroke="#475569" fontSize={10} />
                                    <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} width={90} tickLine={false} axisLine={false} />
                                    <Tooltip
                                        cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', fontSize: '12px' }}
                                        formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Del hato']}
                                    />
                                    <Bar
                                        dataKey="percentage"
                                        radius={[0, 8, 8, 0]}
                                        label={{ position: 'right', formatter: (v) => `${Number(v).toFixed(1)}%`, fill: '#94a3b8', fontSize: 11 }}
                                    >
                                        {providerStats.map((entry, i) => (
                                            <Cell
                                                key={`cell-${i}`}
                                                fill={entry.name.toLowerCase().includes('danbred') ? '#f97316' : '#334155'}
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        <p className="mt-4 text-[10px] text-slate-500 italic border-t border-slate-800 pt-3">
                            <span className="text-orange-400 font-bold">Objetivo DanBred:</span> La barra naranja representa el avance de genética DanBred en todo el hato.
                        </p>
                    </>
                ) : (
                    <div className="h-48 flex items-center justify-center">
                        <p className="text-slate-600 text-sm italic text-center">
                            Sin datos de proveedor.
                        </p>
                    </div>
                )}
            </div>

            {/* 4. Provider Progress By Breed */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-3xl rounded-full translate-x-10 -translate-y-10 group-hover:bg-emerald-500/10 transition-all duration-700"></div>
                <h3 className="text-white font-bold mb-6 flex items-center text-sm uppercase tracking-wider">
                    <Activity size={16} className="mr-2 text-emerald-400" />
                    Transición Genética hacia DanBred (Por Raza)
                </h3>
                
                {providerByBreed && Object.keys(providerByBreed).length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {Object.entries(providerByBreed).map(([breed, stats]) => (
                            <div key={breed} className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/50">
                                <h4 className="text-emerald-400 font-bold text-sm tracking-wider uppercase mb-1">{breed}</h4>
                                <p className="text-[10px] text-slate-500 mb-4">{stats[0]?.count || 0} animales en total</p>
                                
                                <div className="space-y-3">
                                    {stats.map((entry) => {
                                        const isDanbred = entry.name.toLowerCase().includes('danbred');
                                        return (
                                            <div key={entry.name}>
                                                <div className="flex justify-between text-[11px] mb-1">
                                                    <span className={`font-bold ${isDanbred ? 'text-orange-400' : 'text-slate-300'}`}>{entry.name}</span>
                                                    <span className="text-white font-mono">{entry.percentage.toFixed(1)}%</span>
                                                </div>
                                                <div className="w-full bg-slate-800 rounded-full h-1.5">
                                                    <div className={`h-1.5 rounded-full ${isDanbred ? 'bg-orange-400' : 'bg-slate-500'}`} style={{ width: `${entry.percentage}%` }}></div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="h-24 flex items-center justify-center">
                        <p className="text-slate-600 text-sm italic text-center">
                            Sin desglose de proveedor por raza.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default GeneticDistributionCharts;
