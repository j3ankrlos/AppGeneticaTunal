import React, { useState, useEffect } from 'react';
import {
    Briefcase,
    Plus,
    Edit2,
    Trash2,
    Save,
    X,
    Tag,
    Layers,
    Activity,
    ChevronRight
} from 'lucide-react';

const ProductionSystemRegistration = () => {
    const [systems, setSystems] = useState([]);
    const [species, setSpecies] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [currentSystem, setCurrentSystem] = useState({
        nombre: '',
        especie: ''
    });

    const SYSTEMS_URL = 'http://localhost:8000/api/sistemas-produccion/';
    const SPECIES_URL = 'http://localhost:8000/api/especies/';

    const fetchData = async () => {
        try {
            const [systemsRes, speciesRes] = await Promise.all([
                fetch(SYSTEMS_URL),
                fetch(SPECIES_URL)
            ]);
            const systemsData = await systemsRes.json();
            const speciesData = await speciesRes.json();
            setSystems(systemsData);
            setSpecies(speciesData);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleSave = async (e) => {
        e.preventDefault();
        const method = currentSystem.id ? 'PUT' : 'POST';
        const url = currentSystem.id ? `${SYSTEMS_URL}${currentSystem.id}/` : SYSTEMS_URL;

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(currentSystem)
            });

            if (response.ok) {
                fetchData();
                cancelEdit();
            }
        } catch (error) {
            console.error('Error saving system:', error);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('¿Está seguro de eliminar este sistema de producción?')) return;

        try {
            const response = await fetch(`${SYSTEMS_URL}${id}/`, { method: 'DELETE' });
            if (response.ok) fetchData();
        } catch (error) {
            console.error('Error deleting system:', error);
        }
    };

    const startEdit = (system) => {
        setCurrentSystem({
            id: system.id,
            nombre: system.nombre,
            especie: system.especie
        });
        setIsEditing(true);
    };

    const cancelEdit = () => {
        setCurrentSystem({ nombre: '', especie: '' });
        setIsEditing(false);
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header Section */}
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-white flex items-center">
                        <Layers className="mr-3 text-emerald-400" size={28} />
                        Gestión de Sistemas de Producción
                    </h2>
                    <p className="text-slate-400 mt-1">Defina los modelos productivos vinculados a cada especie.</p>
                </div>
                {!isEditing && (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20 flex items-center"
                    >
                        <Plus size={20} className="mr-2" /> Nuevo Sistema
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Form Section */}
                {isEditing && (
                    <div className="xl:col-span-1 bg-slate-900 border border-emerald-500/30 p-8 rounded-2xl shadow-2xl animate-slideIn">
                        <h3 className="text-xl font-bold text-white mb-6">
                            {currentSystem.id ? 'Editar Sistema' : 'Nuevo Sistema'}
                        </h3>
                        <form onSubmit={handleSave} className="space-y-5">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Activity size={14} className="mr-2" /> Nombre del Sistema
                                </label>
                                <input
                                    required
                                    type="text"
                                    placeholder="Ej: Bovina Lechera, Porcina Ceba"
                                    value={currentSystem.nombre}
                                    onChange={(e) => setCurrentSystem({ ...currentSystem, nombre: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Tag size={14} className="mr-2" /> Especie Vinculada
                                </label>
                                <select
                                    required
                                    value={currentSystem.especie}
                                    onChange={(e) => setCurrentSystem({ ...currentSystem, especie: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                >
                                    <option value="">Seleccione una especie</option>
                                    {species.map(esp => (
                                        <option key={esp.id} value={esp.id}>{esp.nombre}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex space-x-3 pt-4">
                                <button
                                    type="submit"
                                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center"
                                >
                                    <Save size={18} className="mr-2" /> Guardar
                                </button>
                                <button
                                    type="button"
                                    onClick={cancelEdit}
                                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 px-6 rounded-xl transition-all flex items-center justify-center border border-slate-700"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* List Section */}
                <div className={`${isEditing ? 'xl:col-span-2' : 'xl:col-span-3'} bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl`}>
                    <div className="p-6 border-b border-slate-800 bg-slate-800/30">
                        <h3 className="font-bold text-white flex items-center">
                            Sistemas Configurados
                        </h3>
                    </div>
                    <div className="p-0 overflow-x-auto">
                        {isLoading ? (
                            <div className="p-12 text-center text-slate-500">Cargando datos...</div>
                        ) : systems.length > 0 ? (
                            <table className="w-full text-left border-separate border-spacing-0">
                                <thead>
                                    <tr className="bg-slate-800/50">
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Sistema</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Especie</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/50">
                                    {systems.map((system) => (
                                        <tr key={system.id} className="group hover:bg-slate-800/30 transition-all">
                                            <td className="p-4">
                                                <div className="font-bold text-slate-100 flex items-center">
                                                    <div className="w-2 h-2 rounded-full bg-emerald-500 mr-2 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                                                    {system.nombre}
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                <span className="bg-slate-800 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/20 text-xs font-bold uppercase tracking-wider">
                                                    {system.especie_nombre}
                                                </span>
                                            </td>
                                            <td className="p-4 text-right">
                                                <div className="flex justify-end space-x-2">
                                                    <button
                                                        onClick={() => startEdit(system)}
                                                        className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-lg transition-all border border-blue-500/20"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(system.id)}
                                                        className="p-2 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white rounded-lg transition-all border border-rose-500/20"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <div className="p-12 text-center">
                                <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-600">
                                    <Layers size={32} />
                                </div>
                                <h4 className="text-white font-bold mb-1">No hay sistemas registrados</h4>
                                <p className="text-slate-500 text-sm">Vincule modelos productivos a sus especies.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProductionSystemRegistration;
