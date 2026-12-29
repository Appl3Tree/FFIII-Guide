import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

async function loadTsModule(relPath) {
  const result = await esbuild.build({
    entryPoints: [path.join(root, relPath)],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    target: 'node20',
  });
  const code = result.outputFiles[0].text;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
  return import(dataUrl);
}

const [
  walkthroughMod,
  bestiaryMod,
  bestiaryMetaMod,
  itemsMod,
  magicMod,
  chestsJobsMod,
  achMod,
  progressMod,
] = await Promise.all([
  loadTsModule('src/data/walkthrough.ts'),
  loadTsModule('src/data/bestiary.ts'),
  loadTsModule('src/data/bestiaryMeta.ts'),
  loadTsModule('src/data/itemsEncyclopedia.ts'),
  loadTsModule('src/data/magicAndShops.ts'),
  loadTsModule('src/data/chestsAndJobs.ts'),
  loadTsModule('src/data/achievementsAndEditions.ts'),
  loadTsModule('src/data/progressIds.ts'),
]);

const { WALKTHROUGH_STEPS, WALKTHROUGH_BY_ID } = walkthroughMod;
const { BESTIARY, BESTIARY_BY_NO } = bestiaryMod;
const { BESTIARY_COUNT, BESTIARY_SUMMARY_ROWS } = bestiaryMetaMod;
const { ITEMS_ENCYCLOPEDIA, ITEM_BY_ID } = itemsMod;
const { MAGIC_SPELLS, SPELL_BY_ID, TOWN_SHOPS, TOWN_SHOP_BY_ID } = magicMod;
const { CHEST_LOCATIONS, CHEST_LOCATION_BY_ID, JOB_CLASSES, JOB_BY_ID, PARTY_PRESETS } =
  chestsJobsMod;
const { ACHIEVEMENTS, ACHIEVEMENT_BY_ID, EDITION_DELTAS } = achMod;
const { ALL_PROGRESS_IDS, PROGRESS_LABELS, getPlaystyleIds } = progressMod;

// 1. Bestiary: exact 225 sequential entries (#001 -> #225), exact 20 permanent-risk missables,
//    separated Elemental Resistances vs Status Immunities, #185-#187 Onion Dragon drops, #207 Odin empty drops
assert.equal(BESTIARY.length, 225, `Expected 225 bestiary entries, got ${BESTIARY.length}`);
assert.equal(BESTIARY_COUNT, BESTIARY.length, `BESTIARY_COUNT (${BESTIARY_COUNT}) != BESTIARY.length (${BESTIARY.length})`);
assert.equal(
  BESTIARY_SUMMARY_ROWS.length,
  BESTIARY.length,
  `BESTIARY_SUMMARY_ROWS.length (${BESTIARY_SUMMARY_ROWS.length}) != BESTIARY.length (${BESTIARY.length})`,
);
for (let i = 0; i < BESTIARY.length; i += 1) {
  const entry = BESTIARY[i];
  const [metaNo, metaId, metaName, metaMissable, metaRare] = BESTIARY_SUMMARY_ROWS[i];
  assert.equal(metaNo, entry.no, `bestiaryMeta[${i}] no mismatch (${metaNo} vs ${entry.no})`);
  assert.equal(metaId, entry.id, `bestiaryMeta[${i}] id mismatch (${metaId} vs ${entry.id})`);
  assert.equal(metaName, entry.name, `bestiaryMeta[${i}] name mismatch (${metaName} vs ${entry.name})`);
  assert.equal(
    metaMissable,
    Boolean(entry.isMissable),
    `bestiaryMeta[${i}] isMissable mismatch for #${entry.no}`,
  );
  assert.equal(
    metaRare,
    Boolean(entry.isRare),
    `bestiaryMeta[${i}] isRare mismatch for #${entry.no}`,
  );
}
const seenBestiaryNos = new Set();
const STATUS_ONLY_RE =
  /\b(KO|Silence|Sleep|Paralyze|Blind|Poison|Petrify|Confuse|Mini|Toad|Gradual Petrification)\b/;
