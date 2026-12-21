#!/usr/bin/env node
// compendium CLI. Node 20+, no dependency.
//
//   where [--from <dir>]                          locate the wiki: walk up from <dir> (default cwd), else the last opened one
//   open [<path-or-folder-name>]                  list recent wikis, or make one the current wiki
//   found --path <dir> --lang fr|en (--preset research|project|functional|architecture|operations|stack|custom | --pack <pack> [--set key=value ...]) [--kinds a,b] [--name <title>]
//   index --root <dir>                            rebuild wiki/index.md from the pages' frontmatter
//   check --root <dir> [--json | --unread]        structural check; --unread lists raw files with no summary page
//   impact --root <dir> --target <page>|source:<raw path>|all   what a strike would delete and touch
//   unlink --root <dir> --name <page> [--name ...]  turn links to these pages into plain text
//   <pack command> --root <dir> ...               commands of the wiki's pack (see packs/<pack>/pack.mjs)
//
// Recent wikis: $COMPENDIUM_HOME/recent.json, default ~/.claude/compendium/recent.json.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MARKER = /^<!-- compendium lang=(fr|en)(?: pack=([a-z0-9-]+))? -->/;
const FIXED_KINDS = ["summaries", "notes"];
const ROOT_PAGES = new Set(["index.md", "log.md", "overview.md", "disputes.md"]);
const NO_FRONTMATTER = new Set(["index.md", "log.md"]);
const RECENT_MAX = 20;

const PRESETS = {
  research: { concepts: ["idées, méthodes, théories", "ideas, methods, theories"],
              people: ["personnes", "people"],
              organizations: ["organisations, équipes, institutions", "organizations, teams, institutions"],
              findings: ["résultats et affirmations, avec leurs preuves", "results and claims, with their evidence"] },
  project: { decisions: ["décisions prises, avec leurs raisons", "decisions made, with their reasons"],
             people: ["personnes et rôles", "people and roles"],
             components: ["parties du projet : modules, services, documents", "parts of the project: modules, services, documents"],
             meetings: ["réunions et échanges", "meetings and discussions"] },
  functional: { processes: ["processus métier : étapes, acteurs, systèmes", "business processes: steps, actors, systems"],
                requirements: ["besoins et user stories, avec leur statut", "needs and user stories, with their status"],
                rules: ["règles métier et de gestion", "business and management rules"],
                actors: ["acteurs, rôles, profils d'utilisateurs", "actors, roles, user profiles"],
                acceptance: ["cas de recette et critères d'acceptation", "acceptance tests and criteria"] },
  architecture: { systems: ["systèmes et applications : rôle, technologies, responsables", "systems and applications: role, technologies, owners"],
                  integrations: ["échanges entre systèmes : sens, protocole, fréquence", "exchanges between systems: direction, protocol, frequency"],
                  quality: ["exigences non fonctionnelles : performance, sécurité, disponibilité", "non-functional requirements: performance, security, availability"],
                  risks: ["risques techniques et dette, avec leur traitement", "technical risks and debt, with their handling"],
                  decisions: ["décisions d'architecture (ADR) : contexte, options, choix, conséquences", "architecture decisions (ADR): context, options, choice, consequences"] },
  operations: { services: ["composants déployés et leurs dépendances", "deployed components and their dependencies"],
                environments: ["environnements : rôle, configuration, accès, sans secrets", "environments: role, configuration, access, no secrets"],
                incidents: ["incidents et post-mortems : chronologie, cause, correctif", "incidents and post-mortems: timeline, cause, fix"],
                runbooks: ["procédures d'exploitation pas à pas", "step-by-step operating procedures"],
                alerts: ["alertes : signification, seuil, première action", "alerts: meaning, threshold, first action"] },
  stack: { technologies: ["langages, frameworks, bibliothèques : usage et version", "languages, frameworks, libraries: use and version"],
           changes: ["ruptures, dépréciations et nouveautés, par version", "breaking changes, deprecations and new features, by version"],
           migrations: ["montées de version : étapes, pièges, état", "version upgrades: steps, pitfalls, status"],
           patterns: ["façons de faire recommandées ou à éviter", "recommended practices and ones to avoid"] },
  custom: {},
};
// Kinds every new wiki gets, whatever its preset or pack.
const COMMON_KINDS = { glossary: ["termes métier et techniques, une page par terme", "business and technical terms, one page per term"] };

