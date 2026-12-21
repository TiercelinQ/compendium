# consult

Answer from what the wiki has compiled, not from the raw sources. Good answers can become pages.

## 1. What came in

- A question: steps 2 to 4.
- A correction ("non, c'est 1945"): fix the page that holds the wrong claim, with its source, bump `updated`, `CLI index --root "ROOT"`, log `## [YYYY-MM-DD] consult | correction: <subject>`. Then answer if there was a question too.
- A lasting rule about how the wiki is kept: see "The schema grows with use" in SKILL.md.

## 2. Look

1. `wiki/index.md`: pick the pages whose line fits the question, filed notes included.
2. Read the picked pages; follow their links one step when the question needs it.
3. Grep `wiki/` for terms the index lines miss.
4. Open a raw file only for an exact quote or figure the summary page lacks.

When the index and Grep do not find the pages, offer a listed `trouver` / `find` helper ("Helpers" in SKILL.md).

## 3. Answer

- The answer first, in a few lines; details after.
- Link the pages it rests on, inline: `([[memex]])`.
- Mark what is not in the wiki: `(hors wiki)` / `(not in the wiki)`.
- Mention any open dispute that touches the answer, with its link.
- Choose the form the question calls for: a few lines for a fact, a table for a comparison, a dated list for a timeline, sections for a synthesis. On request: a Marp slide deck, a chart image, an Obsidian canvas, saved in `wiki/notes/`; a listed `rendre` / `render` helper is offered first ("Helpers" in SKILL.md).

## 4. File it

Nothing is written to the wiki during a consult without asking, apart from corrections (step 1).

When the answer combines two pages or more and says something no page says yet (comparison, synthesis, new connection), end with one line:

`Classer cette réponse dans notes/<slug>.md ?` / `File this answer as notes/<slug>.md?`

On yes:

1. Write `wiki/notes/<slug>.md`: frontmatter `summary`, `updated`; body = the answer with its links.
2. Link the note from the one or two pages it builds on, where it fits.
3. `CLI index --root "ROOT"`, `CLI check --root "ROOT"`, repair `broken` findings.
4. Log `## [YYYY-MM-DD] consult | <question in a few words>`.
5. Suggested commit: `consult: <subject>`.