const ELEMENT_ONLY_RE = /\b(Fire|Ice|Lightning|Earth|Wind|Holy|Dark|Water|Death)\b/;
const EXPECTED_MISSABLE_NOS = [
  '031',
  '032',
  '033',
  '034',
  '035',
  '066',
  '067',
  '068',
  '069',
  '070',
  '071',
  '072',
  '073',
  '074',
  '112',
  '156',
  '157',
  '158',
  '159',
  '198',
];
const actualMissableNos = [];
let totalBestiaryDrops = 0;

for (let i = 0; i < 225; i += 1) {
  const expectedNo = String(i + 1).padStart(3, '0');
  const entry = BESTIARY[i];
  assert.equal(entry.no, expectedNo, `Bestiary index ${i} expected no=${expectedNo}, got ${entry.no}`);
  assert.equal(entry.id, `bestiary-${expectedNo}`, `Bestiary #${expectedNo} id mismatch: ${entry.id}`);
  assert.ok(!seenBestiaryNos.has(entry.no), `Duplicate bestiary no ${entry.no}`);
  seenBestiaryNos.add(entry.no);
  assert.equal(BESTIARY_BY_NO[expectedNo], entry, `BESTIARY_BY_NO missing ${expectedNo}`);

  for (const field of ['exp', 'gil', 'attack', 'defense']) {
    assert.ok(
      typeof entry[field] === 'number' && Number.isInteger(entry[field]) && entry[field] >= 0,
      `Bestiary #${expectedNo} invalid integer ${field}: ${entry[field]}`,
    );
  }
  assert.ok(typeof entry.hp === 'string' && entry.hp.trim().length > 0, `Bestiary #${expectedNo} missing hp`);
  assert.ok(
    typeof entry.elementalResistances === 'string' && entry.elementalResistances.trim().length > 0,
    `Bestiary #${expectedNo} missing elementalResistances`,
  );
  assert.ok(
    typeof entry.statusImmunities === 'string' && entry.statusImmunities.trim().length > 0,
    `Bestiary #${expectedNo} missing statusImmunities`,
  );
  assert.ok(
    !STATUS_ONLY_RE.test(entry.elementalResistances),
    `Bestiary #${expectedNo} conflates status into elementalResistances: '${entry.elementalResistances}'`,
  );
  assert.ok(
    !ELEMENT_ONLY_RE.test(entry.statusImmunities),
    `Bestiary #${expectedNo} conflates element into statusImmunities: '${entry.statusImmunities}'`,
  );
  assert.ok(Array.isArray(entry.drops), `Bestiary #${expectedNo} drops must be an array`);
  for (const drop of entry.drops) {
    assert.ok(
      typeof drop.item === 'string' && drop.item.trim().length > 0,
      `Bestiary #${expectedNo} invalid drop.item`,
    );
    assert.ok(
      drop.kind === 'drop' || drop.kind === 'steal',
      `Bestiary #${expectedNo} invalid drop.kind '${drop.kind}'`,
    );
    totalBestiaryDrops += 1;
  }
  if (entry.isMissable) {
    actualMissableNos.push(entry.no);
    assert.ok(
      typeof entry.missableCutoff === 'string' && entry.missableCutoff.trim().length > 0,
      `Missable bestiary #${expectedNo} missing missableCutoff`,
    );
  }
}

assert.deepEqual(
  actualMissableNos,
  EXPECTED_MISSABLE_NOS,
  `Expected exact 20 permanent-risk missable bestiary entries, got [${actualMissableNos.join(', ')}]`,
);
assert.equal(BESTIARY_BY_NO['001'].name, 'Goblin');
assert.equal(BESTIARY_BY_NO['198'].name, 'Nepto Dragon');
assert.equal(BESTIARY_BY_NO['198'].hp, '60,000');
assert.equal(BESTIARY_BY_NO['203'].name, 'Hein');
assert.equal(BESTIARY_BY_NO['203'].hp, '3,500');
assert.equal(BESTIARY_BY_NO['206'].name, 'Garuda');
assert.equal(BESTIARY_BY_NO['206'].hp, '7,500');
assert.equal(BESTIARY_BY_NO['207'].name, 'Odin');
assert.equal(BESTIARY_BY_NO['207'].drops.length, 0, 'PR Odin (#207) has NO steal or drop (Gungnir is 3D-only)');
assert.equal(BESTIARY_BY_NO['225'].spoilerName, 'Cloud of Darkness');
assert.equal(BESTIARY_BY_NO['225'].hp, '120,000');
assert.ok(
  !BESTIARY_BY_NO['225'].name.toLowerCase().includes('cloud of darkness'),
  '#225 safe name must not leak Cloud of Darkness',
);

