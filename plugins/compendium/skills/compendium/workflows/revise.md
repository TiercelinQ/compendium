# revise

Check the wiki and repair it. Three families: broken (the structure is wrong), drift (the content no longer holds together), gaps (something is missing).

## 1. What the CLI sees

`CLI check --root "ROOT" --json` returns findings with a `family`:

| Family | Types |
| --- | --- |
| broken | `no-frontmatter`, `bad-frontmatter`, `missing-field`, `bad-name`, `name-clash`, `misplaced-page`, `dead-link`, `origin-not-found`, `stale-index` |
| drift | `open-dispute` |
| gap | `uncited-page`, `unsourced-page`, `unread-source` |

Do not search for these by hand.

## 2. What only reading sees

Read `index.md`, `overview.md`, `disputes.md`, then the pages each finding points to. Look for:

- **drift**
  - a claim that a more recent source (compare the dates in the summary pages) contradicts or updates, with no dispute recorded;
  - an open dispute that a source read since then settles;
  - a page body not in the wiki's language;
  - `overview.md` no longer matching the pages.
- **gaps**
  - a subject named on several pages without a page of its own;
  - a business or technical term used on two pages or more without a `glossary/` page;
  - two pages on close subjects that never link each other;
  - 3 to 5 questions the wiki raises but cannot answer, each with the kind of source that would answer it.

Search the web only when the user asks for it in this request; a listed `chercher` / `search` helper is offered first, as "Helpers" in SKILL.md says. Then give, per gap, one or two sources to put in `raw/`. Never add them on your own: the user chooses what enters `raw/`. On the user's explicit request, add one as "Adding to raw/" in SKILL.md says.

## 3. Report

```
Wiki check, YYYY-MM-DD: N pages, N sources read, N waiting in raw/

Broken (N)
  - <file>: <what> -> <repair>
Drift (N)
  - <file>: <what> -> <repair>
Gaps (N)
  - <what> -> <repair or source to look for>
Questions worth a source
  - <question>: <kind of source>
```

Past 12 items in a family, show 12 and the count of the others.

## 4. Repair

- Broken: one confirmation for the whole family, then repair all.
- Drift and gaps: one AskUserQuestion, multiSelect, one option per item or group of items (4 options at most), repair the picks.
- revise never deletes a page; deleting is `strike`.

Then `CLI index --root "ROOT"`, `CLI check --root "ROOT"`, and log `## [YYYY-MM-DD] revise | <N repaired>` with what was repaired and what was left. Suggested commit: `revise: <what>`.
