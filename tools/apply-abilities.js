// Apply ability sync from abil.json. usage: node tools/apply-abilities.js REPO_DIR compare.json [--write]
const fs = require('fs'), path = require('path');
const [repo, rj] = process.argv.slice(2); const WRITE = process.argv.includes('--write');
const R = JSON.parse(fs.readFileSync(rj, 'utf8'));
const W = path.join(repo, '.wahapedia');
const csv = f => { const t = fs.readFileSync(path.join(W, f), 'utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean); const h = t[0].split('|'); return t.slice(1).map(l => { const p = l.split('|'); const o = {}; h.forEach((k, i) => o[k] = p[i]); return o; }); };
const { conv } = require('./wahapedia-text');
const rid = () => [4, 4, 4, 4].map(n => Math.floor(Math.random() * 16 ** n).toString(16).padStart(n, '0')).join('-');
const docs = new Map();
const doc = f => { if (!docs.has(f)) { const p = path.join(repo, f); const s = fs.readFileSync(p, 'utf8'); docs.set(f, { p, s, bom: s.charCodeAt(0) === 0xFEFF, j: JSON.parse(s.replace(/^﻿/, '')), dirty: 0 }); } return docs.get(f); };
const findId = (o, id) => { let r; (function w(x) { if (r) return; if (Array.isArray(x)) return x.forEach(w); if (x && typeof x === 'object') { if (x.id === id) { r = x; return; } for (const k in x) w(x[k]); } })(o); return r; };
const FACFILE = { AC: /Custodes/, AdM: /Mechanicus/, AE: /Aeldari/, AM: /Astra Militarum/, AoI: /Agents/, AS: /Sororitas/, CD: /Daemons/, CSM: /Chaos Space Marines/, DG: /Death Guard/, DRU: /Aeldari/, EC: /Emperor/, GC: /Genestealer/, GK: /Grey Knights/, LoV: /Votann/, NEC: /Necrons/, ORK: /Orks/, QI: /Imperial Knights/, QT: /Chaos Knights/, SM: /Space Marines|Angels|Wolves|Templars|Deathwatch|Ultramarines|Iron Hands/, TAU: /T'au/, TS: /Thousand/, TYR: /Tyranids/, WE: /World Eaters/, TL: /Titans/ };
const log = [];
// 1. wording
const best = new Map();
for (const x of R.textdiff) { const k = x.file + '|' + x.pid; const own = (FACFILE[x.fac] || /$^/).test(x.file); if (!best.has(k) || (own && !best.get(k).own)) best.set(k, { ...x, own }); }
for (const x of best.values()) { if (!x.own) { log.push('SKIP other-faction text: ' + x.unit + ' / ' + x.name); continue; } const d = doc(x.file); const p = findId(d.j, x.pid); if (!p) { log.push('MISSING pid ' + x.pid); continue; } const c = p.characteristics.find(c => c.name === 'Description') || p.characteristics[0]; c.$text = conv(x.desc); d.dirty++; }
log.push('wording updated: ' + [...best.values()].filter(x => x.own).length);
// 2. Tactical Leader
const OLD = ['Will of the Hive Mind', 'Hive Commander', 'Devious Mastermind', 'Tactical Genius', 'The Lord Solar', 'Fevered Strategist', 'Direct the Slaughter', 'One Head Looks Forward', 'Dark Destiny', 'Lord of Chaos', 'Grand Strategist', 'My Will be Done', 'Battlefield Analysis', 'Sacred Command', 'Fiery Conviction', 'Warrior Strategist', 'Spy Network', 'Power of the Rosette', 'Grim Efficiency', 'Path of Command', 'Diviner of Futures', 'Diviner of the Futures', 'Reborn Mastermind', 'Legendary Freeblade', "Puretide's Teachings", 'Puretide’s Teachings', 'War Leader'].map(s => s.toLowerCase());
const tlDone = new Set();
const addProfile = (e, name, text) => { e.profiles = e.profiles || []; e.profiles.push({ name, id: rid(), hidden: false, typeId: '9cc3-6d83-4dd3-9b64', typeName: 'Abilities', characteristics: [{ name: 'Description', $text: text, typeId: '9b8f-694b-e5e-b573' }] }); };
for (const x of R.newab.filter(x => /^Tactical Leader/.test(x.name))) {
  const k = x.file + x.uid; if (tlDone.has(k)) continue; tlDone.add(k);
  const d = doc(x.file); const e = findId(d.j, x.uid);
  let hit; (function w(o) { if (hit) return; if (Array.isArray(o)) return o.forEach(w); if (o && typeof o === 'object') { if (o.typeName === 'Abilities' && OLD.includes(String(o.name).replace(/\s*\(.*\)\s*$/, '').toLowerCase())) { hit = o; return; } for (const kk in o) w(o[kk]); } })(e);
  if (hit) { log.push(`TL ${x.unit}: ${hit.name} -> Tactical Leader`); hit.name = x.name; hit.characteristics[0].$text = conv(x.desc); }
  else { log.push(`TL ${x.unit}: added`); addProfile(e, x.name, conv(x.desc)); }
  d.dirty++;
}
// 3. A Class of Their Own
for (const x of R.newab.filter(x => /^A Class of Their Own/.test(x.name))) { const d = doc(x.file); const e = findId(d.j, x.uid); if ((e.profiles || []).some(p => p.name === x.name)) continue; addProfile(e, x.name, conv(x.desc)); d.dirty++; log.push('ACTO ' + x.unit); }
// 4. Strategic Commander rule in game system + links
const ab = csv('Abilities.csv').find(a => a.name === 'Strategic Commander');
const g = doc('Warhammer 40,000.json'); const gs = g.j.gameSystem;
let rule = gs.sharedRules.find(r => r.name === 'Strategic Commander');
if (!rule) { rule = { name: 'Strategic Commander', id: rid(), hidden: false, description: conv(ab.description) }; gs.sharedRules.push(rule); g.dirty++; log.push('rule added: ' + rule.description); }
const scDone = new Set(); let n = 0;
for (const x of R.facmiss.filter(x => x.name === 'Strategic Commander')) { const k = x.file + x.uid; if (scDone.has(k)) continue; scDone.add(k); const d = doc(x.file); const e = findId(d.j, x.uid); e.infoLinks = e.infoLinks || []; if (e.infoLinks.some(l => l.targetId === rule.id)) continue; e.infoLinks.push({ name: 'Strategic Commander', id: rid(), hidden: false, targetId: rule.id, type: 'rule' }); d.dirty++; n++; }
log.push('Strategic Commander links: ' + n);
console.log(log.join('\n'));
for (const [f, d] of docs) { if (!d.dirty) continue; const c = d.j.catalogue || d.j.gameSystem; c.revision++; console.log('  ', f, 'edits', d.dirty, 'rev', c.revision); if (WRITE) { const ind = (d.s.match(/\n(\s+)"/) || [, '  '])[1]; fs.writeFileSync(d.p, (d.bom ? '﻿' : '') + JSON.stringify(d.j, null, ind) + (d.s.endsWith('\n') ? '\n' : '')); } }
if (!WRITE) console.log('(dry run)');