// Verify #185-#187 Crystal Tower Dragons are rare + drop exact Onion gear (and NEVER steal Onion gear!)
for (const [no, uniqueOnion] of [
  ['185', 'Onion Helm'],
  ['186', 'Onion Gauntlets'],
  ['187', 'Onion Armor'],
]) {
  const dragon = BESTIARY_BY_NO[no];
  assert.equal(dragon.isRare, true, `Dragon #${no} must be flagged isRare`);
  assert.ok(
    dragon.drops.some((d) => d.kind === 'drop' && d.item === uniqueOnion),
    `Dragon #${no} missing drop '${uniqueOnion}'`,
  );
  assert.ok(
    dragon.drops.some((d) => d.kind === 'drop' && d.item === 'Onion Shield'),
    `Dragon #${no} missing drop 'Onion Shield'`,
  );
  assert.ok(
    dragon.drops.some((d) => d.kind === 'drop' && d.item === 'Onion Sword'),
    `Dragon #${no} missing drop 'Onion Sword'`,
  );
  assert.ok(
    !dragon.drops.some((d) => d.kind === 'steal' && d.item.startsWith('Onion ')),
    `Dragon #${no} Onion gear is drop-only, never stolen!`,
  );
}

// 2. Items & Equipment Encyclopedia: EXACT 196 PR entries (84 weapons, 64 armor, 36 consumables, 12 key items)
assert.equal(
  ITEMS_ENCYCLOPEDIA.length,
  196,
  `Expected exact 196 ITEMS_ENCYCLOPEDIA entries, got ${ITEMS_ENCYCLOPEDIA.length}`,
);
const itemCategoryCounts = { weapon: 0, armor: 0, consumable: 0, 'key-item': 0 };
const seenItemIds = new Set();
const itemByName = new Map();

for (const item of ITEMS_ENCYCLOPEDIA) {
  assert.ok(item.id && !seenItemIds.has(item.id), `Duplicate or empty item id: ${item.id}`);
  seenItemIds.add(item.id);
  assert.equal(ITEM_BY_ID[item.id], item, `ITEM_BY_ID missing ${item.id}`);
  assert.ok(!itemByName.has(item.name), `Duplicate item name in ITEMS_ENCYCLOPEDIA: ${item.name}`);
  itemByName.set(item.name, item);

  assert.ok(item.category in itemCategoryCounts, `Invalid item category '${item.category}' on ${item.id}`);
  itemCategoryCounts[item.category] += 1;
  for (const field of ['subCategory', 'stats', 'cost', 'effect', 'sources']) {
    assert.ok(
      typeof item[field] === 'string' && item[field].trim().length > 0,
      `Item ${item.id} missing non-empty ${field}`,
    );
  }
  assert.ok(Array.isArray(item.droppedByNos), `Item ${item.id} droppedByNos must be an array`);
  const seenDropNos = new Set();
  for (const no of item.droppedByNos) {
    assert.ok(!seenDropNos.has(no), `Item ${item.id} has duplicate droppedByNos '${no}'`);
    seenDropNos.add(no);
    const enemy = BESTIARY_BY_NO[no];
    assert.ok(enemy, `Item ${item.id} (${item.name}) references unknown bestiary no '${no}'`);
    assert.ok(
      enemy.drops.some((drop) => drop.item === item.name),
      `Bidirectional drop mismatch: Item '${item.name}' lists #${no} (${enemy.name}), but #${no}.drops lacks '${item.name}'`,
    );
  }
}

assert.equal(itemCategoryCounts.weapon, 84, `Expected 84 PR weapons, got ${itemCategoryCounts.weapon}`);
assert.equal(itemCategoryCounts.armor, 64, `Expected 64 PR armor, got ${itemCategoryCounts.armor}`);
assert.equal(itemCategoryCounts.consumable, 36, `Expected 36 PR usable items, got ${itemCategoryCounts.consumable}`);
assert.equal(itemCategoryCounts['key-item'], 12, `Expected 12 PR key items, got ${itemCategoryCounts['key-item']}`);

