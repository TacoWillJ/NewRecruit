// usage (from repo root): node tools/check-surcharges.js FAC... : compare Nth-unit surcharges vs Wahapedia
const fs=require("fs");const PT="51b2-306e-1021-d207";
const rd=n=>fs.readFileSync(".wahapedia/"+n+".csv","utf8").replace(/^﻿/,"").split("\n").map(l=>l.split("|"));
const facs=process.argv.slice(2);const ds=rd("Datasheets").filter(r=>facs.includes(r[2]));const cost=rd("Datasheets_models_cost");
const ent={};for(const f of fs.readdirSync(".").filter(x=>x.endsWith(".json"))){const j=JSON.parse(fs.readFileSync(f,"utf8").replace(/^﻿/,""));if(!j.catalogue)continue;
 (function w(o){if(Array.isArray(o))return o.forEach(w);if(o&&typeof o==="object"){if((o.type==="unit"||o.type==="model")&&o.modifiers)(ent[o.name]=ent[o.name]||[]).push({o,f});for(const k in o)w(o[k])}})(j.catalogue.sharedSelectionEntries||[])}
const ord={"2ND":2,"3RD":3,"4TH":4,"5TH":5};
for(const d of ds){const labs=cost.filter(r=>r[0]===d[0]).map(r=>r[2]).filter(l=>/(\d\w\w|2ND|3RD|4TH)\+? ?\+? UNIT/i.test(l));
 const m=labs.map(l=>(/YOUR (\d+)(?:ST|ND|RD|TH) ?\+/i.exec(l)||[])[1]).filter(Boolean);const want=m.length?+m[0]:null;
 for(const {o,f} of ent[d[1]]||[]){const inc=(o.modifiers||[]).filter(x=>x.field===PT&&x.type==="increment"&&JSON.stringify(x).includes('"before"'));
  for(const x of inc){const g=JSON.stringify(x);const v=+(/"repeats":1,"scope":"parent","type":"atLeast","value":(\d+)/.exec(g.replace(/"(includeChild\w+|shared)":\w+,/g,""))||[])[1];const nth=v+1;
   if(want===null)console.log("EXTRA surcharge",d[2],d[1],"| repo from",nth,"| Waha none",f);else if(nth!==want)console.log("WRONG Nth",d[2],d[1],"| repo from",nth,"| Waha",want,f);}
  if(want&&!inc.length&&ent[d[1]].length===1)console.log("MISSING",d[2],d[1],"Waha",want);}}
