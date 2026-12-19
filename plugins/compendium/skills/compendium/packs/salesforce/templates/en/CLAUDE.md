## Salesforce project

- `sfdx`: {{sfdx}}
- `org`: {{org}}

The `sfdx` field gives the SFDX project folder, the one holding `sfdx-project.json`, relative to this wiki or absolute. Claude reads it in place and never changes it.

The `org` field gives the alias of the org the `sf` CLI may query as a last resort, read-only, after my consent, one command at a time. Without an alias, Claude queries no org.
