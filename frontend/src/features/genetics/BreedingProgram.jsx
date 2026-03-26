import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
    Upload,
    CheckCircle2,
    AlertCircle,
    UserPlus,
    Calendar,
    Search,
    Dna,
    ArrowRight,
    Beaker,
    Loader2
} from 'lucide-react';

const BreedingProgram = ({ unitId, units }) => {
    const [programmedFemales, setProgrammedFemales] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(null);
    const [selectedGranja, setSelectedGranja] = useState('all');
    const [selectedWeek, setSelectedWeek] = useState('all');
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [availableWeeks, setAvailableWeeks] = useState([]);
    const [availableYears, setAvailableYears] = useState([new Date().getFullYear()]);
    const [searchTerm, setSearchTerm] = useState('');
    const [editingFemale, setEditingFemale] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    const selectedUnit = units?.find(u => u.id == unitId);
    const isPorcina = selectedUnit?.especie?.toLowerCase() === 'porcina';

    const BASE_URL = 'http://localhost:8000/api';

    useEffect(() => {
        if (isPorcina && unitId && unitId !== 'all') {
            fetchProgrammedFemales();
            fetchAvailableWeeks();
            fetchAvailableYears();
        }
    }, [unitId, selectedGranja, selectedWeek, selectedYear, isPorcina]);

    const fetchProgrammedFemales = async () => {
        if (!unitId || unitId === 'all') return;
        setIsLoading(true);
        try {
            let url = `${BASE_URL}/programacion-hembras/?unidad_produccion=${unitId}`;
            if (selectedGranja !== 'all') url += `&granja=${selectedGranja}`;
            if (selectedWeek !== 'all') url += `&sem_prog=${selectedWeek}`;
            if (selectedYear) url += `&year=${selectedYear}`;

            const res = await fetch(url);
            if (res.ok) {
                const data = await res.json();
                setProgrammedFemales(data.results || data);
            }
        } catch (error) {
            console.error('Error fetching programmed females:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchAvailableWeeks = async () => {
        if (!unitId || unitId === 'all') return;
        try {
            let url = `${BASE_URL}/programacion-hembras/available_weeks/?unidad_produccion=${unitId}&year=${selectedYear}`;
            if (selectedGranja !== 'all') url += `&granja=${selectedGranja}`;
            const res = await fetch(url);
            if (res.ok) {
                const data = await res.json();
                setAvailableWeeks(data);
            }
        } catch (error) {
            console.error('Error fetching available weeks:', error);
        }
    };

    const fetchAvailableYears = async () => {
        if (!unitId || unitId === 'all') return;
        try {
            const url = `${BASE_URL}/programacion-hembras/available_weeks/?unidad_produccion=${unitId}`;
            const res = await fetch(url);
            // We call a different approach: get all years from the distinct fecha_celo years
            const url2 = `${BASE_URL}/programacion-hembras/available_years/?unidad_produccion=${unitId}`;
            const res2 = await fetch(url2);
            if (res2.ok) {
                const data = await res2.json();
                setAvailableYears(data.length > 0 ? data : [new Date().getFullYear()]);
            }
        } catch (error) {
            // Fallback: use the last 3 years
            const y = new Date().getFullYear();
            setAvailableYears([y, y - 1, y - 2]);
        }
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setSelectedFile(file);
        setUploadProgress({
            status: 'pending',
            message: `Archivo listo: ${file.name}. Haga clic en "Ingresar al Sistema" para cargar.`
        });
        e.target.value = ''; // Reset para permitir re-selección
    };

    const handleProcessFile = async () => {
        if (!unitId || unitId === 'all') {
            alert('Por favor, seleccione una Unidad de Producción específica antes de ingresar los datos.');
            return;
        }
        if (!selectedFile) return;

        setIsUploading(true);
        setUploadProgress({ status: 'uploading', percentage: 10, message: 'Iniciando carga...' });

        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('unidad_produccion', unitId);

        const progressInterval = setInterval(() => {
            setUploadProgress(prev => {
                if (!prev || prev.status !== 'uploading') return prev;
                if (prev.percentage >= 95) return prev;
                return { ...prev, percentage: prev.percentage + 2, message: 'Procesando registros en base de datos...' };
            });
        }, 200);

        try {
            const res = await fetch(`${BASE_URL}/programacion-hembras/upload_excel/`, {
                method: 'POST',
                body: formData,
            });

            clearInterval(progressInterval);
            const data = await res.json();

            if (res.ok) {
                setUploadProgress({ status: 'success', percentage: 100, message: data.message });
                setSelectedFile(null);
                fetchProgrammedFemales();
            } else {
                setUploadProgress({ status: 'error', percentage: 0, message: data.error || 'Error al procesar el archivo' });
            }
        } catch (error) {
            clearInterval(progressInterval);
            setUploadProgress({ status: 'error', percentage: 0, message: 'Error de conexión al servidor' });
        } finally {
            setIsUploading(false);
            setTimeout(() => setUploadProgress(null), 10000);
        }
    };

    const handleBulkSuggest = async () => {
        if (selectedWeek === 'all') {
            alert('Por favor selecciona una semana específica para procesar.');
            return;
        }

        setIsProcessing(true);
        try {
            const res = await fetch(`${BASE_URL}/programacion-hembras/sugerir_cruces_semana/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    unidad_produccion: unitId,
                    sem_prog: selectedWeek,
                    year: selectedYear
                }),
            });
            const data = await res.json();
            if (res.ok) {
                setUploadProgress({ status: 'success', message: data.message });
                fetchProgrammedFemales();
            } else {
                setUploadProgress({ status: 'error', message: data.error });
            }
        } catch (error) {
            console.error('Error in bulk suggestions:', error);
        } finally {
            setIsProcessing(false);
            setTimeout(() => setUploadProgress(null), 5000);
        }
    };

    const handleUpdateFemale = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch(`${BASE_URL}/programacion-hembras/${editingFemale.id}/`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(editingFemale),
            });
            if (res.ok) {
                setEditingFemale(null);
                fetchProgrammedFemales();
            }
        } catch (error) {
            console.error('Error updating female:', error);
        }
    };

    const getUniqueWeeks = () => {
        return availableWeeks;
    };

    const getAvailableYears = () => {
        return availableYears;
    };

    const handleExport = () => {
        // Exportar todas las hembras filtradas (sin restricción de raza)
        const dataToExport = filteredFemales;

        if (dataToExport.length === 0) {
            alert('No hay datos para exportar con los filtros actuales.');
            return;
        }

        const rows = dataToExport.map(f => {
            const baseRow = {
                'ID Hembra': f.id_animal || '',
                'Semana Prog': '\'' + (f.sem_prog || ''),
                'Raza': f.raza || '',
                'Lote': f.lote || '',
                'N. Celos': f.n_celos ?? '',
                'Fecha Celo': f.fecha_celo || '',
                'Peso (kg)': f.peso ?? '',
                'Edad': f.edad ?? '',
                'Ubicación': f.ubicacion || '',
            };

            // Pre-llenar todos los ranks vacíos para garantizar su existencia en los headers
            for (let i = 1; i <= 4; i++) {
                baseRow[`Macho (Rank ${i})`] = '';
                baseRow[`F. Consang (Rank ${i})`] = '';
            }

            // Añadir sugerencias si hay disponibles
            if (f.sugerencias && f.sugerencias.length > 0) {
                const sortedSug = [...f.sugerencias].sort((a, b) => parseFloat(a.consanguinidad_esperada || 0) - parseFloat(b.consanguinidad_esperada || 0));

                // Add up to 4 ranks max
                for (let i = 0; i < 4; i++) {
                    const rank = i + 1;
                    if (sortedSug[i]) {
                        const sug = sortedSug[i];
                        const consangVal = parseFloat(sug.consanguinidad_esperada || 0);
                        baseRow[`Macho (Rank ${rank})`] = sug.macho_id_animal || '';
                        baseRow[`F. Consang (Rank ${rank})`] = `${(consangVal * 100).toFixed(3)}%`;
                    }
                }
            } else {
                baseRow['Macho (Rank 1)'] = 'Esperando Proceso';
            }

            return baseRow;
        });

        // Crear workbook y hoja
        const ws = XLSX.utils.json_to_sheet([]);

        // Añadir encabezados manualmente
        const headers = Object.keys(rows[0]);
        XLSX.utils.sheet_add_aoa(ws, [headers], { origin: 'A1' });

        // Añadir datos fila por fila asegurando que sem_prog sea siempre texto
        rows.forEach((rowObj, rowIdx) => {
            const rowData = headers.map(h => {
                if (h === 'Semana Prog') return rowObj[h].replace('\'', ''); // Remove the forced apostrophe for internal rowData
                return rowObj[h];
            });

            XLSX.utils.sheet_add_aoa(ws, [rowData], { origin: { r: rowIdx + 1, c: 0 } });

            // Forzar la celda de sem_prog (columna B = index 1) como tipo texto
            const cellAddr = XLSX.utils.encode_cell({ r: rowIdx + 1, c: 1 });
            ws[cellAddr] = { v: rowObj['Semana Prog'].replace('\'', ''), t: 's' };
        });

        // Ajustar ancho de columnas
        ws['!cols'] = headers.map(() => ({ wch: 16 }));

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Programacion');

        // Nombre del archivo con número de semana
        let weekLabel = 'Todas';
        if (selectedWeek !== 'all') {
            const parts = selectedWeek.split('-');
            const rawWeek = parts.length > 1 ? parts[1] : parts[0];
            weekLabel = parseInt(rawWeek, 10).toString();
        }
        const fileName = `Programacion_Semana_${weekLabel}_Año_${selectedYear}.xlsx`;

        XLSX.writeFile(wb, fileName);
    };

    const filteredFemales = programmedFemales.filter(f => {
        // Mostrar todas las hembras con sem_prog (sin filtro de raza)
        // La raza solo importa para el procesamiento genético (sugerencias de machos)
        if (!f.sem_prog) return false;

        const weekMatch = selectedWeek === 'all' || f.sem_prog === selectedWeek;
        if (!weekMatch) return false;

        return f.id_animal.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (f.raza && f.raza.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (f.lote && f.lote.toLowerCase().includes(searchTerm.toLowerCase()));
    });

    const paginatedFemales = filteredFemales.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
    const totalPages = Math.ceil(filteredFemales.length / itemsPerPage);

    if (!isPorcina && unitId && unitId !== 'all') {
        return (
            <div className="py-20 text-center bg-slate-900/30 rounded-3xl border border-dashed border-slate-800 animate-fadeIn">
                <AlertCircle className="mx-auto text-rose-500 mb-4" size={48} />
                <p className="text-slate-400 font-bold uppercase tracking-widest text-sm">Módulo Exclusivo</p>
                <p className="text-slate-500 text-xs mt-2 italic">Este módulo de programación de cruces es exclusivo para unidades de producción porcina.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fadeIn pb-20">
            {/* Action Bar */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-xl backdrop-blur-md">
                <div className="flex items-center space-x-4">
                    <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500 shadow-inner">
                        <Calendar size={28} />
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                    {/* Export Button */}
                    <button
                        onClick={handleExport}
                        className="flex items-center space-x-2 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all border border-slate-700"
                        title="Exportar a Excel (CSV)"
                    >
                        <Upload size={16} className="rotate-180" />
                        <span>Exportar</span>
                    </button>

                    {/* Smart Search */}
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                        <input
                            type="text"
                            placeholder="Buscar ID, Raza o Lote..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-sm font-bold text-white placeholder:text-slate-600 focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                        />
                    </div>

                    <select
                        value={selectedGranja}
                        onChange={(e) => {
                            setSelectedGranja(e.target.value);
                            setSelectedWeek('all');
                        }}
                        className="bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm font-bold text-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 transition-all min-w-[160px]"
                    >
                        <option value="all">Filtro: Todas Granjas</option>
                        <option value="EST">Establecida (EST)</option>
                        <option value="EXP">Expansión (EXP)</option>
                    </select>

                    <select
                        value={selectedYear}
                        onChange={(e) => {
                            setSelectedYear(e.target.value);
                            setSelectedWeek('all'); // Reset semana al cambiar año
                        }}
                        className="bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm font-bold text-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 transition-all min-w-[120px]"
                    >
                        {getAvailableYears().map(y => (
                            <option key={y} value={y}>Año {y}</option>
                        ))}
                    </select>

                    <select
                        value={selectedWeek}
                        onChange={(e) => setSelectedWeek(e.target.value)}
                        className="bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm font-bold text-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 transition-all min-w-[160px]"
                    >
                        <option value="all">Semanas: Todas</option>
                        {getUniqueWeeks().map(w => (
                            <option key={w} value={w}>Semana {w}</option>
                        ))}
                    </select>

                    <label className={`flex items-center space-x-2 px-5 py-3 rounded-xl border-2 border-dashed transition-all cursor-pointer ${selectedFile ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-700 hover:border-emerald-500 bg-slate-800/50 hover:bg-emerald-500/5'
                        }`}>
                        <Upload size={18} className={selectedFile ? 'text-emerald-500' : 'text-slate-500'} />
                        <span className="text-xs font-black text-white uppercase tracking-widest whitespace-nowrap">
                            {selectedFile ? selectedFile.name : 'Cargar Archivo'}
                        </span>
                        <input type="file" className="hidden" onChange={handleFileSelect} accept=".xlsx, .xls, .csv" disabled={isUploading} />
                    </label>

                    {selectedFile && (
                        <button
                            onClick={handleProcessFile}
                            disabled={isUploading}
                            className="flex items-center space-x-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg hover:shadow-emerald-500/20"
                        >
                            {isUploading ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={18} />}
                            <span>Ingresar al Sistema</span>
                        </button>
                    )}

                    {selectedWeek !== 'all' && (
                        <button
                            onClick={handleBulkSuggest}
                            disabled={isProcessing}
                            className="flex items-center space-x-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg hover:shadow-emerald-500/20"
                        >
                            {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <Beaker size={18} />}
                            <span>Procesar Apareamientos</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Progress & Notification Bar */}
            {uploadProgress && (
                <div className={`p-4 rounded-2xl border overflow-hidden relative shadow-lg animate-slideDown ${uploadProgress.status === 'success' ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400' :
                    uploadProgress.status === 'error' ? 'bg-rose-500/5 border-rose-500/20 text-rose-400' :
                        'bg-blue-500/5 border-blue-500/20 text-blue-400'
                    }`}>
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-3">
                            {uploadProgress.status === 'success' ? <CheckCircle2 size={20} /> :
                                uploadProgress.status === 'error' ? <AlertCircle size={20} /> :
                                    <Loader2 size={20} className="animate-spin" />}
                            <span className="text-sm font-bold tracking-tight">{uploadProgress.message}</span>
                        </div>
                        {uploadProgress.status === 'uploading' && (
                            <span className="text-xs font-black tracking-widest">{uploadProgress.percentage}%</span>
                        )}
                    </div>

                    <div className="w-full h-1.5 bg-slate-800/50 rounded-full mt-2 overflow-hidden">
                        <div
                            className={`h-full transition-all duration-300 rounded-full ${uploadProgress.status === 'success' ? 'bg-emerald-500' :
                                uploadProgress.status === 'error' ? 'bg-rose-500' :
                                    'bg-blue-500'
                                }`}
                            style={{ width: `${uploadProgress.percentage || (uploadProgress.status === 'error' ? 100 : 0)}%` }}
                        ></div>
                    </div>
                </div>
            )}

            {/* Data Table */}
            <div className="bg-slate-900/50 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden backdrop-blur-sm">
                <div className="p-6 border-b border-slate-800/50 flex justify-between items-center bg-slate-800/20">
                    <h3 className="text-white font-bold flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Hembras Programadas (Mostrando {filteredFemales.length})
                    </h3>

                    {/* Paginator */}
                    {totalPages > 1 && (
                        <div className="flex items-center gap-4 bg-slate-900/80 p-1.5 rounded-xl border border-slate-700/50 shadow-inner">
                            <button
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 disabled:opacity-20 transition-all"
                            >
                                <ArrowRight size={16} className="rotate-180" />
                            </button>
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">
                                Página {currentPage} <span className="text-slate-700">/</span> {totalPages}
                            </span>
                            <button
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 disabled:opacity-20 transition-all"
                            >
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    )}
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-800/40">
                            <tr>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-800/50">Hembra Programada</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-800/50">Semana</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-800/50">Datos Celo</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-800/50">Sugerencias STUD (Múltiples)</th>
                                <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-800/50 text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/30">
                            {isLoading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-20 text-center">
                                        <div className="animate-pulse space-y-4">
                                            <div className="h-4 w-48 bg-slate-800 mx-auto rounded"></div>
                                            <div className="text-slate-600 font-bold text-xs uppercase tracking-[0.25em]">Consultando base de datos...</div>
                                        </div>
                                    </td>
                                </tr>
                            ) : paginatedFemales.length > 0 ? (
                                paginatedFemales.map((female) => (
                                    <tr key={female.id} className="hover:bg-slate-800/20 transition-all group">
                                        <td className="px-6 py-5">
                                            <div className="flex flex-col">
                                                <span className="text-white font-black text-lg tracking-tight group-hover:text-emerald-400 transition-colors uppercase">{female.id_animal}</span>
                                                <div className="flex items-center text-[10px] text-slate-500 font-bold uppercase tracking-wider space-x-2 mt-0.5">
                                                    <span className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">{female.raza || 'N/A'}</span>
                                                    <span>Lote: {female.lote || '---'}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex flex-col">
                                                <span className="text-emerald-500 font-black text-sm tracking-tighter">Semana {female.sem_prog}</span>
                                                <span className="text-[10px] text-slate-600 uppercase font-bold">Planificación</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="space-y-1.5">
                                                <div className="flex items-center text-xs text-slate-300 font-bold">
                                                    <Calendar size={12} className="mr-1.5 text-slate-500" />
                                                    {female.fecha_celo ? new Date(female.fecha_celo).toLocaleDateString() : 'Pendiente'}
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className="text-[9px] font-black bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded uppercase tracking-tighter">{female.peso}kg</span>
                                                    <span className="text-[9px] font-black bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded uppercase tracking-tighter">Edad: {female.edad}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex flex-wrap gap-2">
                                                {female.sugerencias && female.sugerencias.length > 0 ? (
                                                    female.sugerencias.map((sug) => {
                                                        const rankVal = sug.rank || 1;
                                                        const consangVal = parseFloat(sug.consanguinidad_esperada || 0);
                                                        return (
                                                            <div key={sug.id} className="bg-slate-800/80 border border-slate-700/50 rounded-xl p-2.5 flex flex-col min-w-[120px] hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all shadow-sm">
                                                                <div className="flex items-center justify-between space-x-2">
                                                                    <span className="text-white font-black text-[11px] uppercase">{sug.macho_id_animal}</span>
                                                                    <span className={`text-[9px] font-black px-1 rounded ${rankVal === 1 ? 'bg-amber-500 text-amber-950' :
                                                                        rankVal === 2 ? 'bg-slate-300 text-slate-900' :
                                                                            'bg-orange-500/20 text-orange-400'
                                                                        }`}>Rank {rankVal}</span>
                                                                </div>
                                                                <div className="flex items-center justify-between mt-1 text-[10px]">
                                                                    <span className="text-slate-500 font-bold">F. Consang</span>
                                                                    <span className={`font-black ${consangVal > 0.06 ? 'text-rose-400' : 'text-emerald-400'}`}>
                                                                        {(consangVal * 100).toFixed(3)}%
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        );
                                                    })
                                                ) : (

                                                    <div className="flex items-center space-x-2 text-slate-600">
                                                        <Dna size={14} className="opacity-50" />
                                                        <span className="text-[10px] italic font-black uppercase tracking-widest">Esperando Proceso</span>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 text-right">
                                            <button
                                                onClick={() => setEditingFemale(female)}
                                                className="bg-slate-800 hover:bg-emerald-600 text-slate-400 hover:text-white p-2.5 rounded-xl transition-all border border-slate-700 hover:border-emerald-500 shadow-sm"
                                                title="Editar Datos"
                                            >
                                                <UserPlus size={20} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5" className="px-6 py-32 text-center">
                                        <div className="max-w-xs mx-auto animate-pulse">
                                            <Search className="mx-auto text-slate-800 mb-6" size={64} />
                                            <p className="text-slate-500 font-black uppercase tracking-[0.3em] text-sm">Sin Resultados</p>
                                            <p className="text-slate-600 text-xs mt-3 italic font-medium leading-relaxed">No se encontraron hembras que coincidan con la búsqueda o la semana seleccionada.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal for Editing */}
            {editingFemale && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl animate-fadeIn">
                    <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-zoomIn">
                        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-800/30">
                            <div>
                                <h3 className="text-xl font-black text-white">Editar Hembra Programada</h3>
                                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">ID: {editingFemale.id_animal}</p>
                            </div>
                            <button
                                onClick={() => setEditingFemale(null)}
                                className="text-slate-500 hover:text-white transition-colors p-2 hover:bg-slate-800 rounded-xl"
                            >
                                <AlertCircle className="rotate-45" size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleUpdateFemale} className="p-8 space-y-6">
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">Lote</label>
                                    <input
                                        type="text" value={editingFemale.lote || ''}
                                        onChange={(e) => setEditingFemale({ ...editingFemale, lote: e.target.value })}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white font-bold text-sm outline-none focus:ring-2 focus:ring-emerald-500/50"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">Raza</label>
                                    <input
                                        type="text" value={editingFemale.raza || ''}
                                        onChange={(e) => setEditingFemale({ ...editingFemale, raza: e.target.value })}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white font-bold text-sm outline-none focus:ring-2 focus:ring-emerald-500/50"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">Peso (kg)</label>
                                    <input
                                        type="number" value={editingFemale.peso || ''}
                                        onChange={(e) => setEditingFemale({ ...editingFemale, peso: e.target.value })}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white font-bold text-sm outline-none focus:ring-2 focus:ring-emerald-500/50"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">Semanas Prog.</label>
                                    <input
                                        type="text" value={editingFemale.sem_prog || ''}
                                        onChange={(e) => setEditingFemale({ ...editingFemale, sem_prog: e.target.value })}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white font-bold text-sm outline-none focus:ring-2 focus:ring-emerald-500/50"
                                    />
                                </div>
                                <div className="space-y-2 col-span-2">
                                    <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest pl-1">Ubicación Actual</label>
                                    <input
                                        type="text" value={editingFemale.ubicacion || ''}
                                        onChange={(e) => setEditingFemale({ ...editingFemale, ubicacion: e.target.value })}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white font-bold text-sm outline-none focus:ring-2 focus:ring-emerald-500/50"
                                    />
                                </div>
                            </div>

                            <div className="flex space-x-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setEditingFemale(null)}
                                    className="flex-1 px-6 py-4 rounded-2xl bg-slate-800 text-slate-400 font-bold uppercase text-xs tracking-widest hover:bg-slate-700 transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 px-6 py-4 rounded-2xl bg-emerald-600 text-white font-black uppercase text-xs tracking-[0.2em] hover:bg-emerald-500 transition-all shadow-lg hover:shadow-emerald-500/20"
                                >
                                    Guardar Cambios
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Info Card */}
            <div className="bg-blue-600/5 border border-blue-500/10 p-8 rounded-3xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-8 text-blue-500/10 -rotate-12 group-hover:rotate-0 transition-transform duration-700">
                    <Beaker size={120} />
                </div>
                <div className="flex items-start space-x-6 relative z-10">
                    <div className="p-4 bg-blue-500/10 rounded-2xl text-blue-500 shadow-inner">
                        <Dna size={32} />
                    </div>
                    <div className="max-w-3xl">
                        <h4 className="text-blue-400 font-black text-sm uppercase tracking-[0.2em]">Inteligencia Genética STUD</h4>
                        <p className="text-slate-400 text-xs leading-relaxed mt-3 font-medium">
                            El sistema procesa automáticamente la genealogía completa para sugerir los 4 mejores machos **STUD**.
                            Un solo animal puede tener múltiples sugerencias dependiendo de la disponibilidad de semen.
                            Use el buscador inteligente para filtrar por identificación o lote y la acción rápida de **"Procesar Apareamientos"**
                            para recalcular todos los cruces de la semana de un solo golpe.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BreedingProgram;
