// One-off (2026-12-13): the NFLB homebrew detachments Legion of the Damned (Space Marines) and Ulthwé Strike
// Force (Aeldari) were on the website (Primarch Project homebrew_cp_11e/source/*-detachment.html) but never in
// New Recruit. Adds each detachment (rule + 6 stratagems) and its enhancement group, the same shape as the HH
// Legion detachments (1 DP, enhancements 20 pts: the cards give no points). Re-running replaces them.
// usage: node tools/add-nflb-detachments-lotd-ulthwe.js [--write]
const fs = require('fs');
const path = require('path');
const { createBuilder } = require('./nflb-lib');

const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');
const ENH_PTS = 20;
const TAKE_AND_HOLD = '1cc1-f11a-4e8f-1bcc';

const strat = (b, key, [name, cp, type, when, target, effect]) => ({
  name: `Stratagem: ${name} (${cp}CP)`, id: b.id(`${key}:strat:${name}`), hidden: false,
  description: `${type}. **When:** ${when} **Target:** ${target} **Effect:** ${effect}` });

const DEFS = [
  {
    file: 'Imperium - Space Marines.json', catalogueName: 'Imperium - Space Marines', key: 'det:lotd',
    detGroup: 'Detachment', enhGroup: 'Enhancements',
    name: 'Legion of the Damned [NFLB]',
    rule: ['Phantasmal Astartes',
      'Friendly **^^Legion of the Damned Infantry^^** units have the Feel No Pain 5+ ability. All other friendly **^^Legion of the Damned^^** units (**^^Vehicles^^**, **^^Walkers^^**, **^^Mounted^^**) have the Feel No Pain 6+ ability.\n\nEach time a friendly **^^Legion of the Damned^^** unit makes an attack against an enemy unit that destroyed any friendly **^^Legion of the Damned Infantry^^** model earlier this battle, that attack has the **[DEVASTATING WOUNDS]** ability.\n\n' +
      'Composition: every Adeptus Astartes unit in this army gains the **^^Legion of the Damned^^** keyword. Generic Space Marines characters are allowed; other named Space Marines characters (Calgar, Dante, Azrael, Sicarius, Tigurius, etc.) and non-Astartes allies are not. The Damned Legionnaires datasheet and Sergeant Centurius [NFLB] are the centrepiece units.'],
    enh: [
      ['Sacred Flame', 'Character model only', 'Weapons equipped by the bearer have the **[DEVASTATING WOUNDS]** ability. In addition, the bearer has the Feel No Pain 5+ ability against mortal wounds.'],
      ['Burning Skull', 'Character model only', 'Once per battle, in any phase other than your opponent\'s Charge phase, the bearer can manifest a Phantasmal Veil. Until the start of your next Command phase, all friendly **^^Legion of the Damned^^** units (and the bearer\'s own unit) within 9" of the bearer have the Stealth ability and each time an attack targets one of them, subtract 1 from the Wound roll.'],
      ['Vengeance Codified', 'Character model only', 'Each time a friendly **^^Legion of the Damned^^** unit is destroyed, the bearer permanently gains +1 Attack with all of its melee weapons (cumulative, no upper limit) and has the Feel No Pain 5+ ability against ranged attacks until the start of your next Command phase.'],
      ['Phantasmal Reach', '**^^Legion of the Damned Infantry^^** model only (a Legionnaire Sergeant can take this despite Aid Unlooked For)', 'The bearer\'s unit has the Deep Strike ability. When it is set up using Deep Strike, it can be set up more than 6" horizontally away from all enemy units instead of 8".'],
    ],
    strats: [
      ['Damnation\'s Call', 1, 'Battle Tactic', 'Your Shooting phase, just after a friendly **^^Legion of the Damned^^** unit has been selected to shoot.', 'That unit.', 'Until the end of the phase, each time a model in your unit makes an attack with a bolt weapon, add 1 to the Wound roll.'],
      ['Phantasmal Return', 2, 'Strategic Ploy', 'End of any phase, if one or more friendly **^^Legion of the Damned Infantry^^** units were destroyed this phase.', 'One of those destroyed units (it was at its Starting Strength when it was destroyed).', 'Add a new unit of the same datasheet, at the same Starting Strength, to your Strategic Reserves. It can arrive from your next Movement phase onward. You can only use this Stratagem once per battle.'],
      ['Pyre of the Foe', 1, 'Battle Tactic', 'Fight phase, just after a friendly **^^Legion of the Damned^^** unit has been selected to fight.', 'That unit.', 'Until the end of the phase, melee weapons equipped by models in your unit have the **[DEVASTATING WOUNDS]** ability, and each time a model in your unit destroys an enemy model, that model gets +1 Attack for the rest of the phase (cumulative).'],
      ['Cold Fire', 1, 'Strategic Ploy', 'Your opponent\'s Shooting phase, just after an enemy unit has selected its targets.', 'One friendly **^^Legion of the Damned^^** unit that was selected as a target.', 'Until the end of the phase, each time an attack targets your unit, subtract 1 from the Wound roll, and your unit has the Feel No Pain 4+ ability.'],
      ['Unbidden Manifestation', 2, 'Strategic Ploy', 'Start of any battle round from the second battle round onward.', 'One friendly **^^Legion of the Damned Infantry^^** unit in Strategic Reserves.', 'Your unit arrives this battle round: set it up wholly within 6" of a friendly **^^Legion of the Damned^^** unit already on the battlefield and more than 6" from all enemy units. You can only use this Stratagem once per battle.'],
      ['Burning Vow', 1, 'Epic Deed', 'Your Command phase.', 'One friendly **^^Legion of the Damned Character^^** model.', 'Until the start of your next Command phase, that **^^Character^^** (and the unit it leads, if any) can re-roll failed saving throws and failed Battle-shock tests. You can only use this Stratagem once per battle.'],
    ],
  },
  {
    file: 'Aeldari - Aeldari Library.json', catalogueName: 'Aeldari - Aeldari Library', key: 'det:ulthwe',
    detGroup: 'Detachments', enhGroup: 'Enhancements', copyHideFrom: 'Guardian Battlehost',
    name: 'Ulthwé Strike Force [NFLB]',
    rule: ['Standing Army',
      'While a friendly **^^Guardian Defenders^^** unit is part of this detachment, improve the Ballistic Skill characteristic of ranged weapons equipped by models in that unit by 1 (to a best of 3+). While a friendly **^^Storm Guardians^^** unit is part of this detachment, improve the Weapon Skill characteristic of melee weapons equipped by models in that unit by 1 (to a best of 3+). These units can be called Black Guardian Defenders and Black Guardian Storm Squads.\n\n' +
      'Composition: Asuryani units only (no Drukhari, Harlequins, Ynnari or Corsairs). Your army must include at least one **^^Farseer^^** (or **^^Farseer Skyrunner^^**) and at least one **^^Guardian Defenders^^** or **^^Storm Guardians^^** unit. Units in this army are **^^Ulthwé^^** units for these rules.'],
    enh: [
      ['Witchblade of the Damned', '**^^Farseer^^** or **^^Farseer Skyrunner^^** model only', 'The bearer\'s Witchblade has the **[DEVASTATING WOUNDS]** ability and its Damage characteristic is D3+1. In addition, once per battle, the bearer can use its Doom ability without taking a test.'],
      ['Crystal Targeting Matrix', '**^^Aeldari Character^^** model only', 'While the bearer is leading a unit, ranged weapons equipped by models in that unit have the **[SUSTAINED HITS 1]** ability. If that unit is a **^^Guardian Defenders^^** unit, those weapons also have the **[LETHAL HITS]** ability.'],
      ['Black Robes of Ulthwé', '**^^Aeldari Character^^** model only', 'Models in the bearer\'s unit have the Feel No Pain 5+ ability against mortal wounds, and each time a **[PSYCHIC]** ranged attack targets the bearer\'s unit, subtract 1 from the Hit roll.'],
      ['The Eye\'s Vigil', '**^^Aeldari Character^^** model only', 'Once per battle, at the start of your opponent\'s Command phase, the bearer can take a Battle-shock test (Leadership 5+). If it is passed, until the start of your next turn, add 1 to the Objective Control characteristic of models in friendly **^^Ulthwé^^** units within 12" of the bearer, and the bearer\'s unit has the Stealth ability.'],
    ],
    strats: [
      ['Ulthwé\'s Vengeance', 1, 'Battle Tactic', 'Your Shooting phase, just after a friendly **^^Ulthwé^^** unit has been selected to shoot.', 'That unit.', 'Until the end of the phase, ranged weapons equipped by models in your unit have the **[SUSTAINED HITS 1]** and **[IGNORES COVER]** abilities.'],
      ['Eldritch Foresight', 1, 'Strategic Ploy', 'Start of your opponent\'s Shooting phase.', 'One friendly **^^Farseer^^** or **^^Warlock Conclave^^** unit.', 'Until the end of the phase, each time an attack targets a friendly **^^Ulthwé^^** unit within 12" of your unit, subtract 1 from the Hit roll.'],
      ['Last Stand at the Eye', 1, 'Battle Tactic', 'Start of your opponent\'s Shooting phase.', 'One friendly **^^Ulthwé Infantry^^** unit wholly within range of an objective marker you control.', 'Until the end of the phase, models in your unit have a 4+ invulnerable save against ranged attacks, and until the end of the turn your unit automatically passes Battle-shock tests.'],
      ['Doomspeaker\'s Curse', 2, 'Strategic Ploy', 'Your Command phase.', 'One enemy unit within 24" of and visible to a friendly **^^Farseer^^** model.', 'Until the start of your next turn, each time a friendly **^^Ulthwé^^** model makes an attack that targets that enemy unit, add 1 to the Wound roll. Each enemy unit can only be targeted by this Stratagem once per battle.'],
      ['The Standing Watch', 1, 'Battle Tactic', 'Battle-shock step of your Command phase.', 'One friendly **^^Ulthwé Battleline^^** unit.', 'Until your next Command phase, your unit automatically passes Battle-shock tests, and attacks that target your unit cannot benefit from positive modifiers to the Hit roll.'],
      ['Ulthwé Endures', 2, 'Epic Deed', 'End of your opponent\'s turn, if a friendly **^^Ulthwé Guardian Defenders^^** or **^^Storm Guardians^^** unit was destroyed this battle round.', 'That destroyed unit.', 'Set that unit up again at half its Starting Strength (rounding up), each model with 1 wound remaining, wholly within your deployment zone and more than 9" horizontally from all enemy units. You can only use this Stratagem once per battle.'],
    ],
  },
];

