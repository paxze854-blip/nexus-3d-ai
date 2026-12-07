@echo off
setlocal
cd /d "%~dp0"
echo ============================================
echo NEXUS 3D - Installation du moteur IA local
echo ============================================
where py >nul 2>nul
if errorlevel 1 (
  echo Python introuvable. Installe Python 3.10 x64 depuis python.org puis relance.
  pause
  exit /b 1
)
if not exist ".venv\Scripts\python.exe" py -3.10 -m venv .venv
if errorlevel 1 (
  echo Impossible de creer l'environnement Python 3.10.
  echo Installe Python 3.10 x64 et coche "Add Python to PATH".
  pause
  exit /b 1
)
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip setuptools wheel
python -m pip install fastapi uvicorn python-multipart
if not exist "TripoSR\run.py" (
  git clone https://github.com/VAST-AI-Research/TripoSR.git TripoSR
  if errorlevel 1 (
    echo Git introuvable ou clonage impossible. Installe Git for Windows.
    pause
    exit /b 1
  )
)
echo Installation de PyTorch CPU (compatible avec une petite VRAM).
python -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
python -m pip install -r TripoSR\requirements.txt
echo.
echo Installation terminee. Consulte INSTALLATION.md avant le premier lancement.
pause
