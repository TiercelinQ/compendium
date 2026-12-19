## Projet Salesforce

- `sfdx` : {{sfdx}}
- `org` : {{org}}

Le champ `sfdx` donne le dossier du projet SFDX, celui qui contient `sfdx-project.json`, relatif à ce wiki ou absolu. Claude le lit sur place, sans jamais le modifier.

Le champ `org` donne l'alias de l'org que le CLI `sf` peut interroger en dernier recours, seulement en lecture, après mon accord, commande par commande. Sans alias, Claude n'interroge aucune org.
