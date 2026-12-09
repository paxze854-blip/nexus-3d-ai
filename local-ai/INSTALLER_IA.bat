@echo off
setlocal
cd /d "%~dp0"
echo ============================================
echo NEXUS 3D - Installation IA locale CPU
echo ============================================
where py >nul 2>nul
if errorlevel 1 (
  echo Python introuvable. Installe Python 3.10 x64 depuis python.org puis relance.
  pause
  exit /b 1
)
if not exist ".venv\Scripts\python.exe" py -3.10 -m venv .venv
if errorlevel 1 goto error
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip setuptools wheel
if errorlevel 1 goto error
python -m pip install fastapi uvicorn python-multipart
if errorlevel 1 goto error
if not exist "TripoSR\run.py" (
  git clone --depth 1 https://github.com/VAST-AI-Research/TripoSR.git TripoSR
  if errorlevel 1 (
    echo Git introuvable ou clonage impossible. Installe Git for Windows.
    goto error
  )
)
echo [1/4] Installation de PyTorch CPU...
python -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
if errorlevel 1 goto error
echo [2/4] Installation des dependances TripoSR...
python -m pip install "omegaconf==2.3.0" "Pillow==10.1.0" "einops==0.7.0" "transformers==4.35.0" "trimesh==4.0.5" rembg huggingface-hub "imageio[ffmpeg]" "xatlas==0.0.9" "moderngl==5.10.0"
if errorlevel 1 goto error
echo [3/4] Installation des outils de compilation natifs...
python -m pip install --upgrade "scikit-build-core>=0.10" "pybind11>=2.12" "cmake>=3.24" ninja
if errorlevel 1 goto error
for /f "delims=" %%i in ('python -c "import pybind11; print(pybind11.get_cmake_dir())"') do set PYBIND11_CMAKE=%%i
if not defined PYBIND11_CMAKE goto error
set CMAKE_PREFIX_PATH=%PYBIND11_CMAKE%
set pybind11_DIR=%PYBIND11_CMAKE%
set CMAKE_BUILD_PARALLEL_LEVEL=2
set MAX_JOBS=2
echo [4/4] Compilation de torchmcubes pour PyTorch CPU...
python -m pip install --no-build-isolation --no-cache-dir -v git+https://github.com/tatsy/torchmcubes.git
if errorlevel 1 goto error
python -c "import torch; from torchmcubes import marching_cubes; print('PyTorch:',torch.__version__); print('CUDA disponible:',torch.cuda.is_available()); print('torchmcubes:',marching_cubes)"
if errorlevel 1 goto error
python -c "import xatlas, rembg, onnxruntime; print('Dependances runtime OK')"
if errorlevel 1 goto error
echo.
echo Installation CPU terminee. Lance DEMARRER_IA.bat.
pause
exit /b 0

:error
echo.
echo ECHEC pendant l'installation.
echo Consulte INSTALLATION.md et conserve le message d'erreur ci-dessus.
echo Si torchmcubes echoue, verifie Visual Studio Build Tools et CMake.
pause
exit /b 1