for (const d of DEFS) {
  const b = createBuilder({ root: ROOT, catalogueName: d.catalogueName, factionLibrary: d.file });
  const doc = JSON.parse(fs.readFileSync(path.join(ROOT, d.file), 'utf8'));
  const cat = doc.catalogue;
  const detGroup = cat.sharedSelectionEntryGroups.find(g => g.name === d.detGroup);
  const enhGroup = cat.sharedSelectionEntryGroups.find(g => g.name === d.enhGroup);
  if (!detGroup || !enhGroup) throw new Error(`${d.file}: no ${d.detGroup}/${d.enhGroup} group`);
  const id = b.id(d.key);
  const det = {
    name: d.name, id, hidden: false, import: true, type: 'upgrade',
    categoryLinks: [{ name: 'Take and Hold', id: b.id(`${d.key}:disposition`), hidden: false, primary: false, targetId: TAKE_AND_HOLD }],
    constraints: b.cons ? b.cons(d.key, null, 1) : [{ id: b.id(`${d.key}:max`), field: 'selections', scope: 'parent', shared: true, type: 'max', value: 1 }],
    costs: [{ name: 'pts', typeId: b.PTS, value: 0 }, { name: 'Detachment Points', typeId: b.DP, value: 1 }],
    rules: [
      { name: d.rule[0], id: b.id(`${d.key}:rule`), hidden: false, description: d.rule[1] },
      ...d.strats.map(s => strat(b, d.key, s)),
    ],
  };
  const notTaken = { childId: id, field: 'selections', includeChildForces: true, includeChildSelections: true, scope: 'roster', shared: true, type: 'lessThan', value: 1 };
  // Aeldari detachments are hidden in Drukhari armies: copy that from an official Asuryani detachment
  if (d.copyHideFrom) {
    const src = detGroup.selectionEntries.find(e => e.name === d.copyHideFrom);
    det.modifiers = JSON.parse(JSON.stringify(src.modifiers || []));
  }
  const enh = {
    name: `${d.name.replace(' [NFLB]', '')} Enhancements [NFLB]`, id: b.id(`${d.key}:enh`), hidden: false,
    constraints: [{ id: b.id(`${d.key}:enh:max`), field: 'selections', scope: 'parent', shared: true, type: 'max', value: 1 }],
    modifiers: [{ field: 'hidden', type: 'set', value: true, conditions: [notTaken] }],
    selectionEntries: d.enh.map(([name, restriction, text]) => ({
      name, id: b.id(`${d.key}:enh:${name}`), hidden: false, import: true, type: 'upgrade',
      constraints: [
        { id: b.id(`${d.key}:enh:${name}:max`), field: 'selections', scope: 'parent', shared: true, type: 'max', value: 1 },
        { id: b.id(`${d.key}:enh:${name}:roster`), field: 'selections', scope: 'roster', shared: true, type: 'max', value: 1, includeChildSelections: true, includeChildForces: true },
      ],
      costs: [{ name: 'pts', typeId: b.PTS, value: ENH_PTS }, { name: 'Enhancements', typeId: b.ENH, value: 1 }],
      profiles: [b.ability(`${d.key}:enh`, name, `${restriction}. ${text}`)],
    })),
  };
  detGroup.selectionEntries = [...detGroup.selectionEntries.filter(e => e.id !== det.id), det];
  enhGroup.selectionEntryGroups = [...(enhGroup.selectionEntryGroups || []).filter(e => e.id !== enh.id), enh];
  cat.revision++;
  console.log(`${d.file}: ${det.name} (${det.rules.length} rules, ${enh.selectionEntries.length} enhancements) -> revision ${cat.revision}`);
  if (WRITE) fs.writeFileSync(path.join(ROOT, d.file), JSON.stringify(doc, null, 2) + '\n');
}
if (!WRITE) console.log('(dry run; pass --write)');
