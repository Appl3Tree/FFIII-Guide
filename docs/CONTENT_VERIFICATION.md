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
| **PR vs. 3D Job Commands & Passives** | Guides frequently conflate 3D commands into PR (`Warrior Advance`, `Monk Retaliate`, `Viking Provoke`, `Dark Knight Souleater`, `Onion Knight`/`Knight`/`Scholar` magic, Ninja throwing any weapon) or omit PR-exclusive `Viking Critical Defense` and `Black Belt Kick` | Strictly separated per job (`prAbilities` vs. `remake3dDelta`): PR Warrior/Monk have no `Advance`/`Retaliate`; PR Dark Knight uses `0 HP` **`Bladeblitz`**; PR Viking has **`Draw Attacks`** + hidden passive **`Critical Defense`** (`~2×` DEF/MDEF at `≤25%` HP); PR Black Belt has **`Boost`** (`1×=2×`, `2×=3×`, `3×` backfires) + PR-exclusive **`Kick`**; PR Thief **`Steal`** is 1/enemy (`JL 1/31/71/99`) and **`Lockpick`** works from any party slot; PR Scholar **`Alchemy`** replaces `Items` (`2×`, no magic); PR Ninja **`Throw`** is Shuriken-only while equipping all 16 non-Onion weapon categories. | Vorxu Jobs, GCGX (`job.html`), Jinsoku (`other_ver.html`, individual job pages), FFDic, GameFAQs PR Boards |
| **Geomancer `Terrain` & Bard `Sing` (PR vs. 3D)** | Secondary summaries describe PR `Terrain` as elemental or cite 3D `Shadowflare`/`Black Hole`, or claim PR Bard songs require swapping specific Harps (echoing 3D Remake) | PR **`Terrain`** is `0 MP`, never backfires, and has exact **`8` Non-Elemental spells** (`Earthquake`, `Wind Slash`, `Tornado`, `Rockfall`, `Quicksand`, `Rapids`, `Whirlpool`, `Sinkhole`) across **`5` PR Groups (`A–E`)** (vs. `10` spells / `7` groups in 3D). PR **`Sing`** acts first at `0 MP`, unlocks exact **`4` songs by Job Level** (`Paeon` JL 1, `Minuet` JL 10, `Elegy` JL 20, `Requiem` JL 30) **independent of equipped Harp** (vs. `5` Harp-tied songs in 3D where Lamia Harp `Requiem` deals `%` Current HP damage). | FFDic (`ちけい`, PR overview), Jinsoku (`song.html`, `fusui.html`), Rapla (`job_17.html`), Final Fantasy Wiki |
| **Evoker vs. Summoner/Sage & 3D Mastery Items** | Confusion over PR Sage vs. 3D Sage summon tier, plus 3D Legendary Smith rewards (`Gungnir` vs. `Magic Lance`, mythical `Master's Fist`) | All **`8` Eidolons** documented side-by-side (`Evoker 50% White` vs. `50% Black` vs. `Summoner & PR Sage 100% High-Level Combination`; **3D Sage drops to 50/50 Evoker tier!**). All **`23` 3D Remake Legendary Smith rewards** (`Freelancer` + `22` core jobs) separated cleanly: Dragoon receives **`Magic Lance`** (`Gungnir` is 3D Odin steal), Monk receives **`Shura Gloves`**, and Black Belt receives **`Master Dogi`**. | Vorxu Summons, GCGX (`summon.html`, `hp.html`), Final Fantasy Wiki (`Evoker`, `Legendary_Smith`), Neoseeker, SoloPlayGuide |
| **Crystal Tower Dragons (`#185`–`#187`) & Onion Drops** | GCGX `protector.html` briefly listed Green Dragon under Onion Helm, while `drop.html` tables 18–20 and Vorxu agree on exact per-dragon drops | All three spawn at **`10%`** on Crystal Tower 5F/6F/7F. Onion gear is **drop-only** (never stolen; Steal is Elixir): `#185 Yellow Dragon` (5F) drops `Onion Helm` (4.5%), `#186 Green Dragon` (6F) drops `Onion Gauntlets` (4.5%), `#187 Red Dragon` (7F) drops `Onion Armor` (4.5%); all three drop `Elixir` (76%), `Onion Shield` (7%), and `Onion Sword` (1.5%). | GCGX (`drop.html`, `lvup.html`, `onion.html`), Vorxu Bestiary |
| **Achievements / Trophies (Platform Split)** | Confusion over Xbox vs. PlayStation/Steam counts and `Veteran Treasure Hunter` missability | Exact **`31` PlayStation/Steam trophies** (`1` Platinum `Master of III`, `6` Gold, `8` Silver, `16` Bronze) and **`30` Xbox achievements** (`1,000G`, omitting Platinum: `xboxIncluded: false`). Exact **`4` permanently missable Golds**: `Field Research - Professional`, `Legendary Treasure Hunter`, `Item Detector`, `Adventurous Wayfarer`. | PSNProfiles (`21826`), TrueAchievements, GCGX (`trophy.html`) |
| **Minor GCGX Transcription Notes (`#010`, `#195`, `#101`, `#171`, `Dragon/Viking Helm`)** | GCGX `monster.html` dropped trailing zeros on `#010 Zombie` (EXP `10` vs. `100`) and `#195 Twin Dragon` (ATK `16` vs. `160`), listed generic Hi-Potion drops on `#101 Simurgh` / `#171 Sleipnir`, and swapped `バ`/`竜` job icons on `Dragon Helm` vs. `Viking Helm` in `protector.html` | Reconciled via Vorxu PR game-file extraction: `#010 Zombie` EXP `100`, `#195 Twin Dragon` ATK `160`, `#101 Simurgh` drops/steals `Gold Needle`, `#171 Sleipnir` uses Eureka tier drop table, `Dragon Helm` = Dragoon/Ninja, `Viking Helm` = Viking/Ninja. | GCGX (`monster.html`, `drop.html`, `protector.html`) vs. Vorxu PR Bestiary/Armor |

