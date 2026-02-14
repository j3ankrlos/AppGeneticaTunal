import os
import shutil
from pathlib import Path

def reset_db():
    backend_dir = Path(__file__).resolve().parent
    
    print("--- Iniciando Reinicio de Base de Datos ---")
    
    # 1. Borrar DB
    db_file = backend_dir / "db.sqlite3"
    if db_file.exists():
        print(f"Borrando {db_file}...")
        os.remove(db_file)
    
    # 2. Limpiar migraciones
    apps = ["authentication", "organization"]
    for app in apps:
        mig_dir = backend_dir / app / "migrations"
        if mig_dir.exists():
            print(f"Limpiando migraciones en {app}...")
            for f in mig_dir.glob("*.py"):
                if f.name != "__init__.py":
                    os.remove(f)
    
    # 3. Ejecutar comandos Django
    print("Ejecutando makemigrations...")
    os.system("python manage.py makemigrations authentication organization")
    
    print("Ejecutando migrate...")
    os.system("python manage.py migrate")
    
    print("Cargando datos iniciales (Seed)...")
    os.system("python manage.py seed_data")
    
    print("\n--- Reinicio Completado ---")
    print("Ahora puedes crear un superusuario con: python manage.py createsuperuser")

if __name__ == "__main__":
    reset_db()
