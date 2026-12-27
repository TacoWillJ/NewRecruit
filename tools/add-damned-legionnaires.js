// One-off (2026-12-13): GW made Damned Legionnaires an official Space Marines datasheet (Wahapedia 000004272,
// GW app). Adds it to the Space Marines catalogue and rebuilds the NFLB Sergeant Centurius around it.
// usage: node tools/add-damned-legionnaires.js [--write]
const fs = require('fs');
const path = require('path');
const { createBuilder } = require('./nflb-lib');

const ROOT = path.join(__dirname, '..');
const FILE = 'Imperium - Space Marines.json';
const b = createBuilder({ root: ROOT, catalogueName: 'Imperium - Space Marines', factionLibrary: FILE });
const doc = JSON.parse(fs.readFileSync(path.join(ROOT, FILE), 'utf8'));
const cat = doc.catalogue;
const K = 'lotd2026';
const LOTD_CAT = 'nflb-ffe624036dfd'; // homebrew "Legion Of The Damned" keyword (NFLB detachment)

// ---------- weapons (GW app / Wahapedia profiles; every Damned gun has Ignores Cover) ----------
const W = {
  boltPistol: b.weapon('Bolt Pistol', ['12"', 1, '3+', 5, -1, 1], { keywords: 'Close-quarters, Ignores Cover' }),
  plasmaPistol: b.weapon('Plasma Pistol', { Standard: ['12"', 1, '3+', 7, -2, 1], Supercharge: ['12"', 1, '3+', 8, -3, 2] },
    { keywords: ['Close-quarters, Ignores Cover', 'Close-quarters, Hazardous, Ignores Cover'] }),
  boltgun: b.weapon('Boltgun', ['24"', 2, '3+', 5, -1, 1], { keywords: 'Ignores Cover, Rapid Fire 1' }),
  heavyFlamer: b.weapon('Heavy Flamer', ['12"', 3, '-', 5, -1, 1], { keywords: 'Blast 2, Torrent', matchOfficial: true }),
  meltagun: b.weapon('Meltagun', ['12"', 1, '3+', 9, -3, 'D3+2'], { keywords: 'Ignores Cover, Melta 2' }),
  plasmaGun: b.weapon('Plasma Gun', { Standard: ['24"', 1, '3+', 7, -2, 1], Supercharge: ['24"', 1, '3+', 8, -3, 2] },
    { keywords: ['Ignores Cover, Rapid Fire 1', 'Hazardous, Ignores Cover, Rapid Fire 1'] }),
  chainsword: b.weapon('Chainsword', ['Melee', 5, '3+', 5, -3, 1], { keywords: '' }),
  blazingBlade: b.weapon('Blazing Blade', ['Melee', 4, '3+', 6, -3, 1], { keywords: '' }),
  spectral: b.weapon('Spectral Weapon', ['Melee', 3, '3+', 5, -3, 1], { keywords: '' }),
  // Centurius' own relic blade: the Blazing Blade one step up (A5, D2)
  centuriusBlade: b.weapon('Blazing Blade', ['Melee', 5, '3+', 6, -3, 2], { keywords: '' }),
};

const tac = cat.sharedSelectionEntries.find(e => /^Tactical Squad( \[NFLB\])?$/.test(e.name));
const doctrines = tac.infoLinks.find(l => l.name === 'Combat Doctrines');
const vows = tac.infoLinks.find(l => l.name === 'Templar Vows');
const ruleId = n => b.rule(n).id;

