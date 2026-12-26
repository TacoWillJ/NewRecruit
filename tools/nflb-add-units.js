// Add the NFLB homebrew units in tools/nflb-add-specs.js to their catalogues (re-running replaces earlier copies).
// usage: node tools/nflb-add-units.js [--write] [Name ...]
const fs = require('fs');
const crypto = require('crypto');
const specs = require('./nflb-add-specs');
const write = process.argv.includes('--write');
const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
const SHOW_LEGENDS = '9ed-cbf4-bfe5-90bf', PTS = '51b2-306e-1021-d207';
const T = { unit: 'c547-1836-d8a-ff4f', abil: '9cc3-6d83-4dd3-9b64', desc: '9b8f-694b-e5e-b573', transport: '74f8-5443-9d6d-1f1e', cap: '' };
const UNIT_CH = { M: 'e703-ecb6-5ce7-aec1', T: 'd29d-cf75-fc2d-34a4', Sv: '450-a17e-9d5e-29da', W: '750a-a2ec-90d3-21fe', LD: '58d2-b879-49c7-43bc', OC: 'bef7-942a-1a23-59f8', InSv: '55a7-5b54-c60d-11dc' };
const RW = { t: 'f77d-b953-8fa4-b762', n: 'Ranged Weapons', c: ['Range', '9896-9419-16a1-92fc', 'A', '3bb-c35f-f54-fb08', 'BS', '94d-8a98-cf90-183e', 'S', '2229-f494-25db-c5d3', 'AP', '9ead-8a10-520-de15', 'D', 'a354-c1c8-a745-f9e3', 'Keywords', '7f1b-8591-2fcf-d01c'] };
const MW = { t: '8a40-4aaa-c780-9046', n: 'Melee Weapons', c: ['Range', '914c-b413-91e3-a132', 'A', '2337-daa1-6682-b110', 'WS', '95d1-95f-45b4-11d6', 'S', 'ab33-d393-96ce-ccba', 'AP', '41a0-1301-112a-e2f2', 'D', '3254-9fe6-d824-513e', 'Keywords', '893f-9000-ccf7-648e'] };
const files = {};
const load = f => (files[f] = files[f] || (() => { const raw = fs.readFileSync(f, 'utf8'); return { raw, doc: JSON.parse(raw), dirty: false }; })());
const walk = (o, fn) => { if (Array.isArray(o)) return o.forEach(x => walk(x, fn)); if (o && typeof o === 'object') { fn(o); for (const k in o) walk(o[k], fn); } };
const gst = JSON.parse(fs.readFileSync('Warhammer 40,000.json', 'utf8')).gameSystem;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

