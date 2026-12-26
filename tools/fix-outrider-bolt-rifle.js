// Outrider Squad (and Swiftclaws [NFLB], cloned from it) linked the shared Twin bolt rifle that carries the
// Captain on Bike's BS2+. 11e Outrider Squad datasheet: BS3+. Give each its own copy at 3+ (the shared one stays 2+).
// usage: node tools/fix-outrider-bolt-rifle.js [--write]
const fs = require('fs');
const write = process.argv.includes('--write');
const SHARED = '3451-a59-ad9d-cc65';
const sm = JSON.parse(fs.readFileSync('Imperium - Space Marines.json', 'utf8')).catalogue;
const src = sm.sharedSelectionEntries.find(e => e.id === SHARED);
for (const [file, unit, tag] of [['Imperium - Space Marines.json', 'Outrider Squad', 'outrider'], ['Imperium - Space Wolves.json', 'Swiftclaws [NFLB]', 'swiftclaws']]) {
  const raw = fs.readFileSync(file, 'utf8'); const doc = JSON.parse(raw); const cat = doc.catalogue;
  const u = cat.sharedSelectionEntries.find(e => e.name === unit); let n = 0, k = 0;
  (function w(o) { if (Array.isArray(o)) { o.forEach((l, i) => { if (l && l.targetId === SHARED && l.type === 'selectionEntry') {
      const c = JSON.parse(JSON.stringify(src)); (function f(x) { if (Array.isArray(x)) return x.forEach(f); if (x && typeof x === 'object') { if (typeof x.id === 'string') x.id = `nflb-${tag}-tbr-${++k}`; for (const q in x) f(x[q]); } })(c);
      for (const q of ['constraints', 'modifiers', 'sortIndex', 'hidden']) if (l[q] !== undefined) c[q] = JSON.parse(JSON.stringify(l[q]));
      (function f(x) { if (Array.isArray(x)) return x.forEach(f); if (x && typeof x === 'object') { if (x.typeName === 'Ranged Weapons') x.characteristics.find(z => z.name === 'BS').$text = '3+'; for (const q in x) f(x[q]); } })(c);
      o[i] = c; n++; } else w(l); }); } else if (o && typeof o === 'object') for (const q in o) w(o[q]); })(u);
  if (n) cat.revision = Number(cat.revision) + 1;
  console.log(`${unit}: ${n} link(s) → own Twin bolt rifle at BS3+ (${file} rev ${cat.revision})`);
  if (write && n) fs.writeFileSync(file, JSON.stringify(doc, null, raw.match(/\n( +)"/)[1].length) + (raw.endsWith('\n') ? '\n' : ''));
}
console.log(write ? 'written' : 'dry run (pass --write)');
