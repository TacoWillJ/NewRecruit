#!/usr/bin/env node
// Compare the repo's official 11e data with Wahapedia's 11e CSV export.
// Read-only: prints differences in points, unit stats and weapon profiles.
//
// usage: node tools/compare-wahapedia.js [--refresh] [FACTION_ID ...]
//   FACTION_ID = Wahapedia faction id (AM, AdM, AS, NEC, ...). Default: all
//   factions whose source errata_date is on/after --since (default 2026-12-09).
//   --since=YYYY-MM-DD   pick factions updated on/after this date
//   --out=FILE           also write the report to FILE
// CSVs are cached in .wahapedia/ ; --refresh re-downloads them.
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.resolve(__dirname, '..');
const CACHE = path.join(ROOT, '.wahapedia');
const BASE = 'https://wahapedia.ru/wh40k11ed/';
const PTS = '51b2-306e-1021-d207';
const FILES = ['Last_update', 'Factions', 'Source', 'Datasheets', 'Datasheets_models',
  'Datasheets_models_cost', 'Datasheets_wargear'];
// Wahapedia faction name -> NR "Faction: X" category name, where they differ
const FACTION_ALIAS = { 'Chaos Daemons': 'Legiones Daemonica', 'Aeldari': 'Asuryani', 'Chaos Space Marines': 'Heretic Astartes', 'Imperial Agents': 'Agents of the Imperium', "Emperor’s Children": "Emperor's Children",
  "T’au Empire": "T'au Empire" };

const args = process.argv.slice(2);
const refresh = args.includes('--refresh');
const since = (args.find(a => a.startsWith('--since=')) || '--since=2026-12-09').slice(8);
const outFile = (args.find(a => a.startsWith('--out=')) || '').slice(6);
const wanted = args.filter(a => !a.startsWith('--'));

function get(url) {
  return new Promise((res, rej) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, timeout: 300000 }, r => {
      if (r.statusCode !== 200) return rej(new Error(url + ' -> ' + r.statusCode));
      const b = []; r.on('data', d => b.push(d)); r.on('end', () => res(Buffer.concat(b).toString('utf8')));
    }).on('error', rej);
  });
}
async function csv(name) {
  const f = path.join(CACHE, name + '.csv');
  if (refresh || !fs.existsSync(f)) {
    fs.mkdirSync(CACHE, { recursive: true });
    process.stderr.write('downloading ' + name + '.csv\n');
    fs.writeFileSync(f, await get(BASE + name + '.csv'));
  }
  const text = fs.readFileSync(f, 'utf8').replace(/^﻿/, '');
  const lines = text.split(/\r?\n/);
  const head = lines[0].split('|'); const n = head.length - 1; // trailing '|'
  const rows = []; let buf = null;
  for (const l of lines.slice(1)) {
    buf = buf === null ? l : buf + '\n' + l;
    if (buf.split('|').length - 1 >= n) {
      const p = buf.split('|'); const o = {};
      head.slice(0, n).forEach((h, i) => { o[h] = p[i]; });
      rows.push(o); buf = null;
    }
  }
  return rows;
}

const clean = s => String(s || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
const normName = s => clean(s).toLowerCase().replace(/➤/g, '').replace(/\[[^\]]*\]/g, '')
  .replace(/[–—]/g, '-').replace(/[’‘]/g, "'").replace(/\s*-\s*/g, ' - ').replace(/\s+/g, ' ').trim();
