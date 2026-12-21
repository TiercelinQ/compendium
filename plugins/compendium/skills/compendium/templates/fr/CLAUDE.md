<!-- compendium lang=fr -->
# {{name}}

Schéma de ce wiki. Claude le lit avant chaque opération compendium et le fait évoluer avec moi : une règle ajoutée ici vaut pour toutes les opérations suivantes.

## But

(À quoi sert ce wiki, ce qui compte, ce qui est hors sujet.)

## Langue

Pages en français. Noms propres, titres d'œuvres et citations en version originale.

## Types de pages

Un dossier de `wiki/` par type. Ajouter un type : créer le dossier et sa ligne ici.

| Dossier | Contenu |
| --- | --- |
{{kinds}}

## Sources

Ce qui va dans `raw/`. Formats lus tels quels : Markdown, texte, PDF, images. Un Word, un Excel ou une page HTML s'exporte d'abord en PDF ou en Markdown. Les images intégrées à une source vont dans `raw/assets/`. `digest` lit les fichiers dans l'ordre de leur nom.

{{sources}}

Claude ne modifie ni ne supprime aucun fichier de `raw/`. À ma demande explicite, il y ajoute un fichier : texte collé, page web dont je donne l'adresse, découpage en chapitres d'un fichier texte.

## Lecture des sources

Mode : guided

- `guided` : Claude présente les points clés d'une source et ce qu'il compte en retenir, puis attend mon feu vert avant d'écrire.
- `batch` : Claude lit les sources à la suite sans s'arrêter, puis fait un récapitulatif.

## Règles locales

(Ajoutées au fil de l'usage, une par ligne.)

## Limites

- `raw/` : Claude n'y modifie ni n'y supprime aucun fichier.
- Claude ne lance jamais `git commit`.
