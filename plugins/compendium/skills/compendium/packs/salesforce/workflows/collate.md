# collate

Take stock of the SFDX project: refresh the facts blocks, list what has no page, create the pages the user picks.

## 1. Inventory

`CLI collate --root "ROOT"`

- `status: error` about `sfdx`: show the message and offer to fix the `sfdx` line of `CLAUDE.md`, with the folder that holds `sfdx-project.json`. Stop until it is fixed.
- `status: ok` returns:
  - `counts` per metadata type;
  - `refreshed`: pages whose facts were updated;
  - `undocumented`: components with no page;
  - `retired`: active workflow rules and Process Builder processes;
  - `missing`: components named by pages but absent from the project.

## 2. Report

```
SFDX project: <path>    org cache: yes|no
Components: <counts, one line>
Facts refreshed: <pages>
Without a page (<n>): <grouped by kind folder>
Retired features still active: <list>
Named by a page but not found: <page: component>
```

## 3. Choose the pages to create

If nothing is undocumented, skip to step 5.

One AskUserQuestion, multiSelect. Options group the undocumented components by kind, 4 options at most, objects first: an object page is where everything else links to. Example labels: "The 12 objects", "The 5 flows", "The 3 triggers", "Name them myself".

On "Name them myself", ask for the list in free text.

## 4. Create

`CLI collate --root "ROOT" --create <Type:Name> [--create <Type:Name> ...]`

The CLI writes each page from the pack's template:
- summary, `component:`, aliases (label and API name);
- an empty facts block, filled at once;
- the sections to complete.

It never overwrites a page, and skips components that already have one.

## 5. What only the org can tell

When a component is named by a page (`missing`) or by the user but is absent from the project, it may exist only in the org. Offer to retrieve it, following "Asking before any org query" in PACK.md:

`CLI sf --root "ROOT" --reason "<component> is named by <page> but absent from the project" -- project retrieve start --metadata <Type:Name>`

Once retrieved into `.sf-cache/`, run step 1 again: the component now comes from the org cache.

## 6. Finish

1. `CLI check --root "ROOT"`; repair `broken` findings this run caused.
2. Log `## [YYYY-MM-DD] collate | <n created, n refreshed>`, with the pages created.
3. Report the pages created, then suggest `gloss` to fill their "why" sections. Suggested commit: `collate: <what>`.