const LABELS = {
  fr: { title: "Index", generated: "Généré par compendium à partir du champ `summary` de chaque page : ne pas modifier à la main.",
        pages: "pages", read: "sources lues", sources: (n) => `${n} source${n > 1 ? "s" : ""}`, none: "(pas de résumé)",
        summaries: "une page par source lue dans `raw/`", notes: "réponses classées depuis `consult`", todo: "(à décrire)",
        unsourced: "(hors sources)" },
  en: { title: "Index", generated: "Generated by compendium from each page's `summary` field: do not edit by hand.",
        pages: "pages", read: "sources read", sources: (n) => `${n} source${n > 1 ? "s" : ""}`, none: "(no summary)",
        summaries: "one page per source read from `raw/`", notes: "answers filed from `consult`", todo: "(to describe)",
        unsourced: "(not from a source)" },
};

const out = (value) => process.stdout.write(JSON.stringify(value, null, 2) + "\n");
const today = () => new Date().toISOString().slice(0, 10);
const isDir = (p) => fs.existsSync(p) && fs.statSync(p).isDirectory();
const isFile = (p) => fs.existsSync(p) && fs.statSync(p).isFile();
const posix = (p) => p.split(path.sep).join("/");

function stop(message, extra = {}) {
  out({ status: "error", message, ...extra });
  process.exit(1);
}

function readText(file) {
  return fs.readFileSync(file, "utf8").replace(/^﻿/, "").replace(/\r\n/g, "\n");
}

// ---------- locating a wiki ----------

function marker(root) {
  const schema = path.join(root, "CLAUDE.md");
  if (!isFile(schema) || !isDir(path.join(root, "raw")) || !isDir(path.join(root, "wiki"))) return null;
  return MARKER.exec(readText(schema));
}

const wikiLang = (root) => marker(root)?.[1] ?? null;
const wikiPack = (root) => marker(root)?.[2] ?? null;
const packDir = (pack) => path.join(SKILL_DIR, "packs", pack);

function loadPackDef(pack) {
  if (!pack) return null;
  const file = path.join(packDir(pack), "pack.json");
  if (!isFile(file)) stop(`Unknown pack: ${pack}`);
  return JSON.parse(readText(file));
}

async function loadPackModule(pack) {
  if (!pack) return {};
  const file = path.join(packDir(pack), "pack.mjs");
  return isFile(file) ? import(pathToFileURL(file).href) : {};
}

function recentFile() {
  const home = process.env.COMPENDIUM_HOME || path.join(os.homedir(), ".claude", "compendium");
  return path.join(home, "recent.json");
}

function loadRecent() {
  const file = recentFile();
  return isFile(file) ? JSON.parse(readText(file)).wikis ?? [] : [];
}

function remember(root) {
  const list = [root, ...loadRecent().filter((p) => path.resolve(p) !== root)].slice(0, RECENT_MAX);
  fs.mkdirSync(path.dirname(recentFile()), { recursive: true });
  fs.writeFileSync(recentFile(), JSON.stringify({ wikis: list }, null, 2) + "\n", "utf8");
}

