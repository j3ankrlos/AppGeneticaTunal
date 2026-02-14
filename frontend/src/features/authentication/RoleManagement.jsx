import React, { useState, useEffect } from 'react';
import {
    Shield,
    Plus,
    Edit2,
    Trash2,
    Save,
    X,
    Lock,
    Check
} from 'lucide-react';

const RoleManagement = () => {
    const [roles, setRoles] = useState([]);
    const [permissions, setPermissions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [currentRole, setCurrentRole] = useState({
        name: '',
        description: '',
        permissions: []
    });

    const ROLES_URL = 'http://localhost:8000/api/auth/roles/';
    const PERMISSIONS_URL = 'http://localhost:8000/api/auth/permissions/';

    const fetchData = async () => {
        try {
            const [rolesRes, permsRes] = await Promise.all([
                fetch(ROLES_URL),
                fetch(PERMISSIONS_URL)
            ]);
            const rolesData = await rolesRes.json();
            const permsData = await permsRes.json();
            setRoles(rolesData);
            setPermissions(permsData);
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
        const method = currentRole.id ? 'PUT' : 'POST';
        const url = currentRole.id ? `${ROLES_URL}${currentRole.id}/` : ROLES_URL;

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(currentRole)
            });

            if (response.ok) {
                fetchData();
                cancelEdit();
            }
        } catch (error) {
            console.error('Error saving role:', error);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('¿Está seguro de eliminar este rol?')) return;

        try {
            const response = await fetch(`${ROLES_URL}${id}/`, { method: 'DELETE' });
            if (response.ok) fetchData();
        } catch (error) {
            console.error('Error deleting role:', error);
        }
    };

    const startEdit = (role) => {
        setCurrentRole({
            id: role.id,
            name: role.name,
            description: role.description,
            permissions: role.permissions || []
        });
        setIsEditing(true);
    };

    const cancelEdit = () => {
        setCurrentRole({ name: '', description: '', permissions: [] });
        setIsEditing(false);
    };

    const togglePermission = (permId) => {
        const currentPerms = currentRole.permissions;
        if (currentPerms.includes(permId)) {
            setCurrentRole({
                ...currentRole,
                permissions: currentPerms.filter(id => id !== permId)
            });
        } else {
            setCurrentRole({
                ...currentRole,
                permissions: [...currentPerms, permId]
            });
        }
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header Section */}
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-white flex items-center">
                        <Shield className="mr-3 text-emerald-400" size={28} />
                        Roles y Permisos
                    </h2>
                    <p className="text-slate-400 mt-1">Defina los niveles de acceso y capacidades del sistema.</p>
                </div>
                {!isEditing && (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20 flex items-center"
                    >
                        <Plus size={20} className="mr-2" /> Nuevo Rol
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Form Section */}
                {isEditing && (
                    <div className="xl:col-span-1 bg-slate-900 border border-emerald-500/30 p-8 rounded-2xl shadow-2xl animate-slideIn">
                        <h3 className="text-xl font-bold text-white mb-6">
                            {currentRole.id ? 'Editar Rol' : 'Nuevo Rol'}
                        </h3>
                        <form onSubmit={handleSave} className="space-y-5">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Shield size={14} className="mr-2" /> Nombre del Rol
                                </label>
                                <input
                                    required
                                    type="text"
                                    placeholder="Ej: Administrador, Supervisor"
                                    value={currentRole.name}
                                    onChange={(e) => setCurrentRole({ ...currentRole, name: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase">Descripción</label>
                                <textarea
                                    rows="3"
                                    value={currentRole.description}
                                    onChange={(e) => setCurrentRole({ ...currentRole, description: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                ></textarea>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center mb-2">
                                    <Lock size={14} className="mr-2" /> Permisos Asignados
                                </label>
                                <div className="max-h-60 overflow-y-auto bg-slate-800 rounded-xl border border-slate-700 p-2 space-y-1 custom-scrollbar">
                                    {permissions.length > 0 ? permissions.map(perm => (
                                        <div
                                            key={perm.id}
                                            onClick={() => togglePermission(perm.id)}
                                            className={`
                        flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all
                        ${currentRole.permissions.includes(perm.id)
                                                    ? 'bg-emerald-500/20 border border-emerald-500/30'
                                                    : 'hover:bg-slate-700 border border-transparent'}
                      `}
                                        >
                                            <div className="text-sm">
                                                <div className={`font-medium ${currentRole.permissions.includes(perm.id) ? 'text-emerald-400' : 'text-slate-300'}`}>
                                                    {perm.name}
                                                </div>
                                                <div className="text-xs text-slate-500">{perm.code}</div>
                                            </div>
                                            {currentRole.permissions.includes(perm.id) && (
                                                <Check size={16} className="text-emerald-500" />
                                            )}
                                        </div>
                                    )) : (
                                        <div className="text-center p-4 text-xs text-slate-500">
                                            No hay permisos definidos en el sistema.
                                        </div>
                                    )}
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
                            Roles Definidos
                        </h3>
                    </div>
                    <div className="p-0 overflow-x-auto">
                        {isLoading ? (
                            <div className="p-12 text-center text-slate-500">Cargando datos...</div>
                        ) : roles.length > 0 ? (
                            <table className="w-full text-left border-separate border-spacing-0">
                                <thead>
                                    <tr className="bg-slate-800/50">
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Rol</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Descripción</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Permisos</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/50">
                                    {roles.map((role) => (
                                        <tr key={role.id} className="group hover:bg-slate-800/30 transition-all">
                                            <td className="p-4">
                                                <div className="font-bold text-emerald-400 flex items-center">
                                                    <Shield size={16} className="mr-2" />
                                                    {role.name}
                                                </div>
                                            </td>
                                            <td className="p-4 text-sm text-slate-400">
                                                {role.description || 'Sin descripción'}
                                            </td>
                                            <td className="p-4">
                                                <span className="bg-slate-800 text-slate-300 px-2 py-1 rounded text-xs font-mono border border-slate-700">
                                                    {role.permissions ? role.permissions.length : 0} asignados
                                                </span>
                                            </td>
                                            <td className="p-4 text-right">
                                                <div className="flex justify-end space-x-2">
                                                    <button
                                                        onClick={() => startEdit(role)}
                                                        className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-lg transition-all border border-blue-500/20"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(role.id)}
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
                                    <Shield size={32} />
                                </div>
                                <h4 className="text-white font-bold mb-1">No hay roles definidos</h4>
                                <p className="text-slate-500 text-sm">Cree roles para asignar permisos a los usuarios.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RoleManagement;
