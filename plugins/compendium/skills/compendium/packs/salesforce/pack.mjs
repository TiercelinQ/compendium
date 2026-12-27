// Salesforce pack for compendium: SFDX inventory, facts blocks, guarded sf CLI, pack checks.
// Loaded by compendium.mjs, which hands in `ctx` (shared helpers). No dependency.
//
//   collate --root <wiki> [--create Type:Name ...]        inventory the SFDX project, refresh facts blocks, create pages
//   sf --root <wiki> --reason "<why>" [--dry-run] -- <sf args>   run one read-only sf command against the wiki's org

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

const FACTS_OPEN = (key) => `<!-- compendium:facts ${key} -->`;
const FACTS_CLOSE = "<!-- /compendium:facts -->";

// Component types a page can document, and the kind folder collate creates them in.
const KIND_OF = {
  CustomObject: "objects", Flow: "automations", ApexTrigger: "automations", WorkflowRule: "automations",
  ApexClass: "code", LightningComponentBundle: "code", PermissionSet: "access", NamedCredential: "integrations",
};
// Types reported when no page documents them. Fields, validation rules and record types live in their object's page.
const MUST_DOCUMENT = ["CustomObject", "Flow", "ApexTrigger", "ApexClass", "LightningComponentBundle", "PermissionSet", "NamedCredential"];
const SUFFIX = { CustomObject: "object", Flow: "flow", ApexTrigger: "trigger", WorkflowRule: "workflow", ApexClass: "class",
                 LightningComponentBundle: "lwc", PermissionSet: "permset", NamedCredential: "credential" };

const L = {
  fr: { org_check: "(à vérifier dans l'org)", project: "projet", org: "org", yes: "oui", no: "non", none: "aucune",
        field: "Champ", api: "Nom d'API", type: "Type", required: "Obligatoire", recordTypes: "Record types",
        onSave: "À l'enregistrement (ordre simplifié)", nothing: "aucune automatisation trouvée",
        steps: ["Flows avant enregistrement", "Triggers before", "Règles de validation", "Triggers after",
                "Règles de workflow et Process Builder", "Flows après enregistrement"],
        status: "Statut", object: "Objet", trigger: "Déclenchement", events: "Événements", test: "Classe de test",
        lines: "Lignes", files: "Fichiers", endpoint: "Point d'accès", active: "Active", label: "Libellé",
        access: "Objet | Lecture | Création | Modification | Suppression",
        summary: { CustomObject: "Objet", Flow: "Flow", ApexTrigger: "Trigger", WorkflowRule: "Règle de workflow", ApexClass: "Classe Apex",
                   LightningComponentBundle: "Composant LWC", PermissionSet: "Permission set", NamedCredential: "Named credential" } },
  en: { org_check: "(to check in the org)", project: "project", org: "org", yes: "yes", no: "no", none: "none",
        field: "Field", api: "API name", type: "Type", required: "Required", recordTypes: "Record types",
        onSave: "On save (simplified order)", nothing: "no automation found",
        steps: ["Before-save flows", "Before triggers", "Validation rules", "After triggers",
                "Workflow rules and Process Builder", "After-save flows"],
        status: "Status", object: "Object", trigger: "Trigger", events: "Events", test: "Test class",
        lines: "Lines", files: "Files", endpoint: "Endpoint", active: "Active", label: "Label",
        access: "Object | Read | Create | Edit | Delete",
        summary: { CustomObject: "Object", Flow: "Flow", ApexTrigger: "Trigger", WorkflowRule: "Workflow rule", ApexClass: "Apex class",
                   LightningComponentBundle: "LWC component", PermissionSet: "Permission set", NamedCredential: "Named credential" } },
};

// ---------- settings (from the wiki's CLAUDE.md) ----------

function settings(w, ctx) {
  const text = ctx.readText(path.join(w.root, "CLAUDE.md"));
  const read = (key) => {
    const value = new RegExp("^- `" + key + "`\\s*:\\s*(.+)$", "m").exec(text)?.[1].trim();
    return !value || value.startsWith("(") ? null : value;
  };
  const sfdx = read("sfdx");
  return { sfdx: sfdx ? path.resolve(w.root, sfdx) : null, org: read("org") };
}

