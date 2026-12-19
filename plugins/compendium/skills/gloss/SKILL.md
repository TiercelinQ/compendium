---
description: Salesforce pack - answer Claude's questions on what the metadata cannot say (why a component exists, who asked for it); answers become a dated source.
argument-hint: "[subject]"
disable-model-invocation: true
---

Run the compendium operation `gloss` with these arguments: $ARGUMENTS

Read `${CLAUDE_PLUGIN_ROOT}/skills/compendium/SKILL.md` and follow it for `gloss`. That file writes its own folder as a variable: read it as `${CLAUDE_PLUGIN_ROOT}/skills/compendium`.
