# RomsBubble

Jeu de tir de bulles à jouer sur iPhone, comme une app.

## Jouer

1. Ouvre l'adresse du jeu dans **Safari** sur l'iPhone.
2. Touche **Partager** puis **Sur l'écran d'accueil**.
3. Lance RomsBubble depuis son icône : plein écran, et ça marche aussi sans réseau.

**Règles** : glisse le doigt pour viser (la ligne pointillée montre les rebonds), lâche pour tirer.
Ramène le doigt en bas pour annuler. 3 bulles ou plus de la même couleur éclatent, et celles qui ne
tiennent plus tombent. Après 5 tirs ratés, une rangée descend. Si une bulle passe la ligne rouge, la
partie est finie. Touche la petite bulle pour l'échanger avec celle du canon.

## Développer

Aucune dépendance : HTML, JavaScript (modules ES) et Canvas.

```bash
npm test            # tests de la logique du jeu
npm run coverage    # couverture des tests
npm run icons       # régénère les icônes PNG
npm run serve       # serveur local sur http://localhost:4317
```

Mises à jour : l'app installée se sert d'abord de son cache puis se met à jour en arrière-plan, donc
une nouvelle version apparaît au lancement suivant. Si tu ajoutes ou renommes un fichier, mets à jour
la liste dans `sw.js` et change `CACHE_NAME`.
