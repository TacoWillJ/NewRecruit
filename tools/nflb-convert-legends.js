// Convert leftover [Legends] entries that GW dropped in 11e into NFLB units, in step with 11e (the Spartan pattern,
// tools/nflb-spartan.js, made reusable). Specs live in tools/nflb-convert-specs.js; each says what to change.
// For each spec: find the shared entry, rename it "<Name> [NFLB]", drop the Show-Legends gate, give it PRIVATE copies
// of any shared weapon entry it changes (shared weapons are used by many units), patch profiles, swap abilities,
// rename every link to it in every catalogue, bump revisions.
// usage: node tools/nflb-convert-legends.js [--write] [Spec name ...]
const fs = require('fs');
const specs = require('./nflb-convert-specs');
const write = process.argv.includes('--write');
const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
const SHOW_LEGENDS = '9ed-cbf4-bfe5-90bf';
const ABIL_TYPE = '9cc3-6d83-4dd3-9b64', DESC_TYPE = '9b8f-694b-e5e-b573';

const files = {};
const load = f => (files[f] = files[f] || (() => { const raw = fs.readFileSync(f, 'utf8'); return { raw, doc: JSON.parse(raw), dirty: false }; })());
const walk = (o, fn) => { if (Array.isArray(o)) return o.forEach(x => walk(x, fn)); if (o && typeof o === 'object') { fn(o); for (const k in o) walk(o[k], fn); } };
const lc = s => String(s || '').replace(/^➤\s*/, '').toLowerCase();
const allJson = fs.readdirSync('.').filter(f => f.endsWith('.json'));
const gst = JSON.parse(fs.readFileSync('Warhammer 40,000.json', 'utf8')).gameSystem;
const gstCat = name => (gst.categoryEntries || []).find(c => c.name === name);

