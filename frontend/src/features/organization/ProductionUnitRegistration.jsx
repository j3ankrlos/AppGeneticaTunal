import React, { useState, useEffect } from 'react';
import {
    Plus,
    Edit2,
    Trash2,
    Save,
    X,
    MapPin,
    Building2,
    Layers,
    Map,
    Compass
} from 'lucide-react';

const ProductionUnitRegistration = () => {
    const [units, setUnits] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [systems, setSystems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [currentUnit, setCurrentUnit] = useState({
        nombre: '',
        sistema: '',
        empresa: '',
        area_hectareas: '',
        ubicacion_gps: ''
    });

    const UNITS_URL = 'http://localhost:8000/api/unidades-produccion/';
    const COMPANIES_URL = 'http://localhost:8000/api/empresas/';
    const SYSTEMS_URL = 'http://localhost:8000/api/sistemas-produccion/';

    const fetchData = async () => {
        try {
            const [unitsRes, companiesRes, systemsRes] = await Promise.all([
                fetch(UNITS_URL),
                fetch(COMPANIES_URL),
                fetch(SYSTEMS_URL)
            ]);
            const unitsData = await unitsRes.json();
            const companiesData = await companiesRes.json();
            const systemsData = await systemsRes.json();

            setUnits(unitsData);
            setCompanies(companiesData);
            setSystems(systemsData);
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
        const method = currentUnit.id ? 'PUT' : 'POST';
        const url = currentUnit.id ? `${UNITS_URL}${currentUnit.id}/` : UNITS_URL;

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(currentUnit)
            });

            if (response.ok) {
                fetchData();
                cancelEdit();
            }
        } catch (error) {
            console.error('Error saving unit:', error);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('¿Está seguro de eliminar esta unidad de producción?')) return;

        try {
            const response = await fetch(`${UNITS_URL}${id}/`, { method: 'DELETE' });
            if (response.ok) fetchData();
        } catch (error) {
            console.error('Error deleting unit:', error);
        }
    };

    const startEdit = (unit) => {
        setCurrentUnit({
            id: unit.id,
            nombre: unit.nombre,
            sistema: unit.sistema,
            empresa: unit.empresa,
            area_hectareas: unit.area_hectareas || '',
            ubicacion_gps: unit.ubicacion_gps || ''
        });
        setIsEditing(true);
    };

    const cancelEdit = () => {
        setCurrentUnit({ nombre: '', sistema: '', empresa: '', area_hectareas: '', ubicacion_gps: '' });
        setIsEditing(false);
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header Section */}
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-white flex items-center">
                        <Map className="mr-3 text-emerald-400" size={28} />
                        Gestión de Unidades de Producción
                    </h2>
                    <p className="text-slate-400 mt-1">Registre las locaciones físicas y vincúlelas a sus sistemas y empresas.</p>
                </div>
                {!isEditing && (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20 flex items-center"
                    >
                        <Plus size={20} className="mr-2" /> Nueva Unidad
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Form Section */}
                {isEditing && (
                    <div className="xl:col-span-1 bg-slate-900 border border-emerald-500/30 p-8 rounded-2xl shadow-2xl animate-slideIn">
                        <h3 className="text-xl font-bold text-white mb-6">
                            {currentUnit.id ? 'Editar Unidad' : 'Nueva Unidad'}
                        </h3>
                        <form onSubmit={handleSave} className="space-y-5">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <MapPin size={14} className="mr-2" /> Nombre de la Unidad
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={currentUnit.nombre}
                                    onChange={(e) => setCurrentUnit({ ...currentUnit, nombre: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Building2 size={14} className="mr-2" /> Empresa Responsable
                                    </label>
                                    <select
                                        required
                                        value={currentUnit.empresa}
                                        onChange={(e) => setCurrentUnit({ ...currentUnit, empresa: e.target.value })}
                                        className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    >
                                        <option value="">Seleccione empresa</option>
                                        {companies.map(c => (
                                            <option key={c.id} value={c.id}>{c.nombre}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Layers size={14} className="mr-2" /> Sistema Productivo
                                    </label>
                                    <select
                                        required
                                        value={currentUnit.sistema}
                                        onChange={(e) => setCurrentUnit({ ...currentUnit, sistema: e.target.value })}
                                        className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    >
                                        <option value="">Seleccione sistema</option>
                                        {systems.map(s => (
                                            <option key={s.id} value={s.id}>{s.nombre} ({s.especie_nombre})</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Compass size={14} className="mr-2" /> Área (Hectáreas)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={currentUnit.area_hectareas}
                                        onChange={(e) => setCurrentUnit({ ...currentUnit, area_hectareas: e.target.value })}
                                        className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Map size={14} className="mr-2" /> GPS (Lat, Long)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Ej: 4.6, -74.1"
                                        value={currentUnit.ubicacion_gps}
                                        onChange={(e) => setCurrentUnit({ ...currentUnit, ubicacion_gps: e.target.value })}
                                        className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    />
                                </div>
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
                            Unidades Registradas
                        </h3>
                    </div>
                    <div className="p-0 overflow-x-auto">
                        {isLoading ? (
                            <div className="p-12 text-center text-slate-500">Cargando datos...</div>
                        ) : units.length > 0 ? (
                            <table className="w-full text-left border-separate border-spacing-0">
                                <thead>
                                    <tr className="bg-slate-800/50">
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Unidad / Empresa</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Sistema</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Área</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/50">
                                    {units.map((u) => (
                                        <tr key={u.id} className="group hover:bg-slate-800/30 transition-all">
                                            <td className="p-4">
                                                <div className="font-bold text-slate-100">{u.nombre}</div>
                                                <div className="text-xs text-slate-500 flex items-center mt-1">
                                                    <Building2 size={10} className="mr-1" /> {u.empresa_nombre}
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                <span className="bg-slate-800 text-emerald-400 px-3 py-1 rounded-md border border-emerald-500/20 text-xs font-bold">
                                                    {u.sistema_nombre}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <div className="text-sm text-slate-300">{u.area_hectareas || '0'} ha</div>
                                                {u.ubicacion_gps && (
                                                    <div className="text-[10px] text-slate-500 font-mono mt-1">{u.ubicacion_gps}</div>
                                                )}
                                            </td>
                                            <td className="p-4 text-right">
                                                <div className="flex justify-end space-x-2">
                                                    <button
                                                        onClick={() => startEdit(u)}
                                                        className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-lg transition-all border border-blue-500/20"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(u.id)}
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
                                    <MapPin size={32} />
                                </div>
                                <h4 className="text-white font-bold mb-1">No hay unidades registradas</h4>
                                <p className="text-slate-500 text-sm">Configure sus locaciones físicas de producción.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProductionUnitRegistration;
