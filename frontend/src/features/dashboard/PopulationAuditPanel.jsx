import React from 'react';
import { AlertCircle, TrendingDown, CheckCircle2, ShieldAlert, Users } from 'lucide-react';

const PopulationAuditPanel = ({ data, unitName }) => {
    if (!data) return null;

    const { ideal, real, total_females, ideal_benchmark, alerts } = data;

    const PyramidRow = ({ label, idealPercent, realPercent, idealCount, realCount, isDeficit }) => {
        // We scale visual bars based on the 5500 Benchmark to show proportional volume
        // Since the Base is 88%, we use a scaling factor that makes 88% = ~90% of container width
        const scaleFactor = 90 / 88;

        // We calculate width relative to the fixed 5500 target for Ideal,
        // and relative to the SAME scale for Real to show volume difference.
        const idealWidth = Math.min(100, (idealCount / ideal_benchmark) * 100 * scaleFactor);
        const realWidth = Math.min(100, (realCount / ideal_benchmark) * 100 * scaleFactor);

        return (
            <div className="group py-4 border-b border-slate-800/50 last:border-0 hover:bg-slate-800/20 transition-all px-4 rounded-xl">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{label}</span>
                    {isDeficit ? (
                        <div className="flex items-center text-[10px] text-rose-500 font-bold bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20 animate-pulse">
                            <TrendingDown size={10} className="mr-1" /> DÉFICIT RESPECTO AL IDEAL
                        </div>
                    ) : (
                        <div className="flex items-center text-[10px] text-emerald-500 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                            <CheckCircle2 size={10} className="mr-1" /> CUMPLE REQUERIMIENTO
                        </div>
                    )}
                </div>

                <div className="flex items-center space-x-8">
                    {/* Ideal Side */}
                    <div className="flex-1 flex justify-end items-center space-x-4">
                        <div className="text-right">
                            <p className="text-sm font-bold text-white">{idealCount.toLocaleString()}</p>
                            <p className="text-[9px] text-slate-500">{idealPercent}% (Meta)</p>
                        </div>
                        <div className="h-4 bg-emerald-500/20 rounded-l-full overflow-hidden w-full max-w-[150px] flex justify-end">
                            <div
                                className="h-full bg-emerald-500 transition-all duration-1000"
                                style={{ width: `${idealWidth}%` }}
                            ></div>
                        </div>
                    </div>

                    {/* Central Axis */}
                    <div className="h-8 w-[1px] bg-slate-700"></div>

                    {/* Real Side */}
                    <div className="flex-1 flex justify-start items-center space-x-4">
                        <div className="h-4 bg-slate-800 rounded-r-full overflow-hidden w-full max-w-[150px]">
                            <div
                                className={`h-full transition-all duration-1000 ${isDeficit ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]' : 'bg-emerald-400'}`}
                                style={{ width: `${realWidth}%` }}
                            ></div>
                        </div>
                        <div>
                            <p className={`text-sm font-bold ${isDeficit ? 'text-rose-400' : 'text-white'}`}>{realCount.toLocaleString()}</p>
                            <p className="text-[9px] text-slate-500">{realPercent}% (Actual)</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl animate-fadeIn mt-8">
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-6 border-b border-slate-800 flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-black text-white uppercase tracking-tighter flex items-center">
                        <Users className="mr-2 text-emerald-500" size={24} />
                        Auditoría de Estructura Poblacional
                    </h2>
                    <div className="flex space-x-4 mt-1">
                        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Censo Real: <span className="text-white">{total_females.toLocaleString()}</span></p>
                        <div className="w-[1px] h-3 bg-slate-700"></div>
                        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Benchmark Ideal: <span className="text-emerald-400">{ideal_benchmark.toLocaleString()} Madres</span></p>
                    </div>
                </div>
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl px-4 py-2 flex items-center">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2 animate-pulse"></div>
                    <span className="text-[10px] font-black text-emerald-500 uppercase">Análisis Genético Activo</span>
                </div>
            </div>

            <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* 1. Pyramid Comparison */}
                <div className="lg:col-span-2 bg-slate-950/50 rounded-2xl border border-slate-800/50 p-6">
                    <div className="flex justify-between items-center mb-8 px-4">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Modelo Teórico (Ideal)</span>
                        <div className="h-px bg-slate-800 flex-1 mx-8 text-center text-[10px] text-slate-600 font-bold">COMPARATIVA ESPEJO</div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Distribución Actual (Real)</span>
                    </div>

                    <div className="space-y-4">
                        <PyramidRow
                            label="Cúspide: Bisabuelas (GGP)"
                            idealPercent={ideal.ggp.percent}
                            realPercent={real.ggp.percent}
                            idealCount={ideal.ggp.count}
                            realCount={real.ggp.count}
                            isDeficit={alerts.ggp_deficit}
                        />
                        <PyramidRow
                            label="Estrato Medio: Abuelas (GP)"
                            idealPercent={ideal.gp.percent}
                            realPercent={real.gp.percent}
                            idealCount={ideal.gp.count}
                            realCount={real.gp.count}
                            isDeficit={alerts.gp_deficit}
                        />
                        <PyramidRow
                            label="Base: Hembras F1 (Comercial)"
                            idealPercent={ideal.f1.percent}
                            realPercent={real.f1.percent}
                            idealCount={ideal.f1.count}
                            realCount={real.f1.count}
                            isDeficit={false} // Base is usually the result of the top balance
                        />
                    </div>
                </div>

                {/* 2. Critical Analysis & Alerts */}
                <div className="space-y-6">
                    <div className="bg-rose-500/5 border border-rose-500/20 rounded-2xl p-6 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-all">
                            <ShieldAlert size={60} className="text-rose-500" />
                        </div>
                        <h3 className="text-rose-500 font-black text-xs uppercase tracking-widest mb-4 flex items-center">
                            <AlertCircle size={16} className="mr-2" /> Riesgo de Consanguinidad
                        </h3>
                        <p className="text-3xl font-black text-white mb-2">{alerts.inbreeding_risk_count}</p>
                        <p className="text-xs text-slate-400 leading-relaxed font-medium">
                            Animales puros con <span className="text-rose-400 font-bold">F ≥ 25%</span> detectados. Esto pone en riesgo la integridad genética de la cúspide (GGP) y degrada el vigor híbrido de toda la pirámide descendente.
                        </p>
                    </div>

                    <div className="bg-slate-800/30 border border-slate-700/50 rounded-2xl p-6">
                        <h3 className="text-white font-black text-xs uppercase tracking-widest mb-4">Recomendaciones Técnicas</h3>
                        <div className="space-y-4">
                            <div className="flex items-start space-x-3">
                                <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-500 mt-0.5">
                                    <TrendingDown size={14} />
                                </div>
                                <p className="text-[11px] text-slate-400 leading-normal">
                                    Si hay déficit de abuelas (GP), se genera un cuello de botella que obliga a la compra externa de reposiciones F1.
                                </p>
                            </div>
                            <div className="flex items-start space-x-3">
                                <div className="p-1.5 bg-orange-500/10 rounded-lg text-orange-500 mt-0.5">
                                    <ShieldAlert size={14} />
                                </div>
                                <p className="text-[11px] text-slate-400 leading-normal">
                                    Asegurar que el 12% superior de la pirámide sea Yorkshire puro para garantizar la habilidad materna en la base.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PopulationAuditPanel;