// Reverse bidirectional drop check: every Bestiary drop/steal MUST resolve in ITEMS_ENCYCLOPEDIA and link back
for (const entry of BESTIARY) {
  for (const drop of entry.drops) {
    const encItem = itemByName.get(drop.item);
    assert.ok(
      encItem,
      `Bestiary #${entry.no} (${entry.name}) drop '${drop.item}' missing from ITEMS_ENCYCLOPEDIA`,
    );
    assert.ok(
      encItem.droppedByNos.includes(entry.no),
      `Bidirectional drop mismatch: #${entry.no} drops '${drop.item}', but item.droppedByNos omits '${entry.no}'`,
    );
  }
}

// Exact PR names & ZERO 3D-only items
for (const exactPrName of [
  'Onion Sword',
  'Excalibur',
  'Ragnarok',
  'Masamune',
  'Elder Staff',
  'Moonring Blade',
  'Omnirod',
  'Shuriken',
  'Royal Sword',
  'Reflective Mail',
  'Ribbon',
  "Demon's Sigh",
  'White Musk',
  'Eureka Key',
  'Syrcus Key',
]) {
  assert.ok(itemByName.has(exactPrName), `Missing required exact PR item '${exactPrName}'`);
}
assert.ok(
  itemByName.get('Shuriken').stats.includes('ATK 140'),
  'PR Shuriken must be 140 ATK',
);
assert.ok(
  itemByName.get('Ribbon').sources.includes('5 total'),
  'PR Ribbon entry must document all 5 Ribbons',
);
for (const forbiddenItem of [
  'Fuma Garb',
  'Gungnir',
  'Ultima Weapon',
  'Bomb Head',
  "Angel's Sigh",
  'Chain Key',
  'Mythril Ring',
  'Ether',
  'Onion Blade',
  'Muramasa',
  'Sage Staff',
]) {
  assert.ok(!itemByName.has(forbiddenItem), `3D-only/non-PR item '${forbiddenItem}' must NOT appear in PR catalog!`);
}

// 3. Magic Spells (exact 56 = 24 White + 24 Black + 8 Summons) & 20 PR Town Shops
assert.equal(MAGIC_SPELLS.length, 56, `Expected 56 PR spells, got ${MAGIC_SPELLS.length}`);
assert.equal(MAGIC_SPELLS.filter((s) => s.school === 'white').length, 24, 'Expected 24 White spells');
assert.equal(MAGIC_SPELLS.filter((s) => s.school === 'black').length, 24, 'Expected 24 Black spells');
assert.equal(MAGIC_SPELLS.filter((s) => s.school === 'summon').length, 8, 'Expected 8 Summon spells');

const spellByName = new Map();
for (const spell of MAGIC_SPELLS) {
  assert.equal(SPELL_BY_ID[spell.id], spell, `SPELL_BY_ID missing ${spell.id}`);
  assert.ok(!spellByName.has(spell.name), `Duplicate spell name: ${spell.name}`);
  spellByName.set(spell.name, spell);
}

assert.equal(TOWN_SHOPS.length, 20, `Expected 20 PR town & Eureka shops, got ${TOWN_SHOPS.length}`);
assert.equal(
  TOWN_SHOP_BY_ID['shop-dogas-manor'].items.length,
  9,
  "Expected 9 Moogle Item Shop entries in Doga's Manor",
);
for (const shop of TOWN_SHOPS) {
  assert.equal(TOWN_SHOP_BY_ID[shop.id], shop, `TOWN_SHOP_BY_ID missing ${shop.id}`);
  for (const w of shop.weapons) {
    assert.ok(itemByName.has(w.name), `Shop ${shop.town} weapon '${w.name}' missing from ITEMS_ENCYCLOPEDIA`);
  }
  for (const a of shop.armor) {
    assert.ok(itemByName.has(a.name), `Shop ${shop.town} armor '${a.name}' missing from ITEMS_ENCYCLOPEDIA`);
  }
  for (const it of shop.items) {
    assert.ok(itemByName.has(it.name), `Shop ${shop.town} item '${it.name}' missing from ITEMS_ENCYCLOPEDIA`);
  }
  for (const m of shop.magic) {
    assert.ok(spellByName.has(m.name), `Shop ${shop.town} spell '${m.name}' missing from MAGIC_SPELLS`);
  }
}

