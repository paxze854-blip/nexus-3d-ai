# NEXUS 3D AI

**Studio de création et de préparation 3D dans le navigateur, gratuit et en français.**

NEXUS est un éditeur 3D web en développement. Le traitement de la scène se fait dans le navigateur, sans compte, crédits ni clé API.

## Fonctions de l'éditeur
- Vue 3D interactive avec orbite, zoom et grille.
- Création de primitives : cube, sphère, cylindre, cône, tore et plaque.
- Outils de transformation : déplacer, tourner et redimensionner avec gizmo 3D.
- Sélection directe dans la vue et liste des objets de la scène.\n- Duplication rapide de l'objet sélectionné.\n- Historique Annuler/Rétablir (jusqu'à 40 états), boutons dédiés et raccourcis Ctrl+Z / Ctrl+Y (Cmd sur Mac).
- Import multiple : STL, OBJ/MTL, PLY, GLB, GLTF, FBX, DAE, 3MF, AMF, PCD, XYZ, VTK, 3DS et WRL/VRML.\n- Import d'images PNG, JPG/JPEG, WEBP, GIF, BMP et TGA comme plans 2D dans la scène 3D : déplacer, tourner, redimensionner, dupliquer et exporter en GLB.
- Export : STL binaire, OBJ, PLY binaire et GLB.
- Sauvegarde d'une scène en GLB (format pratique pour conserver géométrie, matériaux et organisation).
- Interface responsive sombre.

## Formats et limites importantes
Aucun éditeur ne peut garantir la prise en charge universelle de « tous les fichiers 3D » : les formats propriétaires, variantes, animations, rigs, matériaux et textures externes ont des compatibilités différentes.
- Les images sont ajoutées comme surfaces planes proportionnelles à leur format. Elles peuvent servir de référence visuelle ou de visuel 2D dans l'espace 3D ; elles ne sont pas automatiquement converties en géométrie 3D.\n- Pour un échange simple, privilégier **GLB** : il regroupe généralement géométrie et textures dans un seul fichier.
- Les fichiers GLTF séparés, OBJ/MTL, FBX avec textures ou DAE avec ressources externes peuvent nécessiter de sélectionner aussi les fichiers associés dans la même importation. NEXUS recherche les ressources associées par nom de fichier ; les chemins complexes ou les références imbriquées peuvent encore échouer.
- Les formats CAO natifs (STEP, IGES, SolidWorks, Fusion 360, etc.) ne sont pas encore pris en charge.
- L'export STL sert à l'impression 3D, mais NEXUS ne remplace pas encore un slicer : contrôle d'étanchéité, réparation de maillage, supports et tranchage doivent être faits dans un logiciel dédié.

## Assistant
L'assistant actuel exécute des commandes locales simples en français. **Ce n'est pas encore une IA générative** : il ne transforme pas librement une phrase ou une image en modèle 3D. Aucune API Meshy ou API payante n'est utilisée.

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

## Performances
Le rendu 3D est effectué par WebGL dans le navigateur. Les très gros modèles dépendent de la mémoire disponible et des performances GPU du navigateur. La génération 3D par IA locale n'est pas encore intégrée. Une GTX 1060 de 3 Go VRAM est limitée pour les modèles de génération 3D modernes ; aucune compatibilité GPU ne sera annoncée sans tests.

## Technologies et licences
React, Vite et Three.js. Les dépendances conservent leurs licences respectives ; voir leurs dépôts officiels.
Le dépôt ne définit pas encore de licence globale. Ne suppose pas que le code est librement réutilisable tant qu'une licence explicite n'a pas été ajoutée.