---

## 2. Automated Integrity Audits

All data invariants are continuously verified by three Node ESM scripts in `scripts/`:
- `node scripts/audit-data.mjs` — verifies `225` sequential Bestiary entries (`20` permanent-risk missable, separated Elemental Resistances vs. Status Immunities, `#185`–`#187` Dragon drop-only Onion gear, `#207` Odin zero drops), exact `196` `ITEMS_ENCYCLOPEDIA` entries (`84` weapons / `64` armor / `36` usable items / `12` key items, zero 3D-only gear, `100%` bidirectional `droppedByNos`), `56` Magic Spells across `20` PR Town & Eureka Shops, exact `367` chests (`19` missable) + `61` hidden items (`3` missable) across `46` `CHEST_LOCATIONS` and `22` `WALKTHROUGH_STEPS` (`363/367` pre-8F Mirror), `22` PR Jobs (each with structured `prAbilities`, `lv99Stats`, `equippableWeapons`/`equippableArmor`, `remake3dDelta`, `mastery3d`, and zero PR/3D command conflation), exact `8` Geomancer Terrain spells & `5` Groups (`A–E`), `4` PR + `5` 3D Bard songs, `8` Evoker/Summoner comparisons, `23` 3D Mastery items, `HP_GROWTH_AND_JL_RULES`, `31` Achievements (`30` Xbox), and `1:1` `TRUE_100_IDS === ALL_PROGRESS_IDS` Hub parity.
- `node scripts/audit-missables.mjs` — enforces the **True 100% Gate Release Invariant**, **Story Zero-Missable Gate Invariant** (every `requiredCheckId` of all `7` `isPermanentPonr: true` gates is in `STORY_IDS` and blocks release across `story`, `platinum`, and `100%` when omitted), and **Pre-Trigger Paradox Audit** across `Nepto/Inner Sea`, `Castle Hein`, `Wrecked Ship`, `Pre-Saronia Enterprise/Sea`, `Saronia Alus Gifts`, `Doga's Grotto`, and `Crystal Tower 8F Mirror`, while keeping revisitable rare-spawn grinds (`#169 King Behemoth`, `#185–#187` Dragons) tracked in Platinum/100% without forcing grinding in Story mode.
- `node scripts/audit-search.mjs` — verifies all `6` search categories, zero duplicate search IDs, **zero spoiler leaks** under `spoilerSafe === true` (`Cloud of Darkness`, `World of Darkness`, `Xande's Clone`, `Doga & Unei's Sacrifice`, `Aria's Sacrifice`, `Flooded Surface World`), full discoverability under `spoilerSafe === false`, and direct indexing of all PR job abilities, 3D-only commands, Geomancer Terrain spells, Bard songs, Summon effects, and 3D Mastery rewards.

---

## 2b. GameFAQs / Datamine 100% TOC Parity Matrix

