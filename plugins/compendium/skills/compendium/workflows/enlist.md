# enlist

Build or refresh the wiki's list of helper skills: the Claude Code skills and plugins compendium may use for this wiki. The list is the section "Skills complémentaires" (French wikis) or "Helper skills" (English wikis) of `ROOT/CLAUDE.md`. How listed skills are used: "Helpers" in SKILL.md.

## 1. Survey

Go through the skills, plugins and MCP tools available in this session, as your own listing shows them. Leave out compendium itself and tools that only manage Claude Code (settings, hooks, plugins, keybindings). Never install anything.

For each one, its description tells whether it serves this wiki (purpose, page kinds and Sources section of `ROOT/CLAUDE.md`) and for which use:

| Use (fr / en) | What the skill does for the wiki | Examples |
| --- | --- | --- |
| `remplir` / `fill` | produces material the wiki can read as sources | a Salesforce legacy archaeology plugin, a meeting transcript exporter |
| `lire` / `read` | reads a format compendium does not: `.docx`, `.xlsx`, `.pptx`, `.html`, `.epub`, scanned PDF | `docx`, `xlsx`, `pptx`, `pdf`, markitdown |
| `chercher` / `search` | searches the web in depth | `deep-research` |
| `rendre` / `render` | renders an answer as slides, a chart or a document | `pptx`, a charting skill |
| `trouver` / `find` | searches a wiki too large for its index | qmd as an MCP server |

When nothing in the description ties a skill to the wiki, leave it out.

## 2. Compare

Read the section's table:
- **to add**: useful, available, not listed;
- **to remove**: listed but no longer available in this session.

Nothing to add or remove: say so in one line, and stop.

## 3. Ask

One AskUserQuestion call, multiSelect, in the user's language:
- one question for the additions, one for the removals when there are any;
- one option per skill, 4 at most per question. Past 4, group skills by use ("The 3 reading skills"), or ask for the list in free text;
- each option's description says what the skill brings and whether it reaches the network or a Salesforce org.

## 4. Write

1. Create the section from `SKILL_DIR/templates/<lang>/CLAUDE.md` when the wiki's `CLAUDE.md` lacks it (wikis created before it existed): place it before the local rules.
2. One row per skill picked: exact skill name, what it brings in a few words, its uses, mode `demander` / `ask`. Remove the rows picked for removal.
3. Log `## [YYYY-MM-DD] enlist | <n added, n removed>`, with the skill names.

## 5. Fill now

When a skill just added has the use `remplir` / `fill`, offer to run it now, as "Helpers" in SKILL.md says (the user's answer is the consent).

## 6. Report

```
Helper skills: <n listed>
  added:   <skill> (<uses>)
  removed: <skill>
Suggested commit: enlist: <what>
```
