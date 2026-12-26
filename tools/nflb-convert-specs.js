// Specs for tools/nflb-convert-legends.js — Legends units GW dropped in 11e that NFLB keeps, each in step with 11e.
// weapons: lower-case weapon name → [Range, A, BS/WS, S, AP, D, Keywords] (11e profile; shared ones get private copies)
// stats: Unit profile values. dropRules: infoLinks to remove. dropAbilities: own ability profiles to remove.
// abilities: [name, text] own ability profiles to add. note: the NFLB Homebrew explanation (also on the card).
module.exports = [
  {
    name: 'Imperial Space Marine', legend: 'Imperial Space Marine [Legends]', file: 'Imperium - Space Marines.json',
    confirmed: 'GW app (Space Marines codex out, Legends shown): not there, 2026-12-26',
    stats: { T: 5 },
    dropAbilities: ['Support'],
    abilities: [['Support', 'This model can be attached to the following units: ASSAULT INTERCESSOR SQUAD, INTERCESSOR SQUAD, ASSAULT SQUAD, COMMAND SQUAD, DEVASTATOR SQUAD, TACTICAL SQUAD, VANGUARD VETERAN SQUAD.']],
    note: 'GW dropped the Imperial Space Marine (the 2008 special-edition figure) from 11th edition Legends. NFLB keeps it: T5 like every 11e power-armoured Marine (Lieutenant, Legionnaires), and it can now also support the 11e Intercessor and Assault Intercessor Squads. Weapons and abilities stay as GW\'s last Legends datasheet; points stay on GW\'s last Legends cost.',
  },
  {
    name: 'Sokar-pattern Stormbird', legend: 'Sokar-pattern Stormbird [Legends]', file: 'Library - Astartes Heresy Legends.json',
    confirmed: 'GW app (Space Marines codex out, Legends shown): not there, 2026-12-26',
    weapons: {
      'twin heavy bolter': ['36"', 3, '3+', 5, -1, 2, 'Rapid Fire 2, Sustained Hits 1, Twin-linked'],
      'twin lascannon': ['48"', 1, '3+', 12, -3, 'D3+3', 'Twin-linked'],
      'hellstrike missile battery': ['72"', 4, '3+', 8, -2, 3, 'Anti-Fly 4+'],
    },
    dropAbilities: ['Damaged', 'Aerial Assault'],
    abilities: [
      ['Damaged 13', 'While this model has 13 or fewer wounds remaining, it is damaged: while a model is damaged, its attacks have -1 to hit rolls.'],
      ['Aerial Assault', 'In your Movement phase, when this unit ends a normal move, units embarked within this unit can make an assault disembark move, provided every model in the embarked unit has Deep Strike.'],
    ],
    note: 'GW dropped the Sokar-pattern Stormbird from 11th edition Legends. NFLB keeps it in step with 11e: twin heavy bolters and twin lascannons on their 11e codex profiles, Hellstrike missile battery and Aerial Assault as the 11e Thunderhawk Gunship, Damaged 13 in 11e wording. Hull, transport and points stay as GW\'s last Legends datasheet.',
  },
];

// card text for the Primarch Project generator (Workspace\generate_nflb_legends_cards.js)
const CARD = {
  'Imperial Space Marine': { faction: 'Adeptus Astartes', subtitle: '2008 special-edition Space Marine', pdfDir: '11th Edition',
    composition: '1 Imperial Space Marine. Equipped with: disintegration combi-gun; disintegration pistol; close combat weapon.',
    keywords: 'Infantry &bull; Character &bull; Grenades &bull; Imperium &bull; Adeptus Astartes &bull; Imperial Space Marine', tags: 'space-marines',
    desc: 'The 2008 special-edition Marine, dropped from 11e Legends: T5 like every 11e Marine, supports Intercessors as well as the classic squads.' },
  'Sokar-pattern Stormbird': { faction: 'Adeptus Astartes &bull; Heresy Legends', subtitle: 'Forge World super-heavy assault transport', pdfDir: '11th Edition',
    composition: '1 Sokar-pattern Stormbird. Equipped with: Hellstrike missile battery; 3 twin heavy bolters; 4 twin lascannons; armoured hull.',
    keywords: 'Vehicle &bull; Titanic &bull; Aircraft &bull; Fly &bull; Transport &bull; Imperium &bull; Adeptus Astartes &bull; Sokar-pattern Stormbird', tags: 'space-marines chaos-space-marines',
    desc: 'The Legion super-heavy lander, dropped from 11e Legends: carries 55 and a Rhino, codex twin bolters and lascannons, Thunderhawk Hellstrikes. Heretic Astartes can take it too.' },
};
// every NFLB-for-dropped-Legends unit is interim: GW has said some removed Legends will come back
const RETURN = ' GW has said some removed Legends will come back: if this one returns to the GW app, GW\'s datasheet replaces this NFLB version.';
module.exports.forEach(s => { s.card = CARD[s.name]; if (!s.note.includes('GW has said')) s.note += RETURN; });
