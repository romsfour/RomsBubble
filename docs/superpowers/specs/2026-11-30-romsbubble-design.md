# RomsBubble — design

Jeu de tir de bulles jouable comme web app sur iPhone (ajout à l'écran d'accueil, hors ligne).
Le design a été validé avec l'utilisateur le 2026-11-30.

## Choix validés

| Sujet | Choix |
|---|---|
| Mode | Classique sans fin, meilleur score |
| Contrôles | Glisser pour viser (ligne pointillée avec rebonds), lâcher pour tirer |
| Style | Bulles brillantes, fond dégradé doux |
| Hébergement | GitHub Pages (dépôt public) |

## Technique

HTML + JavaScript (modules ES) + Canvas, sans framework ni build. Tests de la logique avec
`node:test` (aucune dépendance), couverture visée ≥ 80 % sur la logique.

## Règles

- Grille en nid d'abeille : 8 colonnes, rangées décalées d'un rayon une sur deux, 5 rangées au départ, 5 couleurs.
- Une bulle tirée rebondit sur les murs et s'accroche à la case libre la plus proche au contact d'une bulle ou du plafond.
- 3 bulles ou plus de même couleur reliées éclatent (10 pts chacune). Les bulles qui ne tiennent plus au plafond tombent (20 pts chacune).
- Écran vidé : +1 000 pts et nouvelle grille.
- Après 5 tirs ratés (aucune bulle éclatée), une nouvelle rangée apparaît en haut et pousse tout vers le bas.
- Une bulle dans la 14e rangée (index ≥ 13) termine la partie.
- Bulle suivante visible ; la toucher (ou toucher le canon) échange les deux bulles.
- Les bulles à tirer ne prennent que des couleurs encore présentes sur la grille.
- Meilleur score et réglage du son gardés dans `localStorage`.

## Écrans

Accueil (logo, Jouer, record) → Jeu (score, record, tirs restants avant nouvelle rangée, pause, son) → Fin (score, record, Rejouer).
Le jeu se met en pause tout seul quand l'app passe en arrière-plan.

## Modules

| Fichier | Rôle | Testé en Node |
|---|---|---|
| `src/config.js` | Constantes du jeu | — |
| `src/random.js` | Générateur aléatoire avec graine, tirage | oui |
| `src/grid.js` | Grille immuable : positions, voisins, ajout/retrait | oui |
| `src/rules.js` | Groupes, bulles détachées, score, fin de partie | oui |
| `src/physics.js` | Angle de visée, trajectoire avec rebonds, accroche | oui |
| `src/effects.js` | Animations d'éclatement et de chute | oui |
| `src/game.js` | État du jeu (fonctions pures) | oui |
| `src/storage.js` | Record et son dans `localStorage` | — |
| `src/render.js` | Dessin Canvas (Retina) | — |
| `src/input.js` | Pointer events → coordonnées du plateau | — |
| `src/audio.js` | Sons synthétisés (Web Audio) | — |
| `src/ui.js` | HUD et écrans HTML | — |
| `src/main.js` | Boucle de jeu et branchements | — |

## Web app iPhone

Manifeste, icônes PNG générées par `tools/make-icons.mjs`, service worker (cache puis mise à jour en
arrière-plan), plein écran en mode standalone, marges de sécurité (encoche), pas de zoom ni de défilement.
Chemins relatifs partout, car GitHub Pages sert le site sous `/<nom-du-dépôt>/`.
