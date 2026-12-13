#!/usr/bin/env node
// Update official unit points in the repo from Wahapedia's Datasheets_models_cost.csv
// (cached in .wahapedia/ by compare-wahapedia.js). Only touches units whose repo
// points use the standard pattern:
//   base pts cost  +  'set' modifiers keyed on model count  +  at most one 'increment' (Nth-unit surcharge)
// Anything else is listed as MANUAL and left alone.
//
// usage: node tools/apply-wahapedia-points.js [--write] FACTION_ID ...
//   without --write it only prints what it would change.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const CACHE = path.join(ROOT, '.wahapedia');
const PTS = '51b2-306e-1021-d207';
const args = process.argv.slice(2);
const write = args.includes('--write');
const facs = args.filter(a => !a.startsWith('--'));
if (!facs.length) { console.error('give faction ids'); process.exit(1); }

function csv(name) {
  const lines = fs.readFileSync(path.join(CACHE, name + '.csv'), 'utf8').replace(/^﻿/, '').split(/\r?\n/);
  const head = lines[0].split('|'); const n = head.length - 1; const rows = []; let buf = null;
  for (const l of lines.slice(1)) {
    buf = buf === null ? l : buf + '\n' + l;
    if (buf.split('|').length - 1 >= n) { const p = buf.split('|'); const o = {}; head.slice(0, n).forEach((h, i) => { o[h] = p[i]; }); rows.push(o); buf = null; }
  }
  return rows;
}
const clean = s => String(s || '').replace(/<[^>]*>/g, '').trim();
const normName = s => clean(s).toLowerCase().replace(/\[[^\]]*\]/g, '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const FACTION_ALIAS = { 'Chaos Daemons': 'Legiones Daemonica', 'Aeldari': 'Asuryani', 'Chaos Space Marines': 'Heretic Astartes', 'Imperial Agents': 'Agents of the Imperium', 'Emperor’s Children': "Emperor's Children", 'T’au Empire': "T'au Empire" };

let Dat = csv('Datasheets'), Fac = csv('Factions'), Cost = csv('Datasheets_models_cost'), Src = csv('Source');
// --gw=FILE[,FILE]: use points copied from GW's rules site instead of Wahapedia. Lines:
//   U|PAGE|UNIT|cost label|N models|pts   and   W|PAGE|UNIT|per X|pts
// Faction ids are then the PAGE names (e.g. ORKS, "BLOOD ANGELS"); GW_CAT maps them to repo faction categories.
const GW_CAT = { 'ORKS': 'Orks', 'ADEPTUS CUSTODES': 'Adeptus Custodes', 'SPACE MARINES': 'Adeptus Astartes', 'GENERIC MARINES': 'Adeptus Astartes',
  'BLOOD ANGELS': 'Blood Angels', 'DARK ANGELS': 'Dark Angels', 'SPACE WOLVES': 'Space Wolves', 'BLACK TEMPLARS': 'Black Templars', 'DEATHWATCH': 'Deathwatch' };
const gwArg = args.find(a => a.startsWith('--gw='));
if (gwArg) {
  Dat = []; Cost = []; const seen = new Map(); let last = {};
  for (const f of gwArg.slice(5).split(',')) for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const p = line.split('|'); if (p[0] !== 'U' && p[0] !== 'W') continue;
    const page = p[1].trim(), unit = p[2].trim(), id = page + '#' + unit;
    if (!seen.has(id)) { seen.set(id, 1); Dat.push({ id, name: unit, faction_id: page, virtual: 'false' }); last[id] = null; }
    if (p[0] === 'U') { if (last[id] !== p[3]) { Cost.push({ datasheet_id: id, description: p[3], cost: '' }); last[id] = p[3]; } Cost.push({ datasheet_id: id, description: p[4], cost: p[5].trim() }); }
    else Cost.push({ datasheet_id: id, description: p[3], cost: p[4].trim() });
  }
  Fac = Object.keys(GW_CAT).map(k => ({ id: k, name: GW_CAT[k] }));
}
const srcName = Object.fromEntries(Src.map(s => [s.id, clean(s.name)]));
const costBy = new Map(); for (const r of Cost) { if (!costBy.has(r.datasheet_id)) costBy.set(r.datasheet_id, []); costBy.get(r.datasheet_id).push(r); }

