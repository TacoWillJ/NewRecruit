// NFLB homebrew units GW dropped (no 11e datasheet, no Legends): group 3 of the gone-list re-check.
// Built from each unit's last real datasheet, brought in step with 11e. Read by tools/nflb-add-units.js (New Recruit)
// and Workspace\generate_nflb_legends_cards.js (cards), so card and New Recruit always match.
//
// shell: an existing entry cloned for its cost types, battle-size modifiers and Crusade/Enhancement pickers
//        (its profiles, weapons and own options are replaced unless keepOptions is set).
// models: [{ name, min, max, stats?, weapons: [fixed], choices: [{ name, min, max, options: [weapon | {name, weapons}] }] }]
// weapons: name -> [Range, A, BS/WS, S, AP, D, Keywords] (melee when Range is 'Melee').
// rules: [name, append?] linked by name (found on other entries of the same catalogue). abilities: [name, text].
// tiers: [[models at least, pts]].
const W = {
  // 11e codex profiles (Relic Contemptor [NFLB-L], Space Marine codex)
  'Twin heavy bolter': ['36"', 3, '3+', 5, -1, 2, 'Rapid Fire 2, Sustained Hits 1, Twin-linked'],
  'Twin autocannon': ['48"', 2, '3+', 9, -1, 3, 'Twin-linked'],
  'Twin lascannon': ['48"', 1, '3+', 12, -3, 'D3+3', 'Twin-linked'],
  'Kheres assault cannon': ['24"', 6, '3+', 7, -1, 1, 'Devastating Wounds'],
  'Multi-melta': ['18"', 2, '3+', 10, -3, 'D3+2', 'Melta 3'],
  'Heavy plasma cannon - standard': ['36"', 'D3', '3+', 7, -2, 2, 'Blast'],
  'Heavy plasma cannon - supercharge': ['36"', 'D3', '3+', 8, -3, 3, 'Blast, Hazardous'],
  'Cyclone missile launcher - frag': ['36"', 8, '3+', 4, -1, 1, 'Blast 2'],
  'Cyclone missile launcher - krak': ['36"', 2, '3+', 10, -2, 'D3+3', ''],
  'Armoured feet': ['Melee', 6, '3+', 6, 0, 1, ''],
};

