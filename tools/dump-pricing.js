// node tools/dump-pricing.js FILE "Unit" ... : repo pricing tree (costs+pts modifiers) for top-level entries
const fs=require("fs");const PT="51b2-306e-1021-d207";const [file,...names]=process.argv.slice(2);
const j=JSON.parse(fs.readFileSync(file,"utf8").replace(/^﻿/,""));const idx=new Map();
for(const f of fs.readdirSync(".").filter(x=>x.endsWith(".json"))){const d=JSON.parse(fs.readFileSync(f,"utf8").replace(/^﻿/,""));(function w(o){if(Array.isArray(o))return o.forEach(w);if(o&&typeof o==="object"){if(o.id&&!idx.has(o.id)&&!o.targetId)idx.set(o.id,o);for(const k in o)w(o[k])}})(d)}
const cond=m=>JSON.stringify([...(m.conditions||[]),...(m.conditionGroups||[])]).replace(/"(includeChild\w+|shared|percentValue|id)":("[^"]*"|\w+),?/g,"").slice(0,260);
function dump(o,d,seen){if(!o||seen.has(o))return;seen.add(o);const c=(o.costs||[]).find(c=>c.typeId===PT);const mods=(o.modifiers||[]).filter(m=>m.field===PT);
 if(d===0||(c&&+c.value)||mods.length||o.type==="model"||(!o.type&&!o.targetId&&o.selectionEntries))console.log(" ".repeat(d*2)+(o.type||(o.targetId?"link":"grp"))+": "+o.name+" ["+o.id+"] pts="+(c?c.value:"-")+" "+JSON.stringify((o.constraints||[]).map(k=>k.type+k.value)));
 for(const m of mods)console.log(" ".repeat(d*2)+"   mod "+m.type+" "+m.value+" "+cond(m));
 for(const k of["selectionEntries","selectionEntryGroups"])(o[k]||[]).forEach(x=>dump(x,d+1,seen));
 for(const l of o.entryLinks||[]){const t=idx.get(l.targetId);const lc=(l.costs||[]).find(c=>c.typeId===PT);if(lc&&+lc.value)console.log(" ".repeat(d*2+2)+"LINK "+l.name+" pts="+lc.value);if(t&&d<4)dump(t,d+1,seen)}}
for(const n of names){const e=(j.catalogue.sharedSelectionEntries||[]).find(x=>x.name.toLowerCase()===n.toLowerCase());console.log("\n#####",n);if(e)dump(e,0,new Set());else console.log(" not top-level in",file)}
