// Bring GW [Legends] datasheets of factions whose 11e codex is out in step with GW's own 11e Legends datasheets
// (Wahapedia 11e CSVs in .wahapedia/): weapon profiles whose name and type (ranged/melee) match get GW's values.
// Only weapon profiles written inside the unit's own entry are touched (shared weapons are left alone).
// usage: node tools/sync-legends-weapons.js [--write] [--fac SM,AC,ORK]
const fs = require('fs');
const write = process.argv.includes('--write');
const fi = process.argv.indexOf('--fac'); const FAC = (fi > 0 ? process.argv[fi + 1] : 'SM,AC,ORK').split(',');
const W = '.wahapedia/';
const csv = f => fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).slice(1).filter(Boolean).map(l => l.split('|'));
const src = new Map(csv('Source.csv').map(r => [r[0], r[1]]));
const norm = s => String(s).toLowerCase().replace(/[’']/g, '').replace(/\[[^\]]*\]/g, ' ').replace(/➤/g, '').replace(/[–—]/g, '-').replace(/[^a-z0-9+]+/g, ' ').trim();
const ds = csv('Datasheets.csv').map(r => ({ id: r[0], name: r[1], fac: r[2], src: src.get(r[3]) || '' })).filter(d => /Legends/.test(d.src) && FAC.includes(d.fac));
const wg = {}; for (const r of csv('Datasheets_wargear.csv')) (wg[r[0]] = wg[r[0]] || []).push({ n: norm(r[4]), kw: r[5], R: r[6], t: r[7], A: r[8], sk: r[9], S: r[10], AP: r[11], D: r[12] });
const tc = w => w.replace(/^[a-z]/, c => c.toUpperCase()).replace(/-([a-z])/g, (m, c) => '-' + c.toUpperCase());
function kwFmt(wah, nr) {
  const have = new Map(String(nr || '').split(/,\s*/).filter(Boolean).map(k => [k.toLowerCase().replace(/twin linked/, 'twin-linked'), k]));
  return wah.split(/,\s*/).filter(Boolean).map(k => { const l = k.toLowerCase(); if (have.has(l)) return have.get(l);
    const [a, ...b] = k.split(':'); const head = a.toLowerCase().split(' ').map(tc).join(' ').replace('Twin-Linked', 'Twin-linked');
    return b.length ? `${head}:${b.join(':')}` : head; }).join(', ');
}
const val = (v, k) => { v = String(v); if (k === 'Range') return /melee/i.test(v) ? 'Melee' : `${v}"`; if (k === 'BS' || k === 'WS') return v === '-' ? 'N/A' : `${v}+`; return v; };
const same = (a, b, k) => String(a || '').replace(/[+"]/g, '').toLowerCase().replace(/^n\/a$/, '-') === String(b || '').replace(/[+"]/g, '').toLowerCase().replace(/^n\/a$/, '-');
// catalogues of the codex-out factions only (the AdM Termite keeps its own BS 4+)
const FILES = ['Imperium - Space Marines.json', 'Library - Astartes Heresy Legends.json', 'Imperium - Deathwatch.json', 'Imperium - Agents of the Imperium.json', 'Imperium - Adeptus Custodes.json', 'Orks.json'];
// left alone: the SM Termite drill lost Anti-Vehicle 3+ on Wahapedia only (the AdM drill keeps it): check the app
const SKIP = new Set(['termite drill']);
const files = FILES; let total = 0;
for (const f of files) {
  const raw = fs.readFileSync(f, 'utf8'); const doc = JSON.parse(raw); const cat = doc.catalogue; if (!cat) continue; const log = [];
  for (const e of cat.sharedSelectionEntries || []) {
    if (!/\[Legends\]/.test(e.name)) continue; const w = ds.find(d => norm(d.name) === norm(e.name)); if (!w) continue;
    (function g(o) { if (Array.isArray(o)) return o.forEach(g); if (!o || typeof o !== 'object') return;
      if (/^(Ranged|Melee) Weapons$/.test(o.typeName || '')) { const isM = o.typeName === 'Melee Weapons';
        const ww = (wg[w.id] || []).find(x => x.n === norm(o.name) && (x.t === 'Melee') === isM);
        if (ww && !SKIP.has(norm(o.name))) { const ch = k => o.characteristics.find(z => z.name === k) || (o.characteristics.push({ name: k, typeId: undefined, $text: '' }), o.characteristics[o.characteristics.length - 1]);
          const ch2 = []; for (const [k, v] of [['Range', ww.R], ['A', ww.A], [isM ? 'WS' : 'BS', ww.sk], ['S', ww.S], ['AP', ww.AP], ['D', ww.D]]) { const c = o.characteristics.find(z => z.name === k); if (c && !same(c.$text, val(v, k), k)) { ch2.push(`${k} ${c.$text}→${val(v, k)}`); c.$text = val(v, k); } }
          const kc = o.characteristics.find(z => z.name === 'Keywords'); const nk = kwFmt(ww.kw, kc && kc.$text);
          const kn = s => String(s || '').toLowerCase().replace(/twin linked/g, 'twin-linked').replace(/^-$/, '').split(/,\s*/).filter(Boolean).sort().join(',');
          if (kc && kn(kc.$text) !== kn(nk)) { ch2.push(`KW "${kc.$text || ''}"→"${nk}"`); kc.$text = nk; }
          if (ch2.length) log.push(`${e.name} / ${o.name}: ${ch2.join(', ')}`); } }
      for (const q in o) g(o[q]); })(e);
  }
  if (log.length) { cat.revision = Number(cat.revision) + 1; total += log.length; console.log(`## ${f} (rev ${cat.revision})\n  ` + log.join('\n  '));
    if (write) fs.writeFileSync(f, JSON.stringify(doc, null, raw.match(/\n( +)"/)[1].length) + (raw.endsWith('\n') ? '\n' : '')); }
}
console.log(`${total} weapon profile(s) ${write ? 'written' : 'to change (dry run, pass --write)'}`);
