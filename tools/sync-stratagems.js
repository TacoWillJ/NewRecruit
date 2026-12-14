// Add/refresh detachment stratagems from Wahapedia's Stratagems.csv onto every detachment entry in the repo.
// Each stratagem becomes a rule on the detachment selection ("Stratagem: Name (1CP)"), so it shows in the roster
// next to the detachment rule. Our rules carry ids "nflb-strat-<hash>"; a rerun replaces them (idempotent).
// usage: node tools/sync-stratagems.js REPO [--write]     (report: .wahapedia/stratagems-report.txt)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { conv } = require('./wahapedia-text');

const REPO = process.argv[2] || path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');
const DP = '82ae-1066-5107-6ae0';

// ---------- Wahapedia CSV (pipe-delimited, fields can contain newlines) ----------
function readCsv(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
  const head = text.slice(0, text.indexOf('\n')).replace(/\r$/, '').split('|');
  const n = head.length; // trailing empty column included
  const cells = text.slice(text.indexOf('\n') + 1).split('|');
  const rows = [];
  // every record has n-1 fields followed by "|" and a newline; the newline ends up at the start of the next cell
  let cur = [];
  for (let i = 0; i < cells.length; i++) {
    let c = cells[i];
    if (cur.length === 0) c = c.replace(/^\r?\n/, '');
    cur.push(c);
    if (cur.length === n - 1) { rows.push(Object.fromEntries(head.slice(0, n - 1).map((h, k) => [h, cur[k]]))); cur = []; i; }
  }
  return rows;
}
const dets = readCsv(path.join(REPO, '.wahapedia', 'Detachments.csv'));
// Boarding Actions detachments can share a name with a matched-play one (Daemonic Incursion): prefer the matched-play one
const boarding = new Set(dets.filter(d => /boarding/i.test(d.type)).map(d => d.id));
const strats = readCsv(path.join(REPO, '.wahapedia', 'Stratagems.csv')).filter(r => r.detachment_id && r.name);

