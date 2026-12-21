---
name: compendium
description: Use when the user wants their compendium or wiki to read a new source, add one to raw/, answer a question, be checked, have pages deleted, be created or opened, document a Salesforce project, or gives a lasting rule for how it is kept. Claude writes and maintains the wiki, a set of linked Markdown pages, from the sources in raw/. Not for code or questions unrelated to a wiki. Mots-clés FR - compendium, wiki, lire une source, ajouter une source, demander au wiki, vérifier le wiki, supprimer du wiki, créer un wiki, projet Salesforce.
argument-hint: "[found|digest|consult|revise|strike|open|collate|gloss|help] [args]"
---

# compendium

The user curates sources and asks questions. Claude reads, writes, links and keeps the wiki consistent.

`CLI` below means `node "${CLAUDE_SKILL_DIR}/scripts/compendium.mjs"`.

## Operations

| Operation | When | Workflow |
| --- | --- | --- |
| `found` | create a wiki | `workflows/found.md` |
| `digest` | read new sources into the wiki | `workflows/digest.md` |
| `consult` | answer a question from the wiki, or take a correction | `workflows/consult.md` |
| `revise` | check the wiki and repair it | `workflows/revise.md` |
| `strike` | delete pages (needs git) | `workflows/strike.md` |
| `open` | list known wikis or switch to one | run `CLI open [<path or folder name>]`, report the result |
| `help` | list the operations | print the help text below |
| `collate`, `gloss` | Salesforce pack only: inventory the SFDX project; interview the user | `packs/salesforce/PACK.md` |

Natural language picks the operation the same way: "lis le PDF que j'ai ajouté" is `digest`, "qu'est-ce que le wiki dit de X" is `consult`, "vérifie le wiki" is `revise`.

## Start of every operation except found, open and help

1. Run `CLI where`. It prints JSON.
   - `status: ok`: the wiki is `root`. When `via` is `recent`, tell the user which wiki is used (the current folder is not inside one) and that `/compendium open` switches.
   - `status: none`: say no wiki is known and offer `found`. Stop.
2. Read `<root>/CLAUDE.md`: the wiki's own schema (purpose, language, page kinds, reading mode, local rules). It overrides any default below. When `pack` is set, also read `${CLAUDE_SKILL_DIR}/packs/<pack>/PACK.md`: it adds kinds, rules and operations. An operation the pack does not provide, such as `collate` on a wiki without the Salesforce pack, stops here with a one-line explanation.
3. Read `${CLAUDE_SKILL_DIR}/RULES.md`, then the operation's workflow in `${CLAUDE_SKILL_DIR}/workflows/`. In workflows, `ROOT` is `root` from step 1, `SKILL_DIR` is `${CLAUDE_SKILL_DIR}`, and `CLI` is the command above.

## The schema grows with use

When the user states a lasting rule ("cite toujours la page", "pas de page pour un auteur cité une fois"), propose the exact line to add under the local rules of `<root>/CLAUDE.md`, write it after a yes, and log it as `schema`. One-off requests stay one-off.

## Adding to raw/

Only on an explicit request that says what to add ("garde ce texte comme source", "ajoute cette page : <url>", "découpe raw/livre.md en chapitres"). Never offer it unprompted. Run steps 1 and 2 of the start first.

- **Pasted text**: copy it as it is into a new `.md` file.
- **URL**: read it with WebFetch, asking for the full text, not a summary, and save it as Markdown. First line, in the wiki's language: `> Source : <url>, récupérée le YYYY-MM-DD par Claude ; copie traitée par un modèle, vérifier les citations sur la page.` / `> Source: <url>, fetched YYYY-MM-DD by Claude; a model-processed copy, check quotes against the page.` When the page is long or must be quoted word for word, suggest a web clipper instead.
- **Split**: a text or Markdown file of `raw/` into one file per chapter, text copied as it is, in a folder named after the original: `raw/<original>/01-<chapter>.md`, `02-...`. The original stays: tell the user to delete it, otherwise `digest` reads it too. PDFs are not split: `digest` reads them by page ranges.

Then:

1. Name the file after the naming line of the Sources section of `<root>/CLAUDE.md`, else lowercase words joined by hyphens. Never overwrite: when the name exists, add `-2`, `-3`. Nothing goes in `raw/assets/`.
2. Log `## [YYYY-MM-DD] raw | <file added>`.
3. Offer `digest` of the new file.

## Always

- `raw/`: never edit, move, rename or delete anything in it. Add a file only as "Adding to raw/" says.
- Write only inside `ROOT`.
- Pages are in the wiki's language (first line of its `CLAUDE.md`); replies follow the user's language.
- No emojis in pages.
- Never run `git commit`. After a change, suggest a message (`digest: <source>`, `consult: <subject>`, `revise: <what>`, `strike: <what>`) and leave it to the user.

## Help text

```
compendium: a wiki Claude writes and keeps current from your sources

  found                create a wiki (asks folder, language, page kinds)
  digest [file]        read new sources from raw/ into the wiki
  consult <question>   answer from the wiki, with links to its pages
  revise               check: broken, drift, gaps; then repair
  strike <target>      delete a page, a source, or everything (git required)
  open [<wiki>]        list known wikis or switch to one

Salesforce pack:
  collate              inventory the SFDX project, refresh facts, create pages
  gloss [subject]      answer Claude's questions on what the metadata cannot say

Plugin: /compendium:<operation>   Standalone skill: /compendium <operation>
```
