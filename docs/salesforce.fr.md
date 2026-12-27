# Pack Salesforce

[English version](salesforce.en.md) | [Guide général](guide.fr.md) | [README](../README.md)

Le pack Salesforce adapte compendium aux projets Salesforce, qu'ils partent de zéro ou qu'ils existent déjà. Le wiki garde le **pourquoi** : règles métier, décisions, risques, dépendances. Le **quoi** (champs, flows, classes) reste dans le projet SFDX et dans l'org : le wiki le lit et l'affiche dans des blocs de faits générés, sans le recopier.

Ce guide complète le [guide général](guide.fr.md), qui décrit les opérations communes.

## Sommaire

1. [Créer un wiki Salesforce](#1-créer-un-wiki-salesforce)
2. [Les trois sources](#2-les-trois-sources)
3. [Faire l'inventaire : collate](#3-faire-linventaire--collate)
4. [Répondre aux questions de Claude : gloss](#4-répondre-aux-questions-de-claude--gloss)
5. [Interroger un wiki Salesforce](#5-interroger-un-wiki-salesforce)
6. [Interroger l'org : règles et autorisation](#6-interroger-lorg--règles-et-autorisation)
7. [Contrôles du pack](#7-contrôles-du-pack)
8. [Deux départs](#8-deux-départs)
9. [Référence du CLI du pack](#9-référence-du-cli-du-pack)
10. [Limites](#10-limites)

## 1. Créer un wiki Salesforce

`/compendium:found`, puis "Plateforme Salesforce" à la question "Sujet". Claude demande ensuite :

- **le projet SFDX** : le dossier qui contient `sfdx-project.json`. Claude le cherche dans le dossier courant et ses parents, sans lancer `sf`. "Aucun pour l'instant" est possible : le wiki peut démarrer avec des documents ;
- **l'alias de l'org** qu'il pourra interroger en dernier recours. "Aucune pour l'instant" interdit toute requête vers une org.

Les deux réponses vont dans le `CLAUDE.md` du wiki, section "Projet Salesforce". Tu peux les modifier à tout moment :

```
- `sfdx` : ..
- `org` : dev-sandbox
```

**Où placer le wiki.** Dans un sous-dossier du dépôt SFDX (`mon-projet/wiki-<sujet>/`, avec `sfdx` à `..`), il est versionné avec le code. Dans un dossier à part, il a son propre git et `sfdx` pointe vers le dépôt par un chemin absolu.

Types de pages créés :

| Dossier | Contenu |
| --- | --- |
| `objects/` | objets standard et custom : rôle métier, champs clés, relations, ce qui se déclenche à l'enregistrement |
| `automations/` | flows, triggers, règles de validation, processus d'approbation |
| `code/` | classes Apex, composants LWC et Aura |
| `integrations/` | systèmes externes, named credentials, API |
| `access/` | profils, permission sets, partage : qui voit quoi et pourquoi |
| `processes/` | processus métier, reliés aux composants qui les portent |
| `decisions/` | décisions d'architecture : contexte, options, choix, conséquences |
| `interviews/` | tes réponses à `gloss`, datées ; elles comptent comme sources |

`summaries/`, `notes/` et `glossary/` existent comme dans tout wiki.

## 2. Les trois sources

| Source | Quoi | Comment |
| --- | --- | --- |
| `raw/` | specs, user stories, comptes rendus d'ateliers, tickets, notes de release Salesforce | `digest`, comme dans tout wiki |
| Projet SFDX | métadonnées au format source (`force-app/`) | lu sur place, en lecture seule, par `collate` |
| L'org | ce qui manque au projet | CLI `sf`, en dernier recours, après ton accord commande par commande (section 6) |

Quoi déposer dans `raw/`, comment le nommer et ce qu'il faut en écarter (données d'enregistrement, identifiants) : la section « Sources » du `CLAUDE.md` du wiki, décrite dans le [guide général](guide.fr.md#remplir-raw).

Claude n'écrit jamais dans le projet SFDX et ne déploie jamais rien.

## 3. Faire l'inventaire : collate

`/compendium:collate` lit le projet SFDX et :

1. **compte les composants** par type ;
2. **rafraîchit les blocs de faits** des pages existantes ;
3. **liste les composants sans page** : objets, flows, triggers, classes Apex, LWC, permission sets, named credentials. Les champs, règles de validation et record types vivent dans la page de leur objet ;
4. **signale les automatisations en fin de vie** encore actives (règles de workflow, Process Builder) ;
5. **te propose de créer des pages**, groupées par type, objets en premier ;
6. **te propose de chercher dans l'org** un composant cité par une page et absent du projet, avec ton accord (section 6).

**Les blocs de faits.** Chaque page reliée à un composant contient un bloc généré :

```
<!-- compendium:facts CustomObject:Framework_Agreement__c -->
...
<!-- /compendium:facts -->
```

Pour un objet, le bloc donne :
- la table des champs (libellé, nom d'API, type, obligatoire) ;
- les record types ;
- **ce qui se déclenche à l'enregistrement**, dans l'ordre d'exécution Salesforce simplifié :
  1. flows avant enregistrement ;
  2. triggers before ;
  3. règles de validation ;
  4. triggers after ;
  5. règles de workflow et Process Builder ;
  6. flows après enregistrement.

Les automatisations qui ont leur page y apparaissent sous forme de lien. Ce qui est désactivé reste dans la liste, avec une marque : `(statut : Draft)` pour un flow, `(statut : Inactive)` pour un trigger, `(active : non)` pour une règle.

Claude écrit autour de ces blocs, jamais dedans. Après chaque évolution des métadonnées, relance `collate` : le bloc est réécrit, le texte autour reste intact.

**Le champ `component:`.** Une page indique les composants qu'elle documente, au format des noms de métadonnées Salesforce :

```yaml
component: [CustomObject:Framework_Agreement__c]
aliases: ["Contrat cadre", "Framework_Agreement__c"]
```

Les `aliases` portent le libellé et le nom d'API : une question posée en langage métier retrouve le composant, et inversement.

## 4. Répondre aux questions de Claude : gloss

Le projet SFDX dit **ce qui existe**, pas **pourquoi**. `/compendium:gloss [sujet]` te pose des questions ciblées sur ce que les métadonnées ne disent pas : "À quoi sert le champ Segment (`Segment__c`) sur Compte ? Qui le renseigne ?". Ses cibles, dans l'ordre :

- les pages encore marquées "à compléter" ;
- les composants sans page ;
- les points marqués `(à vérifier dans l'org)` ;
- les grosses automatisations sans page de décision.

**Une séance se déroule ainsi :**

1. **Questions** : au plus 4 par tour. Tu peux t'arrêter après chaque tour, et "je ne sais pas" est une réponse acceptée.
2. **Enregistrement** : tes réponses vont dans `interviews/<date>-<sujet>.md`, avec tes mots et le nom de la personne qui a répondu.
3. **Mise à jour du wiki** : Claude complète les pages en citant l'entretien, crée les pages de décision, et consigne dans `disputes.md` toute réponse qui contredit un document.

C'est le moyen de capturer la connaissance qui n'existe que dans la tête de l'équipe, celle qui se perd en premier.

## 5. Interroger un wiki Salesforce

`/compendium:consult` gagne trois usages :

- **Impact d'un changement** : "que casse un changement du champ X ?". Claude part du bloc de faits de l'objet, suit les automatisations, le code et les intégrations liés, puis les processus.
- **Ce qui se passe à l'enregistrement** : "que se passe-t-il quand on enregistre un contrat cadre ?". Claude part de la liste "À l'enregistrement" du bloc de faits de l'objet, puis lit la page de chaque automatisation.
- **Visibilité** : "qui peut modifier X ?", d'après les pages `access/` et les blocs de faits des permission sets.

## 6. Interroger l'org : règles et autorisation

L'org n'est interrogée qu'en dernier recours, quand l'information manque dans le projet et dans les documents. Exemples :

- un objet standard absent de `force-app/` ;
- un composant présent seulement dans l'org ;
- les dépendances d'un champ.

**Avant chaque commande, Claude te demande ton accord**, en te montrant :

- la commande exacte ;
- l'org visée, avec un avertissement en capitales s'il s'agit de la production ;
- la raison : quelle information manque, et pour quelle page ou quelle question ;
- ce qui est lu, et où va le résultat.

Tu réponds "Autoriser" ou "Refuser". En cas de refus, Claude continue sans et marque le manque `(à vérifier dans l'org)` là où il compte. La demande de permission de Claude Code reste un second filet.

**Commandes possibles**, toutes en lecture :

| Commande | Usage |
| --- | --- |
| `sf sobject describe`, `sf sobject list` | décrire un objet, lister les objets |
| `sf org list metadata`, `sf org list metadata-types` | lister les composants d'un type |
| `sf data query --use-tooling-api` (`SELECT` seulement) | métadonnées et dépendances par l'API Tooling |
| `sf project retrieve start --metadata ...` ou `--manifest ...` | récupérer des composants précis dans `.sf-cache/` du wiki |
| `sf org list` | lister les alias connus |

**Commandes refusées** :

- déploiement, suppression, écriture de données ;
- requête hors API Tooling : elle lirait des enregistrements, donc des données personnelles ;
- `sf org display`, qui peut afficher le jeton d'accès ;
- connexion à une org, exécution d'Apex ;
- récupération complète d'une org, ou vers un autre dossier que `.sf-cache/`.

**Garde-fous du CLI :**

- **Org imposée :** toute commande qui interroge une org vise l'alias de `CLAUDE.md`, jamais l'org par défaut. Une autre org est refusée. Sans alias, seul `sf org list` est accepté.
- **Secrets retirés :** les champs qui contiennent un jeton, un mot de passe ou un secret sont masqués dans la sortie de `sf`, ainsi que les identifiants de session et les URL d'authentification trouvés dans un message.
- **Journal :** chaque commande lancée est notée dans `log.md`, avec sa raison et son résultat.
- **Cache local :** `.sf-cache/` est ignoré par git.
- **Org non connectée :** Claude te demande de lancer toi-même `sf org login web --alias <alias>`.

**Plugins complémentaires.** Un plugin de la liste des skills complémentaires ([guide général](guide.fr.md#14-skills-complémentaires--enlist), section 14) qui interroge l'org, comme un plugin d'archéologie d'un projet legacy, lance ses propres commandes : la garde du CLI ne s'applique pas à lui. Sa question d'accord le dit, avec l'alias de l'org et un avertissement en capitales pour la production. Ce qu'il produit passe par `raw/`, sans données d'enregistrement ni identifiants, puis par `digest`.

## 7. Contrôles du pack

`/compendium:revise` ajoute :

| Type | Famille | Sens |
| --- | --- | --- |
| `sfdx-not-found` | cassé | la ligne `sfdx` pointe vers un dossier sans `sfdx-project.json` |
| `missing-component` | cassé | une page cite un composant absent du projet et de `.sf-cache/` |
| `stale-facts` | cassé | un bloc de faits manque ou n'est plus à jour : relancer `collate` |
| `retired-feature` | dérive | règle de workflow ou Process Builder encore actif |
| `undocumented-component` | lacunes | objet, flow, trigger, classe Apex, LWC, permission set ou named credential sans page |
| `org-check-pending` | lacunes | page encore marquée `(à vérifier dans l'org)` |

Claude ajoute à sa relecture :
- les automatisations sans section "pourquoi" ;
- les objets dont les aliases n'ont pas le libellé ou le nom d'API ;
- les grosses automatisations sans page de décision ;
- pour chaque fonctionnalité en fin de vie, la migration à prévoir.

## 8. Deux départs

**Projet qui part de zéro**

1. `found`, avec le projet Salesforce (le projet SFDX peut attendre).
2. `digest` des documents de cadrage : ateliers, specs, user stories. Ils donnent `processes/` et `decisions/` avant le premier composant.
3. `collate` à mesure que les métadonnées arrivent dans le dépôt : les composants se relient aux décisions qui les justifient.

**Projet existant**

1. `found`, en indiquant le projet SFDX.
2. `collate` : les pages squelettes, avec leurs faits.
3. `digest` des documents existants, et de ce que produit un plugin d'archéologie s'il est dans la liste des skills complémentaires.
4. Plusieurs séances de `gloss`, pour le pourquoi.
5. `revise` pour faire le point.

## 9. Référence du CLI du pack

```
CLI=plugins/compendium/skills/compendium/scripts/compendium.mjs
```

| Commande | Effet |
| --- | --- |
| `node $CLI collate --root <wiki>` | Inventaire, rafraîchissement des blocs de faits, rapport JSON (composants sans page, en fin de vie, introuvables) |
| `node $CLI collate --root <wiki> --create <Type:Nom> [--create ...]` | Crée une page par composant, avec son bloc de faits |
| `node $CLI sf --root <wiki> --reason "<raison>" --dry-run -- <arguments sf>` | Vérifie une commande sans la lancer : commande finale, ou raison du refus |
| `node $CLI sf --root <wiki> --reason "<raison>" -- <arguments sf>` | Lance la commande vérifiée, note l'appel au journal |

## 10. Limites

- **Types lus en v1** : objets, champs, règles de validation, record types, flows, triggers, classes Apex, LWC, permission sets, named credentials, règles de workflow. Les autres types (profils, layouts, Aura, custom metadata...) ne sont pas encore inventoriés.
- **Format attendu** : les métadonnées au format source SFDX (`force-app/`), pas au format Metadata API.
- **Ordre d'exécution simplifié** : il ne montre ni les règles de duplication, ni les processus d'approbation, ni l'ordre entre plusieurs flows du même moment.
- **Sous Windows** : les arguments d'une commande `sf` ne peuvent contenir ni `"`, ni `%`, ni saut de ligne.
- **Taille** : sur une grosse org, l'index du wiki devient long. Un moteur de recherche (qmd) sera alors utile.

<!-- guide-check: 2a1c1e5f58ece628 -->
