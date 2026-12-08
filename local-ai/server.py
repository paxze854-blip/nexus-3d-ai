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
    "detail": {"mc_resolution": 192, "chunk_size": 256, "label": "Détaillé"},
    "ultra": {"mc_resolution": 256, "chunk_size": 128, "label": "Ultra (très lent)"},
}
CPU_THREADS = max(1, min(int(os.environ.get("NEXUS_CPU_THREADS", "0") or "0") or (os.cpu_count() or 4), 12))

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
        "assistant": {"provider": "Groq" if os.environ.get("GROQ_API_KEY") else "local", "configured": bool(os.environ.get("GROQ_API_KEY"))},
        "engine": "TripoSR" if run_script.exists() else "not-installed",
        "device": "CPU",
        "cpu_threads": CPU_THREADS,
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
    if len(payload) > 20 * 1024 * 1024:
        raise HTTPException(413, "Image trop volumineuse (limite 20 Mo).")

    preset = QUALITY_PRESETS[quality]
    with tempfile.TemporaryDirectory(prefix="nexus3d_") as tmp:
        work = Path(tmp)
        input_path = work / "source.png"
        output_dir = work / "output"

        try:
            with Image.open(BytesIO(payload)) as source:
                source = ImageOps.exif_transpose(source)
                if source.width * source.height > 40_000_000:
                    raise ValueError("Image trop grande : limite 40 mégapixels.")
                # Preserve the complete subject; avoid aggressive crops that remove extremities.
                # TripoSR performs its own foreground processing after this normalization.
                # Composite transparency on neutral white so the model receives a valid RGB image.
                if source.mode in ("RGBA", "LA") or "transparency" in source.info:
                    rgba = source.convert("RGBA")
                    background = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
                    source = Image.alpha_composite(background, rgba).convert("RGB")
                else:
                    source = source.convert("RGB")
                source.thumbnail((1280, 1280), Image.Resampling.LANCZOS)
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
        # Bound CPU thread count to avoid oversubscription on consumer PCs.
        # Users can override it with NEXUS_CPU_THREADS in their environment.
        child_env = os.environ.copy()
        for variable in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
            child_env[variable] = str(CPU_THREADS)
        child_env["OMP_WAIT_POLICY"] = "PASSIVE"
        try:
            result = subprocess.run(
                command, cwd=str(TRIPOSR_DIR), capture_output=True,
                text=True, timeout=7200, check=False, env=child_env,
            )
        except subprocess.TimeoutExpired:
            raise HTTPException(504, "La génération a dépassé 120 minutes. Essaie le profil Rapide ou Équilibré.")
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
                "X-NEXUS-CPU-Threads": str(CPU_THREADS),
            },
        )

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[dict] = Field(default_factory=list, max_length=16)
    scene: list[dict] = Field(default_factory=list, max_length=100)
    selected: dict = Field(default_factory=dict)


