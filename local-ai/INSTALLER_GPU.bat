@echo off
setlocal
cd /d "%~dp0"
echo ============================================
echo NEXUS 3D - Installation GPU NVIDIA (optionnelle)
echo ============================================
if not exist ".venv\Scripts\python.exe" (
  echo Environnement local absent. Lance d'abord INSTALLER_IA.bat.
  pause
  exit /b 1
)
call .venv\Scripts\activate.bat
where nvcc >nul 2>nul
if errorlevel 1 (
  echo CUDA Toolkit introuvable : nvcc n'est pas dans le PATH.
  echo Installe CUDA Toolkit 12.x avec Visual Studio Build Tools,
  echo puis ouvre une nouvelle fenetre CMD et relance ce fichier.
  pause
  exit /b 1
)
echo [1/4] Remplacement de PyTorch CPU par PyTorch CUDA 12.4...
python -m pip uninstall -y torch torchvision torchaudio torchmcubes
python -m pip install torch==2.6.0 torchvision==0.21.0 --index-url https://download.pytorch.org/whl/cu124
if errorlevel 1 goto error
python -c "import torch; assert torch.cuda.is_available(), 'CUDA non disponible'; print('PyTorch:',torch.__version__); print('GPU:',torch.cuda.get_device_name(0))"
if errorlevel 1 goto error
echo [2/4] Installation des outils CMake et pybind11...
python -m pip install --upgrade "scikit-build-core>=0.10" "pybind11>=2.12" "cmake>=3.24" ninja
if errorlevel 1 goto error
for /f "delims=" %%i in ('python -c "import pybind11; print(pybind11.get_cmake_dir())"') do set PYBIND11_CMAKE=%%i
if not defined PYBIND11_CMAKE goto error
set CMAKE_PREFIX_PATH=%PYBIND11_CMAKE%
set pybind11_DIR=%PYBIND11_CMAKE%
set CMAKE_BUILD_PARALLEL_LEVEL=2
set MAX_JOBS=2
set TORCH_CUDA_ARCH_LIST=6.1
echo [3/4] Compilation de torchmcubes pour GTX 1060 architecture 6.1...
python -m pip install --no-build-isolation --no-cache-dir -v git+https://github.com/tatsy/torchmcubes.git
if errorlevel 1 goto error
echo [4/4] Verification de l'extension CUDA...
python -c "import torch; from torchmcubes import marching_cubes; assert torch.cuda.is_available(); print('GPU:',torch.cuda.get_device_name(0)); print('torchmcubes:',marching_cubes)"
if errorlevel 1 goto error
echo.
echo Installation GPU terminee. Lance DEMARRER_IA.bat.
echo Si le GPU manque de VRAM, NEXUS retentera sur CPU.
pause
exit /b 0

:error
echo.
echo ECHEC pendant l'installation GPU.
echo Consulte INSTALLATION.md et conserve le message d'erreur ci-dessus.
echo Tu peux revenir au mode CPU en relancant INSTALLER_IA.bat.
pause
exit /b 1