module.exports = [
  {
    name: 'Contemptor-Mortis Dreadnought', file: 'Imperium - Space Marines.json', tab: 'Space Marines', row: 'Contemptor Mortis Dreadnought (FW)',
    shell: { file: 'Library - Astartes Heresy Legends.json', name: 'Relic Contemptor Dreadnought [NFLB-L]' },
    source: '9e Codex Space Marines (Forge World) datasheet', pts: 150,
    categories: ['Vehicle', 'Walker', 'Dreadnought', 'Imperium', 'Faction: Adeptus Astartes'],
    rules: [['Deadly Demise', '1'], ['Combat Doctrines'], ['Templar Vows']],
    stats: { M: '6"', T: 9, Sv: '2+', W: 10, LD: '6+', OC: 3, InSv: '5+' },
    weapons: { ...W },
    models: [{ weapons: ['Armoured feet'], choices: [
      { name: 'Paired weapons', min: 1, max: 1, options: [
        { name: '2 twin heavy bolters', weapons: ['Twin heavy bolter'] }, { name: '2 twin autocannons', weapons: ['Twin autocannon'] },
        { name: '2 twin lascannons', weapons: ['Twin lascannon'] }, { name: '2 Kheres assault cannons', weapons: ['Kheres assault cannon'] },
        { name: '2 multi-meltas', weapons: ['Multi-melta'] },
        { name: '2 heavy plasma cannons', weapons: ['Heavy plasma cannon - standard', 'Heavy plasma cannon - supercharge'] }] },
      { name: 'Cyclone missile launcher', min: 0, max: 1, options: [
        { name: 'Cyclone missile launcher', weapons: ['Cyclone missile launcher - frag', 'Cyclone missile launcher - krak'] }] }] }],
    abilities: [
      ['Mortis Strike', 'Each time this model makes a ranged attack that targets a unit that is not Below Half-strength, you can re-roll the Hit roll.'],
      ['Twin Mounts', 'This model is equipped with two of its paired weapon: each pair counts as two weapons when it shoots.'],
    ],
    note: 'GW dropped the Contemptor-Mortis after 9th edition. NFLB keeps it on the 11e Relic Contemptor chassis and codex weapon profiles, with the 11e Mortis Dreadnought\'s Mortis Strike for the twin-mount targeting array.',
    card: { faction: 'Adeptus Astartes', subtitle: 'Forge World twin-mount Contemptor', tags: 'space-marines',
      composition: '1 Contemptor-Mortis Dreadnought. Equipped with: one pair of weapons (2 twin heavy bolters, 2 twin autocannons, 2 twin lascannons, 2 Kheres assault cannons, 2 multi-meltas or 2 heavy plasma cannons); armoured feet. It can also take a cyclone missile launcher.',
      keywords: 'Vehicle &bull; Walker &bull; Dreadnought &bull; Imperium &bull; Adeptus Astartes &bull; Contemptor-Mortis Dreadnought',
      desc: 'The twin-mount Forge World Contemptor, dropped after 9e: Relic Contemptor chassis, a matched pair of codex heavy weapons and Mortis Strike.' },
  },
  {
    name: 'Cassor the Damned', file: 'Imperium - Blood Angels.json', tab: 'Blood Angels', row: 'Cassor the Damned (FW)',
    shell: { file: 'Imperium - Blood Angels.json', name: 'Death Company Dreadnought' },
    source: '7e Imperial Armour (Blood Angels) datasheet', pts: 200, maxRoster: 1,
    categories: ['Epic Hero', 'Vehicle', 'Walker', 'Dreadnought', 'Imperium', 'Faction: Adeptus Astartes', 'Faction: Blood Angels', 'Death Company'],
    rules: [['Deadly Demise', 'D3'], ['Feel No Pain', '6+'], ['Black Rage']],
    keepAbilities: ['Driven by Fury'],
    stats: { M: '8"', T: 10, Sv: '2+', W: 12, LD: '6+', OC: 4, InSv: '5+' },
    weapons: {
      'Built-in meltagun': ['12"', 1, '3+', 9, -4, 'D6', 'Melta 2'],
      'Built-in storm bolter': ['24"', 2, '3+', 4, 0, 1, 'Rapid Fire 2'],
      'Blood talons': ['Melee', 8, '3+', 10, -2, 2, 'Cleave 2, Twin-linked, Sustained Hits 1: non-Monster/Vehicle'],
    },
    models: [{ weapons: ['Built-in meltagun', 'Built-in storm bolter', 'Blood talons'] }],
    abilities: [
      ['None Can Stay My Wrath', 'This model is never damaged by its own wounds (it has no Damaged ability) and it cannot be Battle-shocked.'],
      ['Magna-grapple', 'In your Shooting phase, select one enemy VEHICLE or MONSTER unit within 12" of and visible to this model and roll one D6: on a 4+, until the end of the turn that unit cannot Fall Back and you can re-roll charge rolls for this model that target it.'],
    ],
    note: 'GW dropped Cassor the Damned after 7th edition. NFLB keeps him on the 11e Death Company Dreadnought (Black Rage, Driven by Fury, blood talons) with a Contemptor\'s atomantic shielding (5+ invulnerable save), his built-in meltagun and storm bolter, and his named rules in 11e wording.',
    card: { faction: 'Adeptus Astartes &bull; Blood Angels', subtitle: 'Death Company Contemptor', tags: 'space-marines',
      composition: '1 Cassor the Damned (Epic Hero). Equipped with: built-in meltagun; built-in storm bolter; blood talons.',
      keywords: 'Epic Hero &bull; Vehicle &bull; Walker &bull; Dreadnought &bull; Imperium &bull; Adeptus Astartes &bull; Blood Angels &bull; Death Company &bull; Cassor the Damned',
      desc: 'The Death Company Contemptor of the Blood Angels, dropped after 7e: 11e Death Company Dreadnought rules, atomantic shielding and his magna-grapple.' },
  },
  {
    name: 'Swiftclaws', file: 'Imperium - Space Wolves.json', tab: 'Space Wolves', row: 'Swiftclaws (Pre-Primaris, FW)',
    shell: { file: 'Imperium - Space Marines.json', name: 'Outrider Squad' }, keepOptions: true,
    source: '8e Codex Space Wolves datasheet',
    addCategories: ['Faction: Space Wolves'], dropCategories: ['Outrider Squad'],
    dropAbilities: ['Full-throttle Assault'],
    abilities: [['Berserk Charge', 'When this unit is selected to make an advance move, that advance move does not prevent this unit from being eligible to declare a charge.']],
    note: 'GW dropped the Swiftclaws (Blood Claws on bikes) after 8th edition. Their bike rules were the Space Marine Bike Squad\'s, so NFLB plays them as the 11e Outrider Squad, at Outrider points, with the 11e Blood Claws\' Berserk Charge instead of Full-throttle Assault.',
    card: { faction: 'Adeptus Astartes &bull; Space Wolves', subtitle: 'Blood Claw bike pack', tags: 'space-marines',
      composition: '1 Swiftclaw Pack Leader and 2-5 Swiftclaws, as the 11e Outrider Squad (same models, weapons and options).',
      keywords: 'Mounted &bull; Imperium &bull; Adeptus Astartes &bull; Space Wolves &bull; Swiftclaws',
      desc: 'Blood Claws on bikes, dropped after 8e: the 11e Outrider Squad with the Blood Claws\' Berserk Charge.' },
  },
  {
    name: 'Fallen', file: 'Chaos - Chaos Space Marines.json', tab: 'Dark Angels', row: 'Fallen', alsoRows: [['Chaos Space Marines', 'Fallen (Cypher\'s Fallen)']],
    shell: { file: 'Chaos - Chaos Space Marines.json', name: 'Legionaries' },
    source: '9e Fallen datasheet', pts: 85, tiers: [[6, 165]], rules: [],
    categories: ['Infantry', 'Chaos', 'Grenades', 'Faction: Heretic Astartes'],
    stats: { M: '6"', T: 5, Sv: '3+', W: 2, LD: '6+', OC: 2 },
    weapons: {
      'Bolt pistol': ['12"', 1, '3+', 5, -1, 1, 'Pistol'], 'Boltgun': ['24"', 2, '3+', 5, -1, 1, ''],
      'Flamer': ['12"', 'D6', '-', 4, 0, 1, 'Ignores Cover, Torrent'], 'Meltagun': ['12"', 1, '3+', 9, -4, 'D6', 'Melta 2'],
      'Plasma gun - standard': ['24"', 1, '3+', 7, -2, 1, 'Rapid Fire 1'], 'Plasma gun - supercharge': ['24"', 1, '3+', 8, -3, 2, 'Hazardous, Rapid Fire 1'],
      'Heavy bolter': ['36"', 3, '4+', 5, -1, 2, 'Heavy, Sustained Hits 1'], 'Autocannon': ['48"', 2, '4+', 9, -1, 3, 'Heavy'],
      'Missile launcher - frag': ['48"', 'D6', '4+', 4, 0, 1, 'Blast, Heavy'], 'Missile launcher - krak': ['48"', 1, '4+', 9, -2, 'D6', 'Heavy'],
      'Lascannon': ['48"', 1, '4+', 12, -3, 'D6+1', 'Heavy'],
      'Astartes chainsword': ['Melee', 4, '3+', 5, -1, 1, ''], 'Close combat weapon': ['Melee', 3, '3+', 5, 0, 1, ''],
      'Power weapon': ['Melee', 4, '3+', 5, -2, 1, ''], 'Power fist': ['Melee', 3, '3+', 8, -2, 2, ''],
      'Lightning claws': ['Melee', 5, '3+', 5, -2, 1, 'Twin-linked'],
    },
    models: [
      { name: 'Fallen Champion', min: 1, max: 1, stats: { LD: '6+' }, weapons: ['Bolt pistol'], choices: [
        { name: 'Melee weapon', min: 1, max: 1, options: ['Astartes chainsword', 'Power weapon', 'Power fist', 'Lightning claws'] }] },
      { name: 'Fallen w/ boltgun', min: 0, max: 9, weapons: ['Bolt pistol', 'Boltgun', 'Close combat weapon'] },
      { name: 'Fallen w/ chainsword', min: 0, max: 9, weapons: ['Bolt pistol', 'Astartes chainsword'] },
      { name: 'Fallen w/ special or heavy weapon', min: 0, max: 2, weapons: ['Bolt pistol', 'Close combat weapon'], choices: [
        { name: 'Special or heavy weapon', min: 1, max: 1, options: ['Flamer', 'Meltagun', { name: 'Plasma gun', weapons: ['Plasma gun - standard', 'Plasma gun - supercharge'] },
          'Heavy bolter', 'Autocannon', { name: 'Missile launcher', weapons: ['Missile launcher - frag', 'Missile launcher - krak'] }, 'Lascannon'] }] },
    ],
    abilities: [
      ['Fallen Angels', 'Each time a model in this unit makes a ranged attack, if this unit Remained Stationary this turn, re-roll a Hit roll of 1. You can re-roll Battle-shock tests taken for this unit.'],
      ['Hateful Assault', 'Each time this unit makes a Charge move, until the end of the turn, add 1 to the Attacks characteristic of melee weapons equipped by models in this unit.'],
    ],
    note: 'GW dropped the Fallen after 9th edition (Cypher stayed). NFLB keeps them as 11e power-armoured Marines (T5, W2) with codex weapon profiles, Legionaries points, and their 9e Fallen Angels and Hateful Assault rules in 11e wording. They are renegades, not Chaos-pledged: no Dark Pacts. 5-10 models; up to 2 take a special or heavy weapon.',
    card: { faction: 'Chaos Space Marines &bull; Fallen Angels', subtitle: 'The Fallen of Caliban', tags: 'chaos-space-marines space-marines',
      composition: '1 Fallen Champion and 4-9 Fallen. Each Fallen has a bolt pistol and a boltgun or Astartes chainsword; up to 2 can take a flamer, meltagun, plasma gun, heavy bolter, autocannon, missile launcher or lascannon. The Champion has a bolt pistol and an Astartes chainsword, power weapon, power fist or lightning claws.',
      keywords: 'Infantry &bull; Grenades &bull; Chaos &bull; Heretic Astartes &bull; Fallen',
      desc: 'The Fallen Dark Angels who march with Cypher, dropped after 9e: 11e Marine profiles, Fallen Angels and Hateful Assault, no Dark Pacts.' },
  },
  {
    name: 'Hyperios Air Defence Battery', file: 'Imperium - Space Marines.json', tab: 'Space Marines', row: 'Hyperios Air Defence Battery (FW)',
    shell: { file: 'Library - Astartes Heresy Legends.json', name: 'Rapier Carrier [Legends]' },
    source: '7e Imperial Armour datasheet', pts: 80,
    categories: ['Vehicle', 'Artillery', 'Imperium', 'Faction: Adeptus Astartes'],
    rules: [['Combat Doctrines'], ['Templar Vows']],
    stats: { M: '3"', T: 6, Sv: '2+', W: 6, LD: '6+', OC: 1 },
    weapons: {
      'Hyperios missile launcher': ['60"', 4, '3+', 8, -2, 2, 'Anti-Fly 2+, Heavy'],
      'Armoured hull': ['Melee', 2, '3+', 4, 0, 1, ''],
    },
    models: [{ weapons: ['Hyperios missile launcher', 'Armoured hull'] }],
    abilities: [
      ['Skyspear Targeting', 'Each time this model makes a ranged attack that targets a unit that can FLY, you can re-roll the Hit roll.'],
      ['Automated Artillery', 'This model has no crew. It cannot declare a charge and it cannot be selected to Fall Back.'],
    ],
    note: 'GW dropped the Hyperios Air Defence Battery after 7th edition. NFLB keeps it on the 11e Rapier Carrier chassis, with the Hyperios missile launcher of our NFLB Hyperios Missile Tank (11e).',
    card: { faction: 'Adeptus Astartes', subtitle: 'Forge World automated anti-air platform', tags: 'space-marines',
      composition: '1 Hyperios Air Defence Battery. Equipped with: Hyperios missile launcher; armoured hull.',
      keywords: 'Vehicle &bull; Artillery &bull; Imperium &bull; Adeptus Astartes &bull; Hyperios Air Defence Battery',
      desc: 'The Rapier-sized automated anti-air launcher, dropped after 7e: Rapier Carrier chassis and the Hyperios missile launcher.' },
  },
  {
    name: 'Bunker Annex', file: 'Imperium - Space Marines.json', tab: 'Space Marines', row: 'Bunker Annex (FW)',
    shell: { file: 'Imperium - Space Marines.json', name: 'Hammerfall Bunker [Legends]' },
    source: '9e Imperial Armour datasheet', pts: 120,
    categories: ['Fortification', 'Transport', 'Imperium', 'Faction: Adeptus Astartes'],
    rules: [['Deadly Demise', 'D3'], ['Damaged', '4'], ['Firing Deck', '6'], ['Combat Doctrines']],
    keepAbilities: ['Fortification', 'Ceramite Cover'],
    stats: { M: '-', T: 10, Sv: '3+', W: 12, LD: '6+', OC: 0 },
    transport: 'This model has a transport capacity of 12 ADEPTUS ASTARTES INFANTRY models. Each GRAVIS or TERMINATOR model takes up the space of 2 models. It cannot transport CENTURION models.',
    weapons: { 'Castellum air defence missiles': ['48"', 'D6', '4+', 8, -2, 3, 'Anti-Fly 2+'] },
    models: [{ weapons: ['Castellum air defence missiles'] }],
    abilities: [],
    note: 'GW dropped the Bunker Annex after 9th edition. NFLB keeps it on the 11e Hammerfall Bunker rules (Fortification, Ceramite Cover) at a smaller size: T10, 12 wounds, transport 12, with Firing Deck for its fire points and its anti-air missiles (the old +2 to hit against Aircraft becomes Anti-Fly 2+).',
    card: { faction: 'Adeptus Astartes', subtitle: 'Forge World modular bunker', tags: 'space-marines',
      composition: '1 Bunker Annex. Equipped with: Castellum air defence missiles.',
      keywords: 'Fortification &bull; Transport &bull; Imperium &bull; Adeptus Astartes &bull; Bunker Annex',
      desc: 'The small modular bunker, dropped after 9e: Hammerfall Bunker rules, transport 12, Firing Deck 6 and anti-air missiles.' },
  },
  {
    name: 'Tacticus Bunker', file: 'Imperium - Space Marines.json', tab: 'Space Marines', row: 'Tacticus Bunker (FW)',
    shell: { file: 'Imperium - Space Marines.json', name: 'Hammerfall Bunker [Legends]' },
    source: '9e Imperial Armour datasheet', pts: 210,
    categories: ['Fortification', 'Transport', 'Imperium', 'Faction: Adeptus Astartes'],
    rules: [['Deadly Demise', 'D6'], ['Damaged', '7'], ['Firing Deck', '10'], ['Combat Doctrines']],
    keepAbilities: ['Fortification', 'Ceramite Cover'],
    stats: { M: '-', T: 12, Sv: '3+', W: 20, LD: '6+', OC: 0 },
    transport: 'This model has a transport capacity of 30 ADEPTUS ASTARTES INFANTRY models. Each GRAVIS or TERMINATOR model takes up the space of 2 models. It cannot transport CENTURION models.',
    weapons: {
      'Castellum air defence missiles': ['48"', 'D6', '4+', 8, -2, 3, 'Anti-Fly 2+'],
      'Castellum battle cannon': ['72"', 'D6+3', '4+', 10, -1, 3, 'Blast'],
      'Castellum Icarus quad lascannon': ['96"', 4, '4+', 12, -3, 'D6+1', 'Anti-Fly 2+'],
    },
    models: [{ weapons: ['Castellum air defence missiles'], choices: [
      { name: 'Turret', min: 1, max: 1, options: ['Castellum battle cannon', 'Castellum Icarus quad lascannon'] }] }],
    abilities: [['Communication Relay', 'In your Command phase, if your WARLORD is embarked within this model, you gain 1CP.']],
    note: 'GW dropped the Tacticus Bunker after 9th edition. NFLB keeps it on the 11e Hammerfall Bunker rules (Fortification, Ceramite Cover) at a larger size: T12, 20 wounds, transport 30, Firing Deck 10, its anti-air missiles and turret in 11e profiles (+2 to hit against Aircraft becomes Anti-Fly 2+), and its Communication Relay.',
    card: { faction: 'Adeptus Astartes', subtitle: 'Forge World command bunker', tags: 'space-marines',
      composition: '1 Tacticus Bunker. Equipped with: Castellum air defence missiles; a Castellum battle cannon or Castellum Icarus quad lascannon.',
      keywords: 'Fortification &bull; Transport &bull; Imperium &bull; Adeptus Astartes &bull; Tacticus Bunker',
      desc: 'The big command bunker, dropped after 9e: Hammerfall Bunker rules, transport 30, Firing Deck 10, turret and Communication Relay.' },
  },
];
const RETURN = ' If GW ever brings it back, GW\'s datasheet replaces this NFLB version.';
module.exports.forEach(s => { s.card.badge = 'NFLB Homebrew — no 11e datasheet'; s.note += ' Built from the ' + s.source + '.' + RETURN; });
