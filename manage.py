#!/usr/bin/env python
import os
import sys

if __name__ == "__main__":
    # AUTO-ACTIVATE .VENV: Restart with .venv python if available and not already used
    venv_python = os.path.abspath(os.path.join(os.path.dirname(__file__), '.venv', 'Scripts', 'python.exe'))
    if os.path.exists(venv_python) and sys.executable.lower() != venv_python.lower():
        # print(f"--- Re-launching with .venv python: {venv_python} ---")
        os.execv(venv_python, [venv_python] + sys.argv)

    # Add the backend directory to sys.path
    backend_path = os.path.abspath(os.path.join(os.path.dirname(__file__), 'backend'))
    sys.path.insert(0, backend_path)
    
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed/active?"
        ) from exc
    execute_from_command_line(sys.argv)