@app.post("/chat")
def chat(request: ChatRequest):
    api_key = os.environ.get("GROQ_API_KEY")
    if not api_key:
        raise HTTPException(
            503,
            "Clé Groq absente. Crée une clé gratuite sur https://console.groq.com/keys puis configure GROQ_API_KEY. Les commandes locales restent disponibles.",
        )

    model = os.environ.get("GROQ_MODEL", "openai/gpt-oss-20b")
    instructions = (
        "Tu es NEXUS, assistant expert en modélisation 3D et design produit. "
        "Réponds toujours en français, clairement et utilement. "
        "Tu peux discuter, expliquer et conseiller. "
        "Utilise les fonctions uniquement pour les actions clairement demandées. "
        "Pour scale, value est un multiplicateur numérique comme 1.2; pour rotate, "
        "value est un angle exact en degrés autour de Y; pour color, value est un hexadécimal #RRGGBB. "
        "La sélection courante et la liste des objets sont fournies dans le contexte : ne prétends pas connaître des objets absents. "
        "Pour delete, duplicate ou frame, value est une chaîne vide. "
        "Ne prétends jamais avoir modifié la scène sans appel de fonction."
    )
    tools = [
        {
            "type": "function",
            "function": {
                "name": "add_primitive",
                "description": "Ajouter une forme primitive ou un vase à la scène 3D.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "shape": {
                            "type": "string",
                            "enum": ["cube", "sphere", "cylinder", "cone", "torus", "plate", "vase"],
                        }
                    },
                    "required": ["shape"],
                    "additionalProperties": False,
                },
            },
        },
        {
            "type": "function",
            "function": {
                "name": "add_preset",
                "description": "Créer un assemblage 3D prédéfini complet (table, chaise, lampe, bibliothèque ou robot).",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "preset": {"type": "string", "enum": ["table", "chair", "sofa", "bed", "lamp", "bookshelf", "robot", "plant"]}
                    },
                    "required": ["preset"],
                    "additionalProperties": False
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "move_selected",
                "description": "Déplacer l'objet sélectionné selon les axes X, Y et Z, en unités de scène.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "x": {"type": "number", "description": "Déplacement sur X"},
                        "y": {"type": "number", "description": "Déplacement sur Y"},
                        "z": {"type": "number", "description": "Déplacement sur Z"}
                    },
                    "required": ["x", "y", "z"],
                    "additionalProperties": False
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "rename_selected",
                "description": "Renommer l'objet actuellement sélectionné.",
                "parameters": {
                    "type": "object",
                    "properties": {"name": {"type": "string", "minLength": 1, "maxLength": 80}},
                    "required": ["name"],
                    "additionalProperties": False
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "transform_selected",
                "description": "Modifier l'objet actuellement sélectionné dans la scène.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "operation": {
                            "type": "string",
                            "enum": ["scale", "rotate", "color", "delete", "duplicate", "frame"],
                        },
                        "value": {"type": "string"},
                    },
                    "required": ["operation", "value"],
                    "additionalProperties": False,
                },
            },
        },
    ]

    scene = json.dumps(request.scene[:100], ensure_ascii=False)
    selected = json.dumps(request.selected or {}, ensure_ascii=False)
    messages = [{"role": "system", "content": instructions}]
    for item in request.history[-12:]:
        if item.get("role") in ("user", "assistant") and isinstance(item.get("content"), str):
            messages.append({"role": item["role"], "content": item["content"][:4000]})
    messages.append({
        "role": "user",
        "content": "Scène actuelle : " + scene + "\nObjet sélectionné : " + selected + "\nDemande : " + request.message,
    })

    def groq_completion(conversation):
        body = {
            "model": model,
            "messages": conversation,
            "tools": tools,
            "tool_choice": "auto",
            "max_completion_tokens": 1200,
        }
        req = urllib.request.Request(
            "https://api.groq.com/openai/v1/chat/completions",
            data=json.dumps(body).encode("utf-8"),
            headers={
                "Authorization": "Bearer " + api_key,
                "Content-Type": "application/json",
                "Accept": "application/json",
                "User-Agent": "NEXUS-3D-AI/0.3 (+https://github.com/paxze854-blip/nexus-3d-ai)",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=90) as response:
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")[:900]
            if exc.code == 429:
                raise HTTPException(429, "Quota gratuit Groq atteint ou limite temporaire. Réessaie plus tard. Détail : " + detail)
            raise HTTPException(502, "Erreur API Groq (" + str(exc.code) + ") : " + detail)
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(502, "Connexion à Groq impossible : " + str(exc))

    data = groq_completion(messages)
    choice = (data.get("choices") or [{}])[0]
    assistant_message = choice.get("message") or {}
    tool_calls = assistant_message.get("tool_calls") or []
    actions = []

    if tool_calls:
        messages.append(assistant_message)
        for call in tool_calls:
            function = call.get("function") or {}
            try:
                args = json.loads(function.get("arguments") or "{}")
            except (TypeError, ValueError):
                args = {}
            name = function.get("name")
            result_text = "Aucune action exécutée."
            if name == "add_primitive" and args.get("shape") in {
                "cube", "sphere", "cylinder", "cone", "torus", "plate", "vase"
            }:
                actions.append({"type": "add", "shape": args["shape"]})
                result_text = "Ajout demandé : " + args["shape"]
            elif name == "add_preset" and args.get("preset") in {"table", "chair", "sofa", "bed", "lamp", "bookshelf", "robot", "plant"}:
                actions.append({"type": "preset", "value": args["preset"]})
                result_text = "Assemblage créé : " + args["preset"]
            elif name == "move_selected":
                try:
                    xyz = [float(args.get(axis)) for axis in ("x", "y", "z")]
                    if all(abs(v) <= 10000 for v in xyz):
                        actions.append({"type": "move", "value": xyz})
                        result_text = "Déplacement transmis."
                except (TypeError, ValueError):
                    pass
            elif name == "rename_selected":
                new_name = str(args.get("name", "")).strip()[:80]
                if new_name:
                    actions.append({"type": "rename", "value": new_name})
                    result_text = "Renommage transmis."
            elif name == "transform_selected" and args.get("operation") in {
                "scale", "rotate", "color", "delete", "duplicate", "frame"
            }:
                action = {"type": args["operation"], "value": str(args.get("value", ""))[:40]}
                if action["type"] == "scale":
                    try:
                        factor = float(action["value"].replace(",", "."))
                        if not 0.05 < factor < 20:
                            raise ValueError()
                    except ValueError:
                        continue
                if action["type"] == "rotate":
                    try:
                        angle = float(action["value"].replace(",", "."))
                        if abs(angle) > 3600:
                            raise ValueError()
                    except ValueError:
                        continue
                if action["type"] == "color" and not __import__("re").fullmatch(r"#[0-9a-fA-F]{6}", action["value"]):
                    continue
                actions.append(action)
                result_text = "Action de modélisation transmise."
            messages.append({
                "role": "tool",
                "tool_call_id": call.get("id", ""),
                "content": result_text,
            })
        # A second pass lets the model explain what it just asked NEXUS to do.
        data = groq_completion(messages)
        choice = (data.get("choices") or [{}])[0]
        assistant_message = choice.get("message") or {}

    reply = assistant_message.get("content") or ""
    if not reply and actions:
        reply = "J'ai transmis les modifications à la scène."
    if not reply:
        reply = "Je n'ai pas pu formuler de réponse. Essaie de reformuler ta demande."
    return {"reply": reply, "actions": actions, "model": model}
