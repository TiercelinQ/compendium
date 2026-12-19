# found

Create a wiki. The CLI writes the files; this workflow chooses what goes in them.

## 1. Choices

One AskUserQuestion call. Leave out what the request already says. The wiki's name is not asked: take it from the request, else the folder name.

- **Folder**: options `<current folder>/wiki-<topic>` and `<current folder>`. Note that the current folder fails if it already has a `CLAUDE.md`, as most projects do.
- **Language**: `fr` (pages in French), `en` (pages in English).
- **Page kinds**, one option per preset, kinds in the description:
  - `research`: concepts, people, organizations, findings
  - `book`: characters, places, themes, threads
  - `project`: decisions, people, components, meetings
  - `custom`: you name the kinds

Every preset also gets `summaries/` and `notes/`. For `custom`, ask the kinds in free text and turn them into lowercase hyphenated folder names.

## 2. Create

```
CLI found --path "<folder>" --lang <fr|en> --preset <preset> --name "<name>" [--kinds <a,b>]
```

`--kinds` also adds kinds on top of a preset.

- `status: ok`: go on.
- `status: exists`: the folder already holds `CLAUDE.md`, `wiki/` or `raw/`. Nothing was written. Offer a subfolder, run again.
- `status: error`: show `message`.

## 3. Purpose

Ask in free text: "En une ou deux phrases : à quoi sert ce wiki, et qu'est-ce qui est hors sujet ?" (English wiki: same question in English.) Replace the placeholder of the purpose section in `<root>/CLAUDE.md` with the answer. If the user skips, leave the placeholder.

## 4. Report

```
Wiki created: <name> (<lang>, preset <preset>)
  <root>/raw/        drop sources here
  <root>/wiki/       written by Claude; open <root> as an Obsidian vault
  <root>/CLAUDE.md   this wiki's schema: purpose, kinds, reading mode, local rules

Next: put a source in raw/, then digest.
```

Then one line: `strike` needs git, so `git init` and a first commit in `<root>` now saves a step later. Do not run them.
