<!-- compendium lang=en -->
# {{name}}

Schema of this wiki. Claude reads it before every compendium operation and evolves it with me: a rule added here applies to every later operation.

## Purpose

(What this wiki is for, what matters, what is out of scope.)

## Language

Pages in English. Proper nouns, titles of works and quotes in their original language.

## Page kinds

One folder of `wiki/` per kind. To add a kind: create the folder and its row here.

| Folder | Content |
| --- | --- |
{{kinds}}

## Sources

What goes in `raw/`. Formats read as they are: Markdown, text, PDF, images. A Word file, a spreadsheet, an HTML page or an EPUB is exported to PDF or Markdown first, unless a helper skill with the `read` use can read it. Images embedded in a source go in `raw/assets/`. `digest` reads the files in the order of their names.

{{sources}}

Claude never changes or deletes a file in `raw/`. When I explicitly ask, it adds one: pasted text, a web page whose address I give, a long text file split into sections.

## Reading sources

Mode: guided

- `guided`: Claude presents a source's key points and what it intends to keep, then waits for my go-ahead before writing.
- `batch`: Claude reads the sources one after another without stopping, then gives a recap.

## Helper skills

Claude Code skills and plugins compendium may use for this wiki. `found` and `enlist` fill this table, and I can edit it. Claude offers only these; in `ask` mode, it waits for my go-ahead before using one.

| Skill | Brings | Use | Mode |
| --- | --- | --- | --- |

- Use: `fill` (produces sources, dropped in `raw/<skill>/`), `read` (a format compendium does not read), `search` (web search), `render` (slides, chart, document), `find` (search in a large wiki).
- Mode: `ask` or `always`. Removing a row removes the skill.

## Local rules

(Added over time, one per line.)

## Limits

- `raw/`: Claude never changes or deletes a file in it.
- Claude never runs `git commit`.
