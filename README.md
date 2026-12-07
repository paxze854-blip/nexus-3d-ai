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


## Atelier 3D local sans service externe

Quatre formes paramétriques de vases sont disponibles dans le panneau de création : Japandi, boule, bouteille et organique. Chaque vase est généré comme un maillage creux à profil de révolution avec des nervures géométriques intégrées, une finition mate et une géométrie modifiable/exportable. Les nervures et les profils sont des modèles procéduraux, pas une reconstruction IA d'une photo.

La conversion photo-vers-3D est assurée séparément par TripoSR local et prend une seule image à la fois. La fusion multi-vues n'est pas encore implémentée. Avec une GTX 1060 de 3 Go, le calcul CPU peut être lent et la fidélité dépend fortement de l'image d'entrée.


## Matériaux et outils de maillage

L'inspecteur de l'objet propose des paramètres de matériau compatibles avec les matériaux standards Three.js : couleur, rugosité et métallicité. Le lissage Laplacien est disponible pour les géométries indexées. Le contrôle de réparation de base remplace les coordonnées non finies, recalcule les normales et les limites géométriques.

Ces opérations ne constituent pas encore une réparation topologique complète : elles ne garantissent pas la fermeture des trous, la suppression des auto-intersections, ni la correction de tous les défauts non-manifold. Les réglages PBR ne créent pas automatiquement des textures ou des cartes de normales.

## Fonctions avancées encore à développer

- Reconstruction multi-vues : TripoSR intégré traite actuellement une seule image. Plusieurs photos ne sont pas encore fusionnées en un seul modèle.
- Textures PBR complètes : import et édition des cartes albedo, normal, roughness, metallic et ambient occlusion.
- Sculpture interactive : brosses locales (déplacer, gonfler, aplatir) avec contrôle du rayon et de l'intensité.
- Réparation topologique avancée : détection et comblement des trous, nettoyage des composants isolés, contrôle manifold.
- Génération locale plus puissante : dépend du moteur choisi, de sa licence, de la mémoire vive et de la VRAM. Sur une GTX 1060 3 Go, TripoSR fonctionne en CPU dans cette configuration et reste limité en vitesse et en qualité.


## Génération sur GPU distant gratuit (Google Colab)

NEXUS propose un notebook interactif pour lancer TripoSR sur le GPU attribué par Google Colab, sans utiliser la VRAM de la GTX 1060 locale : [Ouvrir le notebook NEXUS Colab](https://colab.research.google.com/github/paxze854-blip/nexus-3d-ai/blob/main/cloud-ai/NEXUS_Colab_GPU.ipynb).

1. Ouvrir le notebook et choisir **Exécution → Modifier le type d'exécution → GPU**.
2. Exécuter les cellules dans l'ordre, téléverser une image et lancer la génération.
3. Télécharger le fichier GLB produit, revenir dans NEXUS et l'importer dans la scène.

**Limites :** l'accès gratuit au GPU Colab n'est ni garanti ni illimité ; le type de GPU et les durées varient selon Google et la disponibilité. Ce notebook utilise TripoSR sur une seule image ; il ne réalise pas de reconstruction multi-vues. Colab est utilisé comme notebook de calcul interactif, pas comme serveur permanent. Consultez la [FAQ officielle Colab](https://research.google.com/colaboratory/faq.html).
