# Moteur IA local NEXUS — expérimental

NEXUS utilise ici **TripoSR**, un modèle libre (licence MIT) qui reconstruit un maillage 3D à partir d'une seule image. Le moteur tourne sur TON ordinateur : aucun crédit, aucune clé API et aucune image envoyée à un service tiers par ce pont local.

## Important pour ton PC

Ta GTX 1060 dispose de 3 Go de VRAM. Le dépôt officiel TripoSR indique environ 6 Go de VRAM pour son réglage standard. Le mode standard reste compatible CPU. Le serveur détecte maintenant CUDA automatiquement : si PyTorch CUDA et `torchmcubes` compilé CUDA sont installés, NEXUS tente un profil GPU réduit (chunk 128, résolution maximale 128 sur moins de 4 Go), puis relance sur CPU si le GPU échoue. Sur 3 Go, le modèle peut toujours dépasser la VRAM ; le GPU n'est donc pas garanti plus rapide. Le calcul CPU peut être très lent, demander beaucoup de RAM et échouer selon la mémoire disponible. Le résultat ne sera pas automatiquement aussi détaillé ou texturé que Meshy.

Le modèle pré-entraîné est téléchargé automatiquement au premier lancement par Hugging Face et peut occuper plusieurs Go sur le disque. Il faut une connexion Internet pour cette première récupération. Le moteur local ne sera accessible que lorsque le serveur tourne sur ton PC.

## Installation Windows 10

1. Installe **Python 3.10 x64**, **Git for Windows** et **Visual Studio Build Tools** avec la charge de travail « Développement Desktop en C++ » (compilateur MSVC et Windows SDK). `torchmcubes` est une extension native qui doit être compilée.
2. Double-clique sur `INSTALLER_IA.bat` pour installer PyTorch CPU, les dépendances TripoSR et compiler `torchmcubes` avec CMake/pybind11. Laisse la fenêtre ouverte jusqu'au message de fin.
3. (Optionnel) Pour tenter le GPU NVIDIA, installe CUDA Toolkit 12.4 compatible avec le pilote NVIDIA, vérifie que `nvcc --version` fonctionne dans une nouvelle fenêtre CMD, puis lance `INSTALLER_GPU.bat`. Ce script remplace PyTorch CPU par PyTorch CUDA 12.4 et recompile `torchmcubes` pour l'architecture 6.1 de la GTX 1060. La compilation peut échouer selon le pilote, MSVC et le Toolkit ; le GPU n'est pas garanti sur 3 Go de VRAM.
4. Double-clique sur `DEMARRER_IA.bat`.
5. Garde la fenêtre noire ouverte pendant l'utilisation.
6. Ouvre `http://127.0.0.1:7861/health`. Vérifie que `ready` vaut `true` et que les dépendances sont à `true` dans `checks`.
7. Ouvre NEXUS dans ton navigateur, choisis une image dans la section « IA image vers 3D », puis lance la génération.

Si l'installation de `torchmcubes` ou `xatlas` échoue, le moteur n'est pas prêt. Consulte d'abord l'erreur de compilation : vérifie MSVC, le Windows SDK, CMake et le Toolkit si tu utilises CUDA. Tu peux revenir au mode CPU en relançant `INSTALLER_IA.bat`, ou utiliser le notebook Google Colab sur un GPU distant. Télécharge CUDA Toolkit uniquement depuis le site officiel NVIDIA.

## Qualité d'entrée

- Un seul objet, bien visible, centré et entièrement dans le cadre.
- Fond uni ou transparent, éclairage régulier, contours nets.
- Évite les objets coupés, les reflets forts, les personnes et les scènes encombrées.
- Une seule photo ne révèle pas les faces cachées : le moteur doit les deviner.

## Profils de génération

Le panneau IA propose quatre profils de maillage :
- **Rapide (128)** : le plus léger, recommandé pour vérifier le fonctionnement.
- **Équilibré (160)** : compromis entre finesse et temps de calcul.
- **Détail (192)** : maillage plus dense, mais nettement plus lent et plus exigeant en mémoire.
- **Ultra (256)** : maillage très dense, à réserver aux machines ayant assez de RAM et de temps.

Ces profils augmentent la résolution d'extraction du maillage ; ils ne créent pas de détails absents de la photo et ne changent pas les limites intrinsèques du modèle.

## Limites de cette version

- Image unique vers maillage 3D ; ce n'est pas une reconstruction photogrammétrique multi-vues.
- Le mode intégré utilise les couleurs de sommets par défaut ; pas de texture PBR Meshy.
- Résolution et chunk automatiquement réduits selon le GPU détecté ; secours CPU en cas d'échec CUDA.
- Pas de génération texte-vers-3D, pas de garantie de maillage étanche ou directement imprimable.
- Le serveur écoute uniquement sur `127.0.0.1`, pas sur le réseau local.
- Le code source et les poids suivent les licences propres à TripoSR et à ses dépendances. Voir https://github.com/VAST-AI-Research/TripoSR.

## Vérification

Quand le serveur tourne, ouvre http://127.0.0.1:7861/health. Le champ `ready` doit être `true`.


## Assistant conversationnel Groq (gratuit avec quotas)

NEXUS peut utiliser Groq pour discuter en français et piloter quelques actions de modélisation (ajout de primitives, mise à l'échelle, rotation, couleur, duplication, suppression et cadrage). Groq propose un niveau gratuit soumis à des quotas et limites qui peuvent évoluer. Ce n'est pas illimité et la disponibilité dépend de ton compte.

1. Crée un compte sur https://console.groq.com/.
2. Ouvre https://console.groq.com/keys et crée une clé API.
3. Dans une nouvelle fenêtre Invite de commandes Windows, exécute :

```bat
setx GROQ_API_KEY "COLLE_TA_CLE_GROQ_ICI"
```

4. Ferme toutes les anciennes fenêtres du serveur, ouvre une nouvelle Invite de commandes, puis relance `local-ai\\DEMARRER_IA.bat`.
5. Recharge NEXUS avec `Ctrl + F5`, puis écris un message dans l'assistant.

Le modèle par défaut est `openai/gpt-oss-20b` via l'API compatible OpenAI de Groq. Tu peux choisir un autre modèle disponible sur ton compte en définissant `GROQ_MODEL`. Les quotas gratuits et les modèles disponibles sont susceptibles de changer : consulte https://console.groq.com/docs/rate-limits et https://console.groq.com/docs/models.

La clé reste dans les variables d'environnement de ton PC : ne la colle jamais dans GitHub, dans le code du site ou dans le navigateur. Les messages envoyés à Groq quittent ton ordinateur pour être traités par le service. Sans clé ou lorsque Groq est indisponible, les commandes locales de NEXUS restent disponibles.
