# Guide de compendium

[English version](guide.en.md) | [Guide Salesforce](salesforce.fr.md) | [README](../README.md)

compendium fait écrire et entretenir par Claude un wiki Markdown à partir de tes sources. Il s'adresse aux métiers de l'informatique : développeurs, admins, consultants fonctionnels ou techniques, architectes, de junior à senior. Ce guide explique comment s'en servir au quotidien. L'installation est décrite dans le [README](../README.md).

Les commandes sont données sous leur forme plugin, `/compendium:<opération>`. Avec le skill autonome, écris `/compendium <opération>`. Le langage naturel marche dans les deux cas. `/compendium:compendium help` liste les opérations (skill autonome : `/compendium help`).

Deux opérations sont réservées aux wikis Salesforce : `/compendium:collate` fait l'inventaire du projet SFDX, `/compendium:gloss` te demande ce que les métadonnées ne disent pas. Le [guide Salesforce](salesforce.fr.md) les décrit.

## Sommaire

1. [Concepts](#1-concepts)
2. [Créer un wiki : found](#2-créer-un-wiki--found)
3. [Lire une source : digest](#3-lire-une-source--digest)
4. [Interroger le wiki : consult](#4-interroger-le-wiki--consult)
5. [Les désaccords](#5-les-désaccords)
6. [Contrôler le wiki : revise](#6-contrôler-le-wiki--revise)
7. [Supprimer : strike](#7-supprimer--strike)
8. [Plusieurs wikis : open](#8-plusieurs-wikis--open)
9. [Faire évoluer un wiki](#9-faire-évoluer-un-wiki)
10. [Lire le wiki](#10-lire-le-wiki)
11. [Référence du CLI](#11-référence-du-cli)
12. [Format des pages](#12-format-des-pages)
13. [Questions fréquentes et dépannage](#13-questions-fréquentes-et-dépannage)
14. [Skills complémentaires : enlist](#14-skills-complémentaires--enlist)

## 1. Concepts

Trois couches, reprises de l'idée de Karpathy :

| Couche | Où | Qui écrit | Qui lit |
| --- | --- | --- | --- |
| Sources | `raw/` | toi ; Claude ajoute un fichier à ta demande | Claude |
| Wiki | `wiki/` | Claude | toi |
| Schéma | `CLAUDE.md` du wiki, plus `RULES.md` et les workflows du skill | toi et Claude | Claude |

Un wiki sur disque :

```
mon-wiki/
├── CLAUDE.md          schéma : but, langue, types de pages, sources, skills complémentaires, mode de lecture, règles locales
├── .gitignore
├── raw/               tes sources ; images dans raw/assets/
└── wiki/
    ├── index.md       généré par le CLI, à ne pas modifier
    ├── log.md         journal, une entrée par opération, la plus récente en bas
    ├── overview.md    thèse actuelle, fils principaux, questions ouvertes
    ├── disputes.md    registre des désaccords entre sources
    ├── summaries/     une page par source lue
    ├── notes/         réponses classées depuis consult
    ├── glossary/      termes métier et techniques, une page par terme
    └── <types>/       un dossier par type de page
```

Le dossier d'une page est son type. Une page placée dans `processes/` est un processus, dans `decisions/` une décision.

## 2. Créer un wiki : found

`/compendium:found` pose trois questions :

- **Dossier** : un sous-dossier du dossier courant, ou le dossier courant lui-même. Un dossier qui contient déjà `CLAUDE.md`, `wiki/` ou `raw/` est refusé et rien n'y est écrit. C'est le cas de la plupart des projets, d'où le sous-dossier proposé en premier.
- **Langue** : `fr` ou `en`. Toutes les pages seront écrites dans cette langue, quelle que soit la langue des sources.
- **Sujet** : ce dont parlera le wiki, en deux temps. Tu choisis d'abord une famille, puis, pour les deux premières, le type de wiki. Le choix crée un dossier par type de page ; l'aperçu de chaque option montre les dossiers.

| Famille | Type | Pour qui | Dossiers créés |
| --- | --- | --- | --- |
| Fonctionnel ou projet | `functional` | consultant fonctionnel, admin | `processes/`, `requirements/`, `rules/`, `actors/`, `acceptance/` |
| Fonctionnel ou projet | `project` | tous, pour suivre un projet | `decisions/`, `people/`, `components/`, `meetings/` |
| Architecture ou technique | `architecture` | architecte, consultant technique | `systems/`, `integrations/`, `quality/`, `risks/`, `decisions/` |
| Architecture ou technique | `operations` | admin, développeur | `services/`, `environments/`, `incidents/`, `runbooks/`, `alerts/` |
| Architecture ou technique | `stack` | tous : veille technique, migrations | `technologies/`, `changes/`, `migrations/`, `patterns/` |
| Plateforme Salesforce | pack `salesforce` | admin, consultant, développeur Salesforce | `objects/`, `automations/`, `code/`, `integrations/`, `access/`, `processes/`, `decisions/`, `interviews/` : voir le [guide Salesforce](salesforce.fr.md) |
| Veille ou recherche | `research` | tous : veille générale | `concepts/`, `people/`, `organizations/`, `findings/` |
| Autre (réponse libre) | `custom` | | ceux que tu nommes |

`summaries/`, `notes/` et `glossary/` sont toujours créés. Le glossaire reçoit une page par terme métier ou technique, dès que deux pages l'emploient. Claude demande ensuite, en une ou deux phrases, à quoi sert le wiki et ce qui est hors sujet. La réponse va dans `CLAUDE.md`. Il te propose enfin les skills et plugins installés qui peuvent servir ce wiki (section 14).

Ensuite, place le wiki sous git :

```
cd mon-wiki
git init
git add .
git commit -m "found: mon-wiki"
```

git est facultatif pour lire et interroger, obligatoire pour supprimer (section 7). Claude ne lance jamais `git commit` : après chaque opération, il propose un message et te laisse faire.

## 3. Lire une source : digest

### Remplir `raw/`

La section « Sources » du `CLAUDE.md` du wiki dit quoi déposer. `found` l'écrit selon le sujet choisi :

| Type | À déposer | Nommage |
| --- | --- | --- |
| `functional` | comptes rendus d'ateliers, cahiers des charges, user stories, cahiers de recette, procédures ; pas de données personnelles | `AAAA-MM-JJ-sujet.md` |
| `project` | comptes rendus, specs, documents de conception, mails et tickets exportés | `AAAA-MM-JJ-sujet.md` |
| `architecture` | dossiers d'architecture, schémas, ADR, specs d'interface, comités ; pas de secrets | `AAAA-MM-JJ-sujet.md` |
| `operations` | post-mortems, runbooks, tickets d'incident, alertes, logs nettoyés ; pas de secrets | `AAAA-MM-JJ-sujet.md` |
| `stack` | notes de release, changelogs, guides de migration, RFC, articles | `techno-version-sujet` |
| pack `salesforce` | specs, user stories, ateliers, tickets, notes de release ; pas les métadonnées | `AAAA-MM-JJ-sujet.md` |
| `research` | articles, papiers, rapports, transcriptions, tes notes | `auteur-annee-titre` |
| `custom` | ce qui sert le but du wiki | au choix |

Formats lus tels quels : Markdown, texte, PDF, images. Exporte un Word, un Excel, une page HTML ou un EPUB en PDF ou en Markdown, sauf si un skill complémentaire sait le lire (section 14). `digest` lit les fichiers dans l'ordre de leur nom : un numéro ou une date en tête fixe l'ordre de lecture. La section t'appartient : adapte-la au fil de l'usage.

**Claude peut ajouter un fichier, sur ta demande explicite.** Il ne modifie ni ne supprime jamais un fichier de `raw/`, et n'écrase rien : si le nom existe déjà, il ajoute `-2`. Chaque ajout est noté au journal sous l'opération `raw`, puis Claude propose de lire le fichier.

| Demande | Ce que fait Claude |
| --- | --- |
| "Garde ce texte comme source" | copie le texte collé tel quel dans un fichier `.md` |
| "Ajoute cette page : <adresse>" | lit la page et l'enregistre en Markdown, avec l'adresse et la date en tête |
| "Découpe raw/specs.md en sections" | un fichier par section dans `raw/specs/` ; l'original reste, à supprimer toi-même |

Une page web récupérée par Claude passe par un modèle : la copie peut être incomplète ou reformulée, et le fichier le signale en tête. Pour une page longue ou à citer mot pour mot, préfère un convertisseur comme Obsidian Web Clipper (section 10). Les PDF ne sont pas découpés : `digest` les lit déjà par plages de pages.

**Wiki créé avant la section « Sources ».** Son `CLAUDE.md` ne l'a pas. Copie-la depuis les modèles du skill, `templates/fr/CLAUDE.md` et `templates/fr/sources/<préréglage>.md`, puis adapte-la.

### Lire

1. Dépose un fichier dans `raw/` : Markdown, texte, PDF ou image.
2. Lance `/compendium:digest`, ou `/compendium:digest nom-du-fichier` pour une source précise.

Sans nom de fichier, Claude prend toutes les sources de `raw/` qui n'ont pas encore de page de résumé, une à la fois.

**Mode guided** (par défaut). Avant d'écrire, Claude te présente :

- 3 à 5 points clés de la source ;
- ce qu'elle change dans le wiki : pages à créer, pages à compléter, désaccords avec ce qui est déjà écrit ;
- ce qu'il compte mettre en avant.

Tu réponds "Écrire", "Insister sur autre chose" (et tu dis quoi), ou "Passer cette source".

**Mode batch**. Claude lit les sources à la suite sans s'arrêter, puis donne un tableau récapitulatif. Pour l'activer, remplace `Mode : guided` par `Mode : batch` dans `CLAUDE.md`.

**Ce que Claude écrit pour chaque source :**

1. Une page de résumé dans `summaries/`, nommée d'après le titre de la source. `raw/Bush 1945 (scan).pdf`, intitulé "As We May Think", donne `summaries/as-we-may-think.md`.
2. Les pages des sujets traités. Un sujet qui a déjà sa page est complété. Un sujet sans page n'en reçoit une que lorsqu'une deuxième source en parle, ou tout de suite si tu le demandes. Jusque-là, il reste dans les pages de résumé.
3. Les pages de `glossary/` des termes qu'elle emploie, dès que deux pages emploient le même terme.
4. Les désaccords avec le wiki, dans le registre (section 5).
5. Les liens vers chaque sujet et chaque terme qui a sa page.
6. La réécriture de `overview.md` à la lumière de la source.
7. L'index, le contrôle, et une entrée de journal.

Il termine par un compte rendu : pages créées, pages complétées, désaccords ouverts, ce qui a bougé dans la thèse, message de commit proposé.

## 4. Interroger le wiki : consult

`/compendium:consult <question>`, ou une question en langage naturel qui mentionne le wiki.

Claude part de l'index, lit les pages utiles, suit leurs liens si besoin, et n'ouvre une source brute que pour une citation ou un chiffre exact. La réponse :

- commence par l'essentiel ;
- renvoie aux pages sur lesquelles elle s'appuie : `([[memex]])` ;
- signale ce qui ne vient pas du wiki : `(hors wiki)` ;
- mentionne les désaccords ouverts qui la concernent.

Sa forme suit la question : quelques lignes pour un fait, un tableau pour une comparaison, une liste datée pour une chronologie. Sur demande, elle peut aussi prendre la forme d'une présentation Marp, d'un graphique ou d'un canvas Obsidian, enregistrés dans `notes/`.

**Classer une réponse.** Une réponse peut croiser plusieurs pages et dire quelque chose qu'aucune ne dit encore : une comparaison, une synthèse, un rapprochement. Claude propose alors de la classer dans `notes/`. Rien n'est écrit sans ton accord.

**Corriger.** "Non, c'est 1945" : Claude corrige la page fautive, avec sa source, et le note au journal.

## 5. Les désaccords

Quand deux sources se contredisent, rien n'est écrasé. Le désaccord entre dans `wiki/disputes.md` :

```
## d-001 : Date de la première idée du Memex
- [[as-we-may-think]] (1945) : l'idée naît avec l'article
- [[bush-biography]] (1999) : Bush la décrit dès les années 1930 dans des brouillons
- status : open
^d-001
```

À l'endroit concerné, les pages pointent vers lui : `[[disputes#^d-001]]`. Dans Obsidian, ce lien ouvre directement la bonne section.

Quand une source plus récente ou ta décision le règle, le statut passe à `settled`, avec une ligne qui dit pourquoi. `revise` liste les désaccords encore ouverts.

## 6. Contrôler le wiki : revise

`/compendium:revise` regroupe ses constats en trois familles.

| Famille | Sens | Exemples |
| --- | --- | --- |
| Cassé | la structure est fausse | lien mort, champ manquant, index périmé |
| Dérive | le contenu ne tient plus ensemble | désaccord ouvert, affirmation dépassée par une source récente, page dans la mauvaise langue |
| Lacunes | il manque quelque chose | page que rien ne cite, page sans source, source jamais lue, sujet sans page |

Le CLI trouve ces constats :

| Type | Famille | Signification |
| --- | --- | --- |
| `no-frontmatter` | cassé | page sans frontmatter |
| `bad-frontmatter` | cassé | frontmatter hors du format accepté (section 12) |
| `missing-field` | cassé | `summary`, `updated` ou, pour un résumé, `origin` manquant |
| `bad-name` | cassé | nom de fichier hors de la forme "mots-en-minuscules-reliés-par-des-tirets" |
| `name-clash` | cassé | deux pages du même nom dans deux dossiers |
| `misplaced-page` | cassé | page posée directement dans `wiki/` au lieu d'un dossier de type |
| `dead-link` | cassé | `[[x]]` vers une page qui n'existe pas, ou `[[x#^bloc]]` vers un bloc absent |
| `origin-not-found` | cassé | le fichier indiqué par `origin` n'existe pas dans `raw/` |
| `stale-index` | cassé | `index.md` ne correspond plus aux pages |
| `open-dispute` | dérive | désaccord au statut `open` |
| `uncited-page` | lacunes | aucune page ne pointe vers celle-ci |
| `unsourced-page` | lacunes | page de type qui ne cite aucun résumé et n'est pas marquée `(hors sources)` |
| `unread-source` | lacunes | fichier de `raw/` sans page de résumé |

Claude lit ensuite ce qu'aucun script ne peut juger :

- affirmations dépassées par une source plus récente ;
- désaccord qu'une source lue depuis permet de régler ;
- page dans la mauvaise langue, ou `overview.md` qui ne correspond plus aux pages ;
- sujets cités sans page, et termes employés sur deux pages sans page de glossaire ;
- pages proches qui ne se citent pas.

Il propose aussi 3 à 5 questions que le wiki soulève sans pouvoir y répondre, avec le genre de source qui y répondrait. Il ne cherche sur le web que si tu le demandes, et n'ajoute rien de lui-même à `raw/` : c'est toi qui choisis ce qui y entre. Tu peux lui demander d'y ajouter une page trouvée (section 3).

**Réparations** : une seule confirmation pour tout ce qui est cassé, puis un choix multiple pour la dérive et les lacunes. `revise` ne supprime jamais de page.

## 7. Supprimer : strike

`strike` supprime pour de vrai. git sert à annuler, donc `strike` refuse d'agir dans deux cas :

- le wiki n'est pas un dépôt git ;
- les fichiers visés ont des modifications non commitées.

| Commande | Ce qui est supprimé |
| --- | --- |
| `/compendium:strike memex` | la page `memex` |
| `/compendium:strike source raw/essai.pdf` | la page de résumé de cette source |
| `/compendium:strike all` | toutes les pages des dossiers de type ; `overview.md` et `disputes.md` repartent de zéro |

Avant de supprimer, Claude montre :

- les fichiers supprimés ;
- les pages dont les liens vers la cible deviendront du texte simple ;
- pour une source, les pages qui n'auront plus aucune source. Tu choisis lesquelles supprimer aussi.

**Le fichier de `raw/` reste en place** : Claude ne supprime jamais rien dans `raw/`. Si tu ne le supprimes pas toi-même, le prochain `digest` le relira comme une source nouvelle.

`CLAUDE.md`, `log.md` et `raw/` ne sont jamais supprimés. Pour annuler :

```
git -C mon-wiki restore -- wiki/
```

Cette commande efface aussi toute autre modification non commitée dans `wiki/` : fais un commit de ton travail avant un `strike`.

## 8. Plusieurs wikis : open

Tu peux avoir autant de wikis que tu veux, un par projet ou par sujet. Le wiki utilisé est choisi ainsi :

1. celui qui contient le dossier courant, en remontant les dossiers parents, comme git trouve son dépôt ;
2. sinon, le dernier wiki créé avec `found` ou ouvert avec `open`, et Claude te dit lequel ;
3. sinon, Claude propose d'en créer un.

`/compendium:open` liste les wikis déjà créés ou ouverts. `/compendium:open <chemin ou nom de dossier>` bascule sur l'un d'eux. La liste est gardée dans `~/.claude/compendium/recent.json` (20 au plus). La variable d'environnement `COMPENDIUM_HOME` la déplace.

## 9. Faire évoluer un wiki

**Une règle pour ce wiki.** Exprime une préférence durable : "cite toujours la page source", "pas de page pour un auteur cité une seule fois". Claude propose la ligne exacte à ajouter aux règles locales de `CLAUDE.md`, l'écrit après ton accord, et la note au journal sous l'opération `schema`. Une demande ponctuelle n'est pas enregistrée. Tu peux aussi modifier `CLAUDE.md` toi-même.

**Un nouveau type de page.** Crée le dossier dans `wiki/` et ajoute sa ligne au tableau des types de `CLAUDE.md`. Les liens portent sur le nom des pages, pas sur leur dossier : déplacer une page d'un type à l'autre ne casse aucun lien.

**Un glossaire dans un wiki créé avant lui.** Crée `wiki/glossary/` et ajoute sa ligne au tableau des types de `CLAUDE.md` : `` | `glossary/` | termes métier et techniques, une page par terme | ``. Claude y range ensuite les termes, comme dans un nouveau wiki.

**Une règle pour tous tes wikis.** Modifie `RULES.md` ou un workflow du skill. Si la règle touche la structure (champ obligatoire, format), modifie aussi le contrôle dans `scripts/compendium.mjs`.

## 10. Lire le wiki

Ce ne sont que des fichiers Markdown : n'importe quel éditeur convient.

- **Obsidian** (facultatif) : ouvre le dossier du wiki comme coffre.
  - Les liens `[[...]]` deviennent cliquables et les rétroliens sont visibles.
  - La vue graphe montre la forme du wiki : filtre `-path:raw` pour n'y garder que les pages.
  - L'extension Dataview interroge les champs `summary`, `updated` et `tags`.
- **VS Code** : l'extension Foam rend les `[[...]]` cliquables et ajoute une vue graphe. Elle n'a pas été testée avec compendium.
- **Alimenter `raw/` depuis le web** : un convertisseur d'articles en Markdown, comme l'extension Obsidian Web Clipper. Dans Obsidian, règle le dossier des pièces jointes sur `raw/assets` pour garder les images en local.

## 11. Référence du CLI

Claude appelle le CLI tout seul, mais tu peux aussi l'utiliser directement. Il ne demande aucune dépendance, seulement Node 20 ou plus.

```
CLI=plugins/compendium/skills/compendium/scripts/compendium.mjs
```

| Commande | Effet |
| --- | --- |
| `node $CLI where [--from <dossier>]` | Wiki utilisé ici : JSON `status: ok` (avec `root`, `lang`, `pack`, `kinds`, `via`) ou `status: none` |
| `node $CLI open [<chemin ou nom>]` | Liste les wikis récents, ou bascule sur l'un d'eux |
| `node $CLI found --path <dossier> --lang fr\|en --preset research\|project\|functional\|architecture\|operations\|stack\|custom [--kinds a,b] [--name <titre>]` | Crée un wiki, `glossary/` compris ; `custom` exige `--kinds` ; `status: exists` si le dossier contient déjà `CLAUDE.md`, `wiki/` ou `raw/` |
| `node $CLI found --path <dossier> --lang fr\|en --pack salesforce [--set sfdx=<chemin>] [--set org=<alias>] [--name <titre>]` | Crée un wiki Salesforce ; ses autres commandes sont dans le [guide Salesforce](salesforce.fr.md#9-référence-du-cli-du-pack) |
| `node $CLI index --root <wiki>` | Reconstruit `wiki/index.md` ; `changed` indique s'il a été réécrit |
| `node $CLI check --root <wiki> [--json]` | Contrôle (section 6) ; code de sortie 1 s'il y a des constats cassés |
| `node $CLI check --root <wiki> --unread` | Fichiers de `raw/` sans page de résumé, triés par nom |
| `node $CLI impact --root <wiki> --target <page>\|source:raw/<fichier>\|all` | Ce qu'un `strike` supprimerait et toucherait |
| `node $CLI unlink --root <wiki> --name <page> [--name ...]` | Transforme les liens vers ces pages en texte simple (le code reste intact) |

## 12. Format des pages

```yaml
---
summary: Une ligne sur le contenu de la page ; elle devient sa ligne dans index.md
updated: 2026-12-19
origin: raw/Bush 1945 (scan).pdf     # pages de résumé seulement
tags: [facultatif, en-anglais-avec-tirets]
aliases: [facultatif, noms affichés par Obsidian]
---
```

- **YAML accepté** :
  - `clé: valeur` ;
  - `clé: [a, b]` ;
  - `clé:` suivi de lignes `  - élément`, la forme qu'écrit l'éditeur de propriétés d'Obsidian.

  Tout le reste est signalé `bad-frontmatter`.
- **Noms de fichiers** : mots en minuscules et sans accents, reliés par des tirets, uniques dans tout le wiki.
- **Citer** : chaque affirmation pointe vers la page de résumé dont elle vient, juste après : `publié en 1945 ([[as-we-may-think]])`. Le nombre de sources affiché dans l'index se calcule à partir de ces liens.
- **Hors sources** : ce qui vient des connaissances générales de Claude est marqué `(hors sources)`.
- **Liens** : dans le texte, au premier endroit où un sujet qui a sa page est mentionné. Pas de section de liens obligatoire : Obsidian affiche déjà les rétroliens.
- **Images** : dans `raw/assets/`, intégrées avec `![[image.png]]`, et décrites en texte.
- **Journal** : `## [AAAA-MM-JJ] <opération> | <sujet>`. Opérations possibles : `found`, `digest`, `consult`, `revise`, `strike`, `schema`, `raw`, `enlist`, plus `collate`, `gloss` et `sf` dans un wiki Salesforce. Pour voir les cinq dernières entrées :

  ```
  grep "^## \[" wiki/log.md | tail -5
  ```

## 13. Questions fréquentes et dépannage

**Faut-il Obsidian ?** Non. Il apporte seulement le confort de lecture (section 10).

**J'ai modifié une page à la main.** C'est permis. Lance `/compendium:revise` : il remettra l'index à jour s'il est signalé `stale-index` et vérifiera les liens.

**Les sources sont dans une autre langue que le wiki.** Les pages sont écrites dans la langue du wiki. Noms propres, titres d'œuvres et citations restent en version originale.

**`found` répond `exists`.** Le dossier contient déjà `CLAUDE.md`, `wiki/` ou `raw/`, comme la plupart des projets. Choisis un sous-dossier.

**`strike` refuse d'agir.** Le wiki n'est pas un dépôt git, ou les fichiers visés ont des modifications non commitées. Lance `git init` ou fais un commit, puis recommence.

**Une source supprimée revient au `digest` suivant.** `strike source` ne touche pas `raw/`. Supprime le fichier toi-même.

**Claude utilise le mauvais wiki.** Place-toi dans le dossier du bon wiki, ou lance `/compendium:open <wiki>`.

**`Not a compendium wiki: <chemin>`.** Le dossier n'a pas les trois éléments d'un wiki :
- un `CLAUDE.md` dont la première ligne est `<!-- compendium lang=fr -->` (ou `lang=en` ; un wiki Salesforce ajoute `pack=salesforce`) ;
- un dossier `raw/` ;
- un dossier `wiki/`.

**`node` introuvable.** Installe Node.js 20 ou plus, et vérifie qu'il répond à `node --version`.

**Le wiki grossit.** L'index suffit jusqu'à une centaine de sources. Au-delà, [qmd](https://github.com/tobi/qmd) apporte une recherche locale sur les fichiers Markdown, en ligne de commande ou en serveur MCP. Installé en serveur MCP, il est proposé par `enlist` avec l'usage `trouver` (section 14).

## 14. Skills complémentaires : enlist

compendium peut s'appuyer sur les skills et plugins Claude Code déjà installés : lire un Word, chercher sur le web, produire une présentation, ou remplir le wiki avec un outil à toi. Il ne s'en sert jamais sans ton accord et n'installe rien.

**La liste du wiki.** Pendant `found`, puis chaque fois que tu lances `/compendium:enlist`, Claude parcourt les skills disponibles dans sa session. Il te propose ceux qui servent le but du wiki, quel que soit son type. Ceux que tu retiens vont dans la section « Skills complémentaires » du `CLAUDE.md` du wiki :

```
| Skill | Apporte | Usage | Mode |
| --- | --- | --- | --- |
| docx | lit les fichiers Word | lire | demander |
| archeo-salesforce | inventaire et fiches d'objets d'une org legacy | remplir | demander |
```

`enlist` propose aussi de retirer un skill qui n'est plus installé. Relance-le après l'installation d'un plugin, ou sur un wiki créé avant cette section : il l'ajoute.

**Les usages :**

| Usage | Moment | Ce que fait le skill |
| --- | --- | --- |
| `lire` | `digest` | lit un format que compendium ne lit pas : `.docx`, `.xlsx`, `.pptx`, `.html`, `.epub`, PDF scanné |
| `chercher` | `revise`, quand tu demandes une recherche web | cherche des sources en profondeur |
| `rendre` | `consult`, quand tu demandes une présentation, un graphique ou un document | produit le rendu |
| `trouver` | `consult`, quand l'index ne suffit plus | cherche dans un gros wiki |
| `remplir` | sur ta demande, ou à la fin de `found` et d'`enlist` | produit des sources pour le wiki |

**L'accord.** En mode `demander`, Claude pose une question par opération, pas une par fichier. Elle dit quel skill, pour quoi faire, ce qu'il lit (réseau, org Salesforce) et où va le résultat.

- **Accepté** : Claude utilise le skill et le note au journal (`- helper: docx, lecture de raw/note.docx`) et dans son compte rendu.
- **Refusé** : compendium fait comme sans skill. Un `.docx` est sauté, avec le conseil de l'exporter.

En mode `toujours`, la question disparaît et la trace reste. Pour ne plus utiliser un skill, retire sa ligne.

**Remplir le wiki.** Ce que produit un skill `remplir` n'entre pas directement dans `wiki/`. Claude le dépose dans `raw/<skill>/AAAA-MM-JJ-<sujet>.md` (un `:` du nom du skill devient `-`), avec une première ligne qui dit d'où il vient, puis propose `digest`. Les pages gardent ainsi leur format, leurs citations et leurs liens, et chaque affirmation remonte à sa source.

**Ce que Claude ne fait jamais :**
- utiliser un skill absent de la liste : il suggère `enlist` ;
- laisser un skill écrire lui-même dans `wiki/` ou `raw/` ;
- installer quoi que ce soit.

<!-- guide-check: 2a1c1e5f58ece628 -->
