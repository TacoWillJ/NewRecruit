// Compare enhancement points: Wahapedia Enhancements.csv vs repo. Usage: node tools/compare-enhancements.js [--write] FACTION_ID...
// Matches by normalized name (accents stripped) within the faction's catalogue files (+ libraries). --write sets repo costs to Wahapedia.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'); const PT = '51b2-306e-1021-d207';
const args = process.argv.slice(2); const write = args.includes('--write'); const facs = args.filter(a => !a.startsWith('--'));
const rd = n => fs.readFileSync(path.join(ROOT, '.wahapedia', n + '.csv'), 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean).map(l => l.split('|'));
const [hdr, ...rows] = rd('Enhancements'); const H = Object.fromEntries(hdr.map((h, i) => [h, i]));
const Fac = rd('Factions').slice(1);
const norm = s => String(s).toLowerCase().replace(/\(aura\)/g, '').replace(/ø/g, 'o').replace(/^the /, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'").replace(/[^a-z0-9]/g, '').replace(/s$/, '');
const files = fs.readdirSync(ROOT).filter(f => f.endsWith('.json'));
const docs = {}; for (const f of files) { const raw = fs.readFileSync(path.join(ROOT, f), 'utf8'); docs[f] = { raw, json: JSON.parse(raw.replace(/^﻿/, '')), dirty: false }; }
// enhancement-like entries: priced upgrades inside a group whose name contains "Enhancement", or with category Enhancement
const enh = [];
for (const [f, d] of Object.entries(docs)) (function w(o, inEnh) {
  if (Array.isArray(o)) return o.forEach(x => w(x, inEnh)); if (!o || typeof o !== 'object') return;
  const isG = /enhancement/i.test(o.name || '');
  if (o.type === 'upgrade' && (inEnh || (o.categoryLinks || []).some(c => /enhancement/i.test(c.name || '')))) enh.push({ f, o });
  for (const k in o) w(o[k], inEnh || isG);
})(d.json, false);
const out = { diff: [], missing: [], ok: 0 };
for (const fid of facs) {
  const fac = Fac.find(r => r[0] === fid); const fname = fac ? fac[1] : fid;
  for (const r of rows.filter(r => r[H.faction_id] === fid)) {
    if (r[H.legend] && r[H.legend] !== 'false' && r[H.legend] !== '') { /* legends flag */ }
    const name = r[H.name], cost = +r[H.cost], det = r[H.detachment]; if (!cost) continue;
    const hits = enh.filter(e => norm(e.o.name) === norm(name));
    if (!hits.length) { out.missing.push(`${fname} / ${det} / ${name} (${cost})`); continue; }
    const vals = [...new Set(hits.map(h => +((h.o.costs || []).find(c => c.typeId === PT) || {}).value))];
    if (vals.length === 1 && vals[0] === cost) { out.ok++; continue; }
    out.diff.push(`${fname} / ${det} / ${name}: Wahapedia ${cost} | repo ${vals.join('/')} [${[...new Set(hits.map(h => h.f))].join(', ')}]`);
    if (write) for (const h of hits) { const c = (h.o.costs || []).find(c => c.typeId === PT); if (c && +c.value !== cost) { c.value = cost; docs[h.f].dirty = true; } }
  }
}
console.log(`OK ${out.ok}\nDIFF (${out.diff.length})` + (write ? ' — written' : ' — dry run')); out.diff.forEach(x => console.log('  ' + x));
console.log(`NOT FOUND (${out.missing.length})`); out.missing.forEach(x => console.log('  ' + x));
if (write) for (const [f, d] of Object.entries(docs)) if (d.dirty) {
  d.json.catalogue.revision = +d.json.catalogue.revision + 1; const ind = (d.raw.match(/\n( +)"/) || [, '  '])[1];
  fs.writeFileSync(path.join(ROOT, f), (d.raw.charCodeAt(0) === 0xFEFF ? '﻿' : '') + JSON.stringify(d.json, null, ind) + (d.raw.endsWith('\n') ? '\n' : ''));
  console.log('wrote ' + f + ' rev ' + d.json.catalogue.revision);
}
