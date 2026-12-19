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

## Reading sources

Mode: guided

- `guided`: Claude presents a source's key points and what it intends to keep, then waits for my go-ahead before writing.
- `batch`: Claude reads the sources one after another without stopping, then gives a recap.

## Local rules

(Added over time, one per line.)

## Limits

- `raw/`: read-only for Claude.
- Claude never runs `git commit`.
