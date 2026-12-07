# NEXUS 3D AI

Studio de création et d'édition 3D dans le navigateur, en français.

## Éditeur 3D
- Vue 3D interactive, sélection, orbite et zoom.
- Primitives : cube, sphère, cylindre, cône, tore et plaque.
- Transformations, propriétés numériques, duplication, suppression.
- Historique Annuler/Rétablir (jusqu'à 40 états), Ctrl+Z et Ctrl+Y.
- Import : STL, OBJ/MTL, PLY, GLB/GLTF, FBX, DAE, 3MF, AMF, PCD, XYZ, VTK, 3DS, WRL/VRML.
- Import d'images comme plans 2D de référence.
- Export : STL, OBJ, PLY et GLB.

## IA image vers 3D (nouvelle intégration expérimentale)

NEXUS peut maintenant communiquer avec un moteur local **TripoSR** libre (licence MIT) :
1. Installer le moteur avec les fichiers dans `local-ai/` (voir `local-ai/INSTALLATION.md`).
2. Démarrer le serveur local avec `DEMARRER_IA.bat`.
3. Dans NEXUS, sélectionner une image dans le panneau « IA · Image vers 3D », puis générer.
4. Le GLB produit est automatiquement ajouté à la scène et peut être modifié/exporté.

Le moteur tourne sur l'ordinateur de l'utilisateur : pas d'API Meshy, de crédits ni de service cloud payant. Le premier lancement télécharge les poids du modèle depuis Hugging Face. L'image envoyée au pont local est traitée sur le PC.

**Limites matérielles importantes :** le README officiel TripoSR indique environ 6 Go de VRAM pour son réglage standard. Pour une GTX 1060 de 3 Go, NEXUS force le calcul CPU, réduit la taille des chunks et la résolution de maillage. Le calcul peut donc être très lent, utiliser beaucoup de RAM, ou échouer. La qualité est plus limitée que Meshy : une image unique ne révèle pas les faces cachées, et cette version produit un maillage avec couleurs de sommets, pas une texture PBR complète. Ce n'est pas une équivalence Meshy.

L'installation Windows est expérimentale : certaines dépendances natives de TripoSR peuvent nécessiter un environnement Linux/WSL2 et des outils de compilation. Aucun succès d'installation sur le PC de l'utilisateur n'est présumé.

## Assistant NEXUS et assemblages
L'assistant Groq reçoit le contexte de la scène et de l'objet sélectionné, puis peut demander des actions de modélisation. Il nécessite le serveur local et une clé Groq configurée sur le PC. Sans connexion, les commandes rapides de base restent disponibles.

Assemblages procéduraux disponibles : table, chaise, canapé, lit, lampe, bibliothèque, robot et plante décorative. Ce sont des compositions de primitives modifiables, pas des modèles sculptés par IA.

Raccourcis : `Ctrl+Z` annuler, `Ctrl+Y` rétablir, `F` cadrer l'objet sélectionné, `Suppr` supprimer la sélection. Les outils de la barre supérieure permettent aussi de réinitialiser la transformation.

## Lancer l'éditeur
Nécessite Node.js 20+ :
```bash
npm install
npm run dev
```

## IA locale sous Windows
Voir [local-ai/INSTALLATION.md](local-ai/INSTALLATION.md). Le serveur écoute uniquement sur `127.0.0.1:7861` et doit rester ouvert pendant la génération.

## Déploiement
GitHub Actions compile et publie le frontend sur GitHub Pages. GitHub Pages n'exécute pas le moteur IA : le serveur local doit tourner sur le PC.

Site : https://paxze854-blip.github.io/nexus-3d-ai/

## Technologies et licences
React, Vite, Three.js et TripoSR (moteur IA optionnel). Chaque dépendance et chaque poids conserve sa licence propre. Voir https://github.com/VAST-AI-Research/TripoSR.

## Génération IA multi-vues (cloud, quota gratuit)

Le panneau **IA multi-vues · qualité cloud** permet de préparer jusqu'à quatre photos (face, gauche, arrière, droite) et d'ouvrir Hunyuan 3D Global. Tencent annonce sur sa plateforme mondiale jusqu'à 20 générations gratuites par jour et une entrée multi-vues jusqu'à quatre images. Le transfert vers le service est manuel : sélectionner les mêmes photos dans Hunyuan, générer, exporter le GLB/OBJ, puis importer le fichier dans NEXUS. Les quotas, disponibilités et conditions peuvent varier selon le compte et la région. Ce parcours n'utilise pas l'API Tencent Cloud payante et ne consomme pas la clé Groq.

La génération multi-vues nécessite au minimum deux angles distincts, dont la vue de face. Plusieurs photos améliorent les informations disponibles, mais ne garantissent pas une reproduction parfaite. Le modèle externe et ses conditions d'utilisation restent sous la responsabilité de son fournisseur.


Le bouton **Préparer le ZIP et ouvrir Hunyuan** crée une archive contenant les vues renommées par angle et un guide, puis ouvre la plateforme. Pour des raisons de sécurité du navigateur, NEXUS ne peut pas téléverser automatiquement des fichiers dans un autre site ni accéder à la session Hunyuan : il faut décompresser l'archive et sélectionner les images sur la plateforme. Le modèle exporté se réimporte ensuite via le bouton GLB/OBJ.
