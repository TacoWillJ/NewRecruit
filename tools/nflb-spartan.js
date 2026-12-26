// One-off (2026-12-26): GW dropped the Spartan from 11e Legends (not in Wahapedia 11e; Typhon/Cerberus on the same
// hull are still Legends). NFLB keeps it: the shared "Spartan [Legends]" entry in the Heresy Legends library
// (linked from Space Marines + CSM/DG/TS/WE) becomes "Spartan Assault Tank [NFLB]", always visible, in step with 11e:
//   hull = Typhon/Cerberus 11e Legends (M10 T12 Sv2+ W18 Ld6+ OC6, Damaged 6, Deadly Demise D6, FRAME keyword)
//   quad lascannon / laser destroyer = 11e Falchion profiles; other guns = 11e codex/Land Raider profiles
//   Assault Ramp = 11e Land Raider wording. Points stay on GW's last Legends cost (300).
// usage: node tools/nflb-spartan.js [--write]
const fs = require('fs');
const write = process.argv.includes('--write');
const LIB = 'Library - Astartes Heresy Legends.json';
const LINKERS = ['Imperium - Space Marines.json', 'Chaos - Chaos Space Marines.json', 'Chaos - Death Guard.json', 'Chaos - Thousand Sons.json', 'Chaos - World Eaters.json'];
const ID = '7b3a-9a63-6200-ec7';
const NAME = 'Spartan Assault Tank [NFLB]';
const SHOW_LEGENDS = '9ed-cbf4-bfe5-90bf';
const FRAME = 'nflb-frame-kw'; // filled below from the game system

const load = f => { const raw = fs.readFileSync(f, 'utf8'); return { f, raw, doc: JSON.parse(raw) }; };
const save = x => { const ind = x.raw.match(/\n( +)"/)[1].length; x.doc.catalogue.revision = Number(x.doc.catalogue.revision) + 1;
  if (write) fs.writeFileSync(x.f, JSON.stringify(x.doc, null, ind) + (x.raw.endsWith('\n') ? '\n' : '')); return x.doc.catalogue.revision; };
const walk = (o, fn) => { if (Array.isArray(o)) return o.forEach(x => walk(x, fn)); if (o && typeof o === 'object') { fn(o); for (const k in o) walk(o[k], fn); } };
const set = (p, vals) => { for (const c of p.characteristics) if (c.name in vals) c.$text = String(vals[c.name]); };

// 11e profiles: Range, A, BS/WS, S, AP, D, Keywords
const W = {
  'quad lascannon': ['48"', 4, '3+', 12, -3, 'D3+3', ''],
  'laser destroyer': ['72"', 2, '3+', 14, -3, 'D6+3', 'Heavy'],
  'twin heavy bolter': ['36"', 3, '3+', 5, -1, 2, 'Rapid Fire 2, Sustained Hits 1, Twin-linked'],
  'twin heavy flamer': ['12"', 3, '-', 5, -1, 1, 'Blast 2, Torrent, Twin-linked'],
  'heavy bolter': ['36"', 3, '3+', 5, -1, 2, 'Rapid Fire 2, Sustained Hits 1'],
  'heavy flamer': ['12"', 3, '-', 5, -1, 1, 'Blast 2, Torrent'],
  'multi-melta': ['18"', 2, '3+', 10, -3, 'D3+2', 'Melta 3'],
  'storm bolter': ['24"', 2, '3+', 5, -1, 1, 'Rapid Fire 2'],
  'armoured tracks': ['Melee', 6, '4+', 8, 0, 1, ''],
};

const lib = load(LIB);
const cat = lib.doc.catalogue;
const e = cat.sharedSelectionEntries.find(x => x.id === ID);
if (!e) throw new Error('Spartan entry not found (already converted?)');
const gst = JSON.parse(fs.readFileSync('Warhammer 40,000.json', 'utf8')).gameSystem; // Frame = b927-8eeb-7cc3-8dec
const frameCat = (gst.categoryEntries || []).find(c => c.name === 'Frame');
const changes = [];

e.name = NAME;
const before = (e.modifiers || []).length;
e.modifiers = (e.modifiers || []).filter(m => !JSON.stringify(m.conditions || []).includes(SHOW_LEGENDS));
if (e.modifiers.length < before) changes.push('always visible (no Show Legends gate)');
if (frameCat && !e.categoryLinks.some(c => c.targetId === frameCat.id)) {
  e.categoryLinks.push({ name: 'Frame', id: 'nflb-spartan-frame', primary: false, targetId: frameCat.id }); changes.push('+ FRAME keyword');
}

// shared weapon entries (heavy bolter etc. are used by many Heresy Legends units): give the Spartan its own copy
// of each, so the 11e profiles change only the Spartan. The link's own constraints/modifiers/entryLinks are kept.
const shared = new Map((cat.sharedSelectionEntries || []).map(x => [x.id, x]));
let seq = 0;
const freshIds = o => walk(o, n => { if (typeof n.id === 'string' && !n.targetId) n.id = `nflb-spartan-${++seq}`; else if (n.targetId && typeof n.id === 'string') n.id = `nflb-spartan-${++seq}`; });
const materialize = o => {
  if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) {
    const l = o[i];
    if (l && l.type === 'selectionEntry' && l.targetId && shared.has(l.targetId) && W[(l.name || '').toLowerCase()]) {
      const t = JSON.parse(JSON.stringify(shared.get(l.targetId)));
      freshIds(t);
      const copy = { ...t, name: l.name, hidden: l.hidden ?? t.hidden };
      if (l.constraints) copy.constraints = JSON.parse(JSON.stringify(l.constraints));
      if (l.modifiers) copy.modifiers = [...(t.modifiers || []), ...JSON.parse(JSON.stringify(l.modifiers))];
      if (l.entryLinks) copy.entryLinks = [...(t.entryLinks || []), ...JSON.parse(JSON.stringify(l.entryLinks))];
      if (l.sortIndex !== undefined) copy.sortIndex = l.sortIndex;
      freshIds({ x: [copy.constraints, copy.modifiers] });
      o[i] = copy; changes.push(`${l.name}: private copy`);
    } else materialize(l);
  } } else if (o && typeof o === 'object') for (const k in o) materialize(o[k]);
};
materialize(e.selectionEntries); materialize(e.selectionEntryGroups); materialize(e.entryLinks);

