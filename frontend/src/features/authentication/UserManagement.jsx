import React, { useState, useEffect } from 'react';
import {
    Users,
    Plus,
    Edit2,
    Trash2,
    Save,
    X,
    Mail,
    User as UserIcon,
    Shield,
    CheckCircle,
    XCircle,
    Lock
} from 'lucide-react';

const UserManagement = () => {
    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [currentUser, setCurrentUser] = useState({
        username: '',
        email: '',
        first_name: '',
        last_name: '',
        role: '',
        password: '',
        is_active: true
    });

    const USERS_URL = 'http://localhost:8000/api/auth/users/';
    const ROLES_URL = 'http://localhost:8000/api/auth/roles/';

    const fetchData = async () => {
        try {
            const [usersRes, rolesRes] = await Promise.all([
                fetch(USERS_URL),
                fetch(ROLES_URL)
            ]);
            const usersData = await usersRes.json();
            const rolesData = await rolesRes.json();
            setUsers(usersData);
            setRoles(rolesData);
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
        const method = currentUser.id ? 'PUT' : 'POST';
        const url = currentUser.id ? `${USERS_URL}${currentUser.id}/` : USERS_URL;

        // Remove empty password on update
        const payload = { ...currentUser };
        if (currentUser.id && !payload.password) {
            delete payload.password;
        }

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                fetchData();
                cancelEdit();
            }
        } catch (error) {
            console.error('Error saving user:', error);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('¿Está seguro de eliminar este usuario?')) return;

        try {
            const response = await fetch(`${USERS_URL}${id}/`, { method: 'DELETE' });
            if (response.ok) fetchData();
        } catch (error) {
            console.error('Error deleting user:', error);
        }
    };

    const startEdit = (user) => {
        setCurrentUser({
            ...user,
            password: '' // Don't pre-fill password
        });
        setIsEditing(true);
    };

    const cancelEdit = () => {
        setCurrentUser({
            username: '',
            email: '',
            first_name: '',
            last_name: '',
            role: '',
            password: '',
            is_active: true
        });
        setIsEditing(false);
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header Section */}
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-white flex items-center">
                        <Users className="mr-3 text-emerald-400" size={28} />
                        Gestión de Usuarios
                    </h2>
                    <p className="text-slate-400 mt-1">Administre los accesos y roles de los integrantes de la organización.</p>
                </div>
                {!isEditing && (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20 flex items-center"
                    >
                        <Plus size={20} className="mr-2" /> Nuevo Usuario
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Form Section */}
                {isEditing && (
                    <div className="xl:col-span-1 bg-slate-900 border border-emerald-500/30 p-8 rounded-2xl shadow-2xl animate-slideIn">
                        <h3 className="text-xl font-bold text-white mb-6">
                            {currentUser.id ? 'Editar Usuario' : 'Nuevo Usuario'}
                        </h3>
                        <form onSubmit={handleSave} className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <UserIcon size={14} className="mr-2" /> Nombre de Usuario
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={currentUser.username}
                                    onChange={(e) => setCurrentUser({ ...currentUser, username: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase">Nombre</label>
                                    <input
                                        type="text"
                                        value={currentUser.first_name}
                                        onChange={(e) => setCurrentUser({ ...currentUser, first_name: e.target.value })}
                                        className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase">Apellido</label>
                                    <input
                                        type="text"
                                        value={currentUser.last_name}
                                        onChange={(e) => setCurrentUser({ ...currentUser, last_name: e.target.value })}
                                        className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Mail size={14} className="mr-2" /> Correo Electrónico
                                </label>
                                <input
                                    required
                                    type="email"
                                    value={currentUser.email}
                                    onChange={(e) => setCurrentUser({ ...currentUser, email: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Shield size={14} className="mr-2" /> Rol Asignado
                                </label>
                                <select
                                    required
                                    value={currentUser.role}
                                    onChange={(e) => setCurrentUser({ ...currentUser, role: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                >
                                    <option value="">Seleccione un rol</option>
                                    {roles.map(role => (
                                        <option key={role.id} value={role.id}>{role.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                    <Lock size={14} className="mr-2" /> Contraseña {currentUser.id && '(Dejar en blanco para no cambiar)'}
                                </label>
                                <input
                                    required={!currentUser.id}
                                    type="password"
                                    value={currentUser.password}
                                    onChange={(e) => setCurrentUser({ ...currentUser, password: e.target.value })}
                                    className="w-full p-3 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-slate-200"
                                />
                            </div>

                            <div className="flex items-center space-x-3 pt-2">
                                <input
                                    type="checkbox"
                                    id="is_active"
                                    checked={currentUser.is_active}
                                    onChange={(e) => setCurrentUser({ ...currentUser, is_active: e.target.checked })}
                                    className="w-4 h-4 bg-slate-800 border-slate-700 rounded text-emerald-500 focus:ring-emerald-500"
                                />
                                <label htmlFor="is_active" className="text-sm text-slate-300">Usuario Activo</label>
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
                <div className={`${isEditing ? 'xl:col-span-2' : 'xl:col-span-3'} bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl`}>
                    <div className="p-6 border-b border-slate-800 bg-slate-800/30">
                        <h3 className="font-bold text-white flex items-center">
                            Lista de Usuarios
                        </h3>
                    </div>
                    <div className="p-0 overflow-x-auto">
                        {isLoading ? (
                            <div className="p-12 text-center text-slate-500">Cargando datos...</div>
                        ) : users.length > 0 ? (
                            <table className="w-full text-left border-separate border-spacing-0">
                                <thead>
                                    <tr className="bg-slate-800/50">
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Usuario</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Correo</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Rol</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">Estado</th>
                                        <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/50">
                                    {users.map((user) => (
                                        <tr key={user.id} className="group hover:bg-slate-800/30 transition-all">
                                            <td className="p-4">
                                                <div className="font-bold text-slate-100 flex items-center">
                                                    <UserIcon size={16} className="mr-2 text-slate-500" />
                                                    {user.username}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    {user.first_name} {user.last_name}
                                                </div>
                                            </td>
                                            <td className="p-4 text-sm text-slate-300">
                                                {user.email}
                                            </td>
                                            <td className="p-4">
                                                <span className="bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/20 text-xs font-bold uppercase tracking-wider">
                                                    {user.role_name || 'Sin Rol'}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                {user.is_active ? (
                                                    <span className="flex items-center text-xs text-emerald-500 font-bold">
                                                        <CheckCircle size={14} className="mr-1" /> Activo
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center text-xs text-rose-500 font-bold">
                                                        <XCircle size={14} className="mr-1" /> Inactivo
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-4 text-right">
                                                <div className="flex justify-end space-x-2">
                                                    <button
                                                        onClick={() => startEdit(user)}
                                                        className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-lg transition-all border border-blue-500/20"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(user.id)}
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
                                    <Users size={32} />
                                </div>
                                <h4 className="text-white font-bold mb-1">No hay usuarios registrados</h4>
                                <p className="text-slate-500 text-sm">Comience creando el primer perfil de acceso.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UserManagement;