const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, "'").replace(/[^a-z0-9']+/g, ' ').trim();
const title = s => s.toLowerCase().replace(/(^|[\s\-–(/"])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/'S\b/g, "'s")
  .replace(/ (Of|The|And|A|An|To|In|On|For|At|By|From|With)(?= )/g, m => m.toLowerCase());

// faction id -> repo files that hold its detachments
const FAC = {
  SM: /Space Marines|Black Templars|Blood Angels|Dark Angels|Deathwatch|Imperial Fists|Iron Hands|Raven Guard|Salamanders|Space Wolves|Ultramarines|White Scars/,
  AE: /Aeldari/, DRU: /Aeldari|Drukhari/, CD: /Chaos Daemons/, QT: /Chaos Knights/, CSM: /Chaos Space Marines/, DG: /Death Guard/,
  EC: /Emperor's Children/, TS: /Thousand Sons/, WE: /World Eaters/, GC: /Genestealer|Tyranids/, AS: /Adepta Sororitas/, AC: /Custodes/,
  AdM: /Mechanicus/, AoI: /Agents of the Imperium/, AM: /Astra Militarum/, GK: /Grey Knights/, QI: /Imperial Knights/,
  LoV: /Votann/, TYR: /Tyranids/, NEC: /Necrons/, ORK: /Orks/, TAU: /T'au/, TL: /Titan/,
};

// Wahapedia detachment id -> { faction, name, list of stratagem rows }
const byDet = new Map();
for (const s of strats) {
  if (!byDet.has(s.detachment_id)) byDet.set(s.detachment_id, { faction: s.faction_id, name: s.detachment, rows: [] });
  byDet.get(s.detachment_id).rows.push(s);
}
for (const d of dets) if (byDet.has(d.id)) byDet.get(d.id).name = d.name;

const ruleText = s => {
  const type = s.type.replace(/^.*?–\s*/, '').trim(); // "Battle Tactic Stratagem"
  return `*${type}* (${s.cp_cost}CP)\n\n${conv(s.description)}`;
};

// ---------- repo detachments ----------
const files = fs.readdirSync(REPO).filter(f => f.endsWith('.json'));
const found = []; // { file, node }
const docs = {};
for (const f of files) {
  const doc = JSON.parse(fs.readFileSync(path.join(REPO, f), 'utf8'));
  docs[f] = doc;
  const c = doc.catalogue || doc.gameSystem;
  // a detachment = an upgrade that costs Detachment Points (or sits in a "Detachment" group), not a link to one
  (function walk(o, parent) {
    if (Array.isArray(o)) return o.forEach(x => walk(x, parent));
    if (!o || typeof o !== "object") return;
    if (o.type === "upgrade" && !o.targetId && ((o.costs || []).some(x => x.typeId === DP && x.value > 0) || /^Detachments?$/i.test(parent || ""))) found.push({ file: f, node: o });
    for (const v of Object.values(o)) walk(v, o.name && (o.selectionEntries || o.selectionEntryGroups) ? o.name : parent);
  })(c, "");
}

const report = [];
const changed = new Set();
let added = 0, dets_ok = 0;
const used = new Set();
for (const { file, node } of found) {
  // names compare without spaces and without a trailing note in brackets ("Shadow Keepers" = "Shadowkeepers")
  const key = s => norm(String(s).replace(/\s*\([^)]*\)\s*$/, "")).replace(/ /g, "");
  const cands = [...byDet.entries()].filter(([, d]) => key(d.name) === key(node.name) && FAC[d.faction] && FAC[d.faction].test(file));
  cands.sort(([a], [b]) => boarding.has(a) - boarding.has(b));
  if (!cands.length) { report.push(`NO STRATAGEMS: ${file} :: ${node.name}`); continue; }
  if (cands.length > 1 && new Set(cands.map(([, d]) => d.faction)).size > 1) report.push(`MULTI-FACTION (using first): ${file} :: ${node.name} -> ${cands.map(([, d]) => d.faction).join(',')}`);
  const [did, d] = cands[0];
  used.add(did);
  const before = JSON.stringify(node.rules || []);
  const rules = (node.rules || []).filter(r => !String(r.id).startsWith('nflb-strat-'));
  for (const s of d.rows.sort((a, b) => a.name.localeCompare(b.name))) {
    const h = crypto.createHash('sha1').update(`${file}|${node.id}|${s.id}`).digest('hex').slice(0, 12);
    rules.push({ name: `Stratagem: ${title(s.name)} (${s.cp_cost}CP)`, id: `nflb-strat-${h}`, description: ruleText(s), hidden: false });
    added++;
  }
  node.rules = rules;
  dets_ok++;
  if (JSON.stringify(rules) !== before) changed.add(file);
}
for (const [did, d] of byDet) if (!used.has(did)) report.push(`UNUSED wahapedia: ${d.faction} :: ${d.name} (${d.rows.length})`);

// Core stratagems (11e, type exactly "Core Stratagem"; the "Core – ..." rows are the old 10e set and
// "New Orders" belongs to a mission pack) go on the game system's Battle Size entry, so every army shows them.
const GST = files.find(f => docs[f] && docs[f].gameSystem);
const core = readCsv(path.join(REPO, '.wahapedia', 'Stratagems.csv')).filter(r => !r.faction_id && r.type.trim() === 'Core Stratagem' && r.name);
const bs = GST && (docs[GST].gameSystem.sharedSelectionEntries || []).find(e => e.name === 'Battle Size');
if (!bs) report.push('CORE: no Battle Size entry in the game system');
else if (core.length) {
  const before = JSON.stringify(bs.rules || []);
  const rules = (bs.rules || []).filter(r => !String(r.id).startsWith('nflb-strat-'));
  for (const s of core.sort((a, b) => a.name.localeCompare(b.name))) {
    const h = crypto.createHash('sha1').update(`${GST}|${bs.id}|${s.id}`).digest('hex').slice(0, 12);
    rules.push({ name: `Core Stratagem: ${title(s.name)} (${s.cp_cost}CP)`, id: `nflb-strat-${h}`, description: ruleText(s), hidden: false });
  }
  bs.rules = rules;
  if (JSON.stringify(rules) !== before) changed.add(GST);
  console.log(`core stratagems: ${core.length} on ${GST} :: Battle Size`);
}

for (const f of changed) {
  const c = docs[f].catalogue || docs[f].gameSystem;
  c.revision = (c.revision || 0) + 1;
  if (WRITE) fs.writeFileSync(path.join(REPO, f), JSON.stringify(docs[f], null, 2) + '\n');
}
fs.writeFileSync(path.join(REPO, '.wahapedia', 'stratagems-report.txt'), report.sort().join('\n') + '\n');
console.log(`${dets_ok}/${found.length} detachments got stratagems (${added} rules); ${changed.size} files changed; ${report.length} report lines${WRITE ? '' : ' (dry run; pass --write)'}`);
