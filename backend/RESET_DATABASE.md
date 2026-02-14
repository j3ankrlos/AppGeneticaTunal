# Reset Database Script for GeneticaTunal

This script will:
1. Delete the current `db.sqlite3` file.
2. Clean all migration files (except `__init__.py`).
3. Re-generate migrations.
4. Apply migrations.

### How to use:
Open a PowerShell terminal in the `backend` directory and run:

```powershell
# 1. Delete DB
Remove-Item -Path "db.sqlite3" -ErrorAction SilentlyContinue

# 2. Clean migrations (keep __init__.py)
Get-ChildItem -Path "*/migrations/*.py" -Exclude "__init__.py" | Remove-Item

# 3. Create new migrations
python manage.py makemigrations authentication organization

# 4. Migrate
python manage.py migrate

# 5. Create superuser (Optional)
# python manage.py createsuperuser --username admin --email admin@example.com
```
