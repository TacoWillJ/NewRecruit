// Legends sweep part 2 (2026-12-26), after GW's 11e Legends for the codex-out factions (user checked the app):
//  - the 5 BSData Sicaran variants → GW's single 11e "Sicaran" Legends datasheet (180 pts, Armoured Spearhead, FRAME,
//    GW weapon profiles); they stay [Legends] (one entry per turret so New Recruit keeps the model names)
//  - "Tarantula Air Defense Battery [Legends]" → GW's spelling "Defence" (so the sync-legends-* tools match it)
//  - entries the user chose to play as an 11e datasheet (sheet "M") are hidden: GW dropped them
// usage: node tools/legends-sweep-p2.js [--write]   (re-runnable: already-done steps report nothing)
const fs = require('fs');
const { conv } = require('./wahapedia-text');
const write = process.argv.includes('--write');
const W = '.wahapedia/';
const csv = f => fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).slice(1).filter(Boolean).map(l => l.split('|'));
const norm = s => String(s).toLowerCase().replace(/[’']/g, '').replace(/➤/g, '').replace(/[–—]/g, '-').replace(/[^a-z0-9+]+/g, ' ').trim();
const walk = (o, fn) => { if (Array.isArray(o)) return o.forEach(x => walk(x, fn)); if (o && typeof o === 'object') { fn(o); for (const k in o) walk(o[k], fn); } };
const ABIL_TYPE = '9cc3-6d83-4dd3-9b64', DESC_TYPE = '9b8f-694b-e5e-b573';
const files = {}; const load = f => (files[f] = files[f] || (() => { const raw = fs.readFileSync(f, 'utf8'); return { raw, doc: JSON.parse(raw), log: [] }; })());
const gst = JSON.parse(fs.readFileSync('Warhammer 40,000.json', 'utf8')).gameSystem;
const FRAME = gst.categoryEntries.find(c => c.name === 'Frame');

// 1. Sicaran
const ds = csv('Datasheets.csv').find(r => r[1] === 'Sicaran' && r[2] === 'SM');
const wg = csv('Datasheets_wargear.csv').filter(r => r[0] === ds[0]);
const ab = csv('Datasheets_abilities.csv').find(r => r[0] === ds[0] && r[4]);
const pts = +csv('Datasheets_models_cost.csv').find(r => r[0] === ds[0] && /^\d+$/.test(r[3]))[3];
{ const x = load('Library - Astartes Heresy Legends.json');
  for (const e of x.doc.catalogue.sharedSelectionEntries.filter(v => /^Sicaran .*\[Legends\]$/.test(v.name))) {
    const c = e.costs.find(k => k.name === 'pts'); if (+c.value !== pts) { x.log.push(`${e.name}: ${c.value} → ${pts} pts`); c.value = pts; }
    const keep = (e.profiles || []).filter(p => p.typeName !== 'Abilities' || /^(Damaged|Invulnerable)/.test(p.name));
    const had = (e.profiles || []).filter(p => p.typeName === 'Abilities' && !/^(Damaged|Invulnerable)/.test(p.name));
    const txt = conv(ab[5]);
    if (!(had.length === 1 && had[0].name === ab[4] && had[0].characteristics[0].$text === txt)) {
      x.log.push(`${e.name}: abilities ${had.map(p => p.name).join(', ') || '-'} → ${ab[4]} (GW 11e)`);
      e.profiles = [...keep, { name: ab[4], id: `nflb-sicaran-${e.id}-ab`, hidden: false, typeId: ABIL_TYPE, typeName: 'Abilities', characteristics: [{ name: 'Description', typeId: DESC_TYPE, $text: txt }] }];
    }
    if (FRAME && !e.categoryLinks.some(l => l.targetId === FRAME.id)) { e.categoryLinks.push({ name: 'Frame', id: `nflb-sicaran-${e.id}-frame`, primary: false, targetId: FRAME.id }); x.log.push(`${e.name}: + FRAME keyword`); }
    // shared weapons the Sicaran links to (hunter-killer, storm bolter, sponson lascannons) are on old profiles and are
    // shared with other units: give the Sicaran private copies, then patch them like its own weapons
    const sh = new Map(x.doc.catalogue.sharedSelectionEntries.map(v => [v.id, v])); let q = 0;
    const gwName = t => { let hit = false; walk(t, n => { if (/^(Ranged|Melee) Weapons$/.test(n.typeName || '') && wg.some(r => norm(r[4]) === norm(n.name))) hit = true; }); return hit; };
    (function mat(o) { if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { const l = o[i];
        if (l && l.type === 'selectionEntry' && l.targetId && sh.has(l.targetId) && gwName(sh.get(l.targetId))) {
          const t = JSON.parse(JSON.stringify(sh.get(l.targetId))); walk(t, n => { if (typeof n.id === 'string') n.id = `nflb-sicaran-${e.id}-${++q}`; });
          const copy = { ...t, name: l.name, hidden: l.hidden ?? t.hidden };
          for (const k of ['constraints', 'modifiers']) if (l[k]) { copy[k] = JSON.parse(JSON.stringify(l[k])); walk(copy[k], n => { if (typeof n.id === 'string') n.id = `nflb-sicaran-${e.id}-${++q}`; }); }
          if (l.sortIndex !== undefined) copy.sortIndex = l.sortIndex; o[i] = copy; x.log.push(`${e.name}: ${l.name} private copy`);
        } else mat(l); } } else if (o && typeof o === 'object') for (const k in o) mat(o[k]); })([e.selectionEntries, e.selectionEntryGroups, e.entryLinks]);
    walk(e, n => { if (!/^(Ranged|Melee) Weapons$/.test(n.typeName || '')) return; const isM = n.typeName === 'Melee Weapons';
      const w = wg.find(r => norm(r[4]) === norm(n.name) && (r[7] === 'Melee') === isM); if (!w) return;
      const set = { Range: isM ? 'Melee' : `${w[6]}"`, A: w[8], [isM ? 'WS' : 'BS']: `${w[9]}+`, S: w[10], AP: w[11], D: w[12] };
      for (const ch of n.characteristics) if (ch.name in set && String(ch.$text) !== set[ch.name]) { x.log.push(`${e.name} / ${n.name} ${ch.name}: ${ch.$text} → ${set[ch.name]}`); ch.$text = set[ch.name]; }
      const kc = n.characteristics.find(z => z.name === 'Keywords'); const nk = w[5].split(/,\s*/).filter(Boolean).map(k => k.toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase())).join(', ');
      if (kc && String(kc.$text || '').toLowerCase().split(/,\s*/).sort().join() !== nk.toLowerCase().split(/,\s*/).sort().join()) { x.log.push(`${e.name} / ${n.name} KW: "${kc.$text || ''}" → "${nk}"`); kc.$text = nk; } });
  } }