// ---------- minimal XML reading ----------

const decode = (s) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|");

// Direct children of the root element: name -> [inner XML, ...]. Enough for Salesforce metadata files.
function children(xml) {
  const result = {};
  const body = xml.replace(/<\?[\s\S]*?\?>/g, "").replace(/<!--[\s\S]*?-->/g, "");
  const tagRe = /<(\/?)([A-Za-z_][\w.:-]*)\b[^>]*?(\/?)>/g;
  let depth = 0, name = null, start = 0, m;
  while ((m = tagRe.exec(body))) {
    const [all, closing, tag, selfClosing] = m;
    if (selfClosing) continue;
    if (!closing) {
      depth++;
      if (depth === 2) { name = tag; start = m.index + all.length; }
    } else {
      if (depth === 2 && tag === name) (result[name] ??= []).push(body.slice(start, m.index));
      depth--;
    }
  }
  return result;
}
const first = (map, name) => (map[name]?.[0] == null ? null : decode(map[name][0].trim()));
const inner = (xml) => children(`<r>${xml}</r>`);

// ---------- inventory ----------

function packageDirs(sfdxRoot, ctx) {
  const file = path.join(sfdxRoot, "sfdx-project.json");
  if (!ctx.isFile(file)) return null;
  return (JSON.parse(ctx.readText(file)).packageDirectories ?? []).map((d) => path.resolve(sfdxRoot, d.path));
}

function parseFile(rel, full, ctx) {
  const read = () => ctx.readText(full);
  let m;
  if ((m = /(?:^|\/)objects\/([^/]+)\/\1\.object-meta\.xml$/.exec(rel))) {
    return [{ type: "CustomObject", name: m[1], label: first(children(read()), "label") }];
  }
  if ((m = /(?:^|\/)objects\/([^/]+)\/fields\/([^/]+)\.field-meta\.xml$/.exec(rel))) {
    const c = children(read());
    return [{ type: "CustomField", name: `${m[1]}.${m[2]}`, object: m[1], label: first(c, "label"), fieldType: first(c, "type"), required: first(c, "required") === "true" }];
  }
  if ((m = /(?:^|\/)objects\/([^/]+)\/validationRules\/([^/]+)\.validationRule-meta\.xml$/.exec(rel))) {
    return [{ type: "ValidationRule", name: `${m[1]}.${m[2]}`, object: m[1], active: first(children(read()), "active") === "true" }];
  }
  if ((m = /(?:^|\/)objects\/([^/]+)\/recordTypes\/([^/]+)\.recordType-meta\.xml$/.exec(rel))) {
    const c = children(read());
    return [{ type: "RecordType", name: `${m[1]}.${m[2]}`, object: m[1], label: first(c, "label"), active: first(c, "active") === "true" }];
  }
  if ((m = /(?:^|\/)flows\/([^/]+)\.flow-meta\.xml$/.exec(rel))) {
    const xml = read();
    const c = children(xml);
    const start = c.start ? inner(c.start[0]) : {};
    const pbObject = /<name>ObjectType<\/name>\s*<value>\s*<stringValue>([^<]+)<\/stringValue>/.exec(xml)?.[1] ?? null;
    return [{ type: "Flow", name: m[1], label: first(c, "label"), processType: first(c, "processType"), status: first(c, "status"),
              object: first(start, "object") ?? pbObject, triggerType: first(start, "triggerType"), recordTriggerType: first(start, "recordTriggerType") }];
  }
  if ((m = /(?:^|\/)triggers\/([^/]+)\.trigger$/.exec(rel))) {
    const t = /trigger\s+\w+\s+on\s+(\w+)\s*\(([^)]*)\)/i.exec(read());
    const meta = ctx.isFile(`${full}-meta.xml`) ? children(ctx.readText(`${full}-meta.xml`)) : {};
    return [{ type: "ApexTrigger", name: m[1], status: first(meta, "status"), object: t?.[1] ?? null, events: t ? t[2].split(",").map((e) => e.trim().toLowerCase()).filter(Boolean) : [] }];
  }
  if ((m = /(?:^|\/)classes\/([^/]+)\.cls$/.exec(rel))) {
    const src = read();
    return [{ type: "ApexClass", name: m[1], isTest: /@istest/i.test(src), lines: src.split("\n").length }];
  }
  if ((m = /(?:^|\/)lwc\/([^/]+)\/([^/]+)$/.exec(rel))) {
    return [{ type: "LightningComponentBundle", name: m[1], files: [m[2]] }];
  }
  if ((m = /(?:^|\/)permissionsets\/([^/]+)\.permissionset-meta\.xml$/.exec(rel))) {
    const c = children(read());
    const objects = (c.objectPermissions ?? []).map((x) => {
      const o = inner(x);
      return { object: first(o, "object"), read: first(o, "allowRead") === "true", create: first(o, "allowCreate") === "true",
               edit: first(o, "allowEdit") === "true", delete: first(o, "allowDelete") === "true" };
    });
    return [{ type: "PermissionSet", name: m[1], label: first(c, "label"), objects }];
  }
  if ((m = /(?:^|\/)namedCredentials\/([^/]+)\.namedCredential-meta\.xml$/.exec(rel))) {
    const c = children(read());
    return [{ type: "NamedCredential", name: m[1], label: first(c, "label"), endpoint: first(c, "endpoint") }];
  }
  if ((m = /(?:^|\/)workflows\/([^/]+)\.workflow-meta\.xml$/.exec(rel))) {
    return (children(read()).rules ?? []).map((r) => {
      const c = inner(r);
      return { type: "WorkflowRule", name: `${m[1]}.${first(c, "fullName")}`, object: m[1], active: first(c, "active") === "true" };
    });
  }
  return [];
}