const normVal = s => clean(s).replace(/["”+]/g, '').replace(/\s+/g, '').toLowerCase()
  .replace(/^n\/a$/, '-').replace(/^melee$/, 'melee');
const normKw = s => clean(s).toLowerCase().replace(/\s+/g, ' ').split(/,\s*/).map(x => x.trim())
  .filter(x => x && x !== '-').sort().join(', ');

// ---------- repo ----------
const idx = new Map(); const roots = [];
for (const f of fs.readdirSync(ROOT).filter(f => f.endsWith('.json') && !f.startsWith('NFLB'))) {
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const c = j.catalogue || j.gameSystem || j;
  (function w(o) {
    if (Array.isArray(o)) return o.forEach(w);
    if (o && typeof o === 'object') { if (o.id && !idx.has(o.id)) idx.set(o.id, o); for (const k in o) w(o[k]); }
  })(c);
  for (const e of [...(c.sharedSelectionEntries || []), ...(c.selectionEntries || [])]) roots.push({ e, f });
}
function collect(entry) {
  const out = { units: [], weapons: [] }; const seen = new Set();
  (function w(o) {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) return o.forEach(w);
    if (o.id) { if (seen.has(o.id)) return; seen.add(o.id); }
    if (o.typeName === 'Unit') out.units.push(o);
    if (o.typeName === 'Ranged Weapons' || o.typeName === 'Melee Weapons') out.weapons.push(o);
    if (o.targetId && o.type !== 'rule' && !o.childId) w(idx.get(o.targetId));
    for (const k of ['profiles', 'infoLinks', 'selectionEntries', 'selectionEntryGroups', 'entryLinks']) if (o[k]) w(o[k]);
  })(entry);
  return out;
}
function ptsOf(e) {
  const base = (e.costs || []).filter(c => c.typeId === PTS).map(c => +c.value);
  const set = new Set(base);
  const sets = (e.modifiers || []).filter(m => m.field === PTS && m.type === 'set').map(m => +m.value);
  const incs = (e.modifiers || []).filter(m => m.field === PTS && m.type === 'increment').map(m => +m.value);
  sets.forEach(v => set.add(v));
  for (const i of incs) for (const v of [...base, ...sets]) set.add(v + i);
  return { base: base[0], all: set };
}
const ch = (p, n) => ((p.characteristics || []).find(c => c.name.toLowerCase() === n.toLowerCase()) || {}).$text;
const isOfficialUnit = e => (e.type === 'unit' || e.type === 'model') && !/NFLB/.test(e.name) && !/^nflb/.test(e.id);

(async () => {
  const W = {}; for (const n of FILES) W[n] = await csv(n);
  const report = [];
  const say = s => { report.push(s); console.log(s); };
  say('Wahapedia last update: ' + (W.Last_update[0] || {}).last_update);

  const srcDate = {};
  for (const s of W.Source) { const m = /^(\d+)\.(\d+)\.(\d+)/.exec(s.errata_date || ''); if (m) srcDate[s.id] = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
  let factions = W.Factions;
  if (wanted.length) factions = factions.filter(f => wanted.includes(f.id));
  else factions = factions.filter(f => W.Source.some(s => clean(s.name) === clean(f.name) && (srcDate[s.id] || '') >= since));

  const bySheet = k => { const m = new Map(); for (const r of W[k]) { if (!m.has(r.datasheet_id)) m.set(r.datasheet_id, []); m.get(r.datasheet_id).push(r); } return m; };
  const models = bySheet('Datasheets_models'), costs = bySheet('Datasheets_models_cost'), gear = bySheet('Datasheets_wargear');
  const global = new Map(); // fallback: same unit filed under another faction (allies, shared units)
  for (const { e, f } of roots) if (isOfficialUnit(e)) { const k = normName(e.name); if (!global.has(k) || (!global.get(k).e.costs && e.costs)) global.set(k, { e, f }); }
  const srcName = Object.fromEntries(W.Source.map(x => [x.id, clean(x.name)]));
  const tag = d => { const n = srcName[d.source_id] || ''; return /Legends/i.test(n) ? ' [Legends]' : /Forge World/i.test(n) ? ' [Forge World]' : ''; };
  const total = { units: 0, missing: 0, pts: 0, stats: 0, weapons: 0 };

  for (const fac of factions) {
    const nrFac = 'Faction: ' + (FACTION_ALIAS[fac.name] || fac.name);
    const nr = new Map();
    for (const { e, f } of roots) {
      if (!isOfficialUnit(e)) continue;
      if (!(e.categoryLinks || []).some(c => c.name === nrFac)) continue;
      const k = normName(e.name);
      if (!nr.has(k) || (!nr.get(k).e.costs && e.costs)) nr.set(k, { e, f });
    }
    const sheets = W.Datasheets.filter(d => d.faction_id === fac.id && d.virtual !== 'true');
    const lines = []; let nMiss = 0, nPts = 0, nStat = 0, nWeap = 0;
    for (const d of sheets) {
      const name = clean(d.name); const hit = nr.get(normName(name)) || global.get(normName(name));
      if (!hit) { lines.push(`  MISSING in repo: ${name}${tag(d)}`); nMiss++; continue; }
      const { e } = hit; const diffs = [];
      // points
      const wc = (costs.get(d.id) || []).filter(r => r.cost !== '' && !/^per /i.test(clean(r.description)));
      const wv = wc.map(r => +r.cost);
      let p = ptsOf(e);
      if (p.base === undefined) { // points kept on child models/groups: list every pts value found inside
        const all = new Set(); (function w(o){ if(Array.isArray(o)) return o.forEach(w); if(o&&typeof o==='object'){ for(const c of o.costs||[]) if(c.typeId===PTS&&+c.value) all.add(+c.value); for(const m of o.modifiers||[]) if(m.field===PTS) all.add(+m.value); for(const k in o) if(k!=='costs'&&k!=='modifiers') w(o[k]); } })(e);
        p = { base: wv[0], all, nested: true };
      }
      const missingPts = p.nested ? wv.filter(v => !p.all.has(v) && !p.all.has(v / Math.max(1, +(/^(\d+)/.exec(clean((wc[wv.indexOf(v)]||{}).description))||[0,1])[1]))) : wv.filter(v => !p.all.has(v));
      if (wv.length && (missingPts.length || p.base !== wv[0])) {
        diffs.push(`points: Wahapedia ${wc.map(r => clean(r.description) + ' ' + r.cost).join(', ')} | repo base ${p.base}${p.all.size > 1 ? ' (all ' + [...p.all].sort((a, b) => a - b).join('/') + ')' : ''}`); nPts++;
      }
      const got = collect(e);
      // unit stats
      for (const m of models.get(d.id) || []) {
        const prof = got.units.find(u => normName(u.name) === normName(m.name)) || (got.units.length === 1 ? got.units[0] : null);
        if (!prof) { diffs.push(`stats: no repo profile for model "${clean(m.name)}"`); nStat++; continue; }
        const bad = [['M', 'M'], ['T', 'T'], ['Sv', 'SV'], ['W', 'W'], ['Ld', 'LD'], ['OC', 'OC']]
          .filter(([a, b]) => normVal(m[a]) !== normVal(ch(prof, b)))
          .map(([a, b]) => `${a} ${clean(m[a])}≠${ch(prof, b)}`);
        if (bad.length) { diffs.push(`stats ${clean(m.name)}: Wahapedia≠repo ${bad.join(', ')}`); nStat++; }
      }
      // weapons
      const seenW = new Set();
      for (const g of gear.get(d.id) || []) {
        const wn = normName(g.name); if (!wn) continue;
        const key = [wn, g.range, g.A, g.BS_WS, g.S, g.AP, g.D, g.description].join('|'); if (seenW.has(key)) continue; seenW.add(key);
        const cands = got.weapons.filter(p2 => normName(p2.name) === wn);
        if (!cands.length) { diffs.push(`weapon: "${clean(g.name)}" not found in repo`); nWeap++; continue; }
        const cmp = prof => {
          const melee = prof.typeName === 'Melee Weapons';
          const pairs = [['range', 'Range'], ['A', 'A'], ['BS_WS', melee ? 'WS' : 'BS'], ['S', 'S'], ['AP', 'AP'], ['D', 'D']];
          const bad = pairs.filter(([a, b]) => !(melee && a === 'range') && normVal(g[a]) !== normVal(ch(prof, b)))
            .map(([a, b]) => `${b} ${clean(g[a])}≠${ch(prof, b)}`);
          if (normKw(g.description) !== normKw(ch(prof, 'Keywords'))) bad.push(`keywords "${clean(g.description)}"≠"${ch(prof, 'Keywords')}"`);
          return bad;
        };
        const results = cands.map(cmp).sort((a, b) => a.length - b.length);
        if (results[0].length) { diffs.push(`weapon ${clean(g.name)}: Wahapedia≠repo ${results[0].join('; ')}`); nWeap++; }
      }
      if (diffs.length) { lines.push(`  ${name}${tag(d)}`); diffs.forEach(x => lines.push('    - ' + x)); }
    }
    say(`\n=== ${fac.name} (${fac.id}): ${sheets.length} datasheets | missing ${nMiss} | points ${nPts} | stat ${nStat} | weapon ${nWeap}`);
    lines.forEach(say);
    total.units += sheets.length; total.missing += nMiss; total.pts += nPts; total.stats += nStat; total.weapons += nWeap;
  }
  say(`\nTOTAL: ${total.units} datasheets | missing ${total.missing} | points ${total.pts} | stat ${total.stats} | weapon ${total.weapons}`);
  if (outFile) fs.writeFileSync(outFile, report.join('\n') + '\n');
})().catch(e => { console.error(e); process.exit(1); });
