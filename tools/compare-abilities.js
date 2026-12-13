// Compare Wahapedia datasheet abilities vs repo ability profiles.
// usage: node tools/compare-abilities.js REPO_DIR [--json=out.json] [FACTION_ID...]
const fs = require('fs'), path = require('path');
const repo = process.argv[2];
const args = process.argv.slice(3);
const jsonOut = (args.find(a => a.startsWith('--json=')) || '').slice(7);
const onlyFac = args.filter(a => !a.startsWith('--'));
const W = path.join(repo, '.wahapedia');
const csv = f => {
  const t = fs.readFileSync(path.join(W, f), 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
  const h = t[0].split('|');
  return t.slice(1).map(l => { const p = l.split('|'); const o = {}; h.forEach((k, i) => o[k] = p[i]); return o; });
};
const ds = csv('Datasheets.csv'), da = csv('Datasheets_abilities.csv'), ab = csv('Abilities.csv'), fac = csv('Factions.csv');
const abById = new Map(ab.map(a => [a.id, a]));
const facName = new Map(fac.map(f => [f.id, f.name]));
const ALIAS = { 'Chaos Daemons': 'Legiones Daemonica', 'Aeldari': 'Asuryani', 'Chaos Space Marines': 'Heretic Astartes', 'Imperial Agents': 'Agents of the Imperium', 'Space Marines': 'Adeptus Astartes' };
const normName = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\([^)]*\)/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]/g, '');
const strip = s => String(s || '').replace(/<br\s*\/?>/gi, ' ').replace(/<li>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const normText = s => strip(s).replace(/^\s*[-▪•]\s*|\n\s*[-▪•]\s*/g," ").replace(/[\u2010-\u2015\u2212-]/g,"").toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[^a-z0-9"+\-]/g, '');

// repo
const files = fs.readdirSync(repo).filter(f => f.endsWith('.json'));
const units = []; // {f, e, facs:Set}
const ruleNames = new Map(); // id -> name for sharedRules (all files)
for (const f of files) {
  const j = JSON.parse(fs.readFileSync(path.join(repo, f), 'utf8').replace(/^﻿/, ''));
  const c = j.catalogue || j.gameSystem;
  for (const r of c.sharedRules || []) ruleNames.set(r.id, r.name);
  for (const e of c.sharedSelectionEntries || []) {
    if (!/^(unit|model)$/.test(e.type)) continue;
    const facs = new Set((e.categoryLinks || []).filter(x => /^Faction: /.test(x.name)).map(x => x.name.slice(9)));
    units.push({ f, e, facs });
  }
}
const SKIP = /Enhancement|Crusade|Honour|Scar|Relic|Weapon Mod|Battle Trait|Boarding|Blackstone/i;
function repoAbilities(e) {
  const profs = [], rules = [];
  (function w(o, skip) {
    if (Array.isArray(o)) return o.forEach(x => w(x, skip));
    if (!o || typeof o !== 'object') return;
    const sk = skip || SKIP.test(o.name || '');
    if (!sk && o.characteristics && o.typeName && !/^(Unit|Ranged Weapons|Melee Weapons|Transport|Wargear|Psychic Weapons|Orders)$/.test(o.typeName)) profs.push(o);
    if (!sk && o.type === 'rule' && o.targetId) rules.push(o.name);
    if (!sk && o.type === 'profile' && o.targetId) profs.push({ name: o.name, link: true });
    for (const k in o) if (k !== 'characteristics') w(o[k], sk);
  })(e, false);
  return { profs, rules };
}
const res = { textdiff: [], newab: [], gone: [], facmiss: [], nomatch: [] };
const byDs = new Map();
for (const r of da) { if (!byDs.has(r.datasheet_id)) byDs.set(r.datasheet_id, []); byDs.get(r.datasheet_id).push(r); }
for (const d of ds) {
  if (onlyFac.length && !onlyFac.includes(d.faction_id)) continue;
  const fn = facName.get(d.faction_id) || d.faction_id; const rf = ALIAS[fn] || fn;
  let cands = units.filter(u => normName(u.e.name) === normName(d.name));
  const tagged = cands.filter(u => u.facs.has(rf) || u.facs.has(fn));
  if (tagged.length) cands = tagged;
  cands = cands.filter(u => !/\[(NFLB|Legends|HB)/.test(u.e.name));
  if (!cands.length) { res.nomatch.push(`${d.faction_id} ${d.name}`); continue; }
  const rows = byDs.get(d.id) || [];
  for (const u of cands) {
    const { profs, rules } = repoAbilities(u.e);
    const pmap = new Map(); for (const p of profs) { const k = normName(p.name); if (!pmap.has(k)) pmap.set(k, []); pmap.get(k).push(p); }
    const rset = new Set(rules.map(normName).concat(profs.map(p => normName(p.name))));
    const wahNames = new Set();
    for (const r of rows) {
      if (r.type === 'Datasheet' || r.type === 'Primarch' || r.type === 'Psychic') {
        const k = normName(r.name); if (!k) continue; wahNames.add(k);
        const ps = pmap.get(k);
        if (!ps) { res.newab.push({ fac: d.faction_id, unit: d.name, file: u.f, uid: u.e.id, name: r.name, desc: r.description }); continue; }
        for (const p of ps) {
          if (p.link) continue;
          const t = (p.characteristics.find(c => c.name === 'Description') || p.characteristics[0] || {}).$text;
          const pre=((r.name.match(/\(([^)]*)\)/)||[])[1]||""); const alt=pre&&!/aura|psychic/i.test(pre)?"("+pre+") "+r.description:r.description;
          if (normText(t) !== normText(r.description) && normText(t) !== normText(alt)) res.textdiff.push({ fac: d.faction_id, unit: d.name, file: u.f, pid: p.id, name: p.name, old: t, desc: r.description });
        }
      } else if (r.type === 'Faction' && r.ability_id) {
        const a = abById.get(r.ability_id); if (!a) continue;
        if (!rset.has(normName(a.name))) res.facmiss.push({ fac: d.faction_id, unit: d.name, file: u.f, uid: u.e.id, name: a.name });
      }
    }
    // repo direct-on-unit profiles not in wah (only top-level unit/model abilities)
    for (const p of profs) if (!p.link && p.typeName === 'Abilities' && !wahNames.has(normName(p.name)) && !/^(leader|support|damaged|invulnerable|transport)/i.test(p.name)) res.gone.push({ fac: d.faction_id, unit: d.name, file: u.f, pid: p.id, name: p.name });
  }
}
const sum = k => console.log(k.toUpperCase(), res[k].length);
Object.keys(res).forEach(sum);
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(res, null, 1));
