# digest

Read sources from `raw/` into the wiki, one at a time. A single source often touches ten pages or more.

## 1. Which sources

- A file named in the request: that one.
- Otherwise `CLI check --root "ROOT" --unread` lists the files of `raw/` that no summary page comes from.
- Empty list: reply that `raw/` holds nothing new, and stop.

Read the reading mode in the wiki's `CLAUDE.md`: `guided` (default) or `batch`.

When some of these sources need a `lire` / `read` helper (next step), ask once now, for all of them, as "Helpers" in SKILL.md says.

## 2. For each source

### Read

- Text and Markdown: in full. PDF: by page ranges when long. Image: view it.
- Any other format (`.docx`, `.xlsx`, `.pptx`, `.html`, `.epub`...) or a scanned PDF: through the `lire` / `read` helper the user accepted. Without one, skip the source and say to export it to PDF or Markdown.
- Markdown or PDF with images: the text first, then the images that carry information (diagram, chart, table, photo of a page).
- Then `wiki/index.md` and `wiki/overview.md`, to see what the wiki already holds.

### Talk it through (guided mode)

Before writing anything, give the user:

- 3 to 5 key points of the source, one line each;
- what it changes in the wiki: pages to create (see the promotion rule below), pages to extend, disagreements with pages already written;
- what you intend to stress.

Then one AskUserQuestion: `Écrire` / `Write` (recommended), `Insister sur autre chose` / `Stress something else` (the user says what), `Passer cette source` / `Skip this source`. With "stress something else", adjust and write without asking again.

In `batch` mode, skip this step.

### Write

1. **Summary page** `wiki/summaries/<source title as a slug>.md`: what the source says, its structure, the figures and quotes worth keeping with their page numbers. Frontmatter `summary`, `updated`, `origin`.
2. **Kind pages**: extend the page of every subject that already has one. A subject without a page is promoted to its own page, in the folder of its kind listed in `CLAUDE.md`, once a second source discusses it, or at once when the user asks for it. Until then it lives in the summary pages that discuss it; Grep `wiki/summaries/` to see whether an earlier source already did. Each claim added links the summary page.
3. **Glossary**: create or extend the `glossary/` pages of the terms this source uses, as RULES.md says (a term gets its page once two pages use it).
4. **Disagreements**: when the source contradicts a page, follow RULES.md (ledger entry, link at the spot). Never drop the older claim.
5. **Links**: link the first mention of every subject and term that has a page, in the new text and in the pages you touched.
6. **overview.md**: rewrite the thesis, threads and open questions in the light of this source.
7. `CLI index --root "ROOT"`, then `CLI check --root "ROOT"`. Repair every `broken` finding this digest caused.
8. **log.md**: `## [YYYY-MM-DD] digest | <source title>` with the pages created and extended.

### Say what happened

```
<source title>
  new:      summaries/x.md, processes/y.md, glossary/w.md
  extended: rules/z.md
  disputes: d-003 opened
  overview: <one line on what moved in the thesis>
Suggested commit: digest: <source title>
```

## 3. Several sources

Finish one source completely before opening the next. In `batch` mode, end with one table: source, pages new, pages extended, disputes opened.