for (const s of specs.filter(x => !only.length || only.includes(x.name))) {
  const x = load(s.file); const cat = x.doc.catalogue;
  const NAME = `${s.name} [NFLB]`; const tag = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const hash = k => 'nflb-' + crypto.createHash('sha1').update(`${tag}:${k}`).digest('hex').slice(0, 12); // stable ids
  let seq = 0; const nid = () => hash(++seq);
  const shellCat = load(s.shell.file).doc.catalogue;
  const shell = shellCat.sharedSelectionEntries.find(e => e.name === s.shell.name);
  if (!shell) throw new Error(`${s.name}: shell ${s.shell.name} not found`);

  // clone with consistent id remap
  const e = JSON.parse(JSON.stringify(shell)); const map = new Map();
  walk(e, o => { if (typeof o.id === 'string') { const n = nid(); map.set(o.id, n); o.id = n; } });
  walk(e, o => { for (const k of ['childId', 'scope', 'targetId']) if (typeof o[k] === 'string' && map.has(o[k])) o[k] = map.get(o[k]); });
  const oldId = shell.id; e.name = NAME;
  e.modifiers = (e.modifiers || []).filter(m => { const j = JSON.stringify(m); return !j.includes(SHOW_LEGENDS) && !/NFLB/.test(m.comment || '') && !(m.field === PTS && !s.keepOptions); });
  const pt = e.costs.find(c => c.typeId === PTS); if (s.pts) pt.value = s.pts;
  for (const [n, v] of s.tiers || []) e.modifiers.push({ field: PTS, type: 'set', value: v, conditions: [{ childId: 'model', field: 'selections', includeChildSelections: true, scope: e.id, shared: true, type: 'atLeast', value: n }] });
  if (s.maxRoster) e.constraints = [{ id: nid(), field: 'selections', scope: 'roster', shared: true, type: 'max', value: s.maxRoster }];

  // categories: unit-name category (create in the file if missing) + listed
  const catId = n => { const g = (gst.categoryEntries || []).find(c => c.name === n) || (cat.categoryEntries || []).find(c => c.name === n); return g && g.id; };
  if (!catId(s.name)) { cat.categoryEntries = cat.categoryEntries || []; cat.categoryEntries.push({ name: s.name, id: hash('category'), hidden: false }); }
  if (s.categories) e.categoryLinks = [...s.categories, s.name].map((n, i) => { const id = catId(n); if (!id) throw new Error(`${s.name}: category ${n}?`); return { name: n, id: nid(), primary: i === 0 && !['Imperium', 'Chaos'].includes(n), targetId: id }; });
  else {
    e.categoryLinks = e.categoryLinks.filter(l => !(s.dropCategories || []).includes(l.name));
    for (const n of [...(s.addCategories || []), s.name]) if (!e.categoryLinks.some(l => l.name === n)) e.categoryLinks.push({ name: n, id: nid(), primary: false, targetId: catId(n) });
  }

  // rules by name (reuse a link already used in this catalogue or the shell's)
  if (s.rules) {
    const known = new Map(); walk([cat, shell], o => { if (o.type === 'rule' && o.targetId && o.name && !known.has(o.name)) known.set(o.name, o.targetId); if (o.type === 'profile' && o.targetId && o.name && !known.has(o.name)) known.set(o.name, o.targetId); });
    for (const r of gst.sharedRules || []) if (!known.has(r.name)) known.set(r.name, r.id);
    e.infoLinks = s.rules.map(([n, app]) => { const base = n.replace(/: .*/, ''); const t = known.get(n) || known.get(base); if (!t) throw new Error(`${s.name}: rule ${n}?`);
      const l = { name: n, id: nid(), hidden: false, targetId: t, type: 'rule' }; if (app) l.modifiers = [{ field: 'name', join: ' ', type: 'append', value: app }]; return l; });
  }

  if (s.addRules || s.dropRules) {
    const known = new Map(); walk([cat, shell], o => { if ((o.type === 'rule' || o.type === 'profile') && o.targetId && o.name && !known.has(o.name)) known.set(o.name, o.targetId); });
    for (const r of gst.sharedRules || []) if (!known.has(r.name)) known.set(r.name, r.id);
    e.infoLinks = (e.infoLinks || []).filter(l => !(s.dropRules || []).includes(l.name));
    for (const [n, app] of s.addRules || []) { const t = known.get(n); if (!t) throw new Error(`${s.name}: rule ${n}?`); const l = { name: n, id: nid(), hidden: false, targetId: t, type: 'rule' }; if (app) l.modifiers = [{ field: 'name', join: ' ', type: 'append', value: app }]; e.infoLinks.push(l); }
  }
  // profiles: unit + abilities
  const ch = (name, text, typeId) => ({ name, $text: String(text), typeId });
  const keepA = new Set(s.keepAbilities || []);
  const oldProfiles = e.profiles || [];
  let unitP = oldProfiles.find(p => p.typeName === 'Unit');
  if (s.stats) {
    const st = { ...s.stats }; unitP = { name: s.name, id: nid(), hidden: false, typeId: T.unit, typeName: 'Unit',
      characteristics: Object.keys(UNIT_CH).filter(k => k !== 'InSv' || st.InSv).map(k => ch(k, st[k] ?? '', UNIT_CH[k])) };
  } else if (unitP) unitP.name = s.name;
  const transportP = s.transport && { name: s.name, id: nid(), hidden: false, typeId: T.transport, typeName: 'Transport', characteristics: [ch('Capacity', s.transport, '1')] };
  if (transportP) { const tpl = (() => { let t; walk(cat, o => { if (!t && o.typeName === 'Transport') t = o; }); return t; })(); transportP.characteristics[0].typeId = tpl.characteristics[0].typeId; }
  const abil = ([n, t]) => ({ name: n, id: nid(), hidden: false, typeId: T.abil, typeName: 'Abilities', characteristics: [ch('Description', t, T.desc)] });
  e.profiles = [
    ...(s.stats ? [unitP] : oldProfiles.filter(p => p.typeName === 'Unit')),
    ...oldProfiles.filter(p => p.typeName === 'Abilities' && (s.keepOptions ? !(s.dropAbilities || []).includes(p.name) : keepA.has(p.name))),
    ...(s.abilities || []).map(abil), abil(['NFLB Homebrew', s.note]),
    ...(transportP ? [transportP] : oldProfiles.filter(p => p.typeName === 'Transport' && s.keepOptions)),
  ];

  // weapons / models / options
  const keepGroup = g => /Crusade|Enhancement|Warlord/i.test(g.name);
  if (!s.keepOptions) {
    const wpn = name => { const v = s.weapons[name]; if (!v) throw new Error(`${s.name}: weapon ${name}?`); const [rng, a, sk, st, ap, d, kw] = v; const M = rng === 'Melee' ? MW : RW;
      const vals = [rng, a, sk, st, ap, d, kw]; return { name: name.replace(/ - .*/, '') === name ? name : name.replace(/ - /, ' - '), id: nid(), hidden: false, typeId: M.t, typeName: M.n,
        characteristics: vals.map((val, i) => ch(M.c[i * 2], val, M.c[i * 2 + 1])) }; };
    const up = (name, weapons, min, max) => ({ name, id: nid(), hidden: false, import: true, type: 'upgrade',
      constraints: [...(min ? [{ id: nid(), field: 'selections', scope: 'parent', shared: true, type: 'min', value: min }] : []), { id: nid(), field: 'selections', scope: 'parent', shared: true, type: 'max', value: max ?? 1 }],
      profiles: weapons.map(wpn) });
    const build = m => {
      const fixed = m.weapons.map(w => up(w.replace(/ - (standard|frag)$/, ''), [w, ...(/ - (standard|frag)$/.test(w) ? [w.replace(/standard$/, 'supercharge').replace(/frag$/, 'krak')] : [])], 1, 1));
      const groups = (m.choices || []).map(c => ({ name: c.name, id: nid(), hidden: false,
        constraints: [...(c.min ? [{ id: nid(), field: 'selections', scope: 'parent', shared: true, type: 'min', value: c.min }] : []), { id: nid(), field: 'selections', scope: 'parent', shared: true, type: 'max', value: c.max }],
        selectionEntries: c.options.map(o => typeof o === 'string' ? up(o, [o], 0, 1) : up(o.name, o.weapons, 0, 1)) }));
      return { selectionEntries: fixed, selectionEntryGroups: groups };
    };
    const keepGroups = (e.selectionEntryGroups || []).filter(keepGroup);
    const keepLinks = (e.entryLinks || []).filter(keepGroup);
    if (s.models.length === 1 && !s.models[0].name) {
      e.type = 'model'; const b = build(s.models[0]);
      e.selectionEntries = b.selectionEntries; e.selectionEntryGroups = [...b.selectionEntryGroups, ...keepGroups]; e.entryLinks = keepLinks;
    } else {
      e.type = 'unit';
      e.selectionEntries = s.models.map(m => { const b = build(m); const p = { ...unitP, id: nid(), name: m.name, characteristics: unitP.characteristics.map(c => ({ ...c, $text: String((m.stats || {})[c.name] ?? c.$text) })) };
        return { name: m.name, id: nid(), hidden: false, import: true, type: 'model',
          constraints: [...(m.min ? [{ id: nid(), field: 'selections', scope: 'parent', shared: true, type: 'min', value: m.min }] : []), { id: nid(), field: 'selections', scope: 'parent', shared: true, type: 'max', value: m.max }],
          profiles: [p], selectionEntries: b.selectionEntries, selectionEntryGroups: b.selectionEntryGroups }; });
      e.selectionEntryGroups = keepGroups; e.entryLinks = keepLinks;
      e.profiles = e.profiles.filter(p => p.typeName !== 'Unit');
      // 5-10 models in all
      const tot = s.models.reduce((a, m) => a + m.max, 0);
      e.constraints = [...(e.constraints || []).filter(c => c.scope === 'roster')];
      const minT = s.tiers ? 5 : s.models.reduce((a, m) => a + (m.min || 0), 0), maxT = s.tiers ? 10 : tot;
      e.modifiers = e.modifiers || [];
      e.selectionEntries.forEach(m => { m.categoryLinks = m.categoryLinks || []; });
      e.comment = `NFLB: ${minT}-${maxT} models`;
    }
  }
  // drop links the clone brought from another faction that this catalogue cannot reach
  {
    const ids = new Set(); const byName = {};
    const coll = o => walk(o, n => { if (typeof n.id === 'string') ids.add(n.id); });
    for (const f2 of fs.readdirSync('.').filter(f => f.endsWith('.json'))) { const d = f2 === s.file ? x.doc : (files[f2] ? files[f2].doc : JSON.parse(fs.readFileSync(f2, 'utf8'))); const c2 = d.catalogue || d.gameSystem; byName[c2.name] = c2; ids.add(c2.id); }
    coll(gst); coll(cat); coll(e); for (const l of cat.catalogueLinks || []) if (byName[l.name]) coll(byName[l.name]);
    const SPECIAL = new Set(['model', 'unit', 'upgrade', 'roster', 'parent', 'self', 'force', 'root-entry', 'unit-self', 'primary-catalogue', 'ancestor', 'any', 'primary-category']);
    const ok = v => typeof v !== 'string' || SPECIAL.has(v) || ids.has(v);
    const refs = o => [...JSON.stringify([o.conditions || [], o.conditionGroups || []]).matchAll(/"(?:childId|scope)":"([^"]+)"/g)].map(m => m[1]);
    let dropped = 0;
    walk(e, n => {
      for (const k of ['entryLinks', 'infoLinks']) if (Array.isArray(n[k])) { const b = n[k].length; n[k] = n[k].filter(l => ok(l.targetId)); dropped += b - n[k].length; }
      for (const k of ['modifiers', 'modifierGroups']) if (Array.isArray(n[k])) { const b = n[k].length; n[k] = n[k].filter(m => refs(m).every(ok)); dropped += b - n[k].length; }
    });
    if (dropped) console.log(`  ${s.name}: dropped ${dropped} link(s)/modifier(s) this catalogue cannot reach`);
  }
  for (const k of Object.keys(e)) if (Array.isArray(e[k]) && !e[k].length) delete e[k];

  // replace earlier copy, link at root
  const old = (cat.sharedSelectionEntries ||= []).find(v => v.name === NAME);
  if (old) { cat.sharedSelectionEntries = cat.sharedSelectionEntries.filter(v => v !== old); cat.entryLinks = (cat.entryLinks || []).filter(l => l.targetId !== old.id); }
  cat.sharedSelectionEntries.push(e);
  cat.entryLinks = cat.entryLinks || [];
  cat.entryLinks.push({ name: NAME, id: hash('root'), hidden: false, import: true, targetId: e.id, type: 'selectionEntry' });
  x.dirty = true;
  console.log(`${old ? 'replaced' : 'added'} ${NAME} → ${s.file} (${e.type}, ${pt.value} pts${s.tiers ? ', ' + s.tiers.map(t => t[0] + '+ models ' + t[1]).join(', ') : ''})`);
}
for (const [f, y] of Object.entries(files)) if (y.dirty) {
  y.doc.catalogue.revision = Number(y.doc.catalogue.revision) + 1;
  console.log(`  ${f} rev ${y.doc.catalogue.revision}`);
  if (write) fs.writeFileSync(f, JSON.stringify(y.doc, null, y.raw.match(/\n( +)"/)[1].length) + (y.raw.endsWith('\n') ? '\n' : ''));
}
console.log(write ? 'written' : 'dry run (pass --write)');
