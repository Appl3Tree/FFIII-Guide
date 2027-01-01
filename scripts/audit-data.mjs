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
  remake3dMod,
  remake3dStorageMod,
] = await Promise.all([
  loadTsModule('src/data/walkthrough.ts'),
  loadTsModule('src/data/bestiary.ts'),
  loadTsModule('src/data/bestiaryMeta.ts'),
  loadTsModule('src/data/itemsEncyclopedia.ts'),
  loadTsModule('src/data/magicAndShops.ts'),
  loadTsModule('src/data/chestsAndJobs.ts'),
  loadTsModule('src/data/achievementsAndEditions.ts'),
  loadTsModule('src/data/progressIds.ts'),
  loadTsModule('src/data/remake3DBonus.ts'),
  loadTsModule('src/lib/remake3DStorage.ts'),
]);

const { WALKTHROUGH_STEPS, WALKTHROUGH_BY_ID } = walkthroughMod;
const { BESTIARY, BESTIARY_BY_NO } = bestiaryMod;
const { BESTIARY_COUNT, BESTIARY_SUMMARY_ROWS } = bestiaryMetaMod;
const { ITEMS_ENCYCLOPEDIA, ITEM_BY_ID } = itemsMod;
const { MAGIC_SPELLS, SPELL_BY_ID, TOWN_SHOPS, TOWN_SHOP_BY_ID } = magicMod;
const {
  CHEST_LOCATIONS,
  CHEST_LOCATION_BY_ID,
  JOB_CLASSES,
  JOB_BY_ID,
  PARTY_PRESETS,
  GEOMANCER_TERRAIN_SPELLS,
  GEOMANCER_TERRAIN_GROUPS,
  BARD_SONGS_PR,
  BARD_SONGS_3D,
  SUMMON_EFFECT_TABLE,
  MASTERY_3D_ITEMS,
  HP_GROWTH_AND_JL_RULES,
} = chestsJobsMod;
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

// 6. 22 PR Jobs (exact 2D/PR crystal distribution, structured abilities, Lv.99 stats, zero PR/3D conflation) & Mechanics Tables
assert.equal(JOB_CLASSES.length, 22, `Expected 22 PR jobs, got ${JOB_CLASSES.length}`);
const crystalCounts = {};
const REMAKE_3D_ONLY_CMD_RE = /\b(Advance|Retaliate|Souleater|Provoke)\b/;
const VALID_ABILITY_KINDS = new Set(['command', 'passive', 'magic']);
const NON_CASTER_PR_JOB_IDS = new Set([
  'job-onion-knight',
  'job-warrior',
  'job-monk',
  'job-ranger',
  'job-knight',
  'job-thief',
  'job-scholar',
  'job-geomancer',
  'job-dragoon',
  'job-viking',
  'job-black-belt',
  'job-dark-knight',
  'job-bard',
  'job-ninja',
]);

