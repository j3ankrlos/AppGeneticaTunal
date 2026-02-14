import React, { useState, useEffect } from 'react';
import {
    Tractor,
    Plus,
    Edit2,
    Trash2,
    Save,
    X,
    MapPin,
    Info,
    Activity,
    Calendar,
    Dna,
    Users
} from 'lucide-react';

const AnimalManagement = () => {
    const [animals, setAnimals] = useState([]);
    const [units, setUnits] = useState([]);
    const [breeds, setBreeds] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);

    const [currentAnimal, setCurrentAnimal] = useState({
        id_animal: '',
        raza: '',
        sexo: 'M',
        fecha_nacimiento: '',
        padre: '',
        madre: '',
        unidad_produccion: '',
        piara: '',
        ubicacion: '',
        estatus: 'Activo',
        consanguinidad: 0.0
    });

    const BASE_URL = 'http://localhost:8000/api';

    const fetchData = async () => {
        try {
            const [animalsRes, unitsRes, breedsRes] = await Promise.all([
                fetch(`${BASE_URL}/animales/`),
                fetch(`${BASE_URL}/unidades-produccion/`),
                fetch(`${BASE_URL}/razas/`)
            ]);

            const animalsData = await animalsRes.json();
            const unitsData = await unitsRes.json();
            const breedsData = await breedsRes.json();

            setAnimals(animalsData);
            setUnits(unitsData);
            setBreeds(breedsData);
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
        const method = currentAnimal.id ? 'PUT' : 'POST';
        const url = currentAnimal.id ? `${BASE_URL}/animales/${currentAnimal.id}/` : `${BASE_URL}/animales/`;

        // Clean up empty strings for nullable fields
        const payload = { ...currentAnimal };
        if (!payload.padre) payload.padre = null;
        if (!payload.madre) payload.madre = null;

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                fetchData();
                cancelEdit();
            } else {
                console.error('Error saving animal');
            }
        } catch (error) {
            console.error('Error saving animal:', error);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('¿Está seguro de eliminar este animal?')) return;

        try {
            const response = await fetch(`${BASE_URL}/animales/${id}/`, { method: 'DELETE' });
            if (response.ok) fetchData();
        } catch (error) {
            console.error('Error deleting animal:', error);
        }
    };

    const startEdit = (animal) => {
        setCurrentAnimal({
            id: animal.id,
            id_animal: animal.id_animal,
            raza: animal.raza,
            sexo: animal.sexo,
            fecha_nacimiento: animal.fecha_nacimiento,
            padre: animal.padre,
            madre: animal.madre,
            unidad_produccion: animal.unidad_produccion,
            piara: animal.piara || '',
            ubicacion: animal.ubicacion || '',
            estatus: animal.estatus,
            consanguinidad: animal.consanguinidad
        });
        setIsEditing(true);
    };

    const cancelEdit = () => {
        setCurrentAnimal({
            id_animal: '',
            raza: '',
            sexo: 'M',
            fecha_nacimiento: '',
            padre: '',
            madre: '',
            unidad_produccion: '',
            piara: '',
            ubicacion: '',
            estatus: 'Activo',
            consanguinidad: 0.0
        });
        setIsEditing(false);
    };

    // Filter potential parents
    const potentialFathers = animals.filter(a => a.sexo === 'M' && a.id !== currentAnimal.id);
    const potentialMothers = animals.filter(a => a.sexo === 'H' && a.id !== currentAnimal.id);

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header Section */}
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-white flex items-center">
                        <Tractor className="mr-3 text-emerald-400" size={28} />
                        Gestión de Animales
                    </h2>
                    <p className="text-slate-400 mt-1">Administre el inventario biológico y sus ubicaciones.</p>
                </div>
                {!isEditing && (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20 flex items-center"
                    >
                        <Plus size={20} className="mr-2" /> Registrar Animal
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
                {/* Form Section */}
                {isEditing && (
                    <div className="xl:col-span-1 bg-slate-900 border border-emerald-500/30 p-6 rounded-2xl shadow-2xl animate-slideIn">
                        <h3 className="text-xl font-bold text-white mb-6">
                            {currentAnimal.id ? 'Editar Animal' : 'Nuevo Animal'}
                        </h3>
                        <form onSubmit={handleSave} className="space-y-4">

                            {/* Basic Info */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Info size={14} className="mr-2" /> Id Animal
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={currentAnimal.id_animal}
                                    onChange={(e) => setCurrentAnimal({ ...currentAnimal, id_animal: e.target.value })}
                                    className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    placeholder="Ej: BOV-2024-001"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Dna size={14} className="mr-2" /> Raza
                                </label>
                                <select
                                    required
                                    value={currentAnimal.raza}
                                    onChange={(e) => setCurrentAnimal({ ...currentAnimal, raza: e.target.value })}
                                    className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                >
                                    <option value="">Seleccione Raza</option>
                                    {breeds.map(breed => (
                                        <option key={breed.id} value={breed.id}>{breed.nombre} ({breed.especie_nombre})</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Activity size={14} className="mr-2" /> Sexo
                                    </label>
                                    <select
                                        value={currentAnimal.sexo}
                                        onChange={(e) => setCurrentAnimal({ ...currentAnimal, sexo: e.target.value })}
                                        className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    >
                                        <option value="M">Macho</option>
                                        <option value="H">Hembra</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Activity size={14} className="mr-2" /> Estatus
                                    </label>
                                    <select
                                        value={currentAnimal.estatus}
                                        onChange={(e) => setCurrentAnimal({ ...currentAnimal, estatus: e.target.value })}
                                        className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    >
                                        <option value="Activo">Activo</option>
                                        <option value="Inactivo">Inactivo</option>
                                        <option value="Vendido">Vendido</option>
                                        <option value="Muerto">Muerto</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Calendar size={14} className="mr-2" /> Fecha Nacimiento
                                </label>
                                <input
                                    type="date"
                                    value={currentAnimal.fecha_nacimiento}
                                    onChange={(e) => setCurrentAnimal({ ...currentAnimal, fecha_nacimiento: e.target.value })}
                                    className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                />
                            </div>

                            {/* Parents */}
                            <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-3">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Users size={14} className="mr-2" /> Padre
                                    </label>
                                    <select
                                        value={currentAnimal.padre || ''}
                                        onChange={(e) => setCurrentAnimal({ ...currentAnimal, padre: e.target.value || null })}
                                        className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    >
                                        <option value="">Desconocido</option>
                                        {potentialFathers.map(p => (
                                            <option key={p.id} value={p.id}>{p.id_animal}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Users size={14} className="mr-2" /> Madre
                                    </label>
                                    <select
                                        value={currentAnimal.madre || ''}
                                        onChange={(e) => setCurrentAnimal({ ...currentAnimal, madre: e.target.value || null })}
                                        className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    >
                                        <option value="">Desconocida</option>
                                        {potentialMothers.map(m => (
                                            <option key={m.id} value={m.id}>{m.id_animal}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Location */}
                            <div className="space-y-2 border-t border-slate-800 pt-3">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <MapPin size={14} className="mr-2" /> Unidad Producción
                                </label>
                                <select
                                    required
                                    value={currentAnimal.unidad_produccion}
                                    onChange={(e) => setCurrentAnimal({ ...currentAnimal, unidad_produccion: e.target.value })}
                                    className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                >
                                    <option value="">Seleccione Unidad</option>
                                    {units.map(unit => (
                                        <option key={unit.id} value={unit.id}>{unit.nombre}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase">Piara</label>
                                    <input
                                        type="text"
                                        value={currentAnimal.piara}
                                        onChange={(e) => setCurrentAnimal({ ...currentAnimal, piara: e.target.value })}
                                        className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase">Ubicación</label>
                                    <input
                                        type="text"
                                        value={currentAnimal.ubicacion}
                                        onChange={(e) => setCurrentAnimal({ ...currentAnimal, ubicacion: e.target.value })}
                                        className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                        placeholder="Corral/Lote"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Activity size={14} className="mr-2" /> Consanguinidad (0.0 - 1.0)
                                </label>
                                <input
                                    type="number"
                                    step="0.0001"
                                    min="0"
                                    max="1"
                                    value={currentAnimal.consanguinidad}
                                    onChange={(e) => setCurrentAnimal({ ...currentAnimal, consanguinidad: parseFloat(e.target.value) || 0 })}
                                    className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                />
                            </div>

                            <div className="flex space-x-3 pt-6">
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
                <div className={`${isEditing ? 'xl:col-span-3' : 'xl:col-span-4'} bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl`}>
                    <div className="p-6 border-b border-slate-800 bg-slate-800/30">
                        <h3 className="font-bold text-white flex items-center">
                            Inventario Biológico
                        </h3>
                    </div>
                    <div className="p-0 overflow-x-auto">
                        {isLoading ? (
                            <div className="p-12 text-center text-slate-500">Cargando inventario...</div>
                        ) : animals.length > 0 ? (
                            <table className="w-full text-left border-separate border-spacing-0">
                                <thead>
                                    <tr className="bg-slate-800/50">
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">IdAnimal</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Raza</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Sexo</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">F. Nacim.</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">IdPadre</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">RazaPadre</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">IdMadre</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">RazaMadre</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Especie</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Unidad</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Piara</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Ubicación</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Consang.</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Estatus</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/50">
                                    {animals.map((animal) => (
                                        <tr key={animal.id} className="group hover:bg-slate-800/30 transition-all">
                                            <td className="p-4 font-bold text-slate-100">{animal.id_animal}</td>
                                            <td className="p-4 text-sm text-slate-300">{animal.raza_nombre}</td>
                                            <td className="p-4">
                                                <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${animal.sexo === 'M'
                                                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                                    : 'bg-pink-500/10 text-pink-400 border border-pink-500/20'
                                                    }`}>
                                                    {animal.sexo}
                                                </span>
                                            </td>
                                            <td className="p-4 text-sm text-slate-400">{animal.fecha_nacimiento || 'N/A'}</td>

                                            <td className="p-4 text-sm text-slate-400">{animal.padre_id_animal || '-'}</td>
                                            <td className="p-4 text-sm text-slate-400">{animal.raza_padre || '-'}</td>

                                            <td className="p-4 text-sm text-slate-400">{animal.madre_id_animal || '-'}</td>
                                            <td className="p-4 text-sm text-slate-400">{animal.raza_madre || '-'}</td>

                                            <td className="p-4 text-sm text-slate-400">{animal.especie_nombre || '-'}</td>
                                            <td className="p-4 text-sm text-slate-300">{animal.unidad_nombre}</td>
                                            <td className="p-4 text-sm text-slate-400">{animal.piara || '-'}</td>
                                            <td className="p-4 text-sm text-slate-400">{animal.ubicacion || '-'}</td>

                                            <td className="p-4 text-sm text-slate-400 font-mono">
                                                {animal.consanguinidad > 0 ? Number(animal.consanguinidad).toFixed(4) : '0.000'}
                                            </td>

                                            <td className="p-4">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${animal.estatus === 'Activo' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                                    animal.estatus === 'Muerto' ? 'bg-slate-700 text-slate-400 border-slate-600' :
                                                        'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                                    }`}>
                                                    {animal.estatus}
                                                </span>
                                            </td>
                                            <td className="p-4 text-right">
                                                <div className="flex justify-end space-x-2">
                                                    <button
                                                        onClick={() => startEdit(animal)}
                                                        className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-lg transition-all border border-blue-500/20"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(animal.id)}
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
                                    <Tractor size={32} />
                                </div>
                                <h4 className="text-white font-bold mb-1">Inventario Vacío</h4>
                                <p className="text-slate-500 text-sm">Registre los primeros animales del sistema.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnimalManagement;
