import React, { useState } from 'react';
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle, Loader, Info } from 'lucide-react';
import alert from '../../utils/alert';

const PedigreeUpload = ({ unitId, setUnitId }) => {
    const [units, setUnits] = useState([]);
    const [selectedUnit, setSelectedUnit] = useState(unitId || '');
    const [file, setFile] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadStats, setUploadStats] = useState(null);

    React.useEffect(() => {
        fetch('http://localhost:8000/api/unidades-produccion/')
            .then(res => res.json())
            .then(data => setUnits(data.results || data))
            .catch(err => console.error("Error fetching units:", err));
    }, []);

    const getUnitSpecies = () => {
        if (!selectedUnit) return 'seleccione_unidad';
        const unit = units.find(u => u.id === parseInt(selectedUnit));
        return unit?.especie_nombre?.toLowerCase() || 'porcina';
    };

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            if (selectedFile.type !== "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" &&
                selectedFile.type !== "application/vnd.ms-excel") {
                alert.error('Formato Inválido', 'Por favor selecciona un archivo Excel (.xlsx o .xls)');
                return;
            }
            setFile(selectedFile);
            setUploadStats(null);
        }
    };

    const [uploadProgress, setUploadProgress] = useState(0);
    const [statusMessage, setStatusMessage] = useState('');

    const handleUpload = async () => {
        if (!file) return;

        if (!selectedUnit) {
            alert.error('Unidad No Seleccionada', 'Por favor selecciona una Unidad de Producción antes de iniciar la carga.');
            return;
        }

        const result = await alert.confirm(
            '¿Iniciar Carga Masiva?',
            `Se procesará el archivo "${file.name}".Esto puede tomar unos momentos.`
        );

        if (result.isConfirmed) {
            setIsUploading(true);
            setUploadProgress(0);
            setStatusMessage('Iniciando carga...');
            setUploadStats(null);

            const formData = new FormData();
            formData.append('file', file);
            if (selectedUnit) {
                formData.append('unidad_id', selectedUnit);
            }

            try {
                const response = await fetch('http://localhost:8000/api/animales/upload_excel/', {
                    method: 'POST',
                    body: formData,
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(errorText || 'Error en el servidor');
                }

                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let buffer = '';

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split('\n');
                    buffer = lines.pop(); // Keep partial line in buffer

                    for (const line of lines) {
                        if (!line.trim()) continue;
                        try {
                            const data = JSON.parse(line);

                            if (data.status === 'processing') {
                                setStatusMessage(data.message);
                                if (data.total_rows > 0) {
                                    const percent = Math.round((data.current_row / data.total_rows) * 100);
                                    setUploadProgress(percent || 0);
                                }
                            } else if (data.status === 'loading') {
                                setStatusMessage(data.message);
                            } else if (data.status === 'complete') {
                                setUploadStats(data.stats);
                                setUploadProgress(100);
                                setStatusMessage('Carga completada.');
                                alert.success('Carga Exitosa', `Se procesaron ${data.stats.total_processed} registros correctamente.`);
                                setFile(null);
                            } else if (data.status === 'error') {
                                alert.error('Error en la Carga', data.message);
                                setIsUploading(false);
                                return;
                            }
                        } catch (e) {
                            console.error("Error parsing stream line:", e);
                        }
                    }
                }
            } catch (error) {
                console.error("Upload error:", error);
                alert.error('Error de Conexión', error.message || 'No se pudo conectar con el servidor.');
            } finally {
                setIsUploading(false);
            }
        }
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header */}
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl">
                <h2 className="text-2xl font-bold text-white flex items-center">
                    <FileSpreadsheet className="mr-3 text-emerald-400" size={28} />
                    Carga Masiva de Pedigree
                </h2>
                <p className="text-slate-400 mt-1">Importe registros de animales desde archivos Excel estandarizados.</p>

                <div className="mt-6 flex items-center bg-slate-800 rounded-xl px-4 border border-slate-700 focus-within:ring-2 focus-within:ring-emerald-500 transition-all shadow-inner max-w-md">
                    <Info size={18} className="text-slate-500 mr-2" />
                    <select
                        value={selectedUnit}
                        onChange={(e) => {
                            const val = e.target.value;
                            setSelectedUnit(val);
                            if (setUnitId) {
                                setUnitId(val === '' ? 'all' : val);
                            }
                        }}
                        className="bg-slate-800 py-3 text-white outline-none w-full cursor-pointer"
                    >
                        <option value="">Seleccione Unidad de Producción (Obligatorio)</option>
                        {units.map(unit => (
                            <option key={unit.id} value={unit.id}>
                                {unit.nombre} {unit.especie_nombre ? `(${unit.especie_nombre})` : ''}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Upload Area */}
                <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl flex flex-col justify-center items-center min-h-[400px]">
                    <div className={`w - full max - w - md p - 8 border - 2 border - dashed rounded - 2xl transition - all text - center ${file ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-slate-700 hover:border-slate-500 bg-slate-800/20'
                        } `}>
                        <input
                            type="file"
                            id="file-upload"
                            className="hidden"
                            accept=".xlsx, .xls"
                            onChange={handleFileChange}
                            disabled={isUploading}
                        />

                        <label htmlFor="file-upload" className="cursor-pointer block">
                            {file ? (
                                <FileSpreadsheet size={64} className="mx-auto text-emerald-500 mb-4" />
                            ) : (
                                <Upload size={64} className="mx-auto text-slate-600 mb-4" />
                            )}

                            <h3 className="text-lg font-bold text-white mb-2">
                                {file ? file.name : 'Seleccionar Archivo Excel'}
                            </h3>
                            <p className="text-sm text-slate-400">
                                {file ?
                                    `${(file.size / 1024).toFixed(2)} KB` :
                                    'Arrastre y suelte o haga clic para buscar'
                                }
                            </p>
                        </label>
                    </div>

                    {file && (
                        <div className="w-full max-w-md space-y-3 mt-8">
                            {isUploading && (
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center text-xs font-semibold">
                                        <span className="text-emerald-400 animate-pulse">{statusMessage}</span>
                                        <span className="text-slate-500">{uploadProgress}%</span>
                                    </div>
                                    <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700 shadow-inner">
                                        <div
                                            className="bg-emerald-500 h-full transition-all duration-300 ease-out shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                                            style={{ width: `${uploadProgress}% ` }}
                                        />
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={handleUpload}
                                disabled={isUploading}
                                className={`w - full py - 4 rounded - xl font - bold flex items - center justify - center transition - all ${isUploading
                                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                                        : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/20'
                                    } `}
                            >
                                {isUploading ? (
                                    <><Loader className="animate-spin mr-2" size={20} /> Procesando...</>
                                ) : (
                                    <><CheckCircle className="mr-2" size={20} /> Iniciar Importación</>
                                )}
                            </button>
                        </div>
                    )}
                </div>

                {/* Instructions / Stats */}
                <div className="space-y-6">
                    {uploadStats ? (
                        <div className="bg-slate-900 border border-emerald-500/30 p-8 rounded-2xl shadow-xl animate-scaleIn">
                            <h3 className="text-xl font-bold text-white mb-6 flex items-center">
                                <CheckCircle className="mr-3 text-emerald-400" size={24} /> Resumen de Carga
                            </h3>
                            <div className="space-y-4">
                                <div className="flex justify-between p-4 bg-slate-800 rounded-lg">
                                    <span className="text-slate-400">Total Procesados</span>
                                    <span className="font-bold text-white text-lg">{uploadStats.total_processed}</span>
                                </div>
                                <div className="flex justify-between p-4 bg-slate-800 rounded-lg">
                                    <span className="text-slate-400">Nuevos Registros</span>
                                    <span className="font-bold text-emerald-400 text-lg">{uploadStats.created}</span>
                                </div>
                                <div className="flex justify-between p-4 bg-slate-800 rounded-lg">
                                    <span className="text-slate-400">Actualizados</span>
                                    <span className="font-bold text-blue-400 text-lg">{uploadStats.updated}</span>
                                </div>
                                <div className="flex justify-between p-4 bg-slate-800 rounded-lg">
                                    <span className="text-slate-400">Pasaron a Descarte</span>
                                    <span className="font-bold text-amber-500 text-lg">{uploadStats.deactivated || 0}</span>
                                </div>
                                {uploadStats.errors?.length > 0 && (
                                    <div className="mt-4 p-4 bg-rose-500/10 border border-rose-500/20 rounded-lg">
                                        <h4 className="font-bold text-rose-400 mb-2 flex items-center">
                                            <AlertCircle size={16} className="mr-2" /> Errores ({uploadStats.errors.length})
                                        </h4>
                                        <ul className="text-sm text-rose-300 max-h-40 overflow-y-auto list-disc pl-4 space-y-1">
                                            {uploadStats.errors.map((err, i) => (
                                                <li key={i}>{err}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                            <button
                                onClick={() => { setFile(null); setUploadStats(null); }}
                                className="w-full mt-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-bold transition-all"
                            >
                                Cargar Otro Archivo
                            </button>
                        </div>
                    ) : (
                        <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl h-full">
                            <h3 className="text-xl font-bold text-white mb-6">Instrucciones de Formato</h3>
                            <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
                                {!selectedUnit ? (
                                    <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-center text-amber-400">
                                        <Info size={20} className="mr-3 flex-shrink-0" />
                                        <p>Seleccione una <b>Unidad de Producción</b> arriba para ver los encabezados exactos que requiere su especie.</p>
                                    </div>
                                ) : (
                                    <>
                                        <p>El archivo Excel debe contener una hoja con los siguientes encabezados exactos en la primera fila:</p>

                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-xs border border-slate-700 rounded-lg overflow-hidden">
                                                <thead className="bg-slate-800">
                                                    <tr>
                                                        <th className="p-2 border-b border-slate-700 font-bold text-emerald-400">Columna</th>
                                                        <th className="p-2 border-b border-slate-700 font-bold text-emerald-400">Descripción</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-800">
                                                    <tr><td className="p-2 font-mono">IdAnimal</td><td className="p-2 text-slate-400">Identificador único <span className="text-rose-500 font-bold">(Obligatorio)</span></td></tr>
                                                    <tr><td className="p-2 font-mono">Raza</td><td className="p-2 text-slate-400">Nombre de la raza <span className="text-rose-500 font-bold">(Obligatorio)</span></td></tr>
                                                    <tr><td className="p-2 font-mono">Sexo</td><td className="p-2 text-slate-400">'M' (Macho) o 'H' (Hembra) <span className="text-rose-500 font-bold">(Obligatorio)</span></td></tr>
                                                    <tr><td className="p-2 font-mono">FechaNacimiento</td><td className="p-2 text-slate-400">Formato YYYY-MM-DD <span className="text-rose-500 font-bold">(Obligatorio)</span></td></tr>
                                                    <tr><td className="p-2 font-mono">IdPadre</td><td className="p-2 text-slate-400">ID del padre (Vacío si no existe) <span className="text-rose-500 font-bold">(Obligatorio)</span></td></tr>

                                                    {getUnitSpecies() === 'porcina' && (
                                                        <tr><td className="p-2 font-mono text-emerald-400">RazaPadre</td><td className="p-2 text-slate-400 italic">Raza del padre (Exclusivo Porcina)</td></tr>
                                                    )}

                                                    <tr><td className="p-2 font-mono">IdMadre</td><td className="p-2 text-slate-400">ID de la madre (Vacía si no existe) <span className="text-rose-500 font-bold">(Obligatorio)</span></td></tr>

                                                    {getUnitSpecies() === 'porcina' && (
                                                        <tr><td className="p-2 font-mono text-emerald-400">RazaMadre</td><td className="p-2 text-slate-400 italic">Raza de la madre (Exclusivo Porcina)</td></tr>
                                                    )}

                                                    <tr><td className="p-2 font-mono">Especie</td><td className="p-2 text-slate-400">Ej: Porcina, Bovina, Caprina <span className="text-rose-500 font-bold">(Obligatorio)</span></td></tr>
                                                    <tr><td className="p-2 font-mono">UnidadProduccion</td><td className="p-2 text-slate-400">Nombre de la unidad de origen <span className="text-rose-500 font-bold">(Obligatorio)</span></td></tr>

                                                    {getUnitSpecies() === 'porcina' && (
                                                        <tr><td className="p-2 font-mono text-emerald-400">Piara</td><td className="p-2 text-slate-400 italic">Grupo o lote (Exclusivo Porcina)</td></tr>
                                                    )}

                                                    <tr><td className="p-2 font-mono">Ubicacion</td><td className="p-2 text-slate-400">Corral o ubicación física</td></tr>
                                                    <tr><td className="p-2 font-mono">Estatus</td><td className="p-2 text-slate-400">Activo, Inactivo, Vendido, Muerto <span className="text-rose-500 font-bold">(Obligatorio)</span></td></tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </>
                                )}

                                <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg mt-4">
                                    <h4 className="font-bold text-blue-400 flex items-center mb-1">
                                        <Info size={16} className="mr-2" /> Nota Importante
                                    </h4>
                                    <p className="text-xs text-blue-300">
                                        El sistema intentará crear automáticamente las Razas asignándolas a una especie por defecto si no existen.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PedigreeUpload;