function kindsOf(root) {
  return fs.readdirSync(path.join(root, "wiki"), { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith(".")).map((e) => e.name).sort();
}

function describe(root, via) {
  return { status: "ok", via, root, wiki_dir: path.join(root, "wiki"), raw_dir: path.join(root, "raw"),
           lang: wikiLang(root), pack: wikiPack(root), kinds: kindsOf(root), skill_dir: SKILL_DIR };
}

function where(argv) {
  const { values: opt } = parseArgs({ args: argv, options: { from: { type: "string" } } });
  let dir = path.resolve(opt.from ?? process.cwd());
  for (;;) {
    if (wikiLang(dir)) return out(describe(dir, "folder"));
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  const last = loadRecent().find((p) => wikiLang(p));
  if (last) return out(describe(path.resolve(last), "recent"));
  out({ status: "none", message: "No wiki here and none opened before. Create one with found.", skill_dir: SKILL_DIR });
}

function open(argv) {
  const target = argv[0];
  const recent = loadRecent();
  if (!target) return out({ status: "ok", wikis: recent.map((p) => ({ path: p, ok: Boolean(wikiLang(p)) })) });
  const byName = recent.filter((p) => path.basename(p).toLowerCase() === target.toLowerCase());
  const root = path.resolve(byName.length === 1 ? byName[0] : target);
  if (!wikiLang(root)) stop(`Not a compendium wiki: ${root}`, { wikis: recent });
  remember(root);
  out(describe(root, "opened"));
}

// ---------- found ----------

function found(argv) {
  const { values: opt } = parseArgs({
    args: argv,
    options: { path: { type: "string" }, lang: { type: "string" }, preset: { type: "string" }, pack: { type: "string" },
               set: { type: "string", multiple: true }, kinds: { type: "string" }, name: { type: "string" } },
  });
  if (!opt.path || !["fr", "en"].includes(opt.lang) || (opt.pack ? opt.preset : !(opt.preset in PRESETS))) {
    stop(`Required: --path <dir> --lang fr|en and either --preset ${Object.keys(PRESETS).join("|")} or --pack <pack>`);
  }
  const root = path.resolve(opt.path.replace(/^~(?=$|[\\/])/, os.homedir()));
  const labels = LABELS[opt.lang];
  const langIndex = opt.lang === "fr" ? 0 : 1;
  const pack = loadPackDef(opt.pack);
  const settings = {};
  for (const pair of opt.set ?? []) {
    const [key, ...value] = pair.split("=");
    if (!pack?.settings?.[key]) stop(`Unknown setting for this pack: ${key}`);
    settings[key] = value.join("=").trim();
  }

  const kinds = Object.fromEntries(Object.entries(pack ? pack.kinds : PRESETS[opt.preset]).map(([k, d]) => [k, d[langIndex]]));
  const packFixed = Object.fromEntries(Object.entries(pack?.fixedKinds ?? {}).map(([k, d]) => [k, d[langIndex]]));
  for (const k of (opt.kinds ?? "").split(",").map((s) => s.trim()).filter(Boolean)) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(k)) stop(`Kind must be lowercase ASCII with hyphens: ${k}`);
    kinds[k] ??= labels.todo;
  }
  for (const k of [...FIXED_KINDS, ...Object.keys(packFixed)]) delete kinds[k];
  if (opt.preset === "custom" && !Object.keys(kinds).length) stop("Preset custom needs --kinds a,b,c");
  for (const [k, d] of Object.entries(COMMON_KINDS)) kinds[k] ??= d[langIndex];

  const taken = ["CLAUDE.md", "wiki", "raw"].filter((p) => fs.existsSync(path.join(root, p)));
  if (taken.length) {
    out({ status: "exists", path: root, taken, message: "This folder already holds wiki files: nothing was written. Pick another folder, or open it if it is a compendium wiki." });
    process.exit(1);
  }

  const name = opt.name ?? path.basename(root);
  const rows = [
    `| \`summaries/\` | ${labels.summaries} |`,
    ...Object.entries(kinds).sort().map(([k, d]) => `| \`${k}/\` | ${d} |`),
    ...Object.entries(packFixed).map(([k, d]) => `| \`${k}/\` | ${d} |`),
    `| \`notes/\` | ${labels.notes} |`,
  ].join("\n");
  const sources = readText(pack
    ? path.join(packDir(opt.pack), "templates", opt.lang, "sources.md")
    : path.join(SKILL_DIR, "templates", opt.lang, "sources", `${opt.preset}.md`)).trimEnd();
  const fill = (text) => Object.entries(pack?.settings ?? {}).reduce(
    (acc, [key, def]) => acc.replaceAll(`{{${key}}}`, settings[key] || def.none[langIndex]),
    text.replaceAll("{{date}}", today()).replaceAll("{{name}}", name).replaceAll("{{kinds}}", rows).replaceAll("{{sources}}", sources));

  for (const dir of ["raw/assets", ...[...FIXED_KINDS, ...Object.keys(packFixed), ...Object.keys(kinds)].map((k) => `wiki/${k}`)]) {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
  }
  const files = { "CLAUDE.md": "CLAUDE.md", "overview.md": "wiki/overview.md", "disputes.md": "wiki/disputes.md", "log.md": "wiki/log.md" };
  for (const [template, dest] of Object.entries(files)) {
    let text = fill(readText(path.join(SKILL_DIR, "templates", opt.lang, template)));
    if (pack && template === "CLAUDE.md") {
      text = text.replace(MARKER, `<!-- compendium lang=${opt.lang} pack=${opt.pack} -->`)
        + "\n" + fill(readText(path.join(packDir(opt.pack), "templates", opt.lang, "CLAUDE.md")));
    }
    fs.writeFileSync(path.join(root, dest), text, "utf8");
  }
  const ignore = readText(path.join(SKILL_DIR, "templates", "gitignore")) + (pack?.gitignore ? `\n${pack.gitignore.join("\n")}\n` : "");
  fs.writeFileSync(path.join(root, ".gitignore"), ignore, "utf8");
  writeIndex(loadWiki(root));
  remember(root);
  out({ ...describe(root, "found"), name });
}

