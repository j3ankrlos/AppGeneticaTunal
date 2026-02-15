@echo off
setlocal
title GeneticaTunal ERP - Lanzador Portatil

echo ======================================================
echo          GeneticaTunal ERP - Lanzador Portatil
echo ======================================================
echo.

:: 1. Determinar el ejecutable de Python
set PYTHON_EXE=python
if exist "python_runtime\python.exe" (
    set PYTHON_EXE="%~dp0python_runtime\python.exe"
    echo [+] Usando Python Portable detectado en python_runtime.
) else (
    echo [!] No se detecto python_runtime. Buscando Python en el sistema...
    where python >nul 2>nul
    if %errorlevel% neq 0 (
        echo [X] ERROR: No se encontro Python. Por favor, instala Python o coloca una version portable en la carpeta 'python_runtime'.
        pause
        exit /b
    )
)

:: 2. Configurar Entorno Virtual local
cd /d "%~dp0"
if not exist ".venv" (
    echo [+] Creando entorno virtual local por primera vez...
    %PYTHON_EXE% -m venv .venv
    if %errorlevel% neq 0 (
        echo [X] ERROR: No se pudo crear el entorno virtual.
        pause
        exit /b
    )
)

:: 3. Activar y verificar dependencias
echo [+] Verificando y actualizando dependencias (esto puede tardar la primera vez)...
call .venv\Scripts\activate
python -m pip install --upgrade pip >nul 2>nul
pip install -r backend\requirements.txt >nul 2>nul

:: 4. Verificar compilacion del Frontend
if not exist "frontend\dist\index.html" (
    echo [!] ADVERTENCIA: No se encontro la version compilada del Frontend (dist).
    echo [!] Si eres desarrollador, ejecuta 'npm run build' en la carpeta frontend.
    echo [!] Si eres usuario final, el paquete podria estar incompleto.
    echo.
    pause
)

:: 5. Iniciar Servidor en segundo plano y abrir navegador
echo [+] Iniciando el sistema...
cd backend
python manage.py makemigrations >nul 2>nul
python manage.py migrate >nul 2>nul

echo [+] El sistema estara listo en unos segundos.
echo [+] No cierres esta ventana mientras uses el programa.
echo.

:: Abrir navegador despues de un pequeño retardo
start "" "http://localhost:8000"

:: Lanzar Django
python manage.py runserver 8000

pause