function inventory(w, ctx) {
  const s = settings(w, ctx);
  const dirs = s.sfdx ? packageDirs(s.sfdx, ctx) : null;
  const roots = (dirs ?? []).map((dir) => ({ dir, origin: "project", base: s.sfdx }));
  const cache = path.join(w.root, ".sf-cache");
  if (ctx.isDir(cache)) roots.push({ dir: cache, origin: "org", base: w.root });

  const byKey = new Map();
  for (const root of roots) {
    for (const rel of ctx.walk(root.dir)) {
      const full = path.join(root.dir, rel);
      for (const comp of parseFile(rel, full, ctx)) {
        const key = `${comp.type}:${comp.name}`;
        const file = ctx.posix(path.relative(root.base, full));
        const known = byKey.get(key);
        if (known && comp.type === "LightningComponentBundle" && known.origin === root.origin) { known.files.push(...comp.files); continue; }
        if (known && !(known.origin === "org" && root.origin === "project")) continue;
        byKey.set(key, { ...comp, key, file, origin: root.origin });
      }
    }
  }
  return { settings: s, sfdxFound: s.sfdx ? Boolean(dirs) : null, cacheFound: ctx.isDir(cache),
           components: [...byKey.values()].sort((a, b) => a.key.localeCompare(b.key)), byKey };
}

// ---------- facts blocks ----------

const componentsOf = (page) => {
  const value = page.page.data?.component;
  return (Array.isArray(value) ? value : value ? [value] : []).filter(Boolean);
};

function pagesByComponent(w) {
  const map = new Map();
  for (const p of w.pages) for (const key of componentsOf(p)) if (!map.has(key)) map.set(key, p);
  return map;
}

