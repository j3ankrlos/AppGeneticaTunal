import React, { useState } from 'react';
import { LogIn, Shield, Lock, User } from 'lucide-react';
import Swal from 'sweetalert2';

const Login = ({ onLogin }) => {
    const [credentials, setCredentials] = useState({
        username: '',
        password: ''
    });
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        // Simulated login for now - can be connected to backend later
        setTimeout(() => {
            if (credentials.username === 'admin' && credentials.password === 'admin') {
                localStorage.setItem('isLoggedIn', 'true');
                setIsLoading(false);
                onLogin();
            } else {
                setIsLoading(false);
                Swal.fire({
                    icon: 'error',
                    title: 'Error de Acceso',
                    text: 'Usuario o contraseña incorrectos.',
                    background: '#0f172a',
                    color: '#f8fafc',
                    confirmButtonColor: '#059669'
                });
            }
        }, 1000);
    };

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] font-sans">
            <div className="w-full max-w-md">
                {/* Logo & Branding */}
                <div className="text-center mb-8 animate-fadeIn">
                    <div className="inline-flex p-3 bg-emerald-600 rounded-2xl shadow-lg shadow-emerald-500/20 mb-4">
                        <Shield size={40} className="text-white" />
                    </div>
                    <h1 className="text-3xl font-black text-white tracking-tighter uppercase">Genética Tunal</h1>
                    <p className="text-slate-500 font-medium text-sm mt-1">ERP AGROPECUARIO PROFESSIONAL EDITION</p>
                </div>

                {/* Login Card */}
                <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl shadow-2xl relative overflow-hidden group">
                    {/* Decorative Gradient */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500 opacity-50"></div>

                    <div className="mb-6">
                        <h2 className="text-xl font-bold text-white mb-2">Bienvenido</h2>
                        <p className="text-slate-400 text-sm">Ingrese sus credenciales para acceder al panel de control.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Usuario</label>
                            <div className="relative group">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-500 transition-colors" size={18} />
                                <input
                                    type="text"
                                    required
                                    className="w-full bg-slate-800/50 border border-slate-700/50 rounded-2xl py-3.5 pl-12 pr-4 text-white placeholder-slate-600 outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all font-medium"
                                    placeholder="Nombre de usuario"
                                    value={credentials.username}
                                    onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Contraseña</label>
                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-500 transition-colors" size={18} />
                                <input
                                    type="password"
                                    required
                                    className="w-full bg-slate-800/50 border border-slate-700/50 rounded-2xl py-3.5 pl-12 pr-4 text-white placeholder-slate-600 outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all font-medium"
                                    placeholder="••••••••"
                                    value={credentials.password}
                                    onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold py-4 rounded-2xl shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center space-x-2 mt-4 hover:scale-[1.02] active:scale-[0.98]"
                        >
                            {isLoading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                <>
                                    <LogIn size={20} />
                                    <span>Iniciar Sesión</span>
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-8 pt-6 border-t border-slate-800/50 flex items-center justify-between text-xs text-slate-600 font-medium">
                        <span>v1.0.4-beta</span>
                        <span className="hover:text-emerald-500 cursor-pointer transition-colors tracking-tight">Recuperar Acceso</span>
                    </div>
                </div>

                <p className="text-center mt-8 text-slate-600 text-xs font-medium">
                    &copy; 2026 Genetica Tunal. Todos los derechos reservados.
                </p>
            </div>
        </div>
    );
};

export default Login;
