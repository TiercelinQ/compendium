# gloss

Interview the user about what the metadata cannot say: why a component exists, who asked for it, which business rule it carries. The answers become a dated source in `interviews/`.

## 1. What to ask about

The subject named in the request, otherwise, in this order:

1. pages whose sections still hold the "to complete" placeholder of the pack's templates;
2. `undocumented-component` findings of `CLI check --root "ROOT" --json`, for components the user wants documented;
3. pages marked `(à vérifier dans l'org)` / `(to check in the org)` that the user may answer from memory;
4. large automations with no decision page.

Ask once, in free text, who is answering (name or role). It goes in the interview's `with:` field.

## 2. Ask in rounds

- At most 4 questions per round, one component each.
- Concrete questions, quoting label and API name:
  - "À quoi sert le champ Segment (`Segment__c`) sur Compte ? Qui le renseigne ?"
  - "Pourquoi le flow FA avant enregistrement (`FA_Before_Save`) existe-t-il ?"
- Closed answers (yes/no, a choice between known values): AskUserQuestion. Open answers: free text.
- "I don't know" is a valid answer: record it. The point stays open for another person or for an org check.
- After each round, offer to go on or stop.

## 3. Record

Write `wiki/interviews/<YYYY-MM-DD>-<subject>.md` from `PACK_DIR/templates/<lang>/interviews.md`:
- one section per component;
- the question as asked;
- the answer in the user's words, not reworded.

One file per session; a second session the same day on another subject gets its own file.

## 4. Fold the answers in

- **Fill the pages' sections** (business role, why, rules), citing the interview: `([[2026-12-19-contrat-cadre]])`. Never write inside a facts block.
- **Decisions** ("we chose a flow because..."): a page in `decisions/`, linked from the components it explains.
- **Disagreements**: an answer that contradicts a document goes to `disputes.md`, as RULES.md describes.
- **Answered org checks**: remove the mark and cite the interview.

## 5. Finish

1. `CLI index --root "ROOT"`, `CLI check --root "ROOT"`; repair `broken` findings.
2. Log `## [YYYY-MM-DD] gloss | <subject>`, with the pages updated.
3. Report the pages filled, then the questions left open. Suggested commit: `gloss: <subject>`.
