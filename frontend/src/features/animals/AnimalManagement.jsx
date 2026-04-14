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
    Users,
    Search,
    FileSpreadsheet,
    FileText
} from 'lucide-react';

const formatComposicion = (compStr) => {
    if (!compStr) return '';
    try {
        const comp = JSON.parse(compStr);
        const entries = Object.entries(comp);
        
        if (entries.length === 2) {
            const hasYork = entries.find(([b, p]) => b.toLowerCase().includes('yorkshire') && Math.abs(p - 0.5) < 0.01);
            const hasLand = entries.find(([b, p]) => b.toLowerCase().includes('landrace') && Math.abs(p - 0.5) < 0.01);
            if (hasYork && hasLand) return 'F1-T (Cruce Puro)';
        }
        return entries.map(([b, p]) => `${(p * 100).toFixed(0)}% ${b}`).join(' - ');
    } catch (e) {
        return compStr;
    }
};

const AnimalManagement = ({ unitId, setUnitId }) => {
    const [animals, setAnimals] = useState([]);
    const [units, setUnits] = useState([]);
    const [breeds, setBreeds] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [selectedUnitFilter, setSelectedUnitFilter] = useState(unitId || 'all');
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [showUpload, setShowUpload] = useState(false); // Added for mass upload functionality
    const [isModalOpen, setIsModalOpen] = useState(false); // Added for new animal modal functionality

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
        consanguinidad: 0.0,
        composicion_racial: '',
        proveedor: '',
        raza_padre: '',
        raza_madre: '',
        estado: ''
    });

    const BASE_URL = 'http://localhost:8000/api';

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [animalsRes, unitsRes, breedsRes] = await Promise.all([
                fetch(`${BASE_URL}/animales/?page=${page}&unidad_produccion=${selectedUnitFilter}&search=${debouncedSearch}`),
                fetch(`${BASE_URL}/unidades-produccion/`),
                fetch(`${BASE_URL}/razas/`)
            ]);

            const animalsData = await animalsRes.json();
            const unitsData = await unitsRes.json();
            const breedsData = await breedsRes.json();

            // Handle paginated or direct results for all
            const extractData = (data) => data.results || data;

            setAnimals(extractData(animalsData));
            if (animalsData.count !== undefined) {
                setTotalCount(animalsData.count);
                setTotalPages(Math.ceil(animalsData.count / 20));
            }

            setUnits(extractData(unitsData));
            setBreeds(extractData(breedsData));
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setPage(1); // Reset to page 1 on search
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    useEffect(() => {
        fetchData();
    }, [page, selectedUnitFilter, debouncedSearch]);

    // Sync local filter with prop when prop changes
    useEffect(() => {
        if (unitId !== undefined) {
            setSelectedUnitFilter(unitId || 'all');
        }
    }, [unitId]);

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

    const handleExport = (format) => {
        const queryParams = new URLSearchParams({
            unidad_produccion: selectedUnitFilter,
            search: debouncedSearch
        }).toString();

        const url = `${BASE_URL}/animales/export_${format}/?${queryParams}`;
        window.open(url, '_blank');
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
            consanguinidad: animal.consanguinidad,
            composicion_racial: animal.composicion_racial || '',
            proveedor: animal.proveedor || '',
            raza_padre: animal.raza_padre || '',
            raza_madre: animal.raza_madre || '',
            estado: animal.estado || ''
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
            consanguinidad: 0.0,
            composicion_racial: '',
            raza_padre: '',
            raza_madre: '',
            estado: ''
        });
        setIsEditing(false);
    };

    // Helper to check species
    const getSelectedUnit = () => units.find(u => u.id === parseInt(currentAnimal.unidad_produccion));
    const isPorcino = () => {
        const unit = getSelectedUnit();
        return unit?.especie_nombre?.toLowerCase() === 'porcina';
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header Section */}
            {!isEditing && (
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-wrap items-center gap-6 w-full justify-between">
                    <div className="flex flex-1 items-center gap-4 min-w-[300px]">
                        {/* Smart Search Bar */}
                        <div className="relative flex-1 group max-w-md">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-500 transition-colors" size={20} />
                            <input
                                type="text"
                                placeholder="ID, Raza, Especie..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 pl-11 pr-4 text-white placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all shadow-inner"
                            />
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-700 rounded-lg text-slate-400 transition-colors"
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>

                        <div className="flex items-center bg-slate-800 rounded-xl px-4 border border-slate-700 focus-within:ring-2 focus-within:ring-emerald-500 transition-all shadow-inner">
                            <MapPin size={18} className="text-slate-500 mr-2" />
                            <select
                                value={selectedUnitFilter}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setSelectedUnitFilter(val);
                                    if (setUnitId) {
                                        setUnitId(val === 'all' ? 'all' : val);
                                    }
                                    setPage(1);
                                }}
                                className="bg-slate-800 py-2.5 text-white outline-none min-w-[200px] cursor-pointer"
                            >
                                <option value="all">Todas las Unidades</option>
                                {units.map(unit => (
                                    <option key={unit.id} value={unit.id}>
                                        {unit.nombre} {unit.especie_nombre ? `(${unit.especie_nombre})` : ''}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 mr-2">
                            <button
                                onClick={() => handleExport('excel')}
                                className="flex items-center space-x-2 px-4 py-2 bg-slate-800 text-emerald-500 rounded-xl hover:bg-slate-700 transition-all text-sm font-bold border border-slate-700 shadow-lg"
                                title="Exportar a Excel"
                            >
                                <FileSpreadsheet size={18} />
                                <span className="hidden lg:inline">Excel</span>
                            </button>
                            <button
                                onClick={() => handleExport('pdf')}
                                className="flex items-center space-x-2 px-4 py-2 bg-slate-800 text-rose-500 rounded-xl hover:bg-slate-700 transition-all text-sm font-bold border border-slate-700 shadow-lg"
                                title="Exportar a PDF"
                            >
                                <FileText size={18} />
                                <span className="hidden lg:inline">PDF</span>
                            </button>
                        </div>

                        <button
                            onClick={() => {
                                setIsEditing(true);
                                if (selectedUnitFilter !== 'all') {
                                    setCurrentAnimal(prev => ({ ...prev, unidad_produccion: selectedUnitFilter }));
                                }
                            }}
                            className="flex items-center space-x-2 px-6 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-500 transition-all text-sm font-bold shadow-lg shadow-emerald-900/40"
                        >
                            <Plus size={18} />
                            <span>Nuevo Animal</span>
                        </button>
                    </div>
                </div>
            )}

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
                                    <Info size={14} className="mr-2" /> Id Animal <span className="text-rose-500 ml-1">*</span>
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

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Dna size={14} className="mr-2" /> Raza <span className="text-rose-500 ml-1">*</span>
                                    </label>
                                    <select
                                        required
                                        value={currentAnimal.raza}
                                        onChange={(e) => setCurrentAnimal({ ...currentAnimal, raza: e.target.value })}
                                        className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    >
                                        <option value="">Seleccione Raza</option>
                                        {breeds.map(breed => (
                                            <option key={breed.id} value={breed.id}>{breed.nombre}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Info size={14} className="mr-2" /> Comp. Racial
                                    </label>
                                    <input
                                        type="text"
                                        value={currentAnimal.composicion_racial}
                                        onChange={(e) => setCurrentAnimal({ ...currentAnimal, composicion_racial: e.target.value })}
                                        className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                        placeholder="Ej: 50% Holstein"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Activity size={14} className="mr-2" /> Sexo <span className="text-rose-500 ml-1">*</span>
                                    </label>
                                    <select
                                        required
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
                                        <Activity size={14} className="mr-2" /> Estatus <span className="text-rose-500 ml-1">*</span>
                                    </label>
                                    <select
                                        required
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

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Calendar size={14} className="mr-2" /> F. Nacimiento <span className="text-rose-500 ml-1">*</span>
                                    </label>
                                    <input
                                        required
                                        type="date"
                                        value={currentAnimal.fecha_nacimiento}
                                        onChange={(e) => setCurrentAnimal({ ...currentAnimal, fecha_nacimiento: e.target.value })}
                                        className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-100"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Activity size={14} className="mr-2" /> Estado
                                    </label>
                                    <input
                                        type="text"
                                        value={currentAnimal.estado}
                                        onChange={(e) => setCurrentAnimal({ ...currentAnimal, estado: e.target.value })}
                                        className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                        placeholder="Ej: Gestación"
                                    />
                                </div>
                            </div>

                            {/* Parents */}
                            <div className="space-y-4 border-t border-slate-800 pt-4">
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                            <Users size={14} className="mr-2" /> ID Padre
                                        </label>
                                        <input
                                            type="number"
                                            value={currentAnimal.padre || ''}
                                            onChange={(e) => setCurrentAnimal({ ...currentAnimal, padre: e.target.value ? parseInt(e.target.value) : null })}
                                            className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                            placeholder="ID numérico del padre"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                            <Info size={14} className="mr-2" /> Proveedor
                                        </label>
                                        <input
                                            type="text"
                                            value={currentAnimal.proveedor || ''}
                                            onChange={(e) => setCurrentAnimal({ ...currentAnimal, proveedor: e.target.value })}
                                            className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                            placeholder="Ej: DanBred"
                                        />
                                    </div>
                                    {isPorcino() && (
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                                Raza Padre
                                            </label>
                                            <input
                                                type="text"
                                                value={currentAnimal.raza_padre}
                                                onChange={(e) => setCurrentAnimal({ ...currentAnimal, raza_padre: e.target.value })}
                                                className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                                placeholder="Raza externa"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Users size={14} className="mr-2" /> ID Madre
                                    </label>
                                    <input
                                        type="number"
                                        value={currentAnimal.madre || ''}
                                        onChange={(e) => setCurrentAnimal({ ...currentAnimal, madre: e.target.value ? parseInt(e.target.value) : null })}
                                        className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                        placeholder="ID numérico de la madre"
                                    />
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
                                {isPorcino() && (
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-slate-500 uppercase">Piara</label>
                                        <input
                                            type="text"
                                            value={currentAnimal.piara}
                                            onChange={(e) => setCurrentAnimal({ ...currentAnimal, piara: e.target.value })}
                                            className="w-full p-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                        />
                                    </div>
                                )}
                                <div className={`${isPorcino() ? 'col-span-1' : 'col-span-2'} space-y-2`}>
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
                    <div className="p-6 border-b border-slate-800 bg-slate-800/30 flex justify-between items-center">
                        <h3 className="font-bold text-white flex items-center">
                            Inventario Biológico ({totalCount} registros)
                        </h3>
                        <div className="flex items-center space-x-2">
                            <button
                                disabled={page === 1}
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                className="px-3 py-1 bg-slate-800 text-slate-300 rounded disabled:opacity-30 hover:bg-slate-700 transition-colors"
                            >
                                Anterior
                            </button>
                            <span className="text-sm text-slate-400">Página {page} de {totalPages}</span>
                            <button
                                disabled={page === totalPages}
                                onClick={() => setPage(p => p + 1)}
                                className="px-3 py-1 bg-slate-800 text-slate-300 rounded disabled:opacity-30 hover:bg-slate-700 transition-colors"
                            >
                                Siguiente
                            </button>
                        </div>
                    </div>
                    <div className="p-0 overflow-x-auto">
                        {isLoading ? (
                            <div className="p-12 text-center text-slate-500">Cargando inventario...</div>
                        ) : animals.length > 0 ? (
                            <table className="w-full text-left border-separate border-spacing-0">
                                <thead>
                                    <tr className="bg-slate-800/50">
                                        <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">ID Animal</th>
                                        <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Raza / Comp.</th>
                                        <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Especie</th>
                                        <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Estado</th>
                                        <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Ubicación</th>
                                        <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Consang.</th>
                                        <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Estatus</th>
                                        <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Marca/Prov.</th>
                                        <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/50">
                                    {animals.map((animal) => (
                                        <tr key={animal.id} className="group hover:bg-slate-800/30 transition-all">
                                            <td className="p-4">
                                                <div className="font-bold text-slate-100">{animal.id_animal}</div>
                                                <div className="text-[10px] text-slate-500 font-mono uppercase">{animal.sexo === 'M' ? 'Macho' : 'Hembra'}</div>
                                            </td>
                                            <td className="p-4">
                                                <div className="text-sm text-slate-300 font-medium">{animal.raza_nombre}</div>
                                                {animal.composicion_racial && (
                                                    <div className="text-[10px] text-emerald-500/80 font-bold">{formatComposicion(animal.composicion_racial)}</div>
                                                )}
                                            </td>
                                            <td className="p-4 text-sm text-slate-400">{animal.especie_nombre || '-'}</td>
                                            <td className="p-4">
                                                <span className="text-xs text-slate-300">{animal.estado || '-'}</span>
                                            </td>
                                            <td className="p-4 text-xs text-slate-400">
                                                <div className="font-medium text-slate-300">{animal.unidad_nombre}</div>
                                                <div className="text-[10px] opacity-60 italic">{animal.ubicacion || 'Sin corral'}</div>
                                            </td>

                                            <td className="p-4 text-xs text-slate-400 font-mono">
                                                {animal.consanguinidad > 0 ? Number(animal.consanguinidad).toFixed(4) : '0.0000'}
                                            </td>

                                            <td className="p-4">
                                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${animal.estatus === 'Activo' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                                    animal.estatus === 'Muerto' ? 'bg-slate-700 text-slate-400 border-slate-600' :
                                                        animal.estatus === 'Descarte' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                                                            'bg-slate-500/10 text-slate-400 border-slate-500/20'
                                                    }`}>
                                                    {animal.estatus}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                {animal.composicion_proveedor ? (
                                                    <div className="text-[10px] text-orange-400 font-bold bg-orange-400/5 px-2 py-1 rounded border border-orange-400/10">
                                                        {formatComposicion(animal.composicion_proveedor)}
                                                    </div>
                                                ) : animal.proveedor ? (
                                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-orange-500/10 text-orange-400 border border-orange-500/20">
                                                        {animal.proveedor}
                                                    </span>
                                                ) : (
                                                    <span className="text-[10px] text-slate-600 italic">—</span>
                                                )}
                                            </td>
                                            <td className="p-4 text-right">
                                                <div className="flex justify-end space-x-2">
                                                    <button
                                                        onClick={() => startEdit(animal)}
                                                        className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-lg transition-all border border-blue-500/20"
                                                    >
                                                        <Edit2 size={14} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(animal.id)}
                                                        className="p-2 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white rounded-lg transition-all border border-rose-500/20"
                                                    >
                                                        <Trash2 size={14} />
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
        </div >
    );
};

export default AnimalManagement;
