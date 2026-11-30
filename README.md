# RoTaConFor

Trois jeux de navigateur pour découvrir un modèle de prompting en quatre briques : **Ro**le, **Ta**che, **Con**texte, **For**mat.

**Jouer** : <https://anto-py.github.io/rotaconfor/>

## Les trois jeux

| Jeu | Verbe | Principe |
|---|---|---|
| Le chaînon manquant | Reconnaître | Deux réponses d'IA : l'une vient d'un prompt complet, l'autre du même prompt privé d'une brique. Trouver la brique absente, puis l'extrait qui la trahit. |
| Le détective | Reconstituer | À partir d'une seule réponse d'IA, reconstituer les quatre briques du prompt, puis se corriger soi-même en le comparant à l'original. |
| Le saboteur | Juger | Trois prompts, dont un saboté. Le désigner, puis cocher ses briques fautives (données personnelles, rôle inadapté, décision confiée à l'IA…). |

Pensé pour une séance en présentiel : chaque participant joue sur son téléphone, puis la correction se fait en commun sur l'application projetée. Chaque exercice a son lien direct (`#saboteur/S3`, par exemple). Un mémo des quatre briques reste accessible pendant les jeux.

Premier public : de futurs éducateurs en promotion sociale. Les situations ne contiennent aucune donnée nominative réelle.

## Bon à savoir

- **Aucune IA n'est appelée pendant le jeu.** Les réponses d'IA sont rédigées à l'avance, pour illustrer chaque cas, et figées dans les données.
- **Rien ne quitte le navigateur.** La progression est gardée dans le stockage local de l'appareil, et s'efface d'elle-même après 12 heures d'inactivité (appareils partagés). Le bouton « Nouveau joueur » l'efface tout de suite.

## Lancer en local

Aucune dépendance, aucune compilation. Les modules JavaScript exigent un serveur :

```bash
python3 -m http.server 8000
```

puis ouvrir <http://localhost:8000>. Les tests : `node --test`.

## Ajouter un public

Le contenu vit dans `donnees/<public>.json` (un fichier par public : modèle d'exemple, types de fautes, exercices des trois jeux). Un nouveau fichier se joue avec `?public=<nom>` dans l'adresse. Il est validé au chargement : un fichier non conforme affiche la contrainte manquée au lieu d'une page blanche.

## Licence

Antonin Bareau, avec l'aide d'un ou plusieurs LLM. [Creative Commons CC-BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
