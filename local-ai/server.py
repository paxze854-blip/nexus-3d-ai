import os
import subprocess
import sys
import tempfile
from io import BytesIO
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent
TRIPOSR_DIR = Path(os.environ.get("TRIPOSR_DIR", ROOT / "TripoSR")).resolve()
PYTHON = sys.executable

# Higher mesh resolution can improve geometric detail, but increases CPU time/RAM.
QUALITY_PRESETS = {
    "rapide": {"mc_resolution": 128, "chunk_size": 512, "label": "Rapide"},
    "equilibre": {"mc_resolution": 160, "chunk_size": 384, "label": "Équilibré"},
    "detail": {"mc_resolution": 192, "chunk_size": 256, "label": "Détail"},
}

app = FastAPI(title="NEXUS local 3D AI", version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://paxze854-blip.github.io",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    run_script = TRIPOSR_DIR / "run.py"
    checks = {}
    for module in ("torch", "torchmcubes", "xatlas", "rembg", "onnxruntime"):
        try:
            __import__(module)
            checks[module] = True
        except Exception:
            checks[module] = False
    ready = run_script.exists() and all(checks.values())
    return {
        "ready": ready,
        "engine": "TripoSR" if run_script.exists() else "not-installed",
        "device": "CPU",
        "quality_presets": {
            key: {"resolution": value["mc_resolution"], "label": value["label"]}
            for key, value in QUALITY_PRESETS.items()
        },
        "checks": checks,
        "message": "Moteur et dépendances trouvés." if ready
        else "TripoSR ou une dépendance est manquante. Vérifie les détails de checks.",
    }


@app.post("/generate")
async def generate(
    image: UploadFile = File(...),
    quality: str = Form("equilibre"),
):
    if not (TRIPOSR_DIR / "run.py").exists():
        raise HTTPException(503, "TripoSR n'est pas installé. Consulte local-ai/INSTALLATION.md.")
    if quality not in QUALITY_PRESETS:
        raise HTTPException(422, "Qualité inconnue. Choisis rapide, equilibre ou detail.")

    suffix = Path(image.filename or "image.png").suffix.lower()
    if suffix not in {".png", ".jpg", ".jpeg", ".webp", ".bmp"}:
        raise HTTPException(415, "Formats acceptés : PNG, JPG, WEBP ou BMP.")

    payload = await image.read()
    if not payload:
        raise HTTPException(400, "Le fichier image est vide.")
    if len(payload) > 12 * 1024 * 1024:
        raise HTTPException(413, "Image trop volumineuse (limite 12 Mo).")

    preset = QUALITY_PRESETS[quality]
    with tempfile.TemporaryDirectory(prefix="nexus3d_") as tmp:
        work = Path(tmp)
        input_path = work / "source.png"
        output_dir = work / "output"

        try:
            with Image.open(BytesIO(payload)) as source:
                source = ImageOps.exif_transpose(source)
                # Composite transparency on neutral white so the model receives a valid RGB image.
                if source.mode in ("RGBA", "LA") or "transparency" in source.info:
                    rgba = source.convert("RGBA")
                    background = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
                    source = Image.alpha_composite(background, rgba).convert("RGB")
                else:
                    source = source.convert("RGB")
                source.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
                source.save(input_path, format="PNG", optimize=True)
        except Exception as exc:
            raise HTTPException(415, "Image illisible ou non prise en charge : " + str(exc))

        command = [
            PYTHON, str(TRIPOSR_DIR / "run.py"), str(input_path),
            "--device", "cpu",
            "--chunk-size", str(preset["chunk_size"]),
            "--mc-resolution", str(preset["mc_resolution"]),
            "--model-save-format", "glb",
            "--output-dir", str(output_dir),
        ]
        try:
            result = subprocess.run(
                command, cwd=str(TRIPOSR_DIR), capture_output=True,
                text=True, timeout=3600, check=False,
            )
        except subprocess.TimeoutExpired:
            raise HTTPException(504, "La génération a dépassé 60 minutes. Essaie le profil Rapide.")
        if result.returncode != 0:
            details = (result.stderr or result.stdout or "Erreur inconnue")[-3500:]
            raise HTTPException(500, "TripoSR a échoué : " + details)

        candidates = list(output_dir.rglob("mesh.glb"))
        if not candidates:
            raise HTTPException(500, "Le moteur n'a pas produit de fichier GLB.")
        return Response(
            content=candidates[0].read_bytes(),
            media_type="model/gltf-binary",
            headers={
                "Content-Disposition": 'attachment; filename="nexus-ai.glb"',
                "X-NEXUS-Quality": quality,
                "X-NEXUS-Mesh-Resolution": str(preset["mc_resolution"]),
            },
        )