// ---------- Damned Legionnaires ----------
const U = `${K}:dl`;
const legionnaireGear = key => [b.link(key, W.boltPistol), b.link(key, W.spectral)];
const sergeant = b.model(U, 'Legionnaire Sergeant', { min: 1, max: 1, groups: [
  b.choice(`${U}:sgt`, 'Pistol', [W.boltPistol, W.plasmaPistol]),
  b.choice(`${U}:sgt`, 'Melee weapon', [W.chainsword, W.blazingBlade]),
] });
const banner = b.ability(U, 'Legionnaire Banner', 'At the end of your Movement phase, if this unit is controlling an objective, that **objective** is secured.');
const mBanner = b.model(U, 'Legionnaire w/ Legionnaire Banner', { min: 0, max: 1,
  gear: [b.link(`${U}:ban`, W.boltgun), ...legionnaireGear(`${U}:ban`)], extra: { profiles: [banner] } });
const mFlamer = b.model(U, 'Legionnaire w/ Heavy Flamer', { min: 0, max: 1, gear: [b.link(`${U}:hf`, W.heavyFlamer), ...legionnaireGear(`${U}:hf`)] });
const mSpecial = b.model(U, 'Legionnaire w/ special weapon', { min: 0, max: 1,
  gear: legionnaireGear(`${U}:sp`), groups: [b.choice(`${U}:sp`, 'Special weapon', [W.meltagun, W.plasmaGun])] });
const mBolt = b.shrinkFor(b.model(U, 'Legionnaire', { min: 9, max: 9, gear: [b.link(`${U}:bg`, W.boltgun), ...legionnaireGear(`${U}:bg`)] }),
  [[mBanner, 1], [mFlamer, 1], [mSpecial, 1]]);

const stats = ['6"', 5, '3+', 2, '6+', 1, '4+'];
const dlId = b.id(`${U}:unit`);
const dl = {
  name: 'Damned Legionnaires', id: dlId, hidden: false, import: true, type: 'unit',
  categoryLinks: [
    ...b.catLinks(U, ['Infantry', 'Explosives', 'Imperium', 'Faction: Adeptus Astartes'], 'Infantry'),
    { name: 'Legion Of The Damned', id: b.id(`${U}:cl:lotd`), hidden: false, primary: false, targetId: LOTD_CAT },
  ],
  costs: [{ name: 'pts', typeId: b.PTS, value: 165 }],
  // After the 1st selection of this unit, additional selections each cost +15 pts (same shape as Infernus Squad)
  modifiers: [{ field: b.PTS, type: 'increment', value: 15, conditionGroups: [{ type: 'and', localConditionGroups: [{
    field: 'selections', includeChildForces: true, includeChildSelections: true, repeats: 1, scope: 'parent', type: 'atLeast', value: 2,
    conditions: [{ childId: 'any', field: 'selections', scope: 'self', shared: true, type: 'before', value: 1 },
      { childId: dlId, childName: 'Damned Legionnaires', field: 'selections', scope: 'self', shared: true, type: 'instanceOf', value: 1 }] }] }] }],
  constraints: tac.constraints.filter(c => c.field === 'associations').map((c, i) => ({ ...c, id: b.id(`${U}:assoc-cons:${i}`) })),
  profiles: [
    b.unitProfile('Legionnaire Sergeant', stats),
    b.unitProfile('Legionnaire', stats),
    b.ability(U, 'Combat Squads', 'In the Declare Battle Formations step, you can split this unit into two units, each containing as equal a number of models as possible (when splitting a unit in this way, make a note of which models form each of the two new units).'),
    b.ability(U, 'Vengeful Spectres', 'In your Shooting phase or the Fight phase, when this unit has attacked, select one enemy unit (excluding **^^MONSTER^^**/**^^VEHICLE^^** units) hit by those attacks. That unit makes a **battle-shock roll**, with -1 to that **battle-shock roll**.'),
    b.ability(U, 'Aid Unlooked For', 'This unit cannot be given an enhancement, unless otherwise stated.'),
  ],
  infoLinks: [
    { name: 'Deep Strike', id: b.id(`${U}:rule:ds`), hidden: false, targetId: ruleId('Deep Strike'), type: 'rule' },
    { ...doctrines, id: b.id(`${U}:rule:cd`) },
    ...(vows ? [{ ...vows, id: b.id(`${U}:rule:tv`) }] : []),
  ],
  selectionEntries: [sergeant, mBolt, mBanner, mFlamer, mSpecial],
};