// 4. Chest Locations (EXACT 367 chests / 19 missable & EXACT 61 hidden items / 3 missable)
const totalLocChests = CHEST_LOCATIONS.reduce((sum, loc) => sum + loc.chestCount, 0);
const totalLocMissChests = CHEST_LOCATIONS.reduce((sum, loc) => sum + loc.missableChestCount, 0);
const totalLocHidden = CHEST_LOCATIONS.reduce((sum, loc) => sum + loc.hiddenItemCount, 0);
const totalLocMissHidden = CHEST_LOCATIONS.reduce((sum, loc) => sum + loc.missableHiddenCount, 0);
assert.equal(totalLocChests, 367, `Expected 367 total chests in CHEST_LOCATIONS, got ${totalLocChests}`);
assert.equal(totalLocMissChests, 19, `Expected 19 missable chests in CHEST_LOCATIONS, got ${totalLocMissChests}`);
assert.equal(totalLocHidden, 61, `Expected 61 total hidden items in CHEST_LOCATIONS, got ${totalLocHidden}`);
assert.equal(totalLocMissHidden, 3, `Expected 3 missable hidden items in CHEST_LOCATIONS, got ${totalLocMissHidden}`);
assert.equal(CHEST_LOCATION_BY_ID['loc-castle-hein'].missableChestCount, 11);
assert.equal(CHEST_LOCATION_BY_ID['loc-castle-hein'].missableHiddenCount, 1);
assert.equal(CHEST_LOCATION_BY_ID['loc-wrecked-ship'].missableChestCount, 2);
assert.equal(CHEST_LOCATION_BY_ID['loc-sw-saronia'].missableHiddenCount, 2);
assert.equal(CHEST_LOCATION_BY_ID['loc-dogas-grotto'].missableChestCount, 6);

for (const loc of CHEST_LOCATIONS) {
  assert.equal(CHEST_LOCATION_BY_ID[loc.id], loc, `CHEST_LOCATION_BY_ID missing ${loc.id}`);
  assert.ok(WALKTHROUGH_BY_ID[loc.walkthroughStepId], `Location ${loc.id} points to unknown step ${loc.walkthroughStepId}`);
}

// 5. Walkthrough Steps (22 sequential stops, exact 367 chests / 19 missable & 61 hidden / 3 missable, valid cross-links)
assert.equal(WALKTHROUGH_STEPS.length, 22, `Expected 22 walkthrough steps, got ${WALKTHROUGH_STEPS.length}`);
let runningChests = 0;
let runningHidden = 0;
let runningMissChests = 0;
let runningMissHidden = 0;
const linkedLocIds = new Set();