function renderFacts(comp, inv, w, pageOf) {
  const t = L[w.lang];
  const ref = (key, shown) => (pageOf.get(key) ? `[[${pageOf.get(key).id}]]` : `\`${shown}\``);
  const yn = (b) => (b ? t.yes : t.no);
  const sep = w.lang === "fr" ? " : " : ": ";
  // What is switched off stays in the "on save" list, with a mark.
  const byStatus = (c) => `${ref(c.key, c.name)}${c.status && c.status !== "Active" ? ` (${t.status.toLowerCase()}${sep}${c.status})` : ""}`;
  const byActive = (c, shown) => `${shown}${c.active ? "" : ` (${t.active.toLowerCase()}${sep}${t.no})`}`;
  const lines = [`\`${comp.key}\` · \`${comp.file}\` (${t[comp.origin]})`, ""];
  const all = inv.components;

  if (comp.type === "CustomObject") {
    const obj = comp.name;
    const fields = all.filter((c) => c.type === "CustomField" && c.object === obj);
    if (fields.length) {
      lines.push(`| ${t.field} | ${t.api} | ${t.type} | ${t.required} |`, "| --- | --- | --- | --- |");
      for (const f of fields) lines.push(`| ${cell(f.label)} | \`${f.name.split(".")[1]}\` | ${cell(f.fieldType)} | ${yn(f.required)} |`);
      lines.push("");
    }
    const rts = all.filter((c) => c.type === "RecordType" && c.object === obj);
    if (rts.length) lines.push(`**${t.recordTypes}**${sep}${rts.map((r) => `${r.label ?? r.name} (\`${r.name.split(".")[1]}\`)`).join(", ")}`, "");
    const flows = (when) => all.filter((c) => c.type === "Flow" && c.object === obj && c.triggerType === when && c.processType !== "Workflow");
    const triggers = (phase) => all.filter((c) => c.type === "ApexTrigger" && c.object === obj && c.events.some((e) => e.startsWith(phase)));
    const steps = [
      flows("RecordBeforeSave").map(byStatus),
      triggers("before").map(byStatus),
      all.filter((c) => c.type === "ValidationRule" && c.object === obj).map((c) => byActive(c, `\`${c.name.split(".")[1]}\``)),
      triggers("after").map(byStatus),
      [...all.filter((c) => c.type === "WorkflowRule" && c.object === obj).map((c) => byActive(c, ref(c.key, c.name))),
        ...all.filter((c) => c.type === "Flow" && c.object === obj && c.processType === "Workflow").map(byStatus)],
      flows("RecordAfterSave").map(byStatus),
    ];
    lines.push(`**${t.onSave}**${sep.trimEnd()}`);
    const filled = steps.map((items, i) => (items.length ? `${t.steps[i]}${sep}${items.join(", ")}` : null)).filter(Boolean).map((s, i) => `${i + 1}. ${s}`);
    lines.push(...(filled.length ? filled : [`- ${t.nothing}`]));
  } else if (comp.type === "Flow") {
    lines.push(`- ${t.label}${sep}${comp.label ?? ""}`, `- ${t.type}${sep}${comp.processType ?? ""}`, `- ${t.status}${sep}${comp.status ?? ""}`);
    if (comp.object) lines.push(`- ${t.object}${sep}${ref(`CustomObject:${comp.object}`, comp.object)}`);
    if (comp.triggerType) lines.push(`- ${t.trigger}${sep}${comp.triggerType}${comp.recordTriggerType ? `, ${comp.recordTriggerType}` : ""}`);
  } else if (comp.type === "ApexTrigger") {
    lines.push(`- ${t.object}${sep}${comp.object ? ref(`CustomObject:${comp.object}`, comp.object) : ""}`, `- ${t.events}${sep}${comp.events.join(", ")}`);
  } else if (comp.type === "WorkflowRule") {
    lines.push(`- ${t.object}${sep}${ref(`CustomObject:${comp.object}`, comp.object)}`, `- ${t.active}${sep}${yn(comp.active)}`);
  } else if (comp.type === "ApexClass") {
    lines.push(`- ${t.test}${sep}${yn(comp.isTest)}`, `- ${t.lines}${sep}${comp.lines}`);
  } else if (comp.type === "LightningComponentBundle") {
    lines.push(`- ${t.files}${sep}${[...comp.files].sort().map((f) => `\`${f}\``).join(", ")}`);
  } else if (comp.type === "PermissionSet") {
    lines.push(`- ${t.label}${sep}${comp.label ?? ""}`);
    if (comp.objects.length) {
      lines.push("", `| ${t.access} |`, "| --- | --- | --- | --- | --- |");
      for (const o of comp.objects) lines.push(`| ${ref(`CustomObject:${o.object}`, o.object)} | ${yn(o.read)} | ${yn(o.create)} | ${yn(o.edit)} | ${yn(o.delete)} |`);
    }
  } else if (comp.type === "NamedCredential") {
    lines.push(`- ${t.label}${sep}${comp.label ?? ""}`, `- ${t.endpoint}${sep}${comp.endpoint ?? ""}`);
  }
  return `${FACTS_OPEN(comp.key)}\n${lines.join("\n")}\n${FACTS_CLOSE}`;
}

// Page text with every facts block of a documented component refreshed, and missing blocks inserted after the title.
function withFacts(page, inv, w, pageOf) {
  let text = page.text;
  for (const key of componentsOf(page)) {
    const comp = inv.byKey.get(key);
    if (!comp || !KIND_OF[comp.type]) continue;
    const block = renderFacts(comp, inv, w, pageOf);
    const existing = new RegExp(`<!-- compendium:facts ${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} -->\\n[\\s\\S]*?<!-- \\/compendium:facts -->`);
    if (existing.test(text)) text = text.replace(existing, () => block);
    else {
      const title = /^# .*$/m.exec(text);
      text = title ? `${text.slice(0, title.index + title[0].length)}\n\n${block}${text.slice(title.index + title[0].length)}` : `${text}\n${block}\n`;
    }
  }
  return text;
}

// ---------- collate ----------

function slug(name) {
  return name.replace(/__(c|mdt|e|b|x)$/i, "").replace(/\./g, "-").replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase();
}

function createPage(comp, w, ctx) {
  const kind = KIND_OF[comp.type];
  let id = slug(comp.name);
  if (w.byId.has(id)) id = `${id}-${SUFFIX[comp.type]}`;
  if (w.byId.has(id)) return null;
  const t = L[w.lang];
  const title = comp.label ? `${comp.label} (${comp.name})` : comp.name;
  const names = [...new Set([comp.label, comp.name].filter(Boolean))].map((n) => JSON.stringify(n)).join(", ");
  const text = ctx.readText(path.join(ctx.packDir("salesforce"), "templates", w.lang, `${kind}.md`))
    .replaceAll("{{summary}}", `${t.summary[comp.type]} ${title}`.replace(/"/g, "'"))
    .replaceAll("{{date}}", ctx.today()).replaceAll("{{component}}", comp.key).replaceAll("{{aliases}}", names)
    .replaceAll("{{title}}", title).replaceAll("{{facts}}", FACTS_OPEN(comp.key) + "\n" + FACTS_CLOSE);
  fs.mkdirSync(path.join(w.wikiDir, kind), { recursive: true });
  fs.writeFileSync(path.join(w.wikiDir, kind, `${id}.md`), text, "utf8");
  return `${kind}/${id}.md`;
}

function collate(argv, ctx) {
  const { values: opt } = parseArgs({ args: argv, options: { root: { type: "string" }, create: { type: "string", multiple: true } } });
  let w = ctx.loadWiki(path.resolve(opt.root));
  let inv = inventory(w, ctx);
  if (!inv.settings.sfdx && !inv.cacheFound) ctx.stop("No SFDX project set in CLAUDE.md (`sfdx`) and no .sf-cache/: nothing to collate.");
  if (inv.settings.sfdx && !inv.sfdxFound) ctx.stop(`No sfdx-project.json in ${inv.settings.sfdx}: fix the \`sfdx\` line of CLAUDE.md.`);

  const created = [];
  const skipped = [];
  const documented = pagesByComponent(w);
  for (const key of new Set(opt.create ?? [])) {
    const comp = inv.byKey.get(key);
    if (!comp || !KIND_OF[comp.type] || documented.has(key)) { skipped.push(key); continue; }
    const rel = createPage(comp, w, ctx);
    if (rel) { created.push(rel); w = ctx.loadWiki(w.root); } else skipped.push(key);
  }

  w = ctx.loadWiki(w.root);
  const pageOf = pagesByComponent(w);
  const refreshed = [];
  for (const p of w.pages) {
    if (!componentsOf(p).length) continue;
    const next = withFacts(p, inv, w, pageOf);
    if (next !== p.text) { fs.writeFileSync(path.join(w.wikiDir, p.rel), next, "utf8"); refreshed.push(p.rel); }
  }
  w = ctx.loadWiki(w.root);
  ctx.writeIndex(w);

  const counts = {};
  for (const c of inv.components) counts[c.type] = (counts[c.type] ?? 0) + 1;
  ctx.out({
    status: "ok", sfdx: inv.settings.sfdx, org_cache: inv.cacheFound, counts,
    created, skipped, refreshed: refreshed.filter((r) => !created.includes(r)),
    undocumented: inv.components.filter((c) => MUST_DOCUMENT.includes(c.type) && !pageOf.has(c.key)).map((c) => c.key),
    retired: retired(inv).map((c) => c.key),
    missing: w.pages.flatMap((p) => componentsOf(p).filter((k) => !inv.byKey.has(k)).map((k) => ({ page: p.rel, component: k }))),
  });
}