// tiers: [{label, sizes:[{n, cost}]}]
function tiers(id) {
  const out = []; let cur = null;
  for (const r of costBy.get(id) || []) {
    const d = clean(r.description);
    if (r.cost === '') { cur = { label: d, sizes: [] }; out.push(cur); continue; }
    if (/^per /i.test(d)) continue; // wargear add-ons
    const m = /^(\d+)\s+models?/i.exec(d); if (!m || !cur) return null;
    cur.sizes.push({ n: +m[1], cost: +r.cost });
  }
  return out.filter(t => t.sizes.length);
}

const files = fs.readdirSync(ROOT).filter(f => f.endsWith('.json') && !f.startsWith('NFLB'));
const docs = Object.fromEntries(files.map(f => { const raw = fs.readFileSync(path.join(ROOT, f), 'utf8'); return [f, { raw, json: JSON.parse(raw), dirty: false }]; }));
const idx = new Map();
for (const d of Object.values(docs)) (function w(o) { if (Array.isArray(o)) return o.forEach(w); if (o && typeof o === 'object') { if (o.id && !idx.has(o.id)) idx.set(o.id, o); for (const k in o) w(o[k]); } })(d.json);
const entries = [];
for (const [f, d] of Object.entries(docs)) {
  const c = d.json.catalogue; if (!c) continue;
  for (const e of [...(c.sharedSelectionEntries || []), ...(c.selectionEntries || [])])
    if ((e.type === 'unit' || e.type === 'model') && !/NFLB/.test(e.name) && !/^nflb/.test(e.id)) entries.push({ e, f });
}

const isModelish = o => !!o && (o.type === 'model' || (!o.type && (o.selectionEntries || []).some(x => x.type === 'model')));
const manual = []; const changes = []; const untagged = [];
function allPresent(e, T) { const vals = new Set(); (function w(o) { if (Array.isArray(o)) return o.forEach(w); if (o && typeof o === 'object') { for (const c of o.costs || []) if (c.typeId === PTS) vals.add(+c.value); for (const m of o.modifiers || []) if (m.field === PTS) vals.add(+m.value); for (const k of ['selectionEntries', 'selectionEntryGroups']) if (o[k]) w(o[k]); } })(e);
  return T[0].sizes.every(s => vals.has(s.cost) || vals.has(s.cost / s.n)); }