for (const job of JOB_CLASSES) {
  assert.equal(JOB_BY_ID[job.id], job, `JOB_BY_ID missing ${job.id}`);
  crystalCounts[job.crystal] = (crystalCounts[job.crystal] ?? 0) + 1;

  // Structured PR abilities
  assert.ok(
    Array.isArray(job.prAbilities) && job.prAbilities.length >= 1,
    `Job ${job.id} must have prAbilities.length >= 1`,
  );
  for (const ability of job.prAbilities) {
    assert.ok(
      typeof ability.name === 'string' && ability.name.trim().length > 0,
      `Job ${job.id} has empty ability name`,
    );
    assert.ok(
      VALID_ABILITY_KINDS.has(ability.kind),
      `Job ${job.id} ability '${ability.name}' has invalid kind '${ability.kind}'`,
    );
    assert.ok(
      typeof ability.detail === 'string' && ability.detail.trim().length > 0,
      `Job ${job.id} ability '${ability.name}' missing detail`,
    );
    assert.ok(
      !REMAKE_3D_ONLY_CMD_RE.test(ability.name) && !REMAKE_3D_ONLY_CMD_RE.test(ability.detail),
      `PR/3D conflation in ${job.id}.prAbilities ('${ability.name}'): 3D-only commands belong strictly in remake3dDelta`,
    );
  }

  // Zero PR/3D conflation in PR-facing job prose
  for (const prField of ['role', 'signatureCommands', 'strengths']) {
    assert.ok(
      !REMAKE_3D_ONLY_CMD_RE.test(job[prField]),
      `PR/3D conflation in ${job.id}.${prField}: '${job[prField]}'`,
    );
  }
  assert.ok(
    typeof job.remake3dDelta === 'string' && job.remake3dDelta.trim().length > 0,
    `Job ${job.id} missing remake3dDelta`,
  );

  // Valid Lv.99 stats & MP
  assert.ok(job.lv99Stats && typeof job.lv99Stats === 'object', `Job ${job.id} missing lv99Stats`);
  for (const statKey of ['str', 'agi', 'vit', 'int', 'spr']) {
    const val = job.lv99Stats[statKey];
    assert.ok(
      typeof val === 'number' && Number.isInteger(val) && val >= 1 && val <= 99,
      `Job ${job.id} invalid lv99Stats.${statKey}: ${val}`,
    );
  }
  if (NON_CASTER_PR_JOB_IDS.has(job.id)) {
    assert.equal(job.lv99Mp, undefined, `Non-caster PR job ${job.id} must not declare lv99Mp`);
  } else {
    assert.ok(
      typeof job.lv99Mp === 'string' && job.lv99Mp.split('/').length === 8,
      `Caster PR job ${job.id} must declare 8-tier lv99Mp, got '${job.lv99Mp}'`,
    );
  }

  // Valid equipment & 3D mastery metadata
  assert.ok(
    typeof job.equippableWeapons === 'string' && job.equippableWeapons.trim().length > 0,
    `Job ${job.id} missing equippableWeapons`,
  );
  assert.ok(
    typeof job.equippableArmor === 'string' && job.equippableArmor.trim().length > 0,
    `Job ${job.id} missing equippableArmor`,
  );
  assert.ok(
    job.mastery3d &&
      job.mastery3d.card &&
      job.mastery3d.item &&
      job.mastery3d.slot &&
      job.mastery3d.stats,
    `Job ${job.id} missing complete mastery3d reward`,
  );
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

// Verify key PR-vs-3D command separations
assert.ok(JOB_BY_ID['job-warrior'].remake3dDelta.includes('Advance'), 'Warrior remake3dDelta must document Advance');
assert.ok(JOB_BY_ID['job-monk'].remake3dDelta.includes('Retaliate'), 'Monk remake3dDelta must document Retaliate');
assert.ok(JOB_BY_ID['job-viking'].remake3dDelta.includes('Provoke'), 'Viking remake3dDelta must document Provoke');
assert.ok(JOB_BY_ID['job-dark-knight'].remake3dDelta.includes('Souleater'), 'Dark Knight remake3dDelta must document Souleater');
assert.ok(
  JOB_BY_ID['job-viking'].prAbilities.some((a) => a.name === 'Draw Attacks') &&
    JOB_BY_ID['job-viking'].prAbilities.some((a) => a.name === 'Critical Defense'),
  'PR Viking must include both Draw Attacks and Critical Defense',
);
assert.ok(
  JOB_BY_ID['job-black-belt'].prAbilities.some((a) => a.name === 'Boost') &&
    JOB_BY_ID['job-black-belt'].prAbilities.some((a) => a.name === 'Kick'),
  'PR Black Belt must include both Boost and Kick',
);
assert.ok(
  JOB_BY_ID['job-dark-knight'].prAbilities.some((a) => a.name === 'Bladeblitz'),
  'PR Dark Knight must include Bladeblitz',
);
assert.ok(
  JOB_BY_ID['job-scholar'].prAbilities.some((a) => a.name === 'Study') &&
    JOB_BY_ID['job-scholar'].prAbilities.some((a) => a.name === 'Alchemy'),
  'PR Scholar must include Study and Alchemy',
);
assert.equal(PARTY_PRESETS.length, 6, `Expected 6 party presets, got ${PARTY_PRESETS.length}`);

// 6b. Deep Job Mechanics Tables (Terrain, Bard Songs, Summons, 3D Mastery, HP/JL Rules)
assert.equal(
  GEOMANCER_TERRAIN_SPELLS.length,
  8,
  `Expected 8 PR Geomancer Terrain spells, got ${GEOMANCER_TERRAIN_SPELLS.length}`,
);
for (const sp of GEOMANCER_TERRAIN_SPELLS) {
  assert.equal(sp.element, 'Non-elemental', `PR Terrain spell '${sp.name}' must be Non-elemental`);
  assert.ok(sp.groups.length >= 1, `PR Terrain spell '${sp.name}' must belong to >=1 group`);
}
assert.equal(
  GEOMANCER_TERRAIN_GROUPS.length,
  5,
  `Expected 5 PR Geomancer Terrain groups (A-E), got ${GEOMANCER_TERRAIN_GROUPS.length}`,
);
assert.deepEqual(
  GEOMANCER_TERRAIN_GROUPS.map((g) => g.group),
  ['A', 'B', 'C', 'D', 'E'],
  'Geomancer Terrain groups must be exact A-E',
);

assert.equal(BARD_SONGS_PR.length, 4, `Expected 4 PR Bard songs, got ${BARD_SONGS_PR.length}`);
assert.deepEqual(
  BARD_SONGS_PR.map((s) => s.name),
  ['Paeon', 'Minuet', 'Elegy', 'Requiem'],
  'PR Bard songs must be exact Paeon, Minuet, Elegy, Requiem',
);
assert.equal(BARD_SONGS_3D.length, 5, `Expected 5 3D Bard harp songs, got ${BARD_SONGS_3D.length}`);
assert.deepEqual(
  BARD_SONGS_3D.map((s) => s.name),
  ['Minne', 'Minuet', 'Requiem', 'Paeon', 'Elegy'],
  '3D Bard songs must be exact Minne, Minuet, Requiem, Paeon, Elegy',
);

assert.equal(
  SUMMON_EFFECT_TABLE.length,
  8,
  `Expected 8 Eidolons in SUMMON_EFFECT_TABLE, got ${SUMMON_EFFECT_TABLE.length}`,
);
for (let i = 0; i < SUMMON_EFFECT_TABLE.length; i += 1) {
  const row = SUMMON_EFFECT_TABLE[i];
  assert.equal(row.level, i + 1, `Summon table row ${i} expected level ${i + 1}`);
  assert.ok(SPELL_BY_ID[row.spellId], `Summon table '${row.eidolon}' references unknown spellId '${row.spellId}'`);
}

assert.equal(
  MASTERY_3D_ITEMS.length,
  23,
  `Expected 23 3D Remake Mastery items (Freelancer + 22 jobs), got ${MASTERY_3D_ITEMS.length}`,
);
assert.equal(MASTERY_3D_ITEMS[0].jobName, 'Freelancer', 'First 3D Mastery entry must be Freelancer');
const masteryJobIds = new Set();
for (const m of MASTERY_3D_ITEMS) {
  if (m.jobId) {
    assert.ok(JOB_BY_ID[m.jobId], `MASTERY_3D_ITEMS '${m.item}' references unknown jobId '${m.jobId}'`);
    assert.ok(!masteryJobIds.has(m.jobId), `Duplicate jobId '${m.jobId}' in MASTERY_3D_ITEMS`);
    masteryJobIds.add(m.jobId);
    assert.equal(
      JOB_BY_ID[m.jobId].mastery3d.item,
      m.item,
      `Mastery item mismatch between JOB_CLASSES and MASTERY_3D_ITEMS for ${m.jobId}`,
    );
  }
}
assert.equal(masteryJobIds.size, 22, 'All 22 PR core jobs must link 1:1 to MASTERY_3D_ITEMS');

assert.ok(HP_GROWTH_AND_JL_RULES.hpFormula.includes('BaseVIT'), 'HP formula must document BaseVIT');
assert.equal(HP_GROWTH_AND_JL_RULES.topHpJobs.length, 3, 'Expected 3 top HP-growth jobs');
for (const topJob of HP_GROWTH_AND_JL_RULES.topHpJobs) {
  assert.ok(JOB_BY_ID[topJob.jobId], `Unknown topHpJob '${topJob.jobId}'`);
  assert.equal(JOB_BY_ID[topJob.jobId].lv99Stats.vit, 99, `Top HP job '${topJob.jobId}' must have Lv.99 VIT 99`);
}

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

// 8. Progress IDs: exact 448 Pixel Remaster 1:1 Hub Parity (TRUE_100_IDS === ALL_PROGRESS_IDS), zero duplicates, full labels
assert.equal(
  ALL_PROGRESS_IDS.length,
  448,
  `Pixel Remaster ALL_PROGRESS_IDS must stay at 448, got ${ALL_PROGRESS_IDS.length}`,
);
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

// 9. Fenced 3D Remake Bonus Guide (strictly isolated from 448 Pixel Remaster IDs)
const {
  REMAKE_EDITION_MATRIX,
  MOGNET_CORRESPONDENTS,
  MOGNET_QUESTS,
  AEON_MINI_BOSS_CARD,
  LEGENDARY_SMITH_LOCATIONS,
  IRON_GIANT_CAVE_ENEMIES,
  IRON_GIANT_BOSS,
  ALL_REMAKE3D_CHECK_IDS,
} = remake3dMod;
assert.equal(REMAKE_EDITION_MATRIX.length, 4, `Expected 4 edition matrix rows, got ${REMAKE_EDITION_MATRIX.length}`);
assert.equal(MOGNET_CORRESPONDENTS.length, 6, `Expected 6 Mognet NPC correspondents, got ${MOGNET_CORRESPONDENTS.length}`);
const totalMognetLetters = MOGNET_CORRESPONDENTS.reduce((s, c) => s + c.letterTitles.length, 0);
assert.equal(totalMognetLetters, 25, `Expected 25 Mognet NPC letters, got ${totalMognetLetters}`);
assert.equal(MOGNET_QUESTS.length, 4, `Expected 4 Mognet sidequests, got ${MOGNET_QUESTS.length}`);
assert.equal(LEGENDARY_SMITH_LOCATIONS.length, 10, `Expected 10 Legendary Smith locations, got ${LEGENDARY_SMITH_LOCATIONS.length}`);
assert.equal(IRON_GIANT_CAVE_ENEMIES.length, 3, `Expected 3 ??? Cave Dragons, got ${IRON_GIANT_CAVE_ENEMIES.length}`);
assert.equal(IRON_GIANT_BOSS.bestiaryNo, '226');
assert.equal(AEON_MINI_BOSS_CARD.bestiaryNo, '162');
assert.equal(ALL_REMAKE3D_CHECK_IDS.length, 6, `Expected 6 local 3D milestone IDs, got ${ALL_REMAKE3D_CHECK_IDS.length}`);
assert.deepEqual(
  [...remake3dStorageMod.ALLOWED_REMAKE3D_IDS].sort(),
  [...ALL_REMAKE3D_CHECK_IDS].sort(),
  'ALLOWED_REMAKE3D_IDS in remake3DStorage.ts must match ALL_REMAKE3D_CHECK_IDS 1:1',
);
for (const r3dId of [
  ...MOGNET_CORRESPONDENTS.map((c) => c.id),
  ...ALL_REMAKE3D_CHECK_IDS,
  ...LEGENDARY_SMITH_LOCATIONS.map((l) => l.id),
  ...IRON_GIANT_CAVE_ENEMIES.map((e) => e.id),
]) {
  assert.ok(!uniqueProgressIds.has(r3dId), `3D Remake ID '${r3dId}' collided with Pixel Remaster ALL_PROGRESS_IDS`);
}

console.log(
  `[audit-data] PASS — 225 Bestiary (20 missable, ${totalBestiaryDrops} drop/steal links), 196 Items (84w/64a/36c/12k, 100% bidirectional), 56 Spells, 20 Shops, 46 Locations = 367 chests (19 missable) + 61 hidden (3 missable) across 22 Walkthrough stops, 22 PR Jobs (+ 8 Terrain, 5 Groups, 4 PR/5 3D Bard Songs, 8 Summons, 23 3D Mastery), 31 Achievements (30 Xbox), ${ALL_PROGRESS_IDS.length} Progress IDs (1:1 Hub parity), plus fenced 3D Remake Bonus (6 Mognet NPCs / 25 letters, 4 quests, 10 Smith spots, ??? Cave & #226 Iron Giant).`,
);
