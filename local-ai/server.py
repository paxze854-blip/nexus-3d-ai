import os
import subprocess
import sys
import tempfile
import json
import urllib.error
import urllib.request
from io import BytesIO
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field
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

app = FastAPI(title="NEXUS local 3D AI", version="0.3.0")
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
        "assistant": {"provider": "OpenAI" if os.environ.get("OPENAI_API_KEY") else "local", "configured": bool(os.environ.get("OPENAI_API_KEY"))},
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

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[dict] = Field(default_factory=list, max_length=16)
    scene: list[dict] = Field(default_factory=list, max_length=100)

@app.post('/chat')
def chat(request: ChatRequest):
    api_key = os.environ.get('OPENAI_API_KEY')
    if not api_key:
        raise HTTPException(503, 'Assistant OpenAI non configuré. Le mode local reste disponible.')
    model = os.environ.get('OPENAI_MODEL', 'gpt-6.2-sol')
    tools = [
      {'type':'function','name':'add_primitive','description':'Ajouter un objet à la scène.','parameters':{'type':'object','properties':{'shape':{'type':'string','enum':['cube','sphere','cylinder','cone','torus','plate','vase']}},'required':['shape'],'additionalProperties':False},'strict':True},
      {'type':'function','name':'transform_selected','description':'Modifier l’objet sélectionné.','parameters':{'type':'object','properties':{'operation':{'type':'string','enum':['scale','rotate','color','delete','duplicate','frame']},'value':{'type':'string'}},'required':['operation','value'],'additionalProperties':False},'strict':True}
    ]
    instructions = ('Tu es NEXUS, assistant expert en modélisation 3D et design produit. Réponds en français. Comprends les demandes naturelles. Utilise les outils uniquement pour des actions clairement demandées. Pour scale, value est un multiplicateur numérique comme 1.2; pour rotate, degrés autour de Y; pour color, hexadécimal #RRGGBB; pour delete, duplicate ou frame, value peut être vide. Si une fonction n’existe pas, explique honnêtement la limite et propose une alternative. Ne prétends jamais avoir modifié la scène sans appel outil.')
    history = []
    for item in request.history[-12:]:
        if item.get('role') in ('user','assistant') and isinstance(item.get('content'), str):
            history.append({'role':item['role'],'content':item['content'][:4000]})
    scene = json.dumps(request.scene[:100], ensure_ascii=False)
    history.append({'role':'user','content':'Scène actuelle: '+scene+'\nDemande: '+request.message})
    payload = {'model':model,'instructions':instructions,'input':history,'tools':tools,'tool_choice':'auto','store':False}
    req = urllib.request.Request('https://api.openai.com/v1/responses', data=json.dumps(payload).encode('utf-8'), headers={'Authorization':'Bearer '+api_key,'Content-Type':'application/json'}, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=90) as response:
            data = json.loads(response.read().decode('utf-8'))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode('utf-8', errors='replace')[:1000]
        raise HTTPException(502, 'Erreur API OpenAI: '+detail)
    except Exception as exc:
        raise HTTPException(502, 'Connexion OpenAI impossible: '+str(exc))
    replies, actions, tool_outputs = [], [], []
    for item in data.get('output',[]):
        if item.get('type') == 'message':
            for part in item.get('content',[]):
                if part.get('type') == 'output_text': replies.append(part.get('text',''))
        elif item.get('type') == 'function_call':
            try: args = json.loads(item.get('arguments','{}'))
            except Exception: continue
            name = item.get('name')
            if name == 'add_primitive' and args.get('shape') in {'cube','sphere','cylinder','cone','torus','plate','vase'}:
                actions.append({'type':'add','shape':args['shape']})
                tool_outputs.append({'type':'function_call_output','call_id':item.get('call_id'),'output':'Objet ajouté à la scène.'})
            elif name == 'transform_selected' and args.get('operation') in {'scale','rotate','color','delete','duplicate','frame'}:
                actions.append({'type':args['operation'],'value':str(args.get('value',''))[:40]})
                tool_outputs.append({'type':'function_call_output','call_id':item.get('call_id'),'output':'Action de modélisation validée.'})
    if tool_outputs:
        follow_req = urllib.request.Request('https://api.openai.com/v1/responses', data=json.dumps({'model':model,'previous_response_id':data.get('id'),'input':tool_outputs,'store':False}).encode('utf-8'), headers={'Authorization':'Bearer '+api_key,'Content-Type':'application/json'}, method='POST')
        try:
            with urllib.request.urlopen(follow_req, timeout=90) as response:
                follow = json.loads(response.read().decode('utf-8'))
            for item in follow.get('output',[]):
                if item.get('type') == 'message':
                    for part in item.get('content',[]):
                        if part.get('type') == 'output_text': replies.append(part.get('text',''))
        except Exception:
            pass
    return {'reply':'\n'.join(replies).strip() or ('Modifications envoyées à la scène.' if actions else 'Je n’ai pas pu formuler de réponse.'),'actions':actions,'model':model}
