# found

Create a wiki. The CLI writes the files; this workflow chooses what goes in them.

## 1. Choices

One AskUserQuestion call, worded in the user's language. Leave out what the request already says. The wiki's name is not asked: take it from the request, else the folder name.

- **Folder**: options `<current folder>/wiki-<topic>` and `<current folder>`. Note that the current folder fails if it already has a `CLAUDE.md`, as most projects do.
- **Language**: `fr` (pages in French), `en` (pages in English).
- **Subject**: the question says what the choice does, the labels say what the wiki is for, the preview shows the folders created. Keep descriptions under 35 characters: longer ones are cut off on narrow screens. English template, to translate into the user's language (folder names stay as they are):

```json
{
  "question": "What will this wiki be about? The choice sets the page folders, one per kind of page; you can add more later.",
  "header": "Subject",
  "multiSelect": false,
  "options": [
    {"label": "Research or watch", "description": "ideas, people, results",
     "preview": "wiki/\n├── summaries/      one page per source read\n├── concepts/       ideas, methods, theories\n├── people/         people\n├── organizations/  teams, institutions\n├── findings/       results and their evidence\n└── notes/          answers you filed"},
    {"label": "A book or a reading", "description": "characters, places, themes",
     "preview": "wiki/\n├── summaries/      one page per chapter or source\n├── characters/     characters\n├── places/         places\n├── themes/         themes\n├── threads/        plot threads\n└── notes/          answers you filed"},
    {"label": "Following a project", "description": "decisions, people, parts",
     "preview": "wiki/\n├── summaries/      one page per source read\n├── decisions/      choices made and why\n├── people/         people and roles\n├── components/     modules, services, documents\n├── meetings/       meetings and discussions\n└── notes/          answers you filed"},
    {"label": "A Salesforce project", "description": "objects, flows, code, access",
     "preview": "wiki/\n├── summaries/      one page per source read\n├── objects/        objects and what fires on save\n├── automations/    flows, triggers, validation rules\n├── code/           Apex, LWC\n├── integrations/   external systems\n├── access/         who sees what, and why\n├── processes/      business processes\n├── decisions/      choices made and why\n├── interviews/     your answers to gloss\n└── notes/          answers you filed"}
  ]
}
```

The options map to the presets `research`, `book`, `project` and to the Salesforce pack. The automatic "Other" answer means `custom`: ask the folder names in free text and turn them into lowercase hyphenated names.

**Salesforce project only**, a second AskUserQuestion call:

- **SFDX project**: where `sfdx-project.json` is. Look for it with Glob in the current folder and its parents, without running `sf`. Options: each folder found, and `None for now` (the wiki can start from documents; the `sfdx` line of `CLAUDE.md` can be set later).
- **Org**: the alias of the org that may be queried as a last resort, read-only, after consent for each command. Options: `None for now`, plus the user's own alias typed in "Other". Do not run `sf org list` to find aliases.

## 2. Create

```
CLI found --path "<folder>" --lang <fr|en> --preset <preset> --name "<name>" [--kinds <a,b>]
CLI found --path "<folder>" --lang <fr|en> --pack salesforce --name "<name>" [--set sfdx=<path>] [--set org=<alias>]
```

`--kinds` also adds kinds on top of a preset. For `sfdx`, give the path relative to the new wiki when the wiki sits inside the SFDX project (for example `..`), else an absolute path.

- `status: ok`: go on.
- `status: exists`: the folder already holds `CLAUDE.md`, `wiki/` or `raw/`. Nothing was written. Offer a subfolder, run again.
- `status: error`: show `message`.

## 3. Purpose

Ask in free text: "En une ou deux phrases : à quoi sert ce wiki, et qu'est-ce qui est hors sujet ?" (English wiki: same question in English.) Replace the placeholder of the purpose section in `<root>/CLAUDE.md` with the answer. If the user skips, leave the placeholder.

## 4. Helper skills

Follow `SKILL_DIR/workflows/enlist.md`, steps 1 to 5, with `ROOT` = `<root>`. Its log entry and its report lines go with this operation's.

## 5. Report

```
Wiki created: <name> (<lang>, preset <preset>)
  <root>/raw/        drop sources here
  <root>/wiki/       written by Claude; open <root> as an Obsidian vault
  <root>/CLAUDE.md   this wiki's schema: purpose, kinds, sources, helper skills, reading mode, local rules

Helper skills: <names, or "none"> (enlist refreshes the list)

What to put in raw/ (Sources section of CLAUDE.md):
  - <the 2 or 3 lines of that section that matter most for this wiki>

Next: put sources in raw/, then digest.
```

Salesforce project with an `sfdx` path: say instead `Next: collate, to take stock of the SFDX project; then put documents in raw/ and digest them.`

Then one line: `strike` needs git, so `git init` and a first commit in `<root>` now saves a step later. Do not run them.