// ---------- frontmatter ----------

function unquote(value) {
  const v = value.trim();
  return v.length >= 2 && (v[0] === '"' || v[0] === "'") && v.at(-1) === v[0] ? v.slice(1, -1) : v;
}

function flowList(inner) {
  const items = [];
  let current = "";
  let quote = null;
  for (const ch of inner) {
    if (quote) { if (ch === quote) quote = null; current += ch; }
    else if (ch === '"' || ch === "'") { quote = ch; current += ch; }
    else if (ch === ",") { items.push(current); current = ""; }
    else current += ch;
  }
  items.push(current);
  return items.map(unquote).filter(Boolean);
}

// Supported YAML: `key: scalar`, `key: [a, b]`, and `key:` followed by `  - item` lines
// (the form Obsidian's property editor writes). Anything else is reported, not guessed.
function parseFrontmatter(block) {
  const data = {};
  const lines = block.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const m = /^([A-Za-z_][\w-]*):(?:\s+(.*))?$/.exec(line);
    if (!m) return { error: `line ${i + 2} "${line.trim()}" is outside the supported YAML` };
    const value = (m[2] ?? "").trim();
    if (!value) {
      const items = [];
      while (i + 1 < lines.length && /^\s*-\s+/.test(lines[i + 1])) items.push(unquote(lines[++i].replace(/^\s*-\s+/, "")));
      data[m[1]] = items.length ? items : null;
    } else if (value.startsWith("[")) {
      if (!value.endsWith("]")) return { error: `line ${i + 2}: list "${m[1]}" is not closed` };
      data[m[1]] = flowList(value.slice(1, -1));
    } else {
      data[m[1]] = unquote(value);
    }
  }
  return { data };
}

function splitPage(text) {
  const m = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text);
  return m ? { ...parseFrontmatter(m[1]), body: text.slice(m[0].length) } : { absent: true, body: text };
}

// ---------- links ----------

// `\|` separates the label too: Markdown tables need the pipe escaped, as in [[page\|label]].
const WIKILINK = /\[\[([^\]|]+?)\\?(?:\|[^\]]*)?\]\]/g;
const withoutCode = (text) => text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");

// [[target#anchor|label]] -> { id, block } ; links to non-Markdown files (images, PDFs) are skipped.
function links(text) {
  const result = [];
  for (const [, inner] of withoutCode(text).matchAll(WIKILINK)) {
    const [target, anchor = ""] = inner.split("#");
    const name = target.trim();
    if (!name) continue;
    const ext = path.posix.extname(name);
    if (ext && ext !== ".md") continue;
    result.push({ id: path.posix.basename(name, ".md"), block: anchor.startsWith("^") ? anchor.slice(1).trim() : null });
  }
  return result;
}

// ---------- wiki model ----------

function walk(dir, base = dir) {
  if (!isDir(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith(".")) return [];
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return walk(full, base);
    return e.isFile() ? [posix(path.relative(base, full))] : [];
  });
}

function loadWiki(root) {
  const wikiDir = path.join(root, "wiki");
  const pages = walk(wikiDir).filter((rel) => rel.endsWith(".md")).sort().map((rel) => {
    const text = readText(path.join(wikiDir, rel));
    const parts = rel.split("/");
    return { rel, id: path.posix.basename(rel, ".md"), kind: parts.length > 1 ? parts[0] : null,
             text, page: NO_FRONTMATTER.has(rel) ? { data: {}, body: text } : splitPage(text) };
  });
  const byId = new Map();
  for (const p of pages) if (!byId.has(p.id)) byId.set(p.id, p);
  const pack = wikiPack(root);
  const packDef = loadPackDef(pack);
  return { root, wikiDir, lang: wikiLang(root) ?? "en", pack, packDef, pages, byId,
           sourceKinds: ["summaries", ...(packDef?.sourceKinds ?? [])],
           fixedKinds: [...FIXED_KINDS, ...Object.keys(packDef?.fixedKinds ?? {})] };
}