for (const s of specs.filter(x => !only.length || only.includes(x.name))) {
  const x = load(s.file); const cat = x.doc.catalogue; const log = [];
  const e = cat.sharedSelectionEntries.find(v => v.name === s.legend);
  if (!e) { console.log(`SKIP ${s.name}: "${s.legend}" not in ${s.file} (already converted?)`); continue; }
  const id = e.id; const NEW = `${s.name} [NFLB]`; const tag = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  let seq = 0; const nid = () => `nflb-${tag}-${++seq}`;
  e.name = NEW;
  const n0 = (e.modifiers || []).length;
  e.modifiers = (e.modifiers || []).filter(m => !JSON.stringify(m.conditions || []).includes(SHOW_LEGENDS));
  if (e.modifiers.length < n0) log.push('always visible (no Show Legends gate)');
  if (s.unhide && e.hidden) { e.hidden = false; log.push('unhidden (BSData kept it hidden)'); }
  for (const k of s.addCategories || []) { const c = gstCat(k); if (c && !e.categoryLinks.some(l => l.targetId === c.id)) { e.categoryLinks.push({ name: k, id: nid(), primary: false, targetId: c.id }); log.push(`+ ${k.toUpperCase()} keyword`); } }

  // private copies of shared weapon entries named in s.weapons
  const shared = new Map(cat.sharedSelectionEntries.map(v => [v.id, v]));
  const fresh = o => walk(o, n => { if (typeof n.id === 'string') n.id = nid(); });
  const materialize = o => {
    if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { const l = o[i];
      if (l && l.type === 'selectionEntry' && l.targetId && shared.has(l.targetId) && s.weapons && s.weapons[lc(l.name)]) {
        const t = JSON.parse(JSON.stringify(shared.get(l.targetId))); fresh(t);
        const copy = { ...t, name: l.name, hidden: l.hidden ?? t.hidden };
        if (l.constraints) copy.constraints = JSON.parse(JSON.stringify(l.constraints));
        if (l.modifiers) copy.modifiers = [...(t.modifiers || []), ...JSON.parse(JSON.stringify(l.modifiers))];
        if (l.entryLinks) copy.entryLinks = [...(t.entryLinks || []), ...JSON.parse(JSON.stringify(l.entryLinks))];
        if (l.sortIndex !== undefined) copy.sortIndex = l.sortIndex;
        fresh({ a: copy.constraints, b: copy.modifiers });
        o[i] = copy; log.push(`${l.name}: private copy`);
      } else materialize(l); } }
    else if (o && typeof o === 'object') for (const k in o) materialize(o[k]);
  };
  materialize(e.selectionEntries); materialize(e.selectionEntryGroups); materialize(e.entryLinks);

  // patch profiles on the entry (inline now)
  walk(e, n => {
    if (!n.characteristics || !n.typeName) return;
    const set = vals => { for (const c of n.characteristics) if (c.name in vals && String(c.$text) !== String(vals[c.name])) { log.push(`${n.name} ${c.name}: ${c.$text} → ${vals[c.name]}`); c.$text = String(vals[c.name]); } };
    if (/Weapons/.test(n.typeName) && s.weapons && s.weapons[lc(n.name)]) {
      const [Range, A, sk, S, AP, D, Keywords] = s.weapons[lc(n.name)];
      set({ Range, A, [n.typeName === 'Melee Weapons' ? 'WS' : 'BS']: sk, S, AP, D, Keywords });
    }
    if (/Weapons/.test(n.typeName)) for (const c of n.characteristics) if (c.name === 'Keywords' && c.$text === undefined) c.$text = '';
    if (n.typeName === 'Unit') { if (s.stats) set(s.stats); n.name = n.name.replace(/\s*\[Legends\]/, ''); }
    if (n.typeName === 'Transport' && s.transport) set({ Capacity: s.transport });
    if (s.renameWeapons && /Weapons/.test(n.typeName) && s.renameWeapons[n.name]) { log.push(`${n.name} → ${s.renameWeapons[n.name]}`); n.name = s.renameWeapons[n.name]; }
  });
  if (s.renameWeapons) walk(e, n => { if (!n.characteristics && n.type === 'upgrade' && s.renameWeapons[n.name]) n.name = s.renameWeapons[n.name]; });

  // abilities: drop listed infoLinks / own profiles, add new own ability profiles
  // dropRules: shared rule/profile links (infoLinks); dropAbilities: the entry's own ability profiles
  const rx = list => new RegExp(`^(${(list || []).map(a => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') || '$^'})`);
  const dropR = rx(s.dropRules), dropA = rx(s.dropAbilities);
  e.infoLinks = (e.infoLinks || []).filter(l => !dropR.test(l.name));
  e.profiles = (e.profiles || []).filter(p => !dropA.test(p.name) && !/^NFLB Homebrew/.test(p.name));
  for (const [name, text] of [...(s.abilities || []), ['NFLB Homebrew', s.note]]) {
    e.profiles.push({ name, id: nid(), hidden: false, typeId: ABIL_TYPE, typeName: 'Abilities', characteristics: [{ name: 'Description', $text: text, typeId: DESC_TYPE }] });
  }
  if (s.abilities) log.push(`abilities: ${s.abilities.map(a => a[0]).join(', ')}`);
  x.dirty = true;

  // rename links everywhere
  const linkers = [];
  for (const f of allJson) { const y = f === s.file ? x : (fs.readFileSync(f, 'utf8').includes(`"${id}"`) ? load(f) : null); if (!y) continue;
    let n = 0; walk(y.doc.catalogue || y.doc.gameSystem, o => { if (o.targetId === id && o.name === s.legend) { o.name = NEW; n++; } });
    if (n) { y.dirty = true; linkers.push(`${f.replace('.json', '')} (${n})`); } }
  const pts = (e.costs || []).find(c => c.name === 'pts');
  console.log(`${NEW}: ${pts && pts.value} pts — links: ${linkers.join(', ')}`);
  console.log([...new Set(log)].map(t => '  - ' + t).join('\n'));
}
for (const [f, y] of Object.entries(files)) if (y.dirty) {
  y.doc.catalogue.revision = Number(y.doc.catalogue.revision) + 1;
  console.log(`  ${f} rev ${y.doc.catalogue.revision}`);
  if (write) fs.writeFileSync(f, JSON.stringify(y.doc, null, y.raw.match(/\n( +)"/)[1].length) + (y.raw.endsWith('\n') ? '\n' : ''));
}
console.log(write ? 'written' : 'dry run (pass --write)');
