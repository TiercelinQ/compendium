#!/usr/bin/env node
// Checks that the guides follow the plugin: reviewed since its last change, same structure in both languages, no missing command or broken link.
// Usage: node tools/guide-check.mjs            check only
//        node tools/guide-check.mjs --update   record that the guides were reread against the current files
// Exit 0: up to date, 1: something to fix, 2: wrong usage.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const LANGS = ['en', 'fr'];
const NAMES = ['guide', 'salesforce'];
const GUIDES = NAMES.flatMap((name) => LANGS.map((lang) => `docs/${name}.${lang}.md`));
const SKILLS = 'plugins/compendium/skills';
const MARK = /<!-- guide-check: (\w+) -->/;

const args = process.argv.slice(2);
if (args.some((a) => a !== '--update')) {
  console.error('Usage: node tools/guide-check.mjs [--update]');
  process.exit(2);
}

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replaceAll('\r\n', '\n');
const listFiles = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? listFiles(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));

const hash = createHash('sha256');
for (const f of listFiles(SKILLS).sort()) hash.update(`${f}\n${read(f)}\n`);
const fingerprint = hash.digest('hex').slice(0, 16);

// Same rule as GitHub: lowercase, punctuation removed, each space becomes a hyphen.
const slug = (title) => title.toLowerCase().replace(/[^\p{L}\p{M}\p{N}_\- ]/gu, '').replaceAll(' ', '-');
const proseOf = (text) => text.replace(/^```[\s\S]*?^```$/gm, '');
const headingsOf = (prose) => [...prose.matchAll(/^(#+) (.+)$/gm)];
const hasAnchor = (rel, anchor) => headingsOf(proseOf(read(rel))).some((h) => slug(h[2]) === decodeURIComponent(anchor));

const problems = [];
const shape = {};
for (const guide of GUIDES) {
  const text = read(guide);
  const prose = proseOf(text);
  const headings = headingsOf(prose);
  for (const [, target] of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^https?:/.test(target)) continue;
    const [file, anchor] = target.split('#');
    const rel = file ? path.posix.join(path.posix.dirname(guide), file) : guide;
    if (!fs.existsSync(path.join(ROOT, rel)) || (anchor && !hasAnchor(rel, anchor))) problems.push(`${guide}: broken link ${target}`);
  }
  shape[guide] = {
    headings: headings.map((h) => h[1].length).join(' '),
    'code blocks': text.match(/^```/gm)?.length ?? 0,
    'table rows': prose.match(/^\|/gm)?.length ?? 0,
  };
}
for (const name of NAMES) {
  const [a, b] = LANGS.map((lang) => shape[`docs/${name}.${lang}.md`]);
  for (const k of Object.keys(a)) if (a[k] !== b[k]) problems.push(`docs/${name}: the two languages do not have the same ${k}.`);
}
// The Salesforce commands are detailed in their own guide, but the general guide names every command.
for (const lang of LANGS) {
  const text = read(`docs/guide.${lang}.md`);
  for (const skill of fs.readdirSync(path.join(ROOT, SKILLS))) {
    if (!new RegExp(`/compendium:${skill}\\b`).test(text)) problems.push(`docs/guide.${lang}.md: /compendium:${skill} is not mentioned.`);
  }
}

if (args.length && !problems.length) {
  for (const guide of GUIDES) {
    const text = read(guide);
    const mark = `<!-- guide-check: ${fingerprint} -->`;
    fs.writeFileSync(path.join(ROOT, guide), MARK.test(text) ? text.replace(MARK, mark) : `${text.trimEnd()}\n\n${mark}\n`);
  }
} else {
  for (const guide of GUIDES) {
    if (MARK.exec(read(guide))?.[1] !== fingerprint) problems.push(`${guide}: not reread since the last change in ${SKILLS}. Update it if needed, then run with --update.`);
  }
}

for (const p of problems) console.error(p);
if (!problems.length) console.log(`Guides up to date (${fingerprint}).`);
process.exitCode = problems.length ? 1 : 0;
