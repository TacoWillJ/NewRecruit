// One-off (2026-12-26): rules fixes from re-checking the "gone" list against Wahapedia v1.7 + the GW app.
//  - Thunderhawk Gunship (SM, official FW): heavy cannon A10 Blast 2, turbo-laser A3 Blast 2 (GW app screenshot).
//  - Chaos Thunderhawk [Legends]: Hellstrike missile battery Anti-Fly 4+ (Wahapedia; same as the loyalist one in the app).
//  - Hell Talon [Legends] (World Eaters copy): twin lascannon + havoc launcher BS3+ and no Rapid Fire, as the CSM copy and
//    Wahapedia. Those two World Eaters weapons are shared with WE vehicles/Helbrute at BS4+ (correct for them), so the
//    Hell Talon gets private copies.
// usage: node tools/fix-legends-recheck-2026-12-26.js [--write]
const fs = require('fs');
const write = process.argv.includes('--write');
const walk = (o, fn) => { if (Array.isArray(o)) return o.forEach(x => walk(x, fn)); if (o && typeof o === 'object') { fn(o); for (const k in o) walk(o[k], fn); } };
const files = {};
const cat = f => (files[f] = files[f] || (() => { const raw = fs.readFileSync(f, 'utf8'); return { raw, doc: JSON.parse(raw) }; })()).doc.catalogue;
const setCh = (p, vals, log) => { for (const c of p.characteristics) if (c.name in vals && c.$text !== String(vals[c.name])) { log.push(`${p.name} ${c.name}: ${c.$text} → ${vals[c.name]}`); c.$text = String(vals[c.name]); } };
const byProfileId = (c, id) => { let hit; walk(c, o => { if (o.id === id && o.characteristics) hit = o; }); if (!hit) throw new Error('profile ' + id + ' not found'); return hit; };
const log = [];

// 1. loyalist Thunderhawk
{ const c = cat('Imperium - Space Marines.json');
  setCh(byProfileId(c, '3983-e80e-9b43-544e'), { A: '10', Keywords: 'Blast 2' }, log);
  setCh(byProfileId(c, 'd97c-3914-9bbf-7786'), { A: '3', Keywords: 'Blast 2' }, log); }

// 2. Chaos Thunderhawk
{ const c = cat('Library - Astartes Heresy Legends.json');
  const p = byProfileId(c, 'caa1-c0fb-3d0b-4da7');
  setCh(p, { Keywords: 'Anti-Fly 4+' }, log);
  walk(c, o => { if (o.name === 'Hellstrike missile array') { o.name = 'Hellstrike missile battery'; } });
  log.push('Chaos Thunderhawk: Hellstrike missile array → battery (name)'); }

// 3. World Eaters Hell Talon: private copies of the two shared weapons
{ const c = cat('Chaos - World Eaters.json');
  const talon = c.sharedSelectionEntries.find(e => e.name === 'Hell Talon [Legends]');
  const shared = new Map(c.sharedSelectionEntries.map(e => [e.id, e]));
  const FIX = { '0fc2-382a-b387-9634': { BS: '3+', Keywords: 'Twin-linked' }, '5df1-0d33-8cea-a191': { BS: '3+', Keywords: 'Blast' } };
  let seq = 0;
  const fresh = o => walk(o, n => { if (typeof n.id === 'string') n.id = `nflb-talon-we-${++seq}`; });
  walk(talon, o => {
    for (const k of ['selectionEntries', 'entryLinks']) (o[k] || []).forEach((l, i) => {
      if (!l || !l.targetId || !FIX[l.targetId]) return;
      const t = JSON.parse(JSON.stringify(shared.get(l.targetId))); fresh(t);
      const copy = { ...t, name: l.name, hidden: l.hidden ?? t.hidden };
      for (const key of ['constraints', 'modifiers', 'entryLinks']) if (l[key]) { copy[key] = [...(key === 'constraints' ? [] : (t[key] || [])), ...JSON.parse(JSON.stringify(l[key]))]; }
      walk(copy, n => { if (n.characteristics && /Weapons/.test(n.typeName || '')) setCh(n, FIX[l.targetId], log); });
      if (k === 'entryLinks') { o.entryLinks.splice(i, 1, null); (o.selectionEntries = o.selectionEntries || []).push(copy); }
      else o.selectionEntries[i] = copy;
    });
    if (o.entryLinks) o.entryLinks = o.entryLinks.filter(Boolean);
  }); }

console.log(log.map(s => '  - ' + s).join('\n'));
for (const [f, x] of Object.entries(files)) {
  x.doc.catalogue.revision = Number(x.doc.catalogue.revision) + 1;
  console.log(`  ${f} rev ${x.doc.catalogue.revision}`);
  if (write) fs.writeFileSync(f, JSON.stringify(x.doc, null, x.raw.match(/\n( +)"/)[1].length) + (x.raw.endsWith('\n') ? '\n' : ''));
}
console.log(write ? 'written' : 'dry run (pass --write)');