| GameFAQs Complete Guide Pillar | FFIII-Guide Implementation | Automated Gate Coverage |
|---|---|---|
| **Chronological Walkthrough & Boss Tactics** | `22` steps (`Act 1–4`), inline shop stops, boss quick cards, `7` permanent PONR cutoff gates | `audit:data` + `audit:missables` |
| **Chests, Hidden Items & Missables** | `46` locations (`367` chests / `19` missable; `61` hidden items / `3` missable; `363/367` pre-Mirror) | `audit:data` + `audit:missables` |
| **Complete Bestiary & Drop/Steal Tables** | `225` entries (`#001–#225`), `20` missables, separated elemental/status immunities, rare Dragon Onion drops | `audit:data` + `audit:search` |
| **Weapons, Armor, Consumables & Key Items** | `196` PR items (`84w / 64a / 36c / 12k`), `100%` bidirectional bestiary drop/steal links, zero 3D leakage | `audit:data` + `audit:search` |
| **Magic Spells & Town / Eureka Shops** | `56` spells (`24` White, `24` Black, `8` Summons) + `20` town/Eureka shops (boss-gated Eureka summons) | `audit:data` + `audit:search` |
| **22 Jobs: PR Abilities, Passives & Exact Formulas** | All `22` `JOB_CLASSES` upgraded with `prAbilities`, `remake3dDelta`, `lv99Stats`, `lv99Mp`, weapon/armor equip categories & `6` party presets | `audit:data` + `audit:search` |
| **Geomancer `Terrain` Complete Reference** | All `8` PR non-elemental spells + all `5` PR Groups (`A–E`) with exact overworld/dungeon triggers + `10`-spell 3D contrast | `audit:data` + `audit:search` |
| **Bard `Sing` Complete Reference** | All `4` PR Job-Level songs (`Paeon`, `Minuet`, `Elegy`, `Requiem`) + exact formulas vs. all `5` 3D Harp-tied songs | `audit:data` + `audit:search` |
| **Evoker vs. Summoner / Sage Table** | All `8` Eidolons comparing Evoker `50%` White / `50%` Black vs. Summoner & PR Sage `100%` High-Level (incl. Power & Hit%) | `audit:data` + `audit:search` |
| **HP Growth (VIT), Lv.99 Stat Matrix & JL Curve** | Sortable `22`-job Lv.99 Stat/MP/Equip table, `BaseVIT` HP formula (`Viking`/`Black Belt` 9,999 HP guide), PR `5 actions=+1 JL` vs. 3D JEXP | `audit:data` + `audit:search` |
| **3D Remake Deltas & Lv.99 Mastery Rewards** | `8` global edition deltas + per-job `remake3dDelta` + all `23` Legendary Smith Mastery Cards & Items (`Freelancer` + `22` core jobs) | `audit:data` + `audit:search` |
| **Achievements / Trophies (PS/Steam/Xbox)** | `31` PS/Steam trophies (`30` Xbox `1,000G`), `4` missable Golds, linked walkthrough cutoffs | `audit:data` + `audit:missables` |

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
- https://gcgx.games/ff3/re/hp.html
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
  - https://jinsoku.net/ff3/info/other_ver.html · `skill/song.html` · `skill/detail/403.html` · `job/job_hikaku.html` · `job/thief.html` · `job/karate.html` · `job/ninja.html` · `job/viking.html` · `job/gakusha.html` · `job/makenshi.html` · `job/kariudo.html` · `job/ryukishi.html` · `job/fusui.html`
  - https://rapla.cloudfree.jp/data/ff_03/job/job_17.html
  - https://wikiwiki.jp/ffdic/%E3%83%87%E3%83%BC%E3%82%BF/%E3%82%A2%E3%83%93%E3%83%AA%E3%83%86%E3%82%A3%E4%B8%80%E8%A6%A7/FF3
  - https://wikiwiki.jp/ffdic/%E4%BD%9C%E5%93%81/%E3%80%90Final%20Fantasy%20III%20%E3%83%94%E3%82%AF%E3%82%BB%E3%83%AB%E3%83%AA%E3%83%9E%E3%82%B9%E3%82%BF%E3%83%BC%E7%89%88%E3%80%91
  - https://wikiwiki.jp/ffdic/%E3%82%A2%E3%83%93%E3%83%AA%E3%83%86%E3%82%A3/%E3%80%90%E3%81%A1%E3%81%91%E3%81%84%E3%80%91
  - https://wikiwiki.jp/ffdic/%E3%82%B7%E3%82%B9%E3%83%86%E3%83%A0/%E3%80%90%E7%86%9F%E7%B7%B4%E5%BA%A6%E3%80%91
  - https://finalfantasy.fandom.com/wiki/Final_Fantasy_III_abilities · `Terrain_(Final_Fantasy_III)` · `Sing_(Final_Fantasy_III)` · `Evoker_(Final_Fantasy_III)` · `Thief_(Final_Fantasy_III)` · `Knight_(Final_Fantasy_III)` · `Black_Belt_(Final_Fantasy_III)` · `Onion_Knight_(Final_Fantasy_III)`
  - https://www.neoseeker.com/final-fantasy-iii/faqs/143991-ds-master-smith.html
  - https://www.soloplayguide.com/games/final-fantasy-iii-3d-remake/walkthrough/mastery-items-and-cards
  - https://gamefaqs.gamespot.com/boards/488884-final-fantasy-iii-pixel-remaster/80960293
  - https://www.rpgsite.net/feature/11553-final-fantasy-iii-walkthrough-where-to-go-missable-bestiary-entries-and-chests-step-by-step-guide
  - https://www.rpgsite.net/feature/14102-final-fantasy-iii-bosses-guide-strategy-to-beat-every-boss-battle-in-ff3
  - https://finalfantasy.fandom.com/wiki/Final_Fantasy_III_version_differences
  - https://finalfantasy.fandom.com/wiki/Final_Fantasy_III_(3D_Remake)_version_differences
  - https://finalfantasy.fandom.com/wiki/Job_Adjustment_Phase
  - https://finalfantasy.fandom.com/wiki/Iron_Giant_(Final_Fantasy_III)
  - https://finalfantasy.fandom.com/wiki/Legendary_Smith
  - https://gamefaqs.gamespot.com/boards/323464-final-fantasy-iii-pixel-remaster/80435324