// ---------- Sergeant Centurius (NFLB) rebuilt to sit on top of the official squad ----------
const cen = cat.sharedSelectionEntries.find(e => e.id === 'nflb-e169c03c0ce6');
const C = `${K}:cen`;
const oldWeaponIds = (cen.entryLinks || []).map(l => l.targetId);
cen.costs = [{ name: 'pts', typeId: b.PTS, value: 75 }];
cen.entryLinks = [b.link(C, W.boltPistol), b.link(C, W.plasmaPistol), b.link(C, W.centuriusBlade)];
cen.profiles = [
  b.unitProfile('Sergeant Centurius', ['6"', 5, '3+', 4, '6+', 1, '4+']),
  b.ability(C, 'Leader', 'This model can be attached to the following unit: **^^Damned Legionnaires^^**'),
  b.ability(C, 'Phantom of the Long Damnation', 'While this model is leading a unit, each time a model in that unit makes an attack that targets a **Battle-shocked** unit, add 1 to the Wound roll.'),
  b.ability(C, 'Phantasmal Form', 'Once per battle round, when an attack is allocated to this model, you can change the Damage characteristic of that attack to 0.'),
  b.ability(C, 'Animus Malorum', 'In your Command phase, if this model is leading a unit, you can return 1 destroyed Legionnaire model to that unit. If one or more enemy units were destroyed within 12" of this model since the start of your previous turn, you can return up to 2 destroyed Legionnaire models instead.'),
];
cen.infoLinks = [
  ...cen.infoLinks.filter(l => l.name !== 'Deep Strike'),
  { name: 'Deep Strike', id: b.id(`${C}:rule:ds`), hidden: false, targetId: ruleId('Deep Strike'), type: 'rule' },
];
cen.associations[0].conditionGroups[0].conditions = [
  { childId: dlId, childName: 'Damned Legionnaires', field: 'selections', scope: 'self', shared: true, type: 'instanceOf', value: 1 }];

// ---------- write ----------
const existing = new Set();
(function walk(o) { if (Array.isArray(o)) return o.forEach(walk); if (!o || typeof o !== 'object') return; if (typeof o.id === 'string') existing.add(o.id); Object.values(o).forEach(walk); })(cat);
const fresh = [dl, ...b.sharedEntries];
for (const e of fresh) (function walk(o) { if (Array.isArray(o)) return o.forEach(walk); if (!o || typeof o !== 'object') return; if (typeof o.id === 'string' && existing.has(o.id) && !cen.entryLinks.some(l => l.id === o.id) && !cen.profiles.some(p => p.id === o.id)) throw new Error('id clash ' + o.id); Object.values(o).forEach(walk); })(e);

cat.sharedSelectionEntries.push(...fresh);
cat.entryLinks.push({ name: 'Damned Legionnaires', id: b.id(`${U}:root`), hidden: false, import: true, targetId: dlId, type: 'selectionEntry' });
// drop Centurius' old homebrew weapons if nothing else uses them
const json = JSON.stringify(cat);
const dropped = oldWeaponIds.filter(id => json.split(`"targetId":"${id}"`).length === 1);
cat.sharedSelectionEntries = cat.sharedSelectionEntries.filter(e => !dropped.includes(e.id));
cat.revision++;

console.log(`Damned Legionnaires ${dlId}: ${fresh.length - 1} new weapon entries; heavy flamer official: ${W.heavyFlamer.official}`);
console.log(`Centurius: 75 pts, leads ${dlId}; dropped ${dropped.length} old weapons; SM revision ${cat.revision}`);
if (process.argv.includes('--write')) fs.writeFileSync(path.join(ROOT, FILE), JSON.stringify(doc, null, 2));
else console.log('(dry run; pass --write)');