for (const fid of facs) {
  const fac = Fac.find(x => x.id === fid); if (!fac) { console.error('no faction ' + fid); continue; }
  const cat = 'Faction: ' + (FACTION_ALIAS[fac.name] || fac.name);
  for (const d of Dat.filter(x => x.faction_id === fid && x.virtual !== 'true')) {
    const name = clean(d.name);
    // the unit's own faction entry first; allies (filed under another faction) are handled with that faction
    const hits = entries.filter(x => normName(x.e.name) === normName(name) && (x.e.categoryLinks || []).some(c => c.name === cat));
    if (!hits.length) { if (entries.some(x => normName(x.e.name) === normName(name))) untagged.push(`${fac.name} / ${name}`); continue; }
    const T = tiers(d.id); if (!T || !T.length) continue;
    const nf = h => (h.e.categoryLinks || []).filter(c => /^Faction: /.test(c.name)).length; hits.sort((a, b) => nf(a) - nf(b)); // prefer the copy with the fewest faction tags (generic over chapter copies)
    const { e, f } = hits.find(h => (h.e.costs || []).some(c => c.typeId === PTS && +c.value)) || hits[0];
    const base = (e.costs || []).find(c => c.typeId === PTS);
    const mods = (e.modifiers || []).filter(m => m.field === PTS);
    const sets = mods.filter(m => m.type === 'set'); const incs = mods.filter(m => m.type === 'increment');
    const tag = `${fac.name} / ${name}`;
    if (!base || !+base.value || mods.length !== sets.length + incs.length || incs.length > 1) { if (allPresent(e, T)) continue; manual.push(`${tag}: points not on the unit / unusual modifiers — Wahapedia ${JSON.stringify(T)}`); continue; }
    const thr = s => { const c = (s.conditions || [])[0]; return c && (c.childId === 'model' || isModelish(idx.get(c.childId))) && /greaterThan|atLeast/.test(c.type) && !(s.conditionGroups) && (s.conditions || []).length === 1 ? +c.value + (c.type === 'atLeast' ? -1 : 0) : null; };
    if (sets.some(s => thr(s) === null)) { manual.push(`${tag}: size modifier not keyed on model count`); continue; }
    const t1 = T[0], t2 = T[1];
    if (T.length > 2) { manual.push(`${tag}: ${T.length} price tiers`); continue; }
    if (t1.sizes.length !== sets.length + 1) { manual.push(`${tag}: Wahapedia sizes ${t1.sizes.map(s => s.n).join('/')} vs repo ${sets.length + 1} size steps — Wahapedia ${JSON.stringify(T)}`); continue; }
    let inc = null;
    if (t2) {
      const diffs = t2.sizes.map((s, i) => t1.sizes[i] && t1.sizes[i].n === s.n ? s.cost - t1.sizes[i].cost : NaN);
      if (diffs.length !== t1.sizes.length || diffs.some(x => isNaN(x) || x !== diffs[0])) { manual.push(`${tag}: Nth-unit surcharge differs by size — ${JSON.stringify(T)}`); continue; }
      if (!incs.length) { manual.push(`${tag}: Wahapedia has a 2nd price tier ("${t2.label}") but repo has no surcharge modifier`); continue; }
      inc = diffs[0];
    }
    const sorted = [...sets].sort((a, b) => thr(a) - thr(b));
    const plan = [];
    if (+base.value !== t1.sizes[0].cost) plan.push([`base ${base.value}->${t1.sizes[0].cost}`, () => { base.value = t1.sizes[0].cost; }]);
    sorted.forEach((s, i) => { const v = t1.sizes[i + 1].cost; if (+s.value !== v) plan.push([`${t1.sizes[i + 1].n} models ${s.value}->${v}`, () => { s.value = v; }]); });
    if (t2 && +incs[0].value !== inc) plan.push([`"${t2.label}" surcharge +${incs[0].value}->+${inc}`, () => { incs[0].value = inc; }]);
    if (!t2 && incs.length) plan.push([`remove Nth-unit surcharge +${incs[0].value} (Wahapedia has one price tier)`, () => { e.modifiers.splice(e.modifiers.indexOf(incs[0]), 1); }]);
    // wargear add-ons ("per X"): read through shared links; only write entries private to this unit
    for (const r of costBy.get(d.id) || []) {
      const m = /^per (.+)$/i.exec(clean(r.description)); if (!m || r.cost === '') continue;
      const wn = normName(m[1]); const found = []; const seen = new Set();
      (function w(o, shared) {
        if (Array.isArray(o)) return o.forEach(x => w(x, shared));
        if (!o || typeof o !== 'object') return;
        if (o.id) { if (seen.has(o.id)) return; seen.add(o.id); }
        if (o !== e && normName(o.name) === wn && (o.costs || []).some(c => c.typeId === PTS && +c.value)) found.push({ o, shared });
        for (const k of ['selectionEntries', 'selectionEntryGroups']) if (o[k]) w(o[k], shared);
        for (const l of o.entryLinks || []) { const lc = (l.costs || []).find(c => c.typeId === PTS && +c.value); if (lc && normName(l.name) === wn) found.push({ o: l, shared: false }); w(idx.get(l.targetId), true); }
      })(e, false);
      if (!found.length) { manual.push(`${tag}: wargear "${m[1]}" (${r.cost} pts) has no priced entry in the repo`); continue; }
      for (const { o, shared } of found) {
        const c = o.costs.find(c => c.typeId === PTS);
        if (+c.value === +r.cost) continue;
        if (shared) manual.push(`${tag}: wargear "${m[1]}" is ${c.value} pts in a shared entry, should be ${r.cost} — needs a per-unit price`);
        else plan.push([`${m[1]} ${c.value}->${r.cost}`, () => { c.value = +r.cost; }]);
      }
    }
    if (!plan.length) continue;
    changes.push(`${tag} [${f}]: ${plan.map(p => p[0]).join('; ')}`);
    if (write) { plan.forEach(p => p[1]()); docs[f].dirty = true; }
  }
}
console.log('CHANGES (' + changes.length + ')' + (write ? '' : ' — dry run'));
changes.forEach(c => console.log('  ' + c));
console.log('MANUAL (' + manual.length + ')');
manual.forEach(c => console.log('  ' + c));
console.log('NOT CHECKED (' + untagged.length + ') - unit name exists but not under this faction tag (allies, or copies tagged with another faction)');
untagged.forEach(c => console.log('  ' + c));
if (write) for (const [f, d] of Object.entries(docs)) if (d.dirty) {
  d.json.catalogue.revision = +d.json.catalogue.revision + 1;
  const indent = (d.raw.match(/\n( +)"/) || [, '  '])[1].length;
  fs.writeFileSync(path.join(ROOT, f), JSON.stringify(d.json, null, indent) + (d.raw.endsWith('\n') ? '\n' : ''));
  console.log('wrote ' + f + ' (revision ' + d.json.catalogue.revision + ')');
}
