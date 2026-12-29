# Final Fantasy III — Content & Ground-Truth Verification Log

**Primary Baseline:** *Final Fantasy III Pixel Remaster* (Steam / PS4 / Switch / Xbox / Mobile)  
**Secondary Edition Delta:** *Final Fantasy III 3D Remake* (Nintendo DS / PSP / Mobile / Steam 3D)  
**Verification Standard:** Every Bestiary stat, elemental resistance, status immunity, drop/steal table, chest total, hidden-item count, spell list, shop price, job unlock order, achievement condition, and 3D edition delta in `src/data/*` was cross-verified across multiple independent authoritative Pixel Remaster sources.

---

## 1. Key Discrepancies Audited & Resolved

| Topic | Conflicting Claims Found | Verified Ground Truth (Pixel Remaster) | Resolution Sources |
|---|---|---|---|
| **Treasure Chest Total & Missables** | Older Famicom/3D guides cite differing counts or treat Tower of Owen / Subterranean Lake / Goldor Manor as permanently sealed | Exact **`367` treasure chests** across 39 chest-bearing locations (`46` total chest/hidden-item locations), with exact **`19` permanently missable chests** (`11` Castle Hein, `2` Wrecked Ship, `6` Doga's Grotto). `363/367` prior to Crystal Tower 8F Mirror; final `4` are Ribbon chests beyond the mirror. | PSNProfiles (`16579`), Steam 100% Guide (`3258543619`), Vorxu Walkthrough/Missables, GCGX |
| **Hidden Items (`Item Detector`) — `61` vs. `77`** | Vorxu and some summaries cite `77` hidden items based on the PR world-map `Items` counter | Exact **`61` hidden items** for the `Item Detector` trophy (`3` permanently missable: Castle Hein cell soldier `Mini` scroll, SW Saronia `Dragon Mail` & `Wind Spear` while Prince Alus is guest; plus the `5` Eureka sealed-weapon pedestals). The world-map `77` total includes key/story/event items and is NOT the trophy denominator. | PSNProfiles Item Detector (`21826/30`), Steam 100% Guide (`3258543619`) |
| **Bestiary Total & Permanent-Risk Missables** | 3D guides cite `226` (adding `#226 Iron Giant`); other lists conflate `#155 Peryton` (recoverable in Sunken Cave) while omitting `#198 Nepto Dragon` | Exact **`225` Pixel Remaster entries** (`#001 Goblin` → `#225 Cloud of Darkness`), with exact **`20` permanent-risk missables**: `5` Floating Continent sea (`#031–#035`), `5` Castle Hein (`#066–#070`), `5` Surface World sea (`#071–#074`, `#112 Sea Dragon`), `4` Doga's Grotto-exclusive (`#156–#159`), and `#198 Nepto Dragon` (engage & flee before Nepto Temple). `#155 Peryton` is also guaranteed in revisitable Sunken Cave B3 (`Blood Lance` chest). | GCGX (`monster.html`, `drop.html`), Vorxu Bestiary, RPG Site, SoloPlayGuide |
| **Reference Encyclopedia Counts & 3D Exclusions** | Generic FF III Wiki tables merge 3D-remake equipment (`Fuma Garb`, `Gungnir`, `Ultima Weapon`, Legendary Smith mastery gear, `Chain Key`, `Mythril Ring`, `Bomb Head`, `Angel's Sigh`) | Exact **`196` Pixel Remaster entries**: **`84` Weapons** (`Shuriken` = 140 ATK Throw-only; includes `Omnirod`), **`64` Armor** (`25` body, `10` shields, `16` helms, `13` arms; exact PR name **`Reflective Mail`**; **`5` Ribbons** total — 1 Eureka B2 + 4 Final Realm!), **`36` Usable Items** (exact PR **`Demon's Sigh`**; no `Ether`/`Bomb Head`/`Angel's Sigh`), **`12` Key Items**. Odin (`#207`) has **no steal and no drop** in PR. | GCGX (`weapon.html`, `protector.html`, `item.html`, `drop.html`), Vorxu Weapons/Armor, SoloPlayGuide, Jinsoku |
| **Magic Spell Total & Eureka Summon Lock** | Secondary summaries sometimes quote `64` spells or claim Eureka summons are always buyable | Exact **`56` Pixel Remaster spells** (`24` White + `24` Black + `8` Summons, Lv.1–8). In PR, Eureka's summon vendor only stocks `Catastro`, `Leviath`, and `Bahamur` **after defeating Odin, Leviathan, and Bahamut** (always available in 3D). `Summon Master` requires equipping all 8 on one Evoker, Summoner, or Sage simultaneously. | Vorxu Magic/Summons, GCGX (`shop.html`, `summon.html`), GameFAQs PR Q&A |
| **22 PR Jobs & Crystal Unlock Order** | 3D guides list `23` jobs (`Freelancer` starter, `Thief` at Wind, `Geomancer` at Fire, `Black Belt`/`Sage`/`Ninja` at Earth, `Onion Knight` via Mognet) and Job Adjustment Phase | Exact **`22` Pixel Remaster jobs** in authentic 2D/Famicom order: Starter (`Onion Knight`), Wind (`5`), Fire (`4`: Ranger, Knight, **Thief**, Scholar), Water (`7`: **Geomancer**, Dragoon, Viking, **Black Belt**, Dark Knight, Evoker, Bard), Earth (`3`: Magus, Devout, Summoner), and **Eureka** (`2`: **Sage**, **Ninja**). Zero Capacity cost and zero Job Adjustment Phase. | GCGX (`job.html`, `lvup.html`), Vorxu Jobs, Final Fantasy Wiki |
| **Crystal Tower Dragons (`#185`–`#187`) & Onion Drops** | GCGX `protector.html` briefly listed Green Dragon under Onion Helm, while `drop.html` tables 18–20 and Vorxu agree on exact per-dragon drops | All three spawn at **`10%`** on Crystal Tower 5F/6F/7F. Onion gear is **drop-only** (never stolen; Steal is Elixir): `#185 Yellow Dragon` (5F) drops `Onion Helm` (4.5%), `#186 Green Dragon` (6F) drops `Onion Gauntlets` (4.5%), `#187 Red Dragon` (7F) drops `Onion Armor` (4.5%); all three drop `Elixir` (76%), `Onion Shield` (7%), and `Onion Sword` (1.5%). | GCGX (`drop.html`, `lvup.html`, `onion.html`), Vorxu Bestiary |
| **Achievements / Trophies (Platform Split)** | Confusion over Xbox vs. PlayStation/Steam counts and `Veteran Treasure Hunter` missability | Exact **`31` PlayStation/Steam trophies** (`1` Platinum `Master of III`, `6` Gold, `8` Silver, `16` Bronze) and **`30` Xbox achievements** (`1,000G`, omitting Platinum: `xboxIncluded: false`). Exact **`4` permanently missable Golds**: `Field Research - Professional`, `Legendary Treasure Hunter`, `Item Detector`, `Adventurous Wayfarer`. | PSNProfiles (`21826`), TrueAchievements, GCGX (`trophy.html`) |
| **Minor GCGX Transcription Notes (`#010`, `#195`, `#101`, `#171`, `Dragon/Viking Helm`)** | GCGX `monster.html` dropped trailing zeros on `#010 Zombie` (EXP `10` vs. `100`) and `#195 Twin Dragon` (ATK `16` vs. `160`), listed generic Hi-Potion drops on `#101 Simurgh` / `#171 Sleipnir`, and swapped `バ`/`竜` job icons on `Dragon Helm` vs. `Viking Helm` in `protector.html` | Reconciled via Vorxu PR game-file extraction: `#010 Zombie` EXP `100`, `#195 Twin Dragon` ATK `160`, `#101 Simurgh` drops/steals `Gold Needle`, `#171 Sleipnir` uses Eureka tier drop table, `Dragon Helm` = Dragoon/Ninja, `Viking Helm` = Viking/Ninja. | GCGX (`monster.html`, `drop.html`, `protector.html`) vs. Vorxu PR Bestiary/Armor |

---

## 2. Automated Integrity Audits

All data invariants are continuously verified by three Node ESM scripts in `scripts/`:
- `node scripts/audit-data.mjs` — verifies `225` sequential Bestiary entries (`20` permanent-risk missable, separated Elemental Resistances vs. Status Immunities, `#185`–`#187` Dragon drop-only Onion gear, `#207` Odin zero drops), exact `196` `ITEMS_ENCYCLOPEDIA` entries (`84` weapons / `64` armor / `36` usable items / `12` key items, zero 3D-only gear, `100%` bidirectional `droppedByNos`), `56` Magic Spells across `20` PR Town & Eureka Shops, exact `367` chests (`19` missable) + `61` hidden items (`3` missable) across `46` `CHEST_LOCATIONS` and `22` `WALKTHROUGH_STEPS` (`363/367` pre-8F Mirror), `22` PR Jobs, `31` Achievements (`30` Xbox), and `1:1` `TRUE_100_IDS === ALL_PROGRESS_IDS` Hub parity.
- `node scripts/audit-missables.mjs` — enforces the **True 100% Gate Release Invariant**, **Story Zero-Missable Gate Invariant** (every `requiredCheckId` of all `7` `isPermanentPonr: true` gates is in `STORY_IDS` and blocks release across `story`, `platinum`, and `100%` when omitted), and **Pre-Trigger Paradox Audit** across `Nepto/Inner Sea`, `Castle Hein`, `Wrecked Ship`, `Pre-Saronia Enterprise/Sea`, `Saronia Alus Gifts`, `Doga's Grotto`, and `Crystal Tower 8F Mirror`, while keeping revisitable rare-spawn grinds (`#169 King Behemoth`, `#185–#187` Dragons) tracked in Platinum/100% without forcing grinding in Story mode.
- `node scripts/audit-search.mjs` — verifies all `6` search categories, zero duplicate search IDs, **zero spoiler leaks** under `spoilerSafe === true` (`Cloud of Darkness`, `World of Darkness`, `Xande's Clone`, `Doga & Unei's Sacrifice`, `Aria's Sacrifice`, `Flooded Surface World`), and full discoverability under `spoilerSafe === false`.

---

## 3. Authoritative Source URLs

### GCGX — *FF III Pixel Remaster* Datamine (JP)
- https://gcgx.games/ff3/re/
- https://gcgx.games/ff3/re/monster.html
- https://gcgx.games/ff3/re/drop.html
- https://gcgx.games/ff3/re/weapon.html
- https://gcgx.games/ff3/re/protector.html
- https://gcgx.games/ff3/re/item.html
- https://gcgx.games/ff3/re/shop.html
- https://gcgx.games/ff3/re/job.html
- https://gcgx.games/ff3/re/lvup.html
- https://gcgx.games/ff3/re/summon.html
- https://gcgx.games/ff3/re/trophy.html
- https://gcgx.games/ff3/re/newgame.html
- https://gcgx.games/ff3/onion.html

### Vorxu — *Final Fantasy III Pixel Remaster* Complete Reference (EN)
- https://vorxu.com/final-fantasy-3-pixel-remaster/bestiary
- https://vorxu.com/final-fantasy-3-pixel-remaster/weapons
- https://vorxu.com/final-fantasy-3-pixel-remaster/armor
- https://vorxu.com/final-fantasy-3-pixel-remaster/magic
- https://vorxu.com/final-fantasy-3-pixel-remaster/summons
- https://vorxu.com/final-fantasy-3-pixel-remaster/shops
- https://vorxu.com/final-fantasy-3-pixel-remaster/jobs
- https://vorxu.com/final-fantasy-3-pixel-remaster/chocobo-woods
- https://vorxu.com/final-fantasy-3-pixel-remaster/trophy-guide
- https://vorxu.com/final-fantasy-3-pixel-remaster/missables *(caveated for 77 map-item counter vs. 61 trophy denominator)*

### Trophies, Achievements, Walkthroughs & 3D Edition Deltas
- PSNProfiles (31 PS4 Trophies / 367 Chests / 61 Hidden Items / 73 Locations):
  - https://psnprofiles.com/trophies/21826-final-fantasy-iii
  - https://psnprofiles.com/trophy/21826-final-fantasy-iii/30-item-detector
  - https://psnprofiles.com/trophy/21826-final-fantasy-iii/31-adventurous-wayfarer
  - https://psnprofiles.com/guide/16579-final-fantasy-iii-complete-walkthrough
- Steam & Xbox Achievement Verification:
  - https://steamcommunity.com/sharedfiles/filedetails/?id=3258543619
  - https://www.trueachievements.com/game/FINAL-FANTASY-III/achievements
  - https://www.trueachievements.com/news/final-fantasy-pixel-remaster-xbox-achievements
- SoloPlayGuide, Jinsoku, RPG Site, RPG Guides & Final Fantasy Wiki:
  - https://www.soloplayguide.com/games/final-fantasy-iii-pixel-remaster/guide/18-castle-hein
  - https://www.soloplayguide.com/games/final-fantasy-iii-pixel-remaster/guide/28-sunken-cave-optional
  - https://www.soloplayguide.com/games/final-fantasy-iii-pixel-remaster/guide/41-eureka-optional
  - https://www.soloplayguide.com/games/final-fantasy-iii-pixel-remaster/guide/43-world-of-darkness
  - https://jinsoku.net/ff3/item/buki.html · `tate.html` · `atama.html` · `karada.html` · `ude.html` · `shouhi-item.html` · `key_items.html`
  - https://www.rpgsite.net/feature/11553-final-fantasy-iii-walkthrough-where-to-go-missable-bestiary-entries-and-chests-step-by-step-guide
  - https://www.rpgsite.net/feature/14102-final-fantasy-iii-bosses-guide-strategy-to-beat-every-boss-battle-in-ff3
  - https://finalfantasy.fandom.com/wiki/Final_Fantasy_III_version_differences
  - https://finalfantasy.fandom.com/wiki/Final_Fantasy_III_(3D_Remake)_version_differences
  - https://finalfantasy.fandom.com/wiki/Job_Adjustment_Phase
  - https://finalfantasy.fandom.com/wiki/Iron_Giant_(Final_Fantasy_III)
  - https://finalfantasy.fandom.com/wiki/Legendary_Smith
  - https://gamefaqs.gamespot.com/boards/323464-final-fantasy-iii-pixel-remaster/80435324
