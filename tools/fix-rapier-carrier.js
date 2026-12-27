// Rapier Carrier [Legends] (Library - Astartes Heresy Legends) in step with the 11e Space Marines Legends datasheet
// (Wahapedia 11e v1.7): its weapons are private entries, so patch them in place.
// usage: node tools/fix-rapier-carrier.js [--write]
const fs = require('fs');
const write = process.argv.includes('--write');
const FILE = 'Library - Astartes Heresy Legends.json';
const W = { // name → [Range, A, BS/WS, S, AP, D, Keywords]
  'Boltgun': ['24"', 1, '3+', 5, -1, 1, 'Rapid Fire 1'],
  'Graviton cannon': ['36"', 3, '3+', 6, -2, 2, 'Anti-Vehicle 2+, Blast 2, Heavy'],
  'Laser destroyer': ['72"', 2, '3+', 14, -3, 'D6+3', 'Heavy'],
  'Quad heavy bolter': ['36"', 6, '3+', 5, -1, 2, 'Heavy, Rapid Fire 2, Sustained Hits 1, Twin-linked'],
  '➤ Quad launcher - shatter shells': ['24"', 4, '3+', 9, -2, 3, 'Heavy'],
  '➤ Quad launcher - thunderfire shells': ['60"', 'D3+6', '3+', 5, 0, 1, 'Blast 1, Heavy, Indirect Fire'],
  'Close combat weapon': ['Melee', 2, '3+', 4, 0, 1, ''],
};
const raw = fs.readFileSync(FILE, 'utf8'); const doc = JSON.parse(raw); const cat = doc.catalogue;
const e = cat.sharedSelectionEntries.find(x => x.name === 'Rapier Carrier [Legends]');
const log = [];
(function w(o) { if (Array.isArray(o)) return o.forEach(w); if (!o || typeof o !== 'object') return;
  if (/Weapons$/.test(o.typeName || '') && W[o.name]) {
    const keys = ['Range', 'A', o.typeName === 'Melee Weapons' ? 'WS' : 'BS', 'S', 'AP', 'D', 'Keywords'];
    keys.forEach((k, i) => { const c = o.characteristics.find(z => z.name === k); const v = String(W[o.name][i]); if (c && c.$text !== v) { log.push(`${o.name} ${k}: ${c.$text} → ${v}`); c.$text = v; } });
  }
  for (const q in o) w(o[q]); })(e);
// 11e calls the melee profile "Armoured hull"
(function w(o) { if (Array.isArray(o)) return o.forEach(w); if (!o || typeof o !== 'object') return; if (o.name === 'Close combat weapon') { o.name = 'Armoured hull'; log.push('Close combat weapon → Armoured hull'); } for (const q in o) w(o[q]); })(e);
if (log.length) cat.revision = Number(cat.revision) + 1;
console.log(log.join('\n') + `\n${FILE} rev ${cat.revision}`);
if (write && log.length) fs.writeFileSync(FILE, JSON.stringify(doc, null, raw.match(/\n( +)"/)[1].length) + (raw.endsWith('\n') ? '\n' : ''));
console.log(write ? 'written' : 'dry run (pass --write)');