for (let i = 0; i < WALKTHROUGH_STEPS.length; i += 1) {
  const step = WALKTHROUGH_STEPS[i];
  assert.equal(step.order, i + 1, `Step ${step.id} expected order ${i + 1}, got ${step.order}`);
  assert.equal(WALKTHROUGH_BY_ID[step.id], step, `WALKTHROUGH_BY_ID missing ${step.id}`);

  runningChests += step.chestDelta;
  runningHidden += step.hiddenItemDelta;
  runningMissChests += step.missableChestCount;
  runningMissHidden += step.missableHiddenCount;
  assert.equal(
    step.cumulativeChests,
    runningChests,
    `Step ${step.id} cumulativeChests mismatch (${step.cumulativeChests} vs ${runningChests})`,
  );
  assert.equal(
    step.cumulativeHiddenItems,
    runningHidden,
    `Step ${step.id} cumulativeHiddenItems mismatch (${step.cumulativeHiddenItems} vs ${runningHidden})`,
  );

  // Check exact parity between step deltas and its linkedChestLocationIds
  let stepLocChests = 0;
  let stepLocHidden = 0;
  let stepLocMissChests = 0;
  let stepLocMissHidden = 0;
  for (const locId of step.linkedChestLocationIds ?? []) {
    const loc = CHEST_LOCATION_BY_ID[locId];
    assert.ok(loc, `Step ${step.id} references unknown chest location '${locId}'`);
    assert.ok(!linkedLocIds.has(locId), `Chest location '${locId}' linked on multiple steps!`);
    linkedLocIds.add(locId);
    stepLocChests += loc.chestCount;
    stepLocHidden += loc.hiddenItemCount;
    stepLocMissChests += loc.missableChestCount;
    stepLocMissHidden += loc.missableHiddenCount;
  }
  assert.equal(stepLocChests, step.chestDelta, `Step ${step.id} chestDelta != linked locations sum`);
  assert.equal(stepLocHidden, step.hiddenItemDelta, `Step ${step.id} hiddenItemDelta != linked locations sum`);
  assert.equal(stepLocMissChests, step.missableChestCount, `Step ${step.id} missableChestCount mismatch`);
  assert.equal(stepLocMissHidden, step.missableHiddenCount, `Step ${step.id} missableHiddenCount mismatch`);

  for (const no of step.linkedBestiaryNos ?? []) {
    assert.ok(BESTIARY_BY_NO[no], `Step ${step.id} references unknown bestiary no '${no}'`);
  }
  for (const spId of step.linkedSpellIds ?? []) {
    assert.ok(SPELL_BY_ID[spId], `Step ${step.id} references unknown spell '${spId}'`);
  }
  for (const jobId of step.linkedJobIds ?? []) {
    assert.ok(JOB_BY_ID[jobId], `Step ${step.id} references unknown job '${jobId}'`);
  }
  for (const achId of step.linkedAchievementIds ?? []) {
    assert.ok(ACHIEVEMENT_BY_ID[achId], `Step ${step.id} references unknown achievement '${achId}'`);
  }
  for (const shop of step.inlineShops ?? []) {
    if (shop.targetShopId) {
      assert.ok(TOWN_SHOP_BY_ID[shop.targetShopId], `Step ${step.id} unknown targetShopId '${shop.targetShopId}'`);
    }
  }
  for (const boss of step.bossCards ?? []) {
    assert.ok(BESTIARY_BY_NO[boss.bestiaryNo], `Step ${step.id} bossCard '${boss.id}' unknown bestiaryNo '${boss.bestiaryNo}'`);
  }
}

assert.equal(runningChests, 367, `Walkthrough total chests must be 367, got ${runningChests}`);
assert.equal(runningHidden, 61, `Walkthrough total hidden items must be 61, got ${runningHidden}`);
assert.equal(runningMissChests, 19, `Walkthrough missable chests must be 19, got ${runningMissChests}`);
assert.equal(runningMissHidden, 3, `Walkthrough missable hidden items must be 3, got ${runningMissHidden}`);
assert.equal(linkedLocIds.size, CHEST_LOCATIONS.length, 'Every CHEST_LOCATION must be linked on exactly one step');
assert.equal(
  WALKTHROUGH_BY_ID['step-21-crystal-tower-mirror-gate'].cumulativeChests,
  363,
  'Pre-8F Mirror cumulative chest count must be exact 363/367',
);
assert.equal(
  WALKTHROUGH_BY_ID['step-21-crystal-tower-mirror-gate'].cumulativeHiddenItems,
  61,
  'Pre-8F Mirror cumulative hidden items must be exact 61/61',
);

// 6. 22 PR Jobs (exact 2D/PR crystal distribution) & 6 Party Presets
assert.equal(JOB_CLASSES.length, 22, `Expected 22 PR jobs, got ${JOB_CLASSES.length}`);
const crystalCounts = {};
for (const job of JOB_CLASSES) {
  assert.equal(JOB_BY_ID[job.id], job, `JOB_BY_ID missing ${job.id}`);
  crystalCounts[job.crystal] = (crystalCounts[job.crystal] ?? 0) + 1;
}
assert.deepEqual(crystalCounts, {
  Starter: 1,
  'Wind Crystal': 5,
  'Fire Crystal': 4,
  'Water Crystal': 7,
  'Earth Crystal': 5,
});
assert.equal(JOB_BY_ID['job-thief'].crystal, 'Fire Crystal', 'PR Thief is Fire Crystal (not Wind!)');
assert.equal(JOB_BY_ID['job-geomancer'].crystal, 'Water Crystal', 'PR Geomancer is Water Crystal (not Fire!)');
assert.equal(JOB_BY_ID['job-black-belt'].crystal, 'Water Crystal', 'PR Black Belt is Water Crystal (not Earth!)');
assert.ok(JOB_BY_ID['job-sage'].role.includes('Eureka'), 'PR Sage must note Eureka unlock');
assert.ok(JOB_BY_ID['job-ninja'].role.includes('Eureka'), 'PR Ninja must note Eureka unlock');
assert.equal(PARTY_PRESETS.length, 6, `Expected 6 party presets, got ${PARTY_PRESETS.length}`);

