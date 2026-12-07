# Moteur IA local NEXUS — expérimental

NEXUS utilise ici **TripoSR**, un modèle libre (licence MIT) qui reconstruit un maillage 3D à partir d'une seule image. Le moteur tourne sur TON ordinateur : aucun crédit, aucune clé API et aucune image envoyée à un service tiers par ce pont local.

## Important pour ton PC

Ta GTX 1060 dispose de 3 Go de VRAM. Le dépôt officiel TripoSR indique environ 6 Go de VRAM pour son réglage standard. Cette intégration force donc le **CPU**, avec un petit chunk et une résolution de maillage réduite pour limiter les besoins mémoire. Cela peut être très lent, demander beaucoup de RAM et échouer selon la mémoire disponible. Le résultat ne sera pas automatiquement aussi détaillé ou texturé que Meshy. Il s'agit d'une première intégration expérimentale, pas d'une promesse de performances.

Le modèle pré-entraîné est téléchargé automatiquement au premier lancement par Hugging Face et peut occuper plusieurs Go sur le disque. Il faut une connexion Internet pour cette première récupération. Le moteur local ne sera accessible que lorsque le serveur tourne sur ton PC.

## Installation Windows 10

1. Installe **Python 3.10 x64** et **Git for Windows**.
2. Double-clique sur `INSTALLER_IA.bat` dans ce dossier.
3. Laisse l'installation se terminer. La compilation de certaines dépendances natives peut échouer sur Windows selon les outils C++ installés.
4. Double-clique sur `DEMARRER_IA.bat`.
5. Garde la fenêtre noire ouverte pendant l'utilisation.
6. Ouvre NEXUS dans ton navigateur, choisis une image dans la section « IA image vers 3D », puis lance la génération.

Si l'installation de `torchmcubes` ou `xatlas` échoue, ce paquet TripoSR n'est pas prêt sur cette configuration Windows. Il faudra passer par WSL2/Linux ou une autre machine compatible ; ne télécharge pas de fichiers d'installation provenant de sites inconnus.

## Qualité d'entrée

- Un seul objet, bien visible, centré et entièrement dans le cadre.
- Fond uni ou transparent, éclairage régulier, contours nets.
- Évite les objets coupés, les reflets forts, les personnes et les scènes encombrées.
- Une seule photo ne révèle pas les faces cachées : le moteur doit les deviner.

## Profils de génération

Le panneau IA propose trois profils de maillage :
- **Rapide (128)** : le plus léger, recommandé pour vérifier le fonctionnement.
- **Équilibré (160)** : compromis entre finesse et temps de calcul.
- **Détail (192)** : maillage plus dense, mais nettement plus lent et plus exigeant en mémoire CPU.

Ces profils augmentent la résolution d'extraction du maillage ; ils ne créent pas de détails absents de la photo et ne changent pas les limites intrinsèques du modèle.

## Limites de cette version

- Image unique vers maillage 3D ; ce n'est pas une reconstruction photogrammétrique multi-vues.
- Le mode intégré utilise les couleurs de sommets par défaut ; pas de texture PBR Meshy.
- Résolution de maillage réduite (128) pour privilégier la compatibilité CPU.
- Pas de génération texte-vers-3D, pas de garantie de maillage étanche ou directement imprimable.
- Le serveur écoute uniquement sur `127.0.0.1`, pas sur le réseau local.
- Le code source et les poids suivent les licences propres à TripoSR et à ses dépendances. Voir https://github.com/VAST-AI-Research/TripoSR.

## Vérification

Quand le serveur tourne, ouvre http://127.0.0.1:7861/health. Le champ `ready` doit être `true`.


## Assistant conversationnel OpenAI (optionnel)

NEXUS peut utiliser l'API OpenAI pour discuter en français et piloter quelques outils de modélisation (ajout de primitives et transformations de l'objet sélectionné). La clé API reste sur ton PC et n'est jamais placée dans le code du site.

1. Crée une clé API depuis le tableau de bord OpenAI : https://platform.openai.com/api-keys.
2. Dans une nouvelle fenêtre Invite de commandes Windows, exécute :

```bat
setx OPENAI_API_KEY "COLLE_TA_CLE_API_ICI"
```

3. Ferme toutes les anciennes fenêtres du serveur, ouvre une nouvelle Invite de commandes, puis relance `local-ai\\DEMARRER_IA.bat`.
4. Recharge le site avec `Ctrl + F5`.

Le modèle par défaut est `gpt-6.2-sol`. Tu peux définir `OPENAI_MODEL` dans Windows pour en choisir un autre compatible avec l'API Responses. L'API est facturée séparément selon le modèle et les tokens consommés. Sans clé, le moteur 3D local reste utilisable et les commandes locales restent disponibles. Ne partage jamais ta clé et ne la colle ni dans GitHub ni dans le navigateur.
