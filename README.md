# NEXUS 3D AI

**Studio 3D gratuit, en français, orienté création et impression 3D.**

NEXUS est un projet open source en construction. Cette première version fournit un espace de travail 3D dans le navigateur, sans compte, crédits ni clé API.

## Fonctionnalités actuelles
- Visualisation 3D interactive (orbite, zoom).
- Création de primitives : cube, sphère, cylindre et cône.
- Commandes en français dans l'assistant intégré (commandes locales simples).
- Import de fichiers STL, OBJ, GLB et GLTF.
- Export STL binaire, OBJ et GLB.
- Interface responsive sombre.

> Important : l'assistant de cette version est un interpréteur de commandes local, pas encore un modèle d'IA générative. Aucun service Meshy ou API payante n'est utilisé.

## Lancer sur Windows
Installe Node.js 20 ou plus récent depuis https://nodejs.org/, puis dans le dossier du projet :
```bash
npm install
npm run dev
```
Ouvre l'adresse locale affichée par Vite (généralement http://localhost:5173).

Pour compiler : `npm run build`.

## Publication gratuite
Le workflow GitHub Actions compile et publie le site sur GitHub Pages à chaque push sur `main`.
Dans GitHub : **Settings → Pages → Build and deployment → Source : GitHub Actions**.
Site prévu : https://paxze854-blip.github.io/nexus-3d-ai/

## Limites matérielles
Le rendu et l'édition utilisent le navigateur et WebGL. La génération 3D par IA locale est prévue dans une étape ultérieure. Une GTX 1060 de 3 Go VRAM est limitée pour les modèles de génération 3D modernes ; aucune compatibilité GPU ne sera annoncée sans tests.

## Technologies
React, Vite et Three.js. Les dépendances conservent leurs licences respectives ; voir leurs dépôts officiels.

## Licence
Le dépôt ne définit pas encore de licence globale. Ne suppose pas que le code est librement réutilisable tant qu'une licence explicite n'a pas été ajoutée.
