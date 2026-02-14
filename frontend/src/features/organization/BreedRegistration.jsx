import React, { useState, useEffect } from 'react';
import {
    Plus,
    Edit2,
    Trash2,
    Save,
    X,
    Dna,
    Tag,
    Filter
} from 'lucide-react';

const BreedRegistration = () => {
    const [breeds, setBreeds] = useState([]);
    const [species, setSpecies] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);

    // Filters
    const [selectedSpeciesFilter, setSelectedSpeciesFilter] = useState('');

    const [currentBreed, setCurrentBreed] = useState({
        nombre: '',
        especie: '',
        descripcion: ''
    });

    const BASE_URL = 'http://localhost:8000/api';

    const fetchData = async () => {
        try {
            const [breedsRes, speciesRes] = await Promise.all([
                fetch(`${BASE_URL}/razas/`),
                fetch(`${BASE_URL}/especies/`)
            ]);

            const breedsData = await breedsRes.json();
            const speciesData = await speciesRes.json();

            setBreeds(breedsData);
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
        const method = currentBreed.id ? 'PUT' : 'POST';
        const url = currentBreed.id ? `${BASE_URL}/razas/${currentBreed.id}/` : `${BASE_URL}/razas/`;

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(currentBreed)
            });

            if (response.ok) {
                fetchData();
                cancelEdit();
            } else {
                console.error('Error saving breed');
            }
        } catch (error) {
            console.error('Error saving breed:', error);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('¿Está seguro de eliminar esta raza?')) return;

        try {
            const response = await fetch(`${BASE_URL}/razas/${id}/`, { method: 'DELETE' });
            if (response.ok) fetchData();
        } catch (error) {
            console.error('Error deleting breed:', error);
        }
    };

    const startEdit = (breed) => {
        setCurrentBreed({
            id: breed.id,
            nombre: breed.nombre,
            especie: breed.especie,
            descripcion: breed.descripcion || ''
        });
        setIsEditing(true);
    };

    const cancelEdit = () => {
        setCurrentBreed({ nombre: '', especie: '', descripcion: '' });
        setIsEditing(false);
    };

    const filteredBreeds = selectedSpeciesFilter
        ? breeds.filter(b => b.especie === parseInt(selectedSpeciesFilter))
        : breeds;

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header Section */}
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-white flex items-center">
                        <Dna className="mr-3 text-emerald-400" size={28} />
                        Gestión de Razas
                    </h2>
                    <p className="text-slate-400 mt-1">Catálogo de razas vinculadas a las especies productivas.</p>
                </div>
                {!isEditing && (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20 flex items-center"
                    >
                        <Plus size={20} className="mr-2" /> Nueva Raza
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Form Section */}
                {isEditing && (
                    <div className="xl:col-span-1 bg-slate-900 border border-emerald-500/30 p-8 rounded-2xl shadow-2xl animate-slideIn">
                        <h3 className="text-xl font-bold text-white mb-6">
                            {currentBreed.id ? 'Editar Raza' : 'Nueva Raza'}
                        </h3>
                        <form onSubmit={handleSave} className="space-y-5">

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Tag size={14} className="mr-2" /> Especie
                                </label>
                                <select
                                    required
                                    value={currentBreed.especie}
                                    onChange={(e) => setCurrentBreed({ ...currentBreed, especie: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                >
                                    <option value="">Seleccione Especie</option>
                                    {species.map(s => (
                                        <option key={s.id} value={s.id}>{s.nombre}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Dna size={14} className="mr-2" /> Nombre de la Raza
                                </label>
                                <input
                                    required
                                    type="text"
                                    placeholder="Ej: Holstein, Angus, Landrace"
                                    value={currentBreed.nombre}
                                    onChange={(e) => setCurrentBreed({ ...currentBreed, nombre: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase">Descripción</label>
                                <textarea
                                    rows="3"
                                    placeholder="Características..."
                                    value={currentBreed.descripcion}
                                    onChange={(e) => setCurrentBreed({ ...currentBreed, descripcion: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                ></textarea>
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
                    <div className="p-6 border-b border-slate-800 bg-slate-800/30 flex justify-between items-center">
                        <h3 className="font-bold text-white flex items-center">
                            Catálogo de Razas
                        </h3>
                        <div className="flex items-center space-x-2">
                            <Filter size={16} className="text-slate-500" />
                            <select
                                value={selectedSpeciesFilter}
                                onChange={(e) => setSelectedSpeciesFilter(e.target.value)}
                                className="bg-slate-900 border border-slate-700 text-slate-300 text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block p-2 outline-none"
                            >
                                <option value="">Todas las Especies</option>
                                {species.map(s => (
                                    <option key={s.id} value={s.id}>{s.nombre}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="p-0 overflow-x-auto">
                        {isLoading ? (
                            <div className="p-12 text-center text-slate-500">Cargando datos...</div>
                        ) : filteredBreeds.length > 0 ? (
                            <table className="w-full text-left border-separate border-spacing-0">
                                <thead>
                                    <tr className="bg-slate-800/50">
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Raza</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Especie</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Descripción</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/50">
                                    {filteredBreeds.map((breed) => (
                                        <tr key={breed.id} className="group hover:bg-slate-800/30 transition-all">
                                            <td className="p-4 font-bold text-slate-100">{breed.nombre}</td>
                                            <td className="p-4">
                                                <span className="px-2 py-1 rounded-full bg-slate-700 text-slate-300 text-xs font-medium border border-slate-600">
                                                    {breed.especie_nombre}
                                                </span>
                                            </td>
                                            <td className="p-4 text-sm text-slate-400">{breed.descripcion || '-'}</td>
                                            <td className="p-4 text-right">
                                                <div className="flex justify-end space-x-2">
                                                    <button
                                                        onClick={() => startEdit(breed)}
                                                        className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-lg transition-all border border-blue-500/20"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(breed.id)}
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
                                    <Dna size={32} />
                                </div>
                                <h4 className="text-white font-bold mb-1">No se encontraron razas</h4>
                                <p className="text-slate-500 text-sm">Registre nuevas razas o ajuste los filtros.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BreedRegistration;