// 1b. Tyrannic War Veterans [NFLB]: 11e bolt profiles, keeping their Anti-Tyranids 4+ (the converter left these alone)
{ const x = load('Imperium - Ultramarines.json'); const e = x.doc.catalogue.sharedSelectionEntries.find(v => v.name === 'Tyrannic War Veterans [NFLB]');
  const P = { 'bolt pistol': { Range: '12"', A: '1', S: '5', AP: '-1', D: '1', Keywords: 'Anti-Tyranids 4+, Close-quarters' }, boltgun: { Range: '24"', A: '1', S: '5', AP: '-1', D: '1', Keywords: 'Anti-Tyranids 4+, Rapid Fire 1' } };
  if (e) walk(e, n => { const v = /Weapons$/.test(n.typeName || '') && P[norm(n.name)]; if (!v) return;
    for (const ch of n.characteristics) if (ch.name in v && ch.$text !== v[ch.name]) { x.log.push(`TWV ${n.name} ${ch.name}: ${ch.$text} → ${v[ch.name]}`); ch.$text = v[ch.name]; } }); }

// 1c. Land Speeder Storm [NFLB]: BSData gave it no points at all; GW's last (10e Legends) cost was 70
{ const x = load('Imperium - Space Marines.json'); const e = x.doc.catalogue.sharedSelectionEntries.find(v => v.name === 'Land Speeder Storm [NFLB]');
  if (e && !(e.costs || []).some(k => k.typeId === '51b2-306e-1021-d207' && +k.value)) { e.costs = [...(e.costs || []).filter(k => k.typeId !== '51b2-306e-1021-d207'), { name: 'pts', typeId: '51b2-306e-1021-d207', value: 70 }]; x.log.push('Land Speeder Storm [NFLB]: 0 → 70 pts (GW\'s last cost)'); } }

// 2. Tarantula spelling (entry + every link)
{ const OLD = 'Tarantula Air Defense Battery [Legends]', NEW = 'Tarantula Air Defence Battery [Legends]';
  const x = load('Imperium - Space Marines.json'); const e = x.doc.catalogue.sharedSelectionEntries.find(v => v.name === OLD);
  if (e) { e.name = NEW; walk(e, n => { if (n.typeName === 'Unit' && /Defense/.test(n.name)) n.name = n.name.replace('Defense', 'Defence'); }); x.log.push(`${OLD} → ${NEW}`);
    for (const f of fs.readdirSync('.').filter(f => f.endsWith('.json'))) { if (!fs.readFileSync(f, 'utf8').includes(e.id)) continue; const y = load(f);
      walk(y.doc.catalogue || y.doc.gameSystem, o => { if (o.targetId === e.id && o.name === OLD) { o.name = NEW; y.log.push(`link → ${NEW}`); } }); } } }

// 3. hide the proxied entries (play as the 11e datasheet named on the sheet)
const PROXY = { 'Imperium - Blood Angels.json': ['Death Company Marines with Boltguns [Legends]', 'Death Company Marines with Boltguns and Jump Packs [Legends]', 'Death Company Marines with Bolt Rifles [Legends]'],
  'Imperium - Space Marines.json': ['Scout Sniper Squad [Legends]', 'Command Squad [Legends]'],
  'Imperium - Space Wolves.json': ['Wolf Guard Pack Leader [Legends]', 'Wolf Guard Pack Leader with Jump Pack [Legends]', 'Wolf Guard Pack Leader in Terminator Armour [Legends]'] };
for (const [f, names] of Object.entries(PROXY)) { const x = load(f);
  for (const n of names) { const e = x.doc.catalogue.sharedSelectionEntries.find(v => v.name === n); if (e && !e.hidden) { e.hidden = true; x.log.push(`${n}: hidden (GW dropped it; play as its 11e datasheet)`); } } }

for (const [f, x] of Object.entries(files)) if (x.log.length) {
  x.doc.catalogue.revision = Number(x.doc.catalogue.revision) + 1;
  console.log(`## ${f} (rev ${x.doc.catalogue.revision})\n  ` + [...new Set(x.log)].join('\n  '));
  if (write) fs.writeFileSync(f, JSON.stringify(x.doc, null, x.raw.match(/\n( +)"/)[1].length) + (x.raw.endsWith('\n') ? '\n' : ''));
}
console.log(write ? 'written' : 'dry run (pass --write)');
