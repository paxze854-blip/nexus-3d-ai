import os
import subprocess
import sys
import tempfile
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

ROOT = Path(__file__).resolve().parent
TRIPOSR_DIR = Path(os.environ.get("TRIPOSR_DIR", ROOT / "TripoSR")).resolve()
PYTHON = sys.executable
app = FastAPI(title="NEXUS local 3D AI", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173",
                   "https://paxze854-blip.github.io"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    run_script = TRIPOSR_DIR / "run.py"
    return {
        "ready": run_script.exists(),
        "engine": "TripoSR" if run_script.exists() else "not-installed",
        "device": "CPU (mode compatible mémoire limitée)",
        "message": "Moteur trouvé." if run_script.exists()
                   else "Installe TripoSR dans le dossier local-ai/TripoSR.",
    }


@app.post("/generate")
async def generate(image: UploadFile = File(...)):
    if not (TRIPOSR_DIR / "run.py").exists():
        raise HTTPException(503, "TripoSR n'est pas installé. Consulte local-ai/INSTALLATION.md.")
    suffix = Path(image.filename or "image.png").suffix.lower()
    if suffix not in {".png", ".jpg", ".jpeg", ".webp", ".bmp"}:
        raise HTTPException(415, "Formats acceptés : PNG, JPG, WEBP ou BMP.")
    payload = await image.read()
    if not payload or len(payload) > 12 * 1024 * 1024:
        raise HTTPException(413, "Image vide ou trop volumineuse (limite 12 Mo).")

    with tempfile.TemporaryDirectory(prefix="nexus3d_") as tmp:
        work = Path(tmp)
        input_path = work / "source.png"
        output_dir = work / "output"
        from PIL import Image
        from io import BytesIO
        with Image.open(BytesIO(payload)) as source:
            source = source.convert('RGB')
            source.thumbnail((1024, 1024))
            source.save(input_path, format='PNG')
        command = [
            PYTHON, str(TRIPOSR_DIR / "run.py"), str(input_path),
            "--device", "cpu",
            "--chunk-size", "512",
            "--mc-resolution", "128",
            "--model-save-format", "glb",
            "--output-dir", str(output_dir),
        ]
        try:
            result = subprocess.run(
                command, cwd=str(TRIPOSR_DIR), capture_output=True,
                text=True, timeout=1800, check=False,
            )
        except subprocess.TimeoutExpired:
            raise HTTPException(504, "La génération a dépassé 30 minutes.")
        if result.returncode != 0:
            details = (result.stderr or result.stdout or "Erreur inconnue")[-3500:]
            raise HTTPException(500, "TripoSR a échoué : " + details)

        candidates = list(output_dir.rglob("mesh.glb"))
        if not candidates:
            raise HTTPException(500, "Le moteur n'a pas produit de fichier GLB.")
        # Copy the generated asset to a stable response file before temp cleanup.
        from fastapi.responses import Response
        return Response(
            content=candidates[0].read_bytes(),
            media_type="model/gltf-binary",
            headers={"Content-Disposition": 'attachment; filename="nexus-ai.glb"'},
        )
