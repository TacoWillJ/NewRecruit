// node tools/add-red-gobbo-squigmobile.js [--write]
// Adds GW's Dec 2026 datasheet "Da Red Gobbo's Squigmobile" (Orks, 60 pts) to Orks.json.
// Source: Wahapedia 000004273 (stats, weapons, abilities, keywords). Re-running replaces the earlier copy.
const fs = require('fs');
const crypto = require('crypto');
const write = process.argv.includes('--write');
const FILE = 'Orks.json';
const raw = fs.readFileSync(FILE, 'utf8');
const root = JSON.parse(raw);
const cat = root.catalogue;
const NAME = "Da Red Gobbo's Squigmobile";
const id = () => 'nflb-' + crypto.randomBytes(6).toString('hex');

// cost list copied from a current Ork Epic Hero so the cost types match
const tmpl = cat.sharedSelectionEntries.find(e => e.name === 'Boss Snikrot');
const costs = tmpl.costs.map(c => ({ ...c, value: c.name === 'pts' ? 60 : 0 }));

const cl = (name, targetId, primary = false) => ({ name, id: id(), primary, targetId });
const rule = (name, targetId, append) => {
  const r = { name, id: id(), hidden: false, targetId, type: 'rule' };
  if (append !== undefined) r.modifiers = [{ field: 'name', join: ' ', type: 'append', value: append }];
  return r;
};
const ch = (name, text, typeId) => ({ name, $text: text, typeId });
const weapon = (name, ranged, [rng, a, skill, s, ap, d, kw]) => ({
  name, id: id(), hidden: false, import: true, type: 'upgrade',
  constraints: [
    { id: id(), field: 'selections', scope: 'parent', shared: true, type: 'min', value: 1 },
    { id: id(), field: 'selections', scope: 'parent', shared: true, type: 'max', value: 1 },
  ],
  profiles: [ranged ? {
    name, id: id(), hidden: false, typeId: 'f77d-b953-8fa4-b762', typeName: 'Ranged Weapons',
    characteristics: [ch('Range', rng, '9896-9419-16a1-92fc'), ch('A', a, '3bb-c35f-f54-fb08'), ch('BS', skill, '94d-8a98-cf90-183e'),
      ch('S', s, '2229-f494-25db-c5d3'), ch('AP', ap, '9ead-8a10-520-de15'), ch('D', d, 'a354-c1c8-a745-f9e3'), ch('Keywords', kw, '7f1b-8591-2fcf-d01c')],
  } : {
    name, id: id(), hidden: false, typeId: '8a40-4aaa-c780-9046', typeName: 'Melee Weapons',
    characteristics: [ch('Range', rng, '914c-b413-91e3-a132'), ch('A', a, '2337-daa1-6682-b110'), ch('WS', skill, '95d1-95f-45b4-11d6'),
      ch('S', s, 'ab33-d393-96ce-ccba'), ch('AP', ap, '41a0-1301-112a-e2f2'), ch('D', d, '3254-9fe6-d824-513e'), ch('Keywords', kw, '893f-9000-ccf7-648e')],
  }],
});

const entry = {
  name: NAME, id: id(), hidden: false, import: true, type: 'model',
  categoryLinks: [
    cl('Epic Hero', '4f3a-f0f7-6647-348d', true),
    cl('Character', '9cfd-1c32-585f-7d5c'),
    cl('Mounted', '14a0-40c9-2748-ae6e'),
    cl('Grots', 'c7c7-ef60-67e3-def2'),
    cl('Explosives', 'e33d-891d-33aa-e9bf'),
    cl('Da Red Gobbo', '731a-7e61-9186-2f1'),
    cl('Faction: Orks', '56cc-5f43-2403-8da0'),
  ],
  constraints: [{ id: id(), field: 'selections', scope: 'roster', shared: true, type: 'max', value: 1 }],
  costs,
  entryLinks: [{ name: 'Warlord', id: id(), hidden: false, import: true, targetId: '8b5-898c-f79b-5a9c', type: 'selectionEntry' }],
  infoLinks: [
    rule('Deadly Demise', 'b68a-5ded-65ac-98c', 1),
    rule('Lone Operative', 'a8a0-8fe7-898-e0f3'),
    rule('Scouts', 'ada6-bac1-ffe0-d6f7', '6"'),
    rule('Da Boss', 'ebb0-ef6d-a20a-ee1b'),
    rule('Waaagh!', '37c-6ef9-277-9091'),
  ],
  profiles: [
    {
      name: NAME, id: id(), hidden: false, typeId: 'c547-1836-d8a-ff4f', typeName: 'Unit',
      characteristics: [ch('M', '12"', 'e703-ecb6-5ce7-aec1'), ch('T', '6', 'd29d-cf75-fc2d-34a4'), ch('Sv', '4+', '450-a17e-9d5e-29da'),
        ch('W', '4', '750a-a2ec-90d3-21fe'), ch('LD', '7+', '58d2-b879-49c7-43bc'), ch('OC', '2', 'bef7-942a-1a23-59f8')],
    },
    {
      name: "Redistributin' da Gifts", id: id(), hidden: false, typeId: '9cc3-6d83-4dd3-9b64', typeName: 'Abilities',
      characteristics: [ch('Description', 'You can target this unit with the Explosives Stratagem, regardless of any other uses of that Stratagem this phase. If you do:\n- That use is -1CP.\n- That use does not prevent any uses of that Stratagem on other units this phase.', '9b8f-694b-e5e-b573')],
    },
  ],
  selectionEntries: [
    weapon('Kustom grot blasta', true, ['12"', 'D3', '3+', '5', '-1', '2', 'Pistol, Lethal Hits: non-Monster/Vehicle']),
    weapon('Sack of gifts', false, ['Melee', '3', '3+', '3', '0', '1', '']),
  ],
  selectionEntryGroups: tmpl.selectionEntryGroups ? JSON.parse(JSON.stringify(tmpl.selectionEntryGroups)).map(g => {
    g.id = id(); (g.entryLinks || []).forEach(l => { l.id = id(); }); return g;
  }) : undefined,
};
if (!entry.selectionEntryGroups) delete entry.selectionEntryGroups;

// remove an earlier copy (re-run)
const old = cat.sharedSelectionEntries.find(e => e.name === NAME);
if (old) {
  cat.sharedSelectionEntries = cat.sharedSelectionEntries.filter(e => e !== old);
  cat.entryLinks = cat.entryLinks.filter(l => l.targetId !== old.id);
}
cat.sharedSelectionEntries.push(entry);
cat.entryLinks.push({ name: NAME, id: id(), hidden: false, import: true, targetId: entry.id, type: 'selectionEntry' });
if (!old) cat.revision = Number(cat.revision) + 1;

console.log((old ? 'replaced ' : 'added ') + NAME + ' (' + entry.id + '), 60 pts; Orks revision ' + cat.revision);
if (write) {
  const ind = (raw.match(/\n( +)"/) || [, '  '])[1].length;
  fs.writeFileSync(FILE, JSON.stringify(root, null, ind) + (raw.endsWith('\n') ? '\n' : ''));
  console.log('written');
} else console.log('dry run (pass --write)');
