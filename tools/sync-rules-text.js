// Sync detachment rules, enhancement text and army rules text from Wahapedia by name within faction files.
// usage: node tools/sync-rules-text.js REPO [--write]
const fs = require('fs'), path = require('path');
const repo = process.argv[2]; const WRITE = process.argv.includes('--write');
const W = path.join(repo, '.wahapedia');
const csv = f => { const t = fs.readFileSync(path.join(W, f), 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean); const h = t[0].split('|'); return t.slice(1).map(l => { const p = l.split('|'); const o = {}; h.forEach((k, i) => o[k] = p[i]); return o; }); };
const { conv } = require('./wahapedia-text');
const normName = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\([^)]*\)/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]/g, '');
const strip = s => String(s || '').replace(/<br\s*\/?>/gi, ' ').replace(/<li>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const normText = s => strip(s).replace(/[\^*▪•]/g, ' ').replace(/[‐-―−-]/g, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[^a-z0-9"+]/g, '');
const FACFILE = { AC: /Custodes/, AdM: /Mechanicus/, AE: /Aeldari/, AM: /Astra Militarum/, AoI: /Agents/, AS: /Sororitas/, CD: /Daemons/, CSM: /Chaos Space Marines/, DG: /Death Guard/, DRU: /Aeldari/, EC: /Emperor/, GC: /Genestealer/, GK: /Grey Knights/, LoV: /Votann/, NEC: /Necrons/, ORK: /Orks/, QI: /Imperial Knights/, QT: /Chaos Knights/, SM: /Space Marines|Angels|Wolves|Templars|Deathwatch|Ultramarines|Iron Hands|Salamanders|Raven Guard|White Scars|Imperial Fists/, TAU: /T'au/, TS: /Thousand/, TYR: /Tyranids/, WE: /World Eaters/ };
// sources: [fac, kind, name, desc, ctx]
const S = [];
for (const r of csv('Detachment_abilities.csv')) S.push({ fac: r.faction_id, kind: 'det', name: r.name, desc: r.description, ctx: r.detachment });
for (const r of csv('Enhancements.csv')) S.push({ fac: r.faction_id, kind: 'enh', name: r.name, desc: r.description, ctx: r.detachment });
for (const r of csv('Abilities.csv')) if (r.faction_id && r.name !== 'Strategic Commander') S.push({ fac: r.faction_id, kind: 'army', name: r.name, desc: r.description, ctx: '' });
// repo text holders per file: rules (description) and profiles (Description/Effect)
const files = fs.readdirSync(repo).filter(f => f.endsWith('.json') && !/^Warhammer/.test(f));
const docs = new Map(); const idx = new Map(); // file -> Map(normName -> [{obj, get, set, ctx}])
for (const f of files) {
  const s = fs.readFileSync(path.join(repo, f), 'utf8'); const j = JSON.parse(s.replace(/^﻿/, ''));
  docs.set(f, { s, j, bom: s.charCodeAt(0) === 0xFEFF, n: 0 }); const m = new Map(); idx.set(f, m);
  (function w(o, ctx) {
    if (Array.isArray(o)) return o.forEach(x => w(x, ctx));
    if (!o || typeof o !== 'object') return;
    const c2 = /Enhancements$|^Detachment|Detachment Rule/.test(o.name || '') ? o.name : ctx;
    const add = h => { const k = normName(o.name); if (!m.has(k)) m.set(k, []); m.get(k).push({ ...h, ctx: ctx || '' }); };
    if (typeof o.description === 'string' && !o.targetId) add({ obj: o, get: () => o.description, set: v => o.description = v });
    else if (o.characteristics && o.typeName && !/Weapons|^Unit$|Transport/.test(o.typeName)) { const c = o.characteristics.find(c => /Description|Effect/.test(c.name)) || o.characteristics[0]; if (c) add({ obj: o, get: () => c.$text, set: v => c.$text = v }); }
    for (const k in o) w(o[k], c2);
  })(j, '');
}
const out = { changed: [], ambiguous: [], missing: 0 };
const seen = new Set();
for (const x of S) {
  const re = FACFILE[x.fac]; if (!re) continue;
  const k = normName(x.name); if (!k || !strip(x.desc).trim()) continue;
  let hits = []; for (const f of files) if (re.test(f)) for (const h of idx.get(f).get(k) || []) hits.push({ f, ...h });
  if (x.kind === 'enh') { const hh = hits.filter(h => normName(h.ctx).startsWith(normName(x.ctx))); if (hh.length) hits = hh; else if (S.some(y => y !== x && y.fac === x.fac && normName(y.name) === normName(x.name) && normText(y.desc) !== normText(x.desc))) { out.ambiguous.push(`${x.fac} enh ${x.name} [${x.ctx}]`); continue; } }
  if (x.kind === 'det') { const hh = hits.filter(h => !h.obj.typeName || h.obj.typeName === 'Abilities' || h.obj.typeName === 'Detachment Rule'); if (hh.length) hits = hh; }
  if (!hits.length) { out.missing++; continue; }
  const TAG = /\s*This \**detachment\** has the [\s\S]*$/i; const core = t => String(t||"").replace(TAG, "");
  const same = hits.filter(h => normText(core(h.get())) === normText(x.desc));
  if (same.length === hits.length) continue;
  // other wahapedia sources with same name + faction (same name in other detachments) -> only update hits whose ctx matches when ambiguous
  const twins = S.filter(y => y !== x && y.fac === x.fac && normName(y.name) === k && normText(y.desc) !== normText(x.desc));
  if (twins.length && x.kind !== 'enh') { out.ambiguous.push(`${x.fac} ${x.kind} ${x.name} [${x.ctx}]`); continue; }
  for (const h of hits) {
    if (normText(core(h.get())) === normText(x.desc)) continue; const tag = (String(h.get()).match(TAG) || [""])[0].trim();
    const key = h.f + '|' + (h.obj.id || h.obj.name) + '|' + h.ctx; if (seen.has(key)) continue; seen.add(key);
    out.changed.push(`${x.fac} ${x.kind} ${x.name} [${x.ctx}] @${h.f.replace('.json', '')}\n    OLD: ${strip(h.get()).replace(/\s+/g, ' ').slice(0, 150)}\n    NEW: ${strip(x.desc).replace(/\s+/g, ' ').slice(0, 150)}`);
    h.set(conv(x.desc) + (tag && !/has the .*tag/i.test(strip(x.desc)) ? "\n\n" + tag : "")); docs.get(h.f).n++;
  }
}
console.log('changed', out.changed.length, '| ambiguous(skipped)', out.ambiguous.length, '| not in repo', out.missing);
fs.writeFileSync(path.join(repo, '.wahapedia', 'rules-sync-report.txt'), out.changed.join('\n') + '\n\nAMBIGUOUS:\n' + out.ambiguous.join('\n'));
for (const [f, d] of docs) { if (!d.n) continue; d.j.catalogue.revision++; console.log('  ', f, d.n, 'rev', d.j.catalogue.revision); if (WRITE) { const ind = (d.s.match(/\n(\s+)"/) || [, '  '])[1]; fs.writeFileSync(path.join(repo, f), (d.bom ? '﻿' : '') + JSON.stringify(d.j, null, ind) + (d.s.endsWith('\n') ? '\n' : '')); } }
if (!WRITE) console.log('(dry run)');
