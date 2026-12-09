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

**Limites matérielles importantes :** le réglage standard TripoSR demande environ 6 Go de VRAM. NEXUS détecte CUDA automatiquement ; sur une GTX 1060 3 Go, il tente un profil GPU très réduit, puis relance sur CPU si la mémoire vidéo ou l'exécution échoue. Le GPU peut donc ne pas apporter de gain sur cette carte. Le calcul CPU peut être très lent et utiliser beaucoup de RAM. La qualité reste limitée par le modèle et la photo : une image unique ne révèle pas les faces cachées. Ce n'est pas une équivalence Meshy.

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

## Vérifications automatiques

À chaque push et pull request, GitHub Actions vérifie le JSON et la syntaxe Python des notebooks Colab, puis compile le frontend Vite. Ces contrôles sont statiques : ils ne lancent pas COLMAP, TripoSR ni une session GPU Colab. Une exécution réelle sur GPU reste nécessaire pour confirmer les dépendances natives, les temps de calcul et la qualité du maillage.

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


## Reconstruction multi-vues sur GPU distant

Pour reconstruire **un seul objet depuis plusieurs photos**, utilise le nouveau notebook COLMAP :
[Ouvrir NEXUS Multi-Vues sur Google Colab](https://colab.research.google.com/github/paxze854-blip/nexus-3d-ai/blob/main/cloud-ai/NEXUS_MultiView_Colab.ipynb).

1. Dans Colab, sélectionne **Exécution → Modifier le type d'exécution → GPU**.
2. Exécute les cellules dans l'ordre.
3. Envoie 20 à 60 photos du même objet, prises tout autour, avec 60–80 % de recouvrement.
4. Le pipeline COLMAP estime les caméras, apparie les points, fusionne les profondeurs et crée un maillage Poisson.
5. Télécharge le GLB final et importe-le dans NEXUS.

Cette méthode est une **vraie reconstruction géométrique multi-vues**. Elle ne s'appuie pas sur TripoSR : le dépôt officiel TripoSR est conçu pour la reconstruction depuis une seule image. Le notebook TripoSR mono-image reste disponible [ici](https://colab.research.google.com/github/paxze854-blip/nexus-3d-ai/blob/main/cloud-ai/NEXUS_Colab_GPU.ipynb).

**Conseils de prise de vue :** objet immobile, lumière diffuse, fond stable, photos nettes, recouvrement important. Les surfaces brillantes, transparentes ou sans texture peuvent empêcher la reconstruction. Les parties jamais photographiées ne peuvent pas être retrouvées.

**Autres ressources GPU gratuites :**
- [Google Colab](https://colab.research.google.com/) : GPU gratuit possible, mais disponibilité et durée variables.
- [Kaggle Notebooks](https://www.kaggle.com/code) : GPU gratuit possible, parfois avec file d'attente ; le notebook NEXUS doit être importé et les dépendances installées.
- [Hugging Face ZeroGPU](https://huggingface.co/docs/hub/spaces-zerogpu) : utile pour tester des démos, mais quota quotidien gratuit court ; pas un serveur de calcul permanent.

Aucun de ces services ne garantit un GPU puissant gratuit en continu. NEXUS ne peut pas détourner ou mutualiser des GPU sans autorisation : chaque calcul utilise une session et un quota attribués à ton compte.

