const fs=require("fs");// usage: node tools/plan-abilities.js compare.json  -> lists per-unit add/swap/manual suggestions for missing abilities (review before acting)
const r=require(require("path").resolve(process.argv[2]));
const FACFILE={AC:/Custodes/,AdM:/Mechanicus/,AE:/Aeldari/,AM:/Astra Militarum/,AoI:/Agents/,AS:/Sororitas/,CD:/Daemons/,CSM:/Chaos Space Marines/,DG:/Death Guard/,DRU:/Aeldari/,EC:/Emperor/,GC:/Genestealer/,GK:/Grey Knights/,LoV:/Votann/,NEC:/Necrons/,ORK:/Orks/,QI:/Imperial Knights/,QT:/Chaos Knights/,SM:/Space Marines|Angels|Wolves|Templars|Deathwatch|Ultramarines|Iron Hands/,TAU:/T.au/,TS:/Thousand/,TYR:/Tyranids/,WE:/World Eaters/,TL:/Titans/};
const NOISE=/psychic level|^(Khorne|Nurgle|Slaanesh|Tzeentch|Daemon Prince of|Daemonic Allegiance|Shadow Form Abilities|Triarch Abilities|Relics of the Matriarchs|Kill Team|Watch Master)$|^(Censer|Icon of the Valorous|Petals|Simulacrum|The Fiery Heart)/i;
const own=r.newab.filter(x=>FACFILE[x.fac]&&FACFILE[x.fac].test(x.file)&&!NOISE.test(x.name.replace(/\s*\((?!psychic)[^)]*\)\s*$/i,"")));
const gone=r.gone.filter(x=>FACFILE[x.fac]&&FACFILE[x.fac].test(x.file));
const U=new Map();for(const x of own){const k=x.file+"|"+x.uid;if(!U.has(k))U.set(k,{x,news:new Map(),gones:new Map()});U.get(k).news.set(x.name,x)}
for(const g of gone){for(const [k,u] of U)if(k.startsWith(g.file+"|")&&u.x.unit===g.unit)u.gones.set(g.name,g)}
const plan=[];for(const [k,u] of U){const N=[...u.news.values()],G=[...u.gones.values()];
 if(G.length===0)N.forEach(n=>plan.push({act:"add",file:n.file,uid:n.uid,unit:n.unit,name:n.name,desc:n.desc}));
 else if(N.length===1&&G.length===1)plan.push({act:"swap",file:N[0].file,uid:N[0].uid,pid:G[0].pid,unit:N[0].unit,old:G[0].name,name:N[0].name,desc:N[0].desc});
 else plan.push({act:"manual",unit:u.x.unit,file:u.x.file,news:N.map(n=>n.name),gones:G.map(g=>g.name)})}
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(plan,null,1));
for(const p of plan)console.log(p.act.padEnd(6),p.unit,"|",p.act==="swap"?p.old+" -> "+p.name:p.act==="add"?p.name:"NEW["+p.news.join("; ")+"] OLD["+p.gones.join("; ")+"]");