function sourceCount(w, p) {
  return new Set(links(p.page.body).map((l) => w.byId.get(l.id)).filter((t) => w.sourceKinds.includes(t?.kind) && t !== p)).size;
}

// ---------- index ----------

function renderIndex(w) {
  const labels = LABELS[w.lang];
  const content = w.pages.filter((p) => p.kind);
  const rank = (k) => (w.sourceKinds.includes(k) ? 0 : k === "notes" ? 2 : 1);
  const kinds = kindsOf(w.root).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const lines = [
    `# ${labels.title}`, "",
    `> ${labels.generated}`, "",
    `${content.length} ${labels.pages} · ${content.filter((p) => p.kind === "summaries").length} ${labels.read}`, "",
    "- [[overview]]", "- [[disputes]]",
  ];
  for (const kind of kinds) {
    lines.push("", `## ${kind}`);
    const entries = content.filter((c) => c.kind === kind).sort((a, b) => a.id.localeCompare(b.id));
    if (entries.length) lines.push("");
    for (const p of entries) {
      const meta = [w.sourceKinds.includes(kind) ? null : labels.sources(sourceCount(w, p)), p.page.data?.updated].filter(Boolean);
      lines.push(`- [[${p.id}]] : ${p.page.data?.summary || labels.none}${meta.length ? " · " + meta.join(" · ") : ""}`);
    }
  }
  return lines.join("\n") + "\n";
}

function writeIndex(w) {
  const file = path.join(w.wikiDir, "index.md");
  const next = renderIndex(w);
  const changed = !isFile(file) || readText(file) !== next;
  if (changed) fs.writeFileSync(file, next, "utf8");
  return changed;
}

function index(argv) {
  const w = loadWiki(rootArg(argv).root);
  out({ status: "ok", changed: writeIndex(w), pages: w.pages.filter((p) => p.kind).length });
}

// ---------- check ----------

function unread(w) {
  const origins = new Set(w.pages.filter((p) => p.kind === "summaries").map((p) => p.page.data?.origin)
    .filter(Boolean).map((o) => path.posix.normalize(o)));
  return walk(path.join(w.root, "raw")).filter((rel) => !rel.startsWith("assets/")).map((rel) => `raw/${rel}`).filter((rel) => !origins.has(rel)).sort();
}

function disputes(w) {
  const page = w.byId.get("disputes");
  if (!page || page.kind) return [];
  return withoutCode(page.page.body).split(/^## /m).slice(1).map((section) => ({
    title: section.split("\n")[0].trim(),
    open: /^- status\s*:\s*open\b/m.test(section),
  }));
}

const finding = (family, type, file, detail) => ({ family, type, file, detail });

