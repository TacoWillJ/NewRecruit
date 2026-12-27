// Ability text of GW [Legends] datasheets of the codex-out factions (SM, Custodes, Orks) in step with GW's 11e
// Legends datasheets (Wahapedia 11e CSVs). Same-named abilities get GW's text; GW abilities the entry lacks are added
// (RENAME: an old ability GW replaced is renamed and re-worded instead). Profile conventions (Leader, Transport,
// Invulnerable Save, Damaged) are left alone. usage: node tools/sync-legends-abilities.js [--write]
const fs = require('fs');
const { conv } = require('./wahapedia-text');
const write = process.argv.includes('--write');
const W = '.wahapedia/';
const csv = f => fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).slice(1).filter(Boolean).map(l => l.split('|'));
const src = new Map(csv('Source.csv').map(r => [r[0], r[1]]));
const norm = s => String(s).toLowerCase().replace(/[’']/g, '').replace(/\[[^\]]*\]/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9+]+/g, ' ').trim();
const FAC = ['SM', 'AC', 'ORK'];
const FILES = ['Imperium - Space Marines.json', 'Library - Astartes Heresy Legends.json', 'Imperium - Deathwatch.json', 'Imperium - Agents of the Imperium.json', 'Imperium - Adeptus Custodes.json', 'Orks.json'];
const ABIL_TYPE = '9cc3-6d83-4dd3-9b64', DESC_TYPE = '9b8f-694b-e5e-b573';
// [unit, old NR name, GW name]: GW replaced or renamed the ability
const RENAME = [['Whirlwind [Legends]', 'Pinning Bombardment', 'Punishing Bombardment'], ['Relic Razorback [Legends]', 'Fire Support', 'Fire Supprt'],
  ['Centurion Assault Squad [Legends]', 'Centurion Assault Launchers', 'Centurion Assault Launcher']];
const GWNAME_FIX = { 'Fire Supprt': 'Fire Support' }; // GW typo: keep NR's spelling
const ds = csv('Datasheets.csv').map(r => ({ id: r[0], name: r[1], fac: r[2], src: src.get(r[3]) || '' })).filter(d => /Legends/.test(d.src) && FAC.includes(d.fac));
const ab = {}; for (const r of csv('Datasheets_abilities.csv')) if (r[4]) (ab[r[0]] = ab[r[0]] || []).push({ n: norm(r[4]), name: r[4], d: r[5] });
const flat = s => String(s).toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
let total = 0;
for (const f of FILES) {
  const raw = fs.readFileSync(f, 'utf8'); const doc = JSON.parse(raw); const cat = doc.catalogue; const log = [];
  for (const e of cat.sharedSelectionEntries || []) {
    if (!/\[Legends\]/.test(e.name)) continue; const w = ds.find(d => norm(d.name) === norm(e.name)); if (!w) continue;
    const nr = []; (function g(o) { if (Array.isArray(o)) return o.forEach(g); if (!o || typeof o !== 'object') return; if (o.typeName === 'Abilities' && o.characteristics) nr.push(o); for (const q in o) g(o[q]); })(e);
    for (const [u, from, to] of RENAME) if (u === e.name) for (const p of nr) if (norm(p.name) === norm(from)) { const nn = GWNAME_FIX[to] || to; if (p.name !== nn) { log.push(`${e.name}: rename ${p.name} → ${nn}`); p.name = nn; } p._gw = to; }
    let k = 0;
    for (const a of ab[w.id] || []) {
      const ps = nr.filter(p => norm(p._gw || p.name) === a.n); const txt = conv(a.d);
      if (ps.length) { for (const p of ps) { const c = p.characteristics[0]; if (flat(c.$text) !== flat(txt)) { log.push(`${e.name} / ${p.name}: text → GW 11e`); c.$text = txt; }
          // GW puts the frequency in the name: keep it there when the text no longer says it
          const fq = (a.name.match(/\([^)]*\)\s*$/) || [])[0]; if (fq && !p.name.includes(fq.trim()) && !/\[Aura\]/.test(p.name)) { const nn = p.name.replace(/\s*$/, ' ') + fq.trim(); log.push(`${e.name}: rename ${p.name} → ${nn}`); p.name = nn; } } }
      else { const name = GWNAME_FIX[a.name] || a.name; (e.profiles = e.profiles || []).push({ name, id: `nflb-lgab-${e.id}-${++k}`, hidden: false, typeId: ABIL_TYPE, typeName: 'Abilities', characteristics: [{ name: 'Description', typeId: DESC_TYPE, $text: txt }] }); log.push(`${e.name}: + ${name}`); }
    }
    for (const p of nr) delete p._gw;
  }
  if (log.length) { cat.revision = Number(cat.revision) + 1; total += log.length; console.log(`## ${f} (rev ${cat.revision})\n  ` + log.join('\n  '));
    if (write) fs.writeFileSync(f, JSON.stringify(doc, null, raw.match(/\n( +)"/)[1].length) + (raw.endsWith('\n') ? '\n' : '')); }
}
console.log(`${total} change(s) ${write ? 'written' : '(dry run, pass --write)'}`);
