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
  echo Installe CUDA Toolkit 12.x avec l'integration Visual Studio,
  echo puis ouvre une nouvelle fenetre CMD et relance ce fichier.
  echo Le pilote NVIDIA seul ne suffit pas pour compiler torchmcubes en CUDA.
  pause
  exit /b 1
)
echo [1/4] Suppression de PyTorch CPU et de torchmcubes existants...
python -m pip uninstall -y torch torchvision torchaudio torchmcubes
if errorlevel 1 goto error
echo [2/4] Installation de PyTorch CUDA 12.4...
python -m pip install torch==2.6.0 torchvision==0.21.0 --index-url https://download.pytorch.org/whl/cu124
if errorlevel 1 goto error
python -c "import torch; print('PyTorch:',torch.__version__); print('CUDA:',torch.cuda.is_available()); print('GPU:',torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'indisponible')"
if errorlevel 1 goto error
python -c "import torch; assert torch.cuda.is_available(), 'CUDA non disponible : verifie le pilote NVIDIA et sa compatibilite.'"
if errorlevel 1 goto error
echo [3/4] Installation des dependances TripoSR...
python -m pip install omegaconf==2.3.0 Pillow==10.1.0 einops==0.7.0 transformers==4.35.0 trimesh==4.0.5 rembg huggingface-hub "imageio[ffmpeg]" gradio xatlas==0.0.9 moderngl==5.10.0
if errorlevel 1 goto error
python -m pip install "cmake>=3.24" scikit-build-core pybind11
if errorlevel 1 goto error
echo [4/4] Compilation de torchmcubes pour GTX 1060 (architecture 6.1)...
set TORCH_CUDA_ARCH_LIST=6.1
python -m pip install --no-build-isolation git+https://github.com/tatsy/torchmcubes.git
if errorlevel 1 goto error
echo.
echo Installation GPU terminee. Teste le serveur avec DEMARRER_IA.bat.
echo Si TripoSR manque de VRAM pendant la generation, NEXUS retentera sur CPU.
pause
exit /b 0

:error
echo.
echo ECHEC pendant l'installation GPU.
echo Tu peux revenir au mode CPU en relancant INSTALLER_IA.bat.
pause
exit /b 1
