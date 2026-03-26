import React from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, Legend
} from 'recharts';
import { Activity, AlertTriangle, ShieldCheck } from 'lucide-react';

const GeneticDistributionCharts = ({ data }) => {
    if (!data || !data.histogram || !data.boxplot || !data.categories) {
        return (
            <div className="h-64 flex flex-col items-center justify-center bg-slate-900 border border-slate-800 rounded-2xl mt-8">
                <Activity className="text-slate-700 mb-2 animate-pulse" size={40} />
                <p className="text-slate-500 text-sm font-medium">No hay suficientes datos genéticos para el análisis visual.</p>
            </div>
        );
    }

    const { histogram, boxplot, categories } = data;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8 animate-fadeIn">
            {/* 1. Histogram - Distribution (Logarithmic approach for clear visibility of small values) */}
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-3xl rounded-full translate-x-10 -translate-y-10 group-hover:bg-emerald-500/10 transition-all duration-700"></div>

                <h3 className="text-white font-bold mb-6 flex items-center text-sm uppercase tracking-wider">
                    <Activity size={16} className="mr-2 text-emerald-400" />
                    Distribución de Consanguinidad
                </h3>

                <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <BarChart data={histogram}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                            <XAxis
                                dataKey="range"
                                stroke="#64748b"
                                fontSize={10}
                                tickLine={false}
                                axisLine={false}
                                dy={10}
                            />
                            <YAxis
                                stroke="#64748b"
                                fontSize={10}
                                tickLine={false}
                                axisLine={false}
                            // We don't use strict log scale in Recharts bar due to 0-value issues, 
                            // but the bins already perform a logical grouping that highlights variants.
                            />
                            <Tooltip
                                cursor={{ fill: '#1e293b' }}
                                contentStyle={{
                                    backgroundColor: '#0f172a',
                                    border: '1px solid #334155',
                                    borderRadius: '12px',
                                    fontSize: '12px'
                                }}
                                itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
                            />
                            <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-800">
                    <p className="text-[10px] text-slate-400 leading-relaxed italic">
                        <span className="text-emerald-400 font-bold">Interpretación:</span> Este gráfico muestra la "fotografía" de parentesco de la población. Las barras a la izquierda (0-1%) indican una base genética fresca. El desplazamiento hacia la derecha mide cuánto se está cerrando la genealogía; un aumento en las barras centrales sugiere que los animales están cada vez más emparentados entre sí.
                    </p>
                </div>
            </div>

            {/* 2. Category Pie Chart - Health Status (Semaphore) */}
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 blur-3xl rounded-full translate-x-10 -translate-y-10 group-hover:bg-orange-500/10 transition-all duration-700"></div>

                <h3 className="text-white font-bold mb-6 flex items-center text-sm uppercase tracking-wider">
                    <ShieldCheck size={16} className="mr-2 text-orange-400" />
                    Estado Sanitario Genético
                </h3>

                <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <PieChart>
                            <Pie
                                data={categories}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={85}
                                paddingAngle={5}
                                dataKey="value"
                                stroke="none"
                            >
                                {categories.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#0f172a',
                                    border: '1px solid #334155',
                                    borderRadius: '12px',
                                    fontSize: '12px'
                                }}
                            />
                            <Legend
                                verticalAlign="bottom"
                                align="center"
                                iconType="circle"
                                wrapperStyle={{ fontSize: '10px', paddingTop: '20px', textTransform: 'uppercase', fontWeight: 'bold' }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-800">
                    <p className="text-[10px] text-slate-400 leading-relaxed italic">
                        <span className="text-orange-400 font-bold">Diagnóstico:</span> Clasifica el hato por nivel de riesgo. Los segmentos <span className="text-rose-400 font-medium">Naranjas y Rojos</span> representan animales donde la consanguinidad puede reducir la fertilidad, el vigor y la tasa de crecimiento (Depresión por Endogamia). El objetivo es mantener el segmento verde como el predominante.
                    </p>
                </div>
            </div>

            {/* 3. Boxplot - Comparative by Breed (Custom Visualizer) */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl">
                <div className="flex justify-between items-center mb-10">
                    <h3 className="text-white font-bold flex items-center text-sm uppercase tracking-wider">
                        <AlertTriangle size={16} className="mr-2 text-rose-500" />
                        Dispersión y Variabilidad por Raza
                    </h3>
                    <div className="flex items-center space-x-4">
                        <div className="flex items-center text-[10px] text-slate-500">
                            <div className="w-3 h-3 bg-emerald-500/20 border border-emerald-500/50 rounded-sm mr-2"></div> Rango Q1-Q3
                        </div>
                        <div className="flex items-center text-[10px] text-slate-500">
                            <div className="w-0.5 h-3 bg-rose-500 rounded-full mr-2"></div> Alerta Incesto (25%+)
                        </div>
                    </div>
                </div>

                <div className="mb-10 p-4 bg-slate-950/50 border border-slate-800 rounded-xl">
                    <p className="text-xs text-slate-400 leading-relaxed">
                        <span className="text-white font-bold block mb-1">Análisis de Variabilidad Genética</span>
                        El "cuadro" central (Q1-Q3) contiene al 50% de tu población. Una caja más ancha indica una raza con mayor diversidad de cruces. La línea central (Mediana) indica el nivel de consanguinidad típico. Los puntos <span className="text-rose-500 font-bold italic underline decoration-rose-500/30">rojos pulsantes</span> son individuos específicos con niveles de incesto (25%+) que deben evitarse como reproductores para no perpetuar defectos genéticos.
                    </p>
                </div>

                <div className="space-y-12">
                    {boxplot.map((item, idx) => {
                        // We use a simplified scale for the boxplot visualization
                        // 0% to 30% display range
                        const scalePos = (val) => Math.min(100, (val / 30) * 100);

                        return (
                            <div key={idx} className="space-y-4">
                                <div className="flex justify-between items-end px-2">
                                    <div className="space-y-1">
                                        <p className="text-xs font-black text-white uppercase tracking-[0.2em]">{item.breed}</p>
                                        <p className="text-[10px] text-slate-500 font-medium italic">Distribución Estadística</p>
                                    </div>
                                    <div className="bg-slate-800 rounded-lg px-3 py-1.5 border border-slate-700 flex space-x-4">
                                        <div>
                                            <p className="text-[8px] text-slate-500 uppercase font-black">Mediana</p>
                                            <p className="text-xs font-mono font-bold text-emerald-400">{item.median.toFixed(3)}%</p>
                                        </div>
                                        {item.outliers.length > 0 && (
                                            <div className="border-l border-slate-700 pl-4">
                                                <p className="text-[8px] text-rose-500 uppercase font-black">Alertas</p>
                                                <p className="text-xs font-mono font-bold text-rose-400">{item.outliers.length}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="relative h-14 bg-slate-950/40 rounded-2xl flex items-center px-6 border border-slate-800/50">
                                    {/* 0% marker */}
                                    <div className="absolute left-[5%] top-1/2 -translate-y-1/2 h-8 w-[1px] bg-slate-800 opacity-50"></div>

                                    {/* Gray background line for range min-max */}
                                    <div className="absolute left-[5%] right-[5%] h-1 bg-slate-800 rounded-full"></div>
                                    <div
                                        className="absolute h-1 bg-emerald-500/20 rounded-full transition-all duration-1000"
                                        style={{ left: `${5 + scalePos(item.min) * 0.9}%`, width: `${(scalePos(item.max) - scalePos(item.min)) * 0.9}%` }}
                                    ></div>

                                    {/* The Box (Q1 to Q3) */}
                                    <div
                                        className="absolute h-8 bg-emerald-500/20 border border-emerald-500/40 rounded-lg z-10 transition-all duration-1000 group/box cursor-help"
                                        style={{
                                            left: `${5 + scalePos(item.q1) * 0.9}%`,
                                            width: `${Math.max(1.5, (scalePos(item.q3) - scalePos(item.q1)) * 0.9)}%`
                                        }}
                                    >
                                        <div className="hidden group-hover/box:block absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-800 text-[9px] text-white p-2 rounded whitespace-nowrap z-50 border border-slate-700 shadow-2xl">
                                            Q1: {item.q1.toFixed(2)}% | Q3: {item.q3.toFixed(2)}%
                                        </div>
                                    </div>

                                    {/* Median Line */}
                                    <div
                                        className="absolute h-10 w-1.5 bg-emerald-400 z-20 rounded-full shadow-[0_0_15px_rgba(52,211,153,0.6)] transition-all duration-1000"
                                        style={{ left: `${5 + scalePos(item.median) * 0.9}%`, transform: 'translateX(-50%)' }}
                                    ></div>

                                    {/* Incest Outliers (Highlighting specifically 25%+) */}
                                    {item.outliers.filter(o => o >= 25).map((o, i) => (
                                        <div
                                            key={i}
                                            className="absolute w-3 h-3 bg-rose-500 rounded-full z-30 animate-pulse ring-4 ring-rose-500/20 border-2 border-white/40 transition-all"
                                            style={{ left: `${5 + scalePos(o) * 0.9}%`, transform: 'translateX(-50%)' }}
                                            title={`Nivel Crítico: ${o.toFixed(3)}%`}
                                        ></div>
                                    ))}

                                    {/* Scale Ticks */}
                                    <div className="absolute w-full bottom-[-24px] left-0 flex justify-between px-6 text-[8px] text-slate-600 font-bold uppercase tracking-widest pointer-events-none">
                                        <span style={{ marginLeft: '4%' }}>0%</span>
                                        <span style={{ marginLeft: '17%' }}>12.5%</span>
                                        <span style={{ marginRight: '4%' }}>25% +</span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default GeneticDistributionCharts;