const retired = (inv) => inv.components.filter((c) =>
  (c.type === "WorkflowRule" && c.active) || (c.type === "Flow" && c.processType === "Workflow" && c.status === "Active"));

// ---------- guarded sf CLI ----------

const ALLOWED = ["sobject describe", "sobject list", "org list metadata-types", "org list metadata", "data query", "project retrieve start", "org list"];
const NO_TARGET_ORG = new Set(["org list"]);

// Salesforce session ids, auth URLs and bearer tokens, wherever they appear in a text.
const redactTokens = (text) => text.replace(/\b00D[A-Za-z0-9]{12,15}![\w.]+|\bforce:\/\/[^\s"']+/g, "[redacted]").replace(/\b(Bearer\s+)[^\s"']+/gi, "$1[redacted]");
// Output that is not JSON has no field to mask: also hide what follows a sensitive name.
const redactText = (text) => redactTokens(text)
  .replace(/((?:token|password|secret|auth[ _-]?url|refresh)[\w-]*(?:\\?["'])?\s*[:=]\s*)(?:"(?:[^"\\]|\\.)*"|\\".*?\\"|'[^']*'|\S+)/gi, "$1[redacted]");

function redact(value) {
  if (typeof value === "string") return redactTokens(value);
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, /token|password|secret|authurl|refresh/i.test(k) ? "[redacted]" : redact(v)]));
  }
  return value;
}

const flagValue = (args, ...names) => {
  const i = args.findIndex((a) => names.includes(a));
  if (i >= 0) return args[i + 1];
  const eq = args.find((a) => names.some((n) => a.startsWith(`${n}=`)));
  return eq ? eq.slice(eq.indexOf("=") + 1) : undefined;
};
const hasFlag = (args, ...names) => args.some((a) => names.includes(a) || names.some((n) => a.startsWith(`${n}=`)));

// Returns { args } ready to run, or { refused: reason }.
function vet(sfArgs, s, cacheDir) {
  const words = [];
  for (const a of sfArgs) { if (a.startsWith("-")) break; words.push(a); }
  const command = ALLOWED.find((c) => words.join(" ") === c);
  if (!command) return { refused: `"sf ${words.join(" ")}" is not an allowed read-only command. Allowed: ${ALLOWED.map((c) => `sf ${c}`).join(", ")}.` };
  const args = [...sfArgs];
  if (process.platform === "win32" && args.some((a) => /["%\r\n]/.test(a))) return { refused: "Arguments may not contain \", % or line breaks on Windows." };

  if (!NO_TARGET_ORG.has(command)) {
    if (!s.org) return { refused: "No org alias in CLAUDE.md (`org` line): Claude queries no org until the user sets one." };
    const given = flagValue(args, "--target-org", "-o");
    if (given && given !== s.org) return { refused: `Target org "${given}" differs from the wiki's org "${s.org}".` };
    if (!given) args.push("--target-org", s.org);
  }
  if (command === "data query") {
    if (!hasFlag(args, "--use-tooling-api", "-t")) return { refused: "data query is allowed only with --use-tooling-api: record data stays out of the wiki." };
    if (hasFlag(args, "--file", "-f", "--bulk", "-b")) return { refused: "data query: pass the query with --query only." };
    const query = flagValue(args, "--query", "-q");
    if (!query || !/^\s*select\b/i.test(query)) return { refused: "data query: the query must be a SELECT." };
  }
  if (command === "project retrieve start") {
    if (hasFlag(args, "--output-dir", "-r", "--target-metadata-dir", "-t", "--source-dir", "-d", "--zip-file-name", "--unzip", "-z")) {
      return { refused: "project retrieve start: output location is set by compendium (.sf-cache/); --source-dir, --target-metadata-dir and zip options are not allowed." };
    }
    if (!hasFlag(args, "--metadata", "-m", "--manifest", "-x")) return { refused: "project retrieve start: name what to retrieve with --metadata or --manifest; a full retrieve is not allowed." };
    args.push("--output-dir", path.join(cacheDir, "retrieve"));
  }
  if (!args.includes("--json")) args.push("--json");
  return { args, command };
}

function sf(argv, ctx) {
  const sep = argv.indexOf("--");
  if (sep < 0) ctx.stop('Usage: sf --root <wiki> --reason "<why>" [--dry-run] -- <sf arguments>');
  const { values: opt } = parseArgs({ args: argv.slice(0, sep), options: { root: { type: "string" }, reason: { type: "string" }, "dry-run": { type: "boolean", default: false } } });
  if (!opt.reason?.trim()) ctx.stop("--reason is required: say which missing information this command fetches.");
  const w = ctx.loadWiki(path.resolve(opt.root));
  const s = settings(w, ctx);
  const cacheDir = path.join(w.root, ".sf-cache");
  const vetted = vet(argv.slice(sep + 1), s, cacheDir);
  if (vetted.refused) ctx.stop(`Refused: ${vetted.refused}`);

  const cwd = s.sfdx && ctx.isFile(path.join(s.sfdx, "sfdx-project.json")) ? s.sfdx : w.root;
  const shown = `sf ${vetted.args.map((a) => (/^[\w@.:/\\=,+-]+$/.test(a) ? a : `"${a}"`)).join(" ")}`;
  if (opt["dry-run"]) return ctx.out({ status: "dry-run", command: shown, cwd, org: s.org });

  fs.mkdirSync(cacheDir, { recursive: true });
  const run = process.platform === "win32"
    ? spawnSync(shown, { cwd, shell: true, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
    : spawnSync("sf", vetted.args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  let output;
  try { output = redact(JSON.parse(run.stdout)); } catch { output = redactText(run.stdout || run.stderr || "").slice(0, 4000); }
  const ok = run.status === 0;

  const log = path.join(w.wikiDir, "log.md");
  const entry = `\n## [${ctx.today()}] sf | ${opt.reason.trim()}\n- command: \`${shown}\`\n- result: ${ok ? "ok" : `error (exit ${run.status})`}\n`;
  fs.appendFileSync(log, entry, "utf8");
  ctx.out({ status: ok ? "ok" : "error", command: shown, exit_code: run.status, output });
  if (!ok) process.exitCode = 1;
}

// ---------- checks ----------

export function check(w, ctx) {
  const t = L[w.lang];
  const findings = [];
  for (const p of w.pages) {
    if (p.kind && ctx.withoutCode(p.page.body).includes(t.org_check)) findings.push(ctx.finding("gap", "org-check-pending", p.rel, `still marked ${t.org_check}`));
  }
  const s = settings(w, ctx);
  const cache = ctx.isDir(path.join(w.root, ".sf-cache"));
  if (!s.sfdx && !cache) return findings;
  const inv = inventory(w, ctx);
  if (s.sfdx && !inv.sfdxFound) {
    findings.push(ctx.finding("broken", "sfdx-not-found", "CLAUDE.md", `no sfdx-project.json in ${s.sfdx}`));
    return findings;
  }
  const pageOf = pagesByComponent(w);
  for (const p of w.pages) {
    for (const key of componentsOf(p)) {
      const comp = inv.byKey.get(key);
      if (!comp) { findings.push(ctx.finding("broken", "missing-component", p.rel, `${key} is in neither the SFDX project nor .sf-cache/`)); continue; }
      if (!KIND_OF[comp.type]) continue;
      const block = renderFacts(comp, inv, w, pageOf);
      if (!p.text.includes(block)) findings.push(ctx.finding("broken", "stale-facts", p.rel, `facts of ${key} missing or out of date: run collate`));
    }
  }
  for (const c of retired(inv)) findings.push(ctx.finding("drift", "retired-feature", c.file, `${c.key} relies on a retired automation tool (workflow rule or Process Builder)`));
  for (const c of inv.components) {
    if (MUST_DOCUMENT.includes(c.type) && !pageOf.has(c.key)) findings.push(ctx.finding("gap", "undocumented-component", c.file, `${c.key} has no page`));
  }
  return findings;
}

export const commands = { collate, sf };
