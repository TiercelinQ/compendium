# Salesforce pack

Read this file when `CLI where` returns `pack: salesforce`. It adds to RULES.md and the wiki's `CLAUDE.md`, and wins over RULES.md on conflict.

The wiki keeps the **why**: business rules, decisions, risks, dependencies. The **what** (fields, flows, classes) stays in the SFDX project and the org; the wiki reads it and shows it in generated facts blocks, it does not copy it into prose.

`PACK_DIR` below is `SKILL_DIR/packs/salesforce`.

## Sources, in this order

1. **Documents in `raw/`**: specs, user stories, workshop notes, tickets, Salesforce release notes. Read with `digest`.
2. **The SFDX project**: the `sfdx` line of the wiki's `CLAUDE.md`. Read in place, read-only: never edit, stage or commit anything there, and never run a command that writes to it.
3. **The org**: the `org` line of `CLAUDE.md`, through `CLI sf` only, as a last resort, with the user's consent for each command (next section). Never run `sf` directly.

## Asking before any org query

Use `CLI sf` only when the information is missing from the project and the documents. Typical cases:
- a standard object absent from `force-app/`;
- a project without retrieved metadata;
- "where is this field used?" (dependencies);
- a component that exists only in the org.

Before **each** call, without exception:

1. Prepare the command and check it first: `CLI sf --root "ROOT" --reason "<reason>" --dry-run -- <sf arguments>`. If it is refused, do not ask: work without it and say why.
2. Ask with AskUserQuestion, in the user's language. The question states:
   - the exact command printed by the dry run;
   - the org alias, and "PRODUCTION" in capitals when the alias or the user's words say it is one;
   - the reason: which information is missing, for which page or question;
   - what is read, and where the result goes (on screen; for a retrieve, `.sf-cache/` inside the wiki).

   Options: `Autoriser` / `Allow`, `Refuser` / `Refuse`.
3. On "Allow": run the same command without `--dry-run`. The CLI logs it in `log.md`.
4. On "Refuse": go on without it. Where the missing fact matters, write `(à vérifier dans l'org)` in French wikis, `(to check in the org)` in English ones.

Further rules:
- **Org not connected:** when the CLI reports an authentication error, ask the user to run `sf org login web --alias <alias>` themselves. Never run a login.
- **No org alias:** the CLI refuses every org query. Offer to add the alias to `CLAUDE.md`, and never guess it.

The CLI accepts only read-only commands:
- `sf sobject describe`, `sf sobject list`;
- `sf org list`, `sf org list metadata`, `sf org list metadata-types`;
- `sf data query --use-tooling-api` with a `SELECT`;
- `sf project retrieve start` with `--metadata` or `--manifest`, into `.sf-cache/`.

It strips tokens and passwords from the output. Record data never enters the wiki: no query on business records, no export, no personal data.

**Helper skills that reach the org** (SKILL.md, "Helpers"), such as a legacy archaeology plugin: they run their own commands, outside `CLI sf` and its guard. Their consent question says so and names the org alias, with "PRODUCTION" in capitals when it is one. Their output goes to `raw/` only after record data, credentials and tokens are left out.

## Pages

- **Kinds**: the table in the wiki's `CLAUDE.md`. Templates in `PACK_DIR/templates/<lang>/<kind>.md`. `interviews/` pages count as sources, like `summaries/`.
- **`component:` frontmatter**: Salesforce metadata names, `Type:FullName`, for example `CustomObject:Account`, `Flow:Case_Escalation`, `CustomField:Account.Segment__c`, `ApexClass:InvoiceService`. A page with components is sourced by the metadata itself.
- **`aliases`**: both the label and the API name (`"Contrat cadre"`, `"Framework_Agreement__c"`), so a business word finds the page.
- **One page per object, not per field.** Fields appear in the object's facts table; a field gets prose only when a business rule hangs on it.
- **Facts blocks**: `<!-- compendium:facts Type:Name -->` ... `<!-- /compendium:facts -->`. They are written by `CLI collate`. Never edit inside them: write around them. After any change to metadata, run `collate`.

## Operations

| Operation | Workflow |
| --- | --- |
| `collate` | `PACK_DIR/workflows/collate.md`: inventory the project, refresh facts, create pages |
| `gloss` | `PACK_DIR/workflows/gloss.md`: interview the user on what the metadata cannot say |

### digest, on top of its workflow

- **Specs and workshop notes** feed `processes/` and `decisions/`.
- **Component names**: when a document names a component (API name or label), link its page, or note the component in the summary page so `collate` can create it later.
- **Salesforce release notes**: list the features that touch the project's components, and record the retirements that concern them.

### consult, on top of its workflow

- **Impact of a change** ("what breaks if field X changes?"):
  1. find X in the facts blocks;
  2. follow the automations that touch its object;
  3. follow the code and integrations linked from those pages;
  4. follow the processes that list them.

  When dependencies matter and the project cannot show them, a Tooling API query on `MetadataComponentDependency` is a candidate org query (consent first).
- **What runs on save**: read the "on save" list in the object's facts, then each automation's page.
- **Who sees what**: `access/` pages and the permission set facts.

### revise, on top of its workflow

The CLI adds:

| Type | Family | Meaning |
| --- | --- | --- |
| `sfdx-not-found` | broken | the `sfdx` line points to a folder without `sfdx-project.json` |
| `missing-component` | broken | a page names a component found neither in the project nor in `.sf-cache/` |
| `stale-facts` | broken | a facts block is missing or out of date: run `collate` |
| `retired-feature` | drift | an active workflow rule or Process Builder process |
| `undocumented-component` | gap | an object, flow, trigger, Apex class, LWC, permission set or named credential with no page |
| `org-check-pending` | gap | a page still marked as needing an org check |

Reading adds:
- automations with no "why" section filled;
- objects whose aliases lack the label or the API name;
- decisions missing behind large automations;
- for each retired feature, the migration to suggest (record-triggered flow).

## Never

- write to the SFDX project or deploy anything;
- run `sf` outside `CLI sf`, or `CLI sf` without the user's consent for that exact command (a helper skill the user accepted runs its own commands: see above);
- put record data, credentials or tokens in the wiki;
- use the org's default alias implicitly.
