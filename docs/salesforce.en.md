# Salesforce pack

[Version française](salesforce.fr.md) | [General guide](guide.en.md) | [README](../README.md)

The Salesforce pack fits compendium to Salesforce projects, whether they start from scratch or already exist. The wiki keeps the **why**: business rules, decisions, risks, dependencies. The **what** (fields, flows, classes) stays in the SFDX project and the org: the wiki reads it and shows it in generated facts blocks, without copying it.

This guide adds to the [general guide](guide.en.md), which covers the shared operations.

## Contents

1. [Create a Salesforce wiki](#1-create-a-salesforce-wiki)
2. [The three sources](#2-the-three-sources)
3. [Take stock: collate](#3-take-stock-collate)
4. [Answer Claude's questions: gloss](#4-answer-claudes-questions-gloss)
5. [Ask a Salesforce wiki](#5-ask-a-salesforce-wiki)
6. [Querying the org: rules and consent](#6-querying-the-org-rules-and-consent)
7. [Pack checks](#7-pack-checks)
8. [Two starting points](#8-two-starting-points)
9. [Pack CLI reference](#9-pack-cli-reference)
10. [Limits](#10-limits)

## 1. Create a Salesforce wiki

`/compendium:found`, then "Salesforce platform" at the "Subject" question. Claude then asks:

- **the SFDX project**: the folder holding `sfdx-project.json`. Claude looks for it in the current folder and its parents, without running `sf`. "None for now" is fine: the wiki can start from documents;
- **the org alias** it may query as a last resort. "None for now" forbids any query to an org.

Both answers go into the wiki's `CLAUDE.md`, "Salesforce project" section. You can change them at any time:

```
- `sfdx`: ..
- `org`: dev-sandbox
```

**Where to put the wiki.** In a subfolder of the SFDX repository (`my-project/wiki-<topic>/`, with `sfdx` set to `..`), it is versioned with the code. In a separate folder, it has its own git and `sfdx` points to the repository with an absolute path.

Page kinds created:

| Folder | Content |
| --- | --- |
| `objects/` | standard and custom objects: business role, key fields, relations, what fires on save |
| `automations/` | flows, triggers, validation rules, approval processes |
| `code/` | Apex classes, LWC and Aura components |
| `integrations/` | external systems, named credentials, APIs |
| `access/` | profiles, permission sets, sharing: who sees what and why |
| `processes/` | business processes, linked to the components that carry them |
| `decisions/` | architecture decisions: context, options, choice, consequences |
| `interviews/` | your answers to `gloss`, dated; they count as sources |

`summaries/`, `notes/` and `glossary/` exist as in any wiki.

## 2. The three sources

| Source | What | How |
| --- | --- | --- |
| `raw/` | specs, user stories, workshop notes, tickets, Salesforce release notes | `digest`, as in any wiki |
| SFDX project | metadata in source format (`force-app/`) | read in place, read-only, by `collate` |
| The org | what the project lacks | `sf` CLI, as a last resort, after your consent for each command (section 6) |

What to drop in `raw/`, how to name it and what to keep out (record data, credentials): the Sources section of the wiki's `CLAUDE.md`, described in the [general guide](guide.en.md#filling-raw).

Claude never writes to the SFDX project and never deploys anything.

## 3. Take stock: collate

`/compendium:collate` reads the SFDX project and:

1. **counts the components** per type;
2. **refreshes the facts blocks** of existing pages;
3. **lists the components without a page**: objects, flows, triggers, Apex classes, LWC, permission sets, named credentials. Fields, validation rules and record types live in their object's page;
4. **flags retired automation tools** still active (workflow rules, Process Builder);
5. **offers to create pages**, grouped by kind, objects first;
6. **offers to look in the org** for a component that a page names and the project lacks, with your consent (section 6).

**Facts blocks.** Every page tied to a component holds a generated block:

```
<!-- compendium:facts CustomObject:Framework_Agreement__c -->
...
<!-- /compendium:facts -->
```

For an object, the block gives:
- the fields table (label, API name, type, required);
- the record types;
- **what fires on save**, in Salesforce's simplified order of execution:
  1. before-save flows;
  2. before triggers;
  3. validation rules;
  4. after triggers;
  5. workflow rules and Process Builder;
  6. after-save flows.

Automations that have a page show up as links. What is switched off stays in the list with a mark: `(status: Draft)` for a flow, `(status: Inactive)` for a trigger, `(active: no)` for a rule.

Claude writes around these blocks, never inside. After any change to the metadata, run `collate` again: the block is rewritten, the text around it stays as is.

**The `component:` field.** A page states the components it documents, using Salesforce metadata names:

```yaml
component: [CustomObject:Framework_Agreement__c]
aliases: ["Contrat cadre", "Framework_Agreement__c"]
```

`aliases` hold the label and the API name: a question asked in business words finds the component, and the other way round.

## 4. Answer Claude's questions: gloss

The SFDX project says **what exists**, not **why**. `/compendium:gloss [subject]` asks you targeted questions about what the metadata cannot say: "What is the Segment field (`Segment__c`) on Account for? Who fills it in?". Its targets, in order:

- pages still marked "to complete";
- components without a page;
- points marked `(to check in the org)`;
- large automations with no decision page.

**A session goes like this:**

1. **Questions**: at most 4 per round. You can stop after any round, and "I don't know" is an accepted answer.
2. **Recording**: your answers go into `interviews/<date>-<subject>.md`, in your words, with the name of the person who answered.
3. **Wiki update**: Claude fills the pages, citing the interview, creates decision pages, and records in `disputes.md` any answer that contradicts a document.

It is how the knowledge that lives only in the team's heads gets captured, the knowledge that gets lost first.

## 5. Ask a Salesforce wiki

`/compendium:consult` gains three uses:

- **Impact of a change**: "what breaks if field X changes?". Claude starts from the object's facts block, follows the linked automations, code and integrations, then the processes.
- **What runs on save**: "what happens when a framework agreement is saved?". Claude starts from the "On save" list in the object's facts block, then reads each automation's page.
- **Visibility**: "who can edit X?", from the `access/` pages and the permission sets' facts blocks.

## 6. Querying the org: rules and consent

The org is queried only as a last resort, when the information is missing from the project and the documents. Examples:

- a standard object absent from `force-app/`;
- a component that exists only in the org;
- a field's dependencies.

**Before each command, Claude asks for your consent**, showing:

- the exact command;
- the target org, with a warning in capitals when it is production;
- the reason: which information is missing, for which page or question;
- what is read, and where the result goes.

You answer "Allow" or "Refuse". On refusal, Claude goes on without it and marks the gap `(to check in the org)` where it matters. Claude Code's own permission prompt remains a second safety net.

**Commands available**, all read-only:

| Command | Use |
| --- | --- |
| `sf sobject describe`, `sf sobject list` | describe an object, list objects |
| `sf org list metadata`, `sf org list metadata-types` | list the components of a type |
| `sf data query --use-tooling-api` (`SELECT` only) | metadata and dependencies through the Tooling API |
| `sf project retrieve start --metadata ...` or `--manifest ...` | retrieve named components into the wiki's `.sf-cache/` |
| `sf org list` | list known aliases |

**Commands refused**:

- deploying, deleting, writing data;
- queries outside the Tooling API: they would read records, hence personal data;
- `sf org display`, which can show the access token;
- logging in to an org, running Apex;
- a full retrieve of an org, or a retrieve to any folder other than `.sf-cache/`.

**CLI safeguards:**

- **Fixed org:** every command that queries an org targets the alias from `CLAUDE.md`, never the default org. Another org is refused. Without an alias, only `sf org list` is accepted.
- **Secrets stripped:** the fields that hold a token, a password or a secret are masked in `sf`'s output, and so are session ids and auth URLs found in a message.
- **Log:** each command run is written to `log.md`, with its reason and result.
- **Local cache:** `.sf-cache/` is ignored by git.
- **Org not connected:** Claude asks you to run `sf org login web --alias <alias>` yourself.

**Helper plugins.** A plugin in the helper skills list ([general guide](guide.en.md#14-helper-skills-enlist), section 14) that queries the org, such as an archaeology plugin for a legacy project, runs its own commands: the CLI guard does not apply to it. Its consent question says so, with the org alias and a warning in capitals for production. What it produces goes through `raw/`, without record data or credentials, then through `digest`.

## 7. Pack checks

`/compendium:revise` adds:

| Type | Family | Meaning |
| --- | --- | --- |
| `sfdx-not-found` | broken | the `sfdx` line points to a folder without `sfdx-project.json` |
| `missing-component` | broken | a page names a component found neither in the project nor in `.sf-cache/` |
| `stale-facts` | broken | a facts block is missing or out of date: run `collate` |
| `retired-feature` | drift | workflow rule or Process Builder still active |
| `undocumented-component` | gaps | object, flow, trigger, Apex class, LWC, permission set or named credential without a page |
| `org-check-pending` | gaps | page still marked `(to check in the org)` |

Claude adds to its reading:
- automations with no "why" section;
- objects whose aliases lack the label or the API name;
- large automations with no decision page;
- for each retired feature, the migration to plan.

## 8. Two starting points

**Project starting from scratch**

1. `found`, with the Salesforce project (the SFDX project can wait).
2. `digest` the scoping documents: workshops, specs, user stories. They give `processes/` and `decisions/` before the first component.
3. `collate` as metadata lands in the repository: components get linked to the decisions behind them.

**Existing project**

1. `found`, pointing to the SFDX project.
2. `collate`: skeleton pages, with their facts.
3. `digest` the existing documents, and what an archaeology plugin produces when it is in the helper skills list.
4. Several `gloss` sessions, for the why.
5. `revise` to take stock.

## 9. Pack CLI reference

```
CLI=plugins/compendium/skills/compendium/scripts/compendium.mjs
```

| Command | Effect |
| --- | --- |
| `node $CLI collate --root <wiki>` | Inventory, facts refresh, JSON report (components without a page, retired, not found) |
| `node $CLI collate --root <wiki> --create <Type:Name> [--create ...]` | Create one page per component, with its facts block |
| `node $CLI sf --root <wiki> --reason "<reason>" --dry-run -- <sf arguments>` | Check a command without running it: final command, or why it is refused |
| `node $CLI sf --root <wiki> --reason "<reason>" -- <sf arguments>` | Run the checked command, log the call |

## 10. Limits

- **Types read in v1**: objects, fields, validation rules, record types, flows, triggers, Apex classes, LWC, permission sets, named credentials, workflow rules. Other types (profiles, layouts, Aura, custom metadata...) are not inventoried yet.
- **Expected format**: metadata in SFDX source format (`force-app/`), not Metadata API format.
- **Simplified order of execution**: it shows neither duplicate rules, nor approval processes, nor the order between several flows at the same point.
- **On Windows**: the arguments of an `sf` command may contain neither `"`, nor `%`, nor a line break.
- **Size**: on a large org, the wiki's index gets long. A search engine (qmd) then helps.

<!-- guide-check: 2a1c1e5f58ece628 -->
