import React, { useState } from 'react';

/**
 * ConfigWizard Component
 * Implements a hierarchical setup flow for the ERP Agropecuario.
 * Sequence: Empresa -> Especies -> Sistemas -> Unidades
 */
const ConfigWizard = () => {
    const [activeStep, setActiveStep] = useState(1);
    const [formData, setFormData] = useState({
        empresa: { nombre: '', nit: '' },
        especies: [],
        sistemas: [],
        unidades: []
    });

    const steps = [
        { id: 1, title: 'Empresa Principal', description: 'Datos legales de la organización' },
        { id: 2, title: 'Catálogo de Especies', description: 'Seleccione las especies que maneja' },
        { id: 3, title: 'Sistemas de Producción', description: 'Defina los modelos productivos' },
        { id: 4, title: 'Unidades de Producción', description: 'Registro de sedes y fincas físicas' }
    ];

    const handleNext = () => setActiveStep(prev => Math.min(prev + 1, 4));
    const handleBack = () => setActiveStep(prev => Math.max(prev - 1, 1));

    return (
        <div className="w-full p-6 bg-slate-900 text-slate-100 rounded-xl shadow-2xl border border-slate-800">
            <h1 className="text-3xl font-bold mb-8 text-emerald-400">Configuración Organizacional</h1>

            <div className="space-y-4">
                {steps.map((step) => (
                    <div
                        key={step.id}
                        className={`border rounded-lg overflow-hidden transition-all duration-300 ${activeStep === step.id ? 'border-emerald-500 shadow-lg' : 'border-slate-700 opacity-60'
                            }`}
                    >
                        <button
                            onClick={() => setActiveStep(step.id)}
                            className="w-full flex justify-between items-center p-4 bg-slate-800 hover:bg-slate-700 text-left"
                        >
                            <div>
                                <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">Paso {step.id}</span>
                                <h2 className="text-xl font-semibold">{step.title}</h2>
                                <p className="text-sm text-slate-400">{step.description}</p>
                            </div>
                            <div className={`p-2 rounded-full flex items-center justify-center h-8 w-8 ${activeStep === step.id ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-400'}`}>
                                {activeStep > step.id ? '✓' : step.id}
                            </div>
                        </button>

                        {activeStep === step.id && (
                            <div className="p-6 bg-slate-900 animate-fadeIn">
                                {step.id === 1 && (
                                    <div className="space-y-4">
                                        <input type="text" placeholder="Nombre de la Empresa" className="w-full p-3 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
                                        <input type="text" placeholder="NIT / RUC" className="w-full p-3 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
                                    </div>
                                )}

                                {step.id === 2 && (
                                    <div className="grid grid-cols-2 gap-4">
                                        {['Bovina', 'Porcina', 'Caprina', 'Ovina', 'Aviar'].map(esp => (
                                            <label key={esp} className="flex items-center space-x-3 p-3 bg-slate-800 rounded-lg border border-slate-700 cursor-pointer hover:border-emerald-500">
                                                <input type="checkbox" className="w-5 h-5 accent-emerald-500" />
                                                <span>{esp}</span>
                                            </label>
                                        ))}
                                    </div>
                                )}

                                {step.id === 3 && (
                                    <div className="p-4 bg-slate-800 rounded-lg border border-dashed border-slate-600 text-center text-slate-400">
                                        Seleccione especies en el paso anterior para ver sistemas vinculados.
                                    </div>
                                )}

                                <div className="mt-8 flex justify-between">
                                    <button
                                        onClick={handleBack}
                                        disabled={activeStep === 1}
                                        className="px-6 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 rounded-lg font-medium transition-colors"
                                    >
                                        Anterior
                                    </button>
                                    <button
                                        onClick={handleNext}
                                        className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-medium transition-colors"
                                    >
                                        {activeStep === 4 ? 'Finalizar' : 'Continuar'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default ConfigWizard;