// 7. Achievements (exact 31 PS/Steam, 30 Xbox, 4 missable Golds) & Edition Deltas
assert.equal(ACHIEVEMENTS.length, 31, `Expected 31 PR achievements, got ${ACHIEVEMENTS.length}`);
assert.equal(ACHIEVEMENTS.filter((a) => a.xboxIncluded).length, 30, 'Expected exact 30 Xbox achievements');
assert.equal(ACHIEVEMENT_BY_ID['ach-master-of-iii'].xboxIncluded, false, 'Master of III must have xboxIncluded: false');
assert.equal(ACHIEVEMENTS.filter((a) => a.trophyGrade === 'Platinum').length, 1);
assert.equal(ACHIEVEMENTS.filter((a) => a.trophyGrade === 'Gold').length, 6);
assert.equal(ACHIEVEMENTS.filter((a) => a.trophyGrade === 'Silver').length, 8);
assert.equal(ACHIEVEMENTS.filter((a) => a.trophyGrade === 'Bronze').length, 16);
assert.equal(ACHIEVEMENTS.filter((a) => a.missable).length, 4, 'Expected exact 4 missable Gold achievements');
for (const ach of ACHIEVEMENTS) {
  assert.equal(ACHIEVEMENT_BY_ID[ach.id], ach);
  if (ach.linkedStepId) {
    assert.ok(WALKTHROUGH_BY_ID[ach.linkedStepId], `Achievement ${ach.id} unknown linkedStepId '${ach.linkedStepId}'`);
  }
}
assert.ok(EDITION_DELTAS.length >= 6, `Expected >= 6 edition deltas, got ${EDITION_DELTAS.length}`);

// 8. Progress IDs: 1:1 Hub Parity (TRUE_100_IDS === ALL_PROGRESS_IDS), zero duplicates, full labels
const uniqueProgressIds = new Set(ALL_PROGRESS_IDS);
assert.equal(
  uniqueProgressIds.size,
  ALL_PROGRESS_IDS.length,
  `Duplicate IDs detected in ALL_PROGRESS_IDS (${ALL_PROGRESS_IDS.length} vs ${uniqueProgressIds.size})`,
);
assert.deepEqual(getPlaystyleIds('100%'), ALL_PROGRESS_IDS, '1:1 Hub Parity violated: TRUE_100_IDS !== ALL_PROGRESS_IDS');
for (const mode of ['story', 'platinum', '100%']) {
  const ids = getPlaystyleIds(mode);
  assert.equal(new Set(ids).size, ids.length, `Duplicate IDs detected in playstyle '${mode}'`);
}
assert.ok(ALL_PROGRESS_IDS.length < 2000, `ALL_PROGRESS_IDS (${ALL_PROGRESS_IDS.length}) exceeds MAX_CHECKED_KEYS 2000`);
for (const id of ALL_PROGRESS_IDS) {
  assert.ok(
    typeof PROGRESS_LABELS[id] === 'string' && PROGRESS_LABELS[id].trim().length > 0,
    `Missing PROGRESS_LABELS entry for '${id}'`,
  );
}

console.log(
  `[audit-data] PASS — 225 Bestiary (20 missable, ${totalBestiaryDrops} drop/steal links), 196 Items (84w/64a/36c/12k, 100% bidirectional), 56 Spells, 20 Shops, 46 Locations = 367 chests (19 missable) + 61 hidden (3 missable) across 22 Walkthrough stops, 22 PR Jobs, 31 Achievements (30 Xbox), ${ALL_PROGRESS_IDS.length} Progress IDs (1:1 Hub parity).`,
);