function check(w, packFindings = []) {
  const findings = [...packFindings];
  const blocks = new Map(w.pages.map((p) => [p.id, new Set([...withoutCode(p.text).matchAll(/\^([\w-]+)\s*$/gm)].map((m) => m[1]))]));

  const seen = new Map();
  for (const p of w.pages) {
    if (seen.has(p.id)) findings.push(finding("broken", "name-clash", p.rel, `same name as ${seen.get(p.id)}: [[${p.id}]] is ambiguous`));
    else seen.set(p.id, p.rel);

    if (!p.kind && !ROOT_PAGES.has(p.rel)) findings.push(finding("broken", "misplaced-page", p.rel, "pages go in a kind folder of wiki/"));
    if (p.kind && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id)) {
      findings.push(finding("broken", "bad-name", p.rel, "file names are lowercase ASCII words joined by hyphens"));
    }
    if (!NO_FRONTMATTER.has(p.rel)) {
      if (p.page.absent) findings.push(finding("broken", "no-frontmatter", p.rel, "no frontmatter"));
      else if (p.page.error) findings.push(finding("broken", "bad-frontmatter", p.rel, p.page.error));
      else {
        const required = ["summary", "updated", ...(p.kind === "summaries" ? ["origin"] : [])];
        const missing = required.filter((k) => !p.page.data[k]);
        if (missing.length) findings.push(finding("broken", "missing-field", p.rel, `missing: ${missing.join(", ")}`));
        const origin = p.page.data.origin;
        if (p.kind === "summaries" && origin && !isFile(path.join(w.root, origin))) {
          findings.push(finding("broken", "origin-not-found", p.rel, `origin "${origin}" does not exist`));
        }
      }
    }
    if (p.rel === "index.md") continue;
    for (const l of links(p.text)) {
      if (!w.byId.has(l.id)) findings.push(finding("broken", "dead-link", p.rel, `[[${l.id}]] leads nowhere`));
      else if (l.block && !blocks.get(l.id).has(l.block)) findings.push(finding("broken", "dead-link", p.rel, `[[${l.id}#^${l.block}]]: no block ^${l.block}`));
    }
  }

  const indexFile = path.join(w.wikiDir, "index.md");
  if (!isFile(indexFile) || readText(indexFile) !== renderIndex(w)) {
    findings.push(finding("broken", "stale-index", "index.md", "out of date: run the index command"));
  }

  const cited = new Set();
  for (const p of w.pages) {
    if (NO_FRONTMATTER.has(p.rel)) continue;
    for (const l of links(p.text)) if (l.id !== p.id) cited.add(l.id);
  }
  for (const p of w.pages) if (p.kind && !cited.has(p.id)) findings.push(finding("gap", "uncited-page", p.rel, "no page links here"));
  for (const p of w.pages) {
    const declared = withoutCode(p.page.body).includes(LABELS[w.lang].unsourced)
      || (w.packDef?.sourceFields ?? []).some((field) => p.page.data?.[field]?.length);
    if (p.kind && !w.fixedKinds.includes(p.kind) && sourceCount(w, p) === 0 && !declared) {
      findings.push(finding("gap", "unsourced-page", p.rel, `cites no summary page and is not marked ${LABELS[w.lang].unsourced}`));
    }
  }
  for (const rel of unread(w)) findings.push(finding("gap", "unread-source", rel, "no summary page has this origin"));
  for (const d of disputes(w)) if (d.open) findings.push(finding("drift", "open-dispute", "disputes.md", d.title));

  const order = ["broken", "drift", "gap"];
  return findings.sort((a, b) => order.indexOf(a.family) - order.indexOf(b.family) || a.file.localeCompare(b.file) || a.type.localeCompare(b.type));
}

function rootArg(argv, extra = {}) {
  const { values: opt } = parseArgs({ args: argv, options: { root: { type: "string" }, ...extra } });
  if (!opt.root) stop("Required: --root <wiki folder>");
  const root = path.resolve(opt.root);
  if (!wikiLang(root)) stop(`Not a compendium wiki: ${root}`);
  return { ...opt, root };
}

async function checkCommand(argv) {
  const opt = rootArg(argv, { json: { type: "boolean", default: false }, unread: { type: "boolean", default: false } });
  const w = loadWiki(opt.root);
  if (opt.unread) return out(unread(w));
  const mod = await loadPackModule(w.pack);
  const findings = check(w, mod.check ? mod.check(w, ctx) : []);
  if (opt.json) out(findings);
  else {
    const titles = { broken: "Broken - must fix", drift: "Drift - to settle", gap: "Gaps - to fill" };
    const lines = [`compendium check: ${opt.root}`, `${w.pages.filter((p) => p.kind).length} pages`, ""];
    for (const [family, title] of Object.entries(titles)) {
      const group = findings.filter((f) => f.family === family);
      if (group.length) lines.push(`${title} (${group.length})`, ...group.map((f) => `  ${f.type}  ${f.file}: ${f.detail}`), "");
    }
    lines.push(findings.length ? `${findings.length} findings` : "Nothing to report.");
    process.stdout.write(lines.join("\n") + "\n");
  }
  if (findings.some((f) => f.family === "broken")) process.exitCode = 1;
}

// ---------- impact and unlink (strike helpers) ----------