// weapons: now all inline on the Spartan
const visit = o => walk(o, n => {
  if (!n.characteristics || !n.typeName) return;
  const key = n.name.replace(/^➤\s*/, '').toLowerCase();
  if ((n.typeName === 'Ranged Weapons' || n.typeName === 'Melee Weapons') && W[key]) {
    const [Range, A, sk, S, AP, D, Keywords] = W[key];
    set(n, { Range, A, [n.typeName === 'Melee Weapons' ? 'WS' : 'BS']: sk, S, AP, D, Keywords }); changes.push(`${n.name}: 11e profile`);
  }
  if (n.typeName === 'Unit') { set(n, { M: '10"', T: 12, Sv: '2+', W: 18, LD: '6+', OC: 6 }); n.name = 'Spartan Assault Tank'; }
  if (n.typeName === 'Transport') set(n, { Capacity: 'This model has a transport capacity of 28 Infantry models from your army\'s Faction. Each Jump Pack, Wulfen, Gravis, Terminator or Possessed model takes up the space of 2 models; each Centurion or Obliterator model takes up the space of 3 models.' });
});
visit(e);

// abilities: Damaged 6 (11e wording), Assault Ramp (11e Land Raider wording) as the unit's own profiles
e.infoLinks = (e.infoLinks || []).filter(l => !/^Damaged|^Assault Ramp/.test(l.name));
e.profiles = (e.profiles || []).filter(p => !/^Damaged|^Assault Ramp|^NFLB/.test(p.name));
const abil = (id, name, text) => ({ name, id, hidden: false, typeId: '9cc3-6d83-4dd3-9b64', typeName: 'Abilities',
  characteristics: [{ name: 'Description', $text: text, typeId: '9b8f-694b-e5e-b573' }] });
e.profiles.push(
  abil('nflb-spartan-damaged', 'Damaged 6', 'While this model has 6 or fewer wounds remaining, it is damaged: while a model is damaged, its attacks have -1 to hit rolls.'),
  abil('nflb-spartan-ramp', 'Assault Ramp', 'In your Movement phase, when this unit ends a normal move, units embarked within this unit can make an assault disembark move.'),
  abil('nflb-spartan-note', 'NFLB Homebrew', 'GW dropped the Spartan from 11th edition Legends. NFLB keeps it: hull as the 11e Typhon/Cerberus Legends (same chassis), quad lascannons and laser destroyers as the 11e Falchion, other weapons as the 11e codex, Assault Ramp as the 11e Land Raider. Points stay on GW\'s last Legends cost.'));
changes.push('Damaged 6 + Assault Ramp in 11e wording', 'NFLB note');
const pts = (e.costs || []).find(c => c.name === 'pts');
console.log(`${NAME}: ${pts && pts.value} pts`);
console.log([...new Set(changes)].map(s => '  - ' + s).join('\n'));
console.log(`  ${LIB} rev ${save(lib)}`);

// rename the links in every catalogue that offers it
for (const f of LINKERS) {
  const x = load(f); let n = 0;
  walk(x.doc.catalogue, o => { if (o.targetId === ID && /Spartan/.test(o.name || '')) { o.name = NAME; n++; } });
  if (n) console.log(`  ${f}: ${n} link(s) renamed, rev ${save(x)}`);
}
console.log(write ? 'written' : 'dry run (pass --write)');
