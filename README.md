# compendium

[![License: MIT](https://img.shields.io/github/license/TiercelinQ/compendium)](LICENSE)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757)](https://code.claude.com/docs/en/plugins/create)
![Plugin version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FTiercelinQ%2Fcompendium%2Fmain%2Fplugins%2Fcompendium%2F.claude-plugin%2Fplugin.json&query=%24.version&label=version&color=blue)
![Node.js 20+](https://img.shields.io/badge/node-%3E%3D20-339933)

**Claude reads your sources and keeps a linked Markdown wiki of them for you, which you ask instead of your documents.**

Built for IT work: developers, admins, functional and technical consultants, architects, from junior to senior.

A Claude Code plugin, also usable as a standalone skill, built on Andrej Karpathy's "LLM Wiki" idea ([original text](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f)). Full guide: [English](docs/guide.en.md) | [Français](docs/guide.fr.md). Salesforce pack: [English](docs/salesforce.en.md) | [Français](docs/salesforce.fr.md)

## In short

**The problem**

- RAG-style tools keep nothing from one question to the next: they rediscover the documents every time.
- A wiki kept by hand ends up abandoned: its upkeep (links, summaries, contradictions) costs more than it gives back.

**The answer**

- You pick the sources and ask the questions. The wiki tells you what to drop in `raw/` for its subject.
- Claude compiles each source into linked pages and keeps the whole consistent, with the help of your installed skills when you agree.
- The cycle: `found` creates the wiki, `digest` reads a source, `consult` answers, `revise` checks and repairs, `strike` deletes, `enlist` picks the helper skills.

**The result**

- A plain folder of Markdown files, readable anywhere (Obsidian recommended) and versioned with git.
- It grows with use: every source read and every good answer filed adds to it.

## What makes it work

- **Each wiki carries its own schema.** A `CLAUDE.md` at the wiki's root states its purpose, language, page kinds, sources, helper skills and local rules. It grows as you use it: a lasting preference you state becomes a line in that file, once you agree.
- **Page kinds fit the subject.** A functional wiki files pages under `processes/`, `requirements/`, `rules/`, `actors/`, `acceptance/`; an architecture wiki under `systems/`, `integrations/`, `quality/`, `risks/`, `decisions/`. Every wiki also has a `glossary/` of business and technical terms. One folder per kind, and you can add your own.
- **Citing is linking.** Every source read gets a summary page. Every claim in the wiki links the summary page it comes from, so each page's source count is computed, not declared.
- **The index is generated.** Each page has a one-line `summary`; the CLI builds `index.md` from them, so the index cannot drift out of sync.
- **Disagreements get a ledger.** When sources contradict each other, nothing is overwritten: `disputes.md` keeps both positions, dated, with an open or settled status.
- **Reading is a conversation.** By default Claude tells you the key points of a source and what it plans to keep before writing. A `batch` mode reads several sources in a row.
- **Mechanics go to a script.** A dependency-free Node CLI builds the index and checks the structure; Claude keeps what needs judgment.
- **Sources fit the subject too.** `found` writes in the schema what to drop in `raw/` for that kind of wiki: dated workshop notes for a functional wiki, release notes named by version for a tech watch. On request, Claude adds a file itself: pasted text, a web page, a long text split into sections.
- **Installed skills lend a hand, with your consent.** `found` and `enlist` list the Claude Code skills and plugins that serve the wiki: reading Word files, web research, slides, or your own tool to fill it. Each use is asked first and logged; refused, compendium works as usual. What a helper produces enters through `raw/`, then `digest`.
- **Nothing is irreversible.** Claude never changes or deletes a file in `raw/`, `strike` deletes for real but `git restore` undoes it, and Claude never commits.

## Salesforce pack

For Salesforce projects, from scratch or existing. The wiki keeps the why; the SFDX project and the org keep the what.

- **`collate`** reads the SFDX project in place, read-only: generated facts blocks per object (fields, record types, what fires on save in order), pages for undocumented components, checks for stale facts and retired automation tools.
- **`gloss`** interviews you on what the metadata cannot say; your answers become a dated source.
- **The org is a last resort**: read-only `sf` commands only, through a guard that fixes the target org and strips secrets, each one run only after your consent.

Guide: [English](docs/salesforce.en.md) | [Français](docs/salesforce.fr.md)

## Limits

- **Scale**: the index is enough up to about a hundred sources; beyond that, add a search engine such as [qmd](https://github.com/tobi/qmd).
- **Cost**: each `digest` spends tokens in proportion to the source's size and the pages it touches.
- **Status**: early version. `revise` has been tested end to end in Claude Code; `found`, `digest`, `consult`, `strike` and `enlist` are in their first real use. Helper skills have been tested in non-interactive sessions only.

## Install

Requirements: Claude Code, Node.js 20 or later. Obsidian is optional, to browse the wiki.

Pick **one** of the two forms: both declare the `compendium` skill.

**Plugin**

```
/plugin marketplace add TiercelinQ/compendium
/plugin install compendium@compendium
```

A local clone works too: `/plugin marketplace add <path>/compendium`. Update in a terminal: `claude plugin marketplace update compendium`, then `claude plugin update compendium@compendium`. A change reaches installed copies only when `version` changes in `plugin.json`.

**Standalone skill**

Copy `plugins/compendium/skills/compendium/` to `~/.claude/skills/compendium/`.

## First wiki

1. `/compendium:found`: pick a folder, a language (`fr` or `en`) and a kind of wiki (`functional`, `project`, `architecture`, `operations`, `stack`, `research`, the Salesforce pack, or `custom`), then say in a sentence what the wiki is for and pick the installed skills it may use.
2. Run `git init` and make a first commit in the wiki folder. Optional for reading and asking, required for deleting.
3. Put a source in `raw/` (what to drop: the Sources section of the wiki's `CLAUDE.md`), then `/compendium:digest`. Claude presents what it understood, you confirm, it writes.
4. `/compendium:consult <question>`: an answer built on the wiki's pages, with links to them.

Plain language works too: "read the PDF I just added", "keep this text as a source", "what does my wiki say about X?", "check the wiki", "fill the wiki with my archaeology plugin".

## Operations

| Plugin | Standalone skill | What it does |
| --- | --- | --- |
| `/compendium:found` | `/compendium found` | Create a wiki: schema, folders, index, log, overview, dispute ledger |
| `/compendium:digest [file]` | `/compendium digest [file]` | Read the sources of `raw/` that have no summary page yet, one at a time |
| `/compendium:consult <question>` | `/compendium consult <question>` | Answer from the wiki with links; offer to file a good answer in `notes/`; take corrections |
| `/compendium:revise` | `/compendium revise` | Check for broken structure, drift and gaps, suggest questions to research, repair what you pick |
| `/compendium:strike <target>` | `/compendium strike <target>` | Delete a page, a source's summary, or everything; undo with `git restore` |
| `/compendium:open [<wiki>]` | `/compendium open [<wiki>]` | List the wikis opened before, or switch to one |
| `/compendium:enlist` | `/compendium enlist` | Pick the installed skills and plugins the wiki may use, with your consent at each use |
| `/compendium:collate` | `/compendium collate` | Salesforce pack: inventory the SFDX project, refresh facts, create pages |
| `/compendium:gloss [subject]` | `/compendium gloss [subject]` | Salesforce pack: answer Claude's questions on what the metadata cannot say |

The wiki in use is the one containing the current folder, found the way git finds its repository; otherwise the last one opened.

## A wiki on disk

```
my-wiki/
├── CLAUDE.md          the wiki's schema
├── raw/               your sources, never changed by Claude (images in raw/assets/)
└── wiki/
    ├── index.md       generated by the CLI
    ├── log.md         append-only journal
    ├── overview.md    current thesis, main threads, open questions
    ├── disputes.md    ledger of disagreements
    ├── summaries/     one page per source read
    ├── notes/         filed answers
    ├── glossary/      business and technical terms
    └── <kinds>/       from the preset, plus any you add
```

## Repository

```
compendium/
├── .claude-plugin/marketplace.json
├── README.md  LICENSE  docs/   (guide and salesforce, in en and fr)
├── tools/guide-check.mjs       checks on each pull request that the guides follow the plugin
└── plugins/compendium/
    ├── .claude-plugin/plugin.json
    └── skills/
        ├── compendium/                  the core, also the standalone skill
        │   ├── SKILL.md  RULES.md
        │   ├── workflows/               found, digest, consult, revise, strike, enlist
        │   ├── templates/fr|en/
        │   ├── packs/salesforce/        PACK.md, pack.json, pack.mjs, workflows, templates
        │   └── scripts/compendium.mjs   dependency-free Node CLI
        └── found/ digest/ consult/ revise/ strike/ open/ enlist/ collate/ gloss/   plugin shortcuts
```

## License

MIT, see [LICENSE](LICENSE).