function citers(w, ids) {
  return w.pages.filter((p) => !NO_FRONTMATTER.has(p.rel) && !ids.has(p.id) && links(p.text).some((l) => ids.has(l.id))).map((p) => p.rel);
}

function impact(argv) {
  const opt = rootArg(argv, { target: { type: "string" } });
  if (!opt.target) stop("Required: --target <page>|source:<raw path>|all");
  const w = loadWiki(opt.root);
  const kindPages = w.pages.filter((p) => p.kind);
  let targets;
  if (opt.target === "all") targets = kindPages;
  else if (opt.target.startsWith("source:")) {
    const origin = path.posix.normalize(opt.target.slice("source:".length).replaceAll("\\", "/"));
    targets = kindPages.filter((p) => p.kind === "summaries" && p.page.data?.origin && path.posix.normalize(p.page.data.origin) === origin);
  } else targets = kindPages.filter((p) => p.id === opt.target);
  if (!targets.length) stop(`Nothing matches target ${opt.target}`);

  const ids = new Set(targets.map((p) => p.id));
  const summaries = targets.filter((p) => p.kind === "summaries");
  const unsourced = summaries.length && opt.target !== "all"
    ? kindPages.filter((p) => !ids.has(p.id) && !w.fixedKinds.includes(p.kind) && sourceCount(w, p) > 0 &&
        links(p.page.body).every((l) => !w.sourceKinds.includes(w.byId.get(l.id)?.kind) || ids.has(l.id))).map((p) => p.rel)
    : [];
  out({ status: "ok", delete: targets.map((p) => `wiki/${p.rel}`), citing: opt.target === "all" ? [] : citers(w, ids).map((r) => `wiki/${r}`),
        left_without_source: unsourced.map((r) => `wiki/${r}`),
        raw_kept: summaries.map((p) => p.page.data?.origin).filter(Boolean) });
}

// Rewrites [[name]], [[name|text]], [[name#x]] and [[name#x|text]] outside code: the label, else the name, stays as text.
function unlinkText(text, ids) {
  return text.split(/(```[\s\S]*?```|`[^`\n]*`)/).map((part, i) => i % 2 ? part : part.replace(/(!?)\[\[([^\]|]+?)\\?(?:\|([^\]]*))?\]\]/g, (all, bang, target, label) => {
    const id = path.posix.basename(target.split("#")[0].trim(), ".md");
    return !bang && ids.has(id) ? (label ?? target.split("#")[0].trim()) : all;
  })).join("");
}

function unlink(argv) {
  const { values: opt } = parseArgs({ args: argv, options: { root: { type: "string" }, name: { type: "string", multiple: true } } });
  if (!opt.root || !opt.name?.length) stop("Required: --root <wiki folder> --name <page> [--name ...]");
  const root = path.resolve(opt.root);
  if (!wikiLang(root)) stop(`Not a compendium wiki: ${root}`);
  const w = loadWiki(root);
  const ids = new Set(opt.name);
  const changed = [];
  for (const p of w.pages) {
    if (p.rel === "index.md" || ids.has(p.id)) continue;
    const file = path.join(w.wikiDir, p.rel);
    const raw = fs.readFileSync(file, "utf8");
    const next = unlinkText(raw, ids);
    if (next !== raw) { fs.writeFileSync(file, next, "utf8"); changed.push(`wiki/${p.rel}`); }
  }
  out({ status: "ok", changed });
}

// ---------- main ----------

// Helpers handed to pack modules, so a pack never imports this file.
const ctx = { out, stop, today, isDir, isFile, posix, readText, splitPage, links, withoutCode, walk, loadWiki,
              writeIndex, finding, sourceCount, LABELS, SKILL_DIR, packDir };

const [command, ...rest] = process.argv.slice(2);
const commands = { where, open, found, index, check: checkCommand, impact, unlink };
try {
  if (commands[command]) await commands[command](rest);
  else {
    const rootAt = rest.indexOf("--root");
    const root = rootAt >= 0 ? path.resolve(rest[rootAt + 1] ?? "") : null;
    const mod = root && wikiLang(root) ? await loadPackModule(wikiPack(root)) : {};
    if (!mod.commands?.[command]) stop(`Unknown command: ${command ?? "(none)"}`, { commands: Object.keys(commands) });
    await mod.commands[command](rest, ctx);
  }
} catch (err) {
  stop(err.message);
}
