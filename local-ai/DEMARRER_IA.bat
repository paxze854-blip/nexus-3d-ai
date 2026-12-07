@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo Lance d'abord INSTALLER_IA.bat
  pause
  exit /b 1
)
call .venv\Scripts\activate.bat
python -m uvicorn server:app --host 127.0.0.1 --port 7861
