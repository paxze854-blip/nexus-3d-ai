#!/usr/bin/env python3
"""Static validation for NEXUS Colab notebooks (does not run GPU workloads)."""
import ast
import json
from pathlib import Path

from IPython.core.interactiveshell import InteractiveShell

ROOT = Path(__file__).resolve().parents[1]
NOTEBOOKS = sorted((ROOT / "cloud-ai").glob("*.ipynb"))
if not NOTEBOOKS:
    raise SystemExit("Aucun notebook trouvé dans cloud-ai/")

shell = InteractiveShell.instance()
errors = []
for path in NOTEBOOKS:
    try:
        notebook = json.loads(path.read_text(encoding="utf-8"))
        if notebook.get("nbformat") != 4 or not isinstance(notebook.get("cells"), list):
            raise ValueError("Format notebook nbformat 4 invalide")
        for index, cell in enumerate(notebook["cells"]):
            if cell.get("cell_type") != "code":
                continue
            source = cell.get("source", "")
            source = "".join(source) if isinstance(source, list) else source
            if not source.strip():
                continue
            transformed = shell.transform_cell(source)
            try:
                ast.parse(transformed, filename=f"{path.name}:cell-{index}")
            except SyntaxError as exc:
                errors.append(f"{path.name}, cellule {index + 1}, ligne {exc.lineno}: {exc.msg}")
        print(f"OK {path.relative_to(ROOT)} ({len(notebook['cells'])} cellules)")
    except Exception as exc:
        errors.append(f"{path.name}: {type(exc).__name__}: {exc}")

if errors:
    print("\n".join(errors))
    raise SystemExit(1)
print(f"\n{len(NOTEBOOKS)} notebook(s) : JSON et syntaxe Python vérifiés.")
print("Cette vérification statique ne remplace pas une exécution réelle sur Colab/GPU.")
