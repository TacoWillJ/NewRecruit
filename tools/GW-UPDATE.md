# GW update checklist (balance slates and codexes)

BSData is gone, so this repo is the master 11e data. Sources of truth, in order:
GW's rules site (40k-rules.warhammer-community.com), then Wahapedia's 11e CSVs, then the GW app as tie-breaker.
Run everything from the repo root. Every script is a dry run unless you pass `--write`.

## 0. Back up and refresh the cache
- Copy all `*.json` somewhere safe first.
- Refresh `.wahapedia/` (gitignored). Check `Last_update.csv`, then download from `https://wahapedia.ru/wh40k11ed/<Name>.csv`:
  Datasheets, Datasheets_models, Datasheets_models_cost, Datasheets_unit_composition, Datasheets_wargear,
  Datasheets_abilities, Abilities, Enhancements, Stratagems, Detachment_abilities, Detachments, Factions, Source, Last_update.

## 1. Points (day one, no need to wait for Wahapedia)
- From GW's site: write lines `U|PAGE|UNIT|cost label|N models|pts` and `W|PAGE|UNIT|per X|pts` into a text file,
  then `node tools/apply-wahapedia-points.js --gw=C:/path/file.txt` (use C:/ paths, not /c/).
- From Wahapedia: `node tools/compare-wahapedia.js FAC...`, then `node tools/apply-wahapedia-points.js FAC... [--write]`.
- Check: `node tools/check-surcharges.js FAC...` (Nth-unit surcharges) and `node tools/dump-pricing.js "<file>.json" "Unit"`.
- Gotchas: copies of a unit exist per chapter or god legion (the updater prefers the copy with the fewest Faction tags);
  Black Templars have their own Gladiator/Impulsor/Repulsor prices; when cloning a surcharge from another unit,
  reset its `instanceOf` childId to the unit's own id; read the NOT CHECKED list it prints.

## 2. Enhancements
- `node tools/compare-enhancements.js FAC...` (add `--write` only when no name repeats across detachments).
- Swapped or renamed enhancements: GW's `/en/<faction>/updates` page lists them. Keep the old entry id when renaming.

## 3. Rules text (after Wahapedia catches up)
- `node tools/compare-abilities.js . --json=.wahapedia/abil-cmp.json`
- `node tools/apply-abilities.js . .wahapedia/abil-cmp.json [--write]` updates wording, Tactical Leader,
  Strategic Commander links and A Class of Their Own. It skips text that came from another faction's datasheet.
  Read the TEXTDIFF list first: a same-named profile can be a different thing (e.g. Cawl's single Canticle).
- `node tools/plan-abilities.js .wahapedia/abil-cmp.json` suggests missing abilities (add / swap / manual). Review by hand:
  repo primarch "see left" abilities use their own profile types, so check for duplicates before adding.
- `node tools/sync-rules-text.js . [--write]` updates detachment rules, enhancement text and army rules.
  It keeps "This detachment has the X tag" sentences and skips same-named enhancements it can't place.
  The report goes to `.wahapedia/rules-sync-report.txt`. A few entries always show (formatting noise).
- `node tools/sync-stratagems.js . [--write]` puts each detachment's stratagems on the detachment as rules
  ("Stratagem: Name (1CP)"), replacing its own earlier ones (ids `nflb-strat-`). Needs Stratagems.csv and
  Detachments.csv in `.wahapedia/`. Report: `.wahapedia/stratagems-report.txt` ("UNUSED ... (4)" lines are
  Boarding Actions / small detachments NR doesn't have; NFLB homebrew detachments are not touched).
  It also puts the 10 core stratagems (type "Core Stratagem") on the game system's Battle Size entry.

## 4. Codexes (the slow part)
- New units must be built: models, weapons, options, points, abilities (Wahapedia tables have all of them; verify in the app).
- Recheck NFLB units, NFLB-L Legends copies and Combat Patrols for the faction.
- **Legends cut:** a codex is when GW decides which of the faction's Legends survive. The GW app shows a faction's
  Legends only once its 11e codex is out (its Reference search includes Legends), so check every `[Legends]` entry
  of the faction in the app. Survivors: compare points + rules. Dropped ones: NFLB keeps them — convert the
  leftover entry to `[NFLB]` in step with 11e like `tools/nflb-spartan.js` (private copies of shared weapons),
  build the card, set the NFLB spreadsheet's 11th Ed column X → HB, add it to the site.

## 5. Release
- Every changed catalogue needs `revision` +1 (the scripts do this).
- Confirm every `*.json` parses, commit, push, then `bash tools/publish-release.sh release.json` (plain ASCII only).
- New Recruit reads the latest GitHub release, not main.

## Legends of codex-out factions (2026-12-26)
GW updates a faction's Legends datasheets when its 11e codex lands; BSData may lag. After a sync, for each codex-out faction:
- `node tools/sync-legends-weapons.js [--fac SM,AC,ORK] [--write]`: weapon profiles inside [Legends] entries → GW's 11e Legends values (Wahapedia). Edit its FILES list when a new faction's codex lands. The SM Termite drill is skipped (Wahapedia drops Anti-Vehicle 3+, the AdM drill keeps it: check the app).
- `node tools/sync-legends-abilities.js [--write]`: ability text → GW's 11e wording, missing GW abilities added, RENAME list for replaced ones.
- `node tools/fix-rapier-carrier.js [--write]`: Rapier Carrier [Legends] (Heresy Legends library) on its 11e profile.
- Dropped Legends (2026-12-26, user checked the app): `tools/nflb-convert-specs-p2.js` (78 Marine/Ork units, generated from the entries) run through `node tools/nflb-convert-legends.js [--write]`. Spec option `sync11e` puts every weapon the unit reaches (its own and, as private copies, linked shared ones) on the most common 11e profile of the same name in the faction, keeping the model's BS (ranged) or A and WS (melee), plus its Precision/Lance; `keepWeapons` skips names. Stats: power armour T5, Terminators and bikes T6, Land Speeder Tornado/Typhoon on the 11e Land Speeder hull (T8 W9 OC3).
- `node tools/legends-sweep-p2.js [--write]`: the 5 Sicaran variants on GW's single 11e Sicaran Legends sheet (180 pts, Armoured Spearhead, FRAME, private 11e weapon copies), Tarantula Air Defence spelling, Tyrannic War Veterans bolt profiles (keeping Anti-Tyranids 4+), and hides the entries now played as 11e datasheets (Death Company Marines with Boltguns / Bolt Rifles / Boltguns and Jump Packs, Scout Sniper Squad, Command Squad, the 3 Wolf Guard Pack Leaders).
Factions whose codex is NOT out keep BSData's Legends (e.g. Aeldari twin shuriken AP -3 on Firestorm/Warp Hunter/Cloud Dancers is still to check in the app).
