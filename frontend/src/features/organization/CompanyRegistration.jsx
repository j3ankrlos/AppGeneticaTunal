import React, { useState, useEffect } from 'react';
import {
    Building2,
    Plus,
    Edit2,
    Trash2,
    Save,
    X,
    Phone,
    Mail,
    MapPin,
    Hash
} from 'lucide-react';

const CompanyRegistration = () => {
    const [companies, setCompanies] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [currentCompany, setCurrentCompany] = useState({
        nombre: '',
        nit: '',
        direccion: '',
        telefono: '',
        correo: ''
    });

    const API_URL = 'http://localhost:8000/api/empresas/';

    const fetchCompanies = async () => {
        try {
            const response = await fetch(API_URL);
            const data = await response.json();
            setCompanies(data);
        } catch (error) {
            console.error('Error fetching companies:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchCompanies();
    }, []);

    const handleSave = async (e) => {
        e.preventDefault();
        const method = currentCompany.id ? 'PUT' : 'POST';
        const url = currentCompany.id ? `${API_URL}${currentCompany.id}/` : API_URL;

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(currentCompany)
            });

            if (response.ok) {
                fetchCompanies();
                cancelEdit();
            }
        } catch (error) {
            console.error('Error saving company:', error);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('¿Está seguro de eliminar esta empresa?')) return;

        try {
            const response = await fetch(`${API_URL}${id}/`, { method: 'DELETE' });
            if (response.ok) fetchCompanies();
        } catch (error) {
            console.error('Error deleting company:', error);
        }
    };

    const startEdit = (company) => {
        setCurrentCompany(company);
        setIsEditing(true);
    };

    const cancelEdit = () => {
        setCurrentCompany({ nombre: '', nit: '', direccion: '', telefono: '', correo: '' });
        setIsEditing(false);
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header Section */}
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-white flex items-center">
                        <Building2 className="mr-3 text-emerald-400" size={28} />
                        Gestión de Empresa Principal
                    </h2>
                    <p className="text-slate-400 mt-1">Registre y mantenga actualizada la información legal de la organización.</p>
                </div>
                {!isEditing && (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20 flex items-center"
                    >
                        <Plus size={20} className="mr-2" /> Nueva Empresa
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Form Section */}
                {isEditing && (
                    <div className="xl:col-span-1 bg-slate-900 border border-emerald-500/30 p-8 rounded-2xl shadow-2xl animate-slideIn">
                        <h3 className="text-xl font-bold text-white mb-6">
                            {currentCompany.id ? 'Editar Datos' : 'Nuevo Registro'}
                        </h3>
                        <form onSubmit={handleSave} className="space-y-5">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Building2 size={14} className="mr-2" /> Nombre Legal
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={currentCompany.nombre}
                                    onChange={(e) => setCurrentCompany({ ...currentCompany, nombre: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Hash size={14} className="mr-2" /> NIT / RUC
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={currentCompany.nit}
                                    onChange={(e) => setCurrentCompany({ ...currentCompany, nit: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <MapPin size={14} className="mr-2" /> Dirección
                                </label>
                                <textarea
                                    required
                                    rows="2"
                                    value={currentCompany.direccion}
                                    onChange={(e) => setCurrentCompany({ ...currentCompany, direccion: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                ></textarea>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Phone size={14} className="mr-2" /> Teléfono
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        value={currentCompany.telefono}
                                        onChange={(e) => setCurrentCompany({ ...currentCompany, telefono: e.target.value })}
                                        className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                        <Mail size={14} className="mr-2" /> Correo
                                    </label>
                                    <input
                                        required
                                        type="email"
                                        value={currentCompany.correo}
                                        onChange={(e) => setCurrentCompany({ ...currentCompany, correo: e.target.value })}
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
                            Registros Almacenados
                        </h3>
                    </div>
                    <div className="p-0 overflow-x-auto">
                        {isLoading ? (
                            <div className="p-12 text-center text-slate-500">Cargando datos...</div>
                        ) : companies.length > 0 ? (
                            <table className="w-full text-left border-separate border-spacing-0">
                                <thead>
                                    <tr className="bg-slate-800/50">
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Empresa</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">NIT / RUC</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Contacto</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/50">
                                    {companies.map((company) => (
                                        <tr key={company.id} className="group hover:bg-slate-800/30 transition-all">
                                            <td className="p-4">
                                                <div className="font-bold text-slate-100">{company.nombre}</div>
                                                <div className="text-xs text-slate-500 mt-1 flex items-center">
                                                    <MapPin size={10} className="mr-1" /> {company.direccion}
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                <span className="bg-slate-800 text-slate-300 px-2 py-1 rounded-md border border-slate-700 text-sm font-mono">
                                                    {company.nit}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <div className="text-sm text-slate-300 flex items-center">
                                                    <Phone size={12} className="mr-2 text-slate-500" /> {company.telefono}
                                                </div>
                                                <div className="text-sm text-slate-300 flex items-center mt-1">
                                                    <Mail size={12} className="mr-2 text-slate-500" /> {company.correo}
                                                </div>
                                            </td>
                                            <td className="p-4 text-right">
                                                <div className="flex justify-end space-x-2">
                                                    <button
                                                        onClick={() => startEdit(company)}
                                                        className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-lg transition-all border border-blue-500/20"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(company.id)}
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
                                    <Building2 size={32} />
                                </div>
                                <h4 className="text-white font-bold mb-1">No hay empresas registradas</h4>
                                <p className="text-slate-500 text-sm">Comience creando el primer registro legal.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CompanyRegistration;
