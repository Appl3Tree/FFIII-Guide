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

const [searchMod, walkthroughMod, bestiaryMod, chestsMod] = await Promise.all([
  loadTsModule('src/lib/search.ts'),
  loadTsModule('src/data/walkthrough.ts'),
  loadTsModule('src/data/bestiary.ts'),
  loadTsModule('src/data/chestsAndJobs.ts'),
]);

const { buildSearchIndex, searchGuide } = searchMod;
const { WALKTHROUGH_STEPS } = walkthroughMod;
const { BESTIARY } = bestiaryMod;
const { CHEST_LOCATIONS } = chestsMod;

const safeIndex = buildSearchIndex(true);
const fullIndex = buildSearchIndex(false);

assert.equal(safeIndex.length, fullIndex.length, 'Safe and full search indices must have equal cardinality');

// 1. All 7 categories populated (6 core PR + fenced 3D Remake Bonus) & zero duplicate search IDs
const categories = new Set(safeIndex.map((item) => item.category));
assert.deepEqual(
  [...categories].sort(),
  [
    '22 Jobs',
    '3D Remake Bonus',
    'Achievements',
    'Bestiary',
    'Chests & Items',
    'Magic & Shops',
    'Walkthrough',
  ],
);
const seenIds = new Set();
for (const item of safeIndex) {
  assert.ok(!seenIds.has(item.id), `Duplicate search item id: ${item.id}`);
  assert.ok(!item.title.includes('##'), `Duplicate # prefix in safe search title '${item.title}'`);
  seenIds.add(item.id);
}
for (const item of fullIndex) {
  assert.ok(!item.title.includes('##'), `Duplicate # prefix in full search title '${item.title}'`);
}

// 2. Zero spoiler leaks in spoilerSafe=true index
const redactedTerms = [
  'Cloud of Darkness',
  'World of Darkness',
  "Xande's Clone",
  "Doga & Unei's Sacrifice",
  "Aria's Sacrifice",
  'Flooded Surface World',
  'Doga dies',
  'Unei dies',
  'Aria dies',
  'Doga sacrifices',
  'Unei sacrifices',
  'Aria sacrifices',
];

for (const step of WALKTHROUGH_STEPS) {
  if (step.spoilerTitle) redactedTerms.push(step.spoilerTitle);
  for (const boss of step.bossCards ?? []) {
    if (boss.spoilerName && !['Doga', 'Unei'].includes(boss.spoilerName)) {
      redactedTerms.push(boss.spoilerName);
    }
  }
}
for (const entry of BESTIARY) {
  if (entry.spoilerName && !['Doga', 'Unei'].includes(entry.spoilerName)) {
    redactedTerms.push(entry.spoilerName);
  }
}
for (const loc of CHEST_LOCATIONS) {
  if (loc.spoilerName) redactedTerms.push(loc.spoilerName);
}

for (const item of safeIndex) {
  const combined = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
  for (const term of redactedTerms) {
    assert.ok(
      !combined.includes(term.toLowerCase()),
      `SPOILER LEAK in spoilerSafe=true item '${item.id}': found '${term}'`,
    );
  }
}

// Also verify walkthrough safe prose (including directions) never leaks final-twist terms
for (const step of WALKTHROUGH_STEPS) {
  const safeProse = [
    step.actTitle,
    step.title,
    step.location,
    step.summary,
    step.editionNote ?? '',
    ...step.directions,
    ...step.pickupChecks.map((p) => `${p.label} ${p.location} ${p.note ?? ''}`),
    ...(step.bossCards ?? []).map(
      (b) => `${b.name} ${b.tactics} ${b.killMoveWarning ?? ''} ${b.recommendedJobs ?? ''}`,
    ),
    ...(step.inlineShops ?? []).flatMap((s) => [
      s.cutoffWarning ?? '',
      s.tip ?? '',
      ...s.recommendedBuys.map((rb) => rb.note),
    ]),
    step.gate ? `${step.gate.title} ${step.gate.warning}` : '',
  ]
    .join(' ')
    .toLowerCase();
  for (const leaked of [
    'cloud of darkness',
    'world of darkness',
    "xande's clone",
    "aria's sacrifice",
    "doga & unei's sacrifice",
    'flooded surface world',
    'doga dies',
    'unei dies',
    'aria dies',
    'sacrifice',
  ]) {
    assert.ok(
      !safeProse.includes(leaked),
      `SPOILER LEAK in walkthrough safe prose '${step.id}': found '${leaked}'`,
    );
  }
}

// Specifically check #225, #220, #210/#211, and loc-world-of-darkness spoiler toggling
const safe225 = safeIndex.find((item) => item.targetId === 'bestiary-225');
assert.ok(safe225, 'Missing bestiary-225 in safe index');
assert.equal(safe225.title, '#225 The Sovereign of the Final Realm');
const full225 = fullIndex.find((item) => item.targetId === 'bestiary-225');
assert.equal(full225.title, '#225 Cloud of Darkness');

const safe210 = safeIndex.find((item) => item.targetId === 'bestiary-210');
assert.equal(safe210.title, '#210 Grotto Trial Archmage I');
const full210 = fullIndex.find((item) => item.targetId === 'bestiary-210');
assert.equal(full210.title, '#210 Doga');

const safeLocFinal = safeIndex.find((item) => item.targetId === 'loc-world-of-darkness');
assert.equal(safeLocFinal.title, 'Final Realm (Beyond 8F Mirror) (4 chests)');
const fullLocFinal = fullIndex.find((item) => item.targetId === 'loc-world-of-darkness');
assert.equal(fullLocFinal.title, 'World of Darkness (4 chests)');

// 3. Spoiler queries return 0 hits when spoilerSafe=true, and >=1 hit when spoilerSafe=false
for (const secretQuery of [
  'Cloud of Darkness',
  'World of Darkness',
  "Xande's Clone",
  "Aria's Sacrifice",
  "Doga & Unei's Sacrifice",
  'Flooded Surface World',
]) {
  const safeHits = searchGuide(secretQuery, true);
  assert.equal(
    safeHits.length,
    0,
    `Expected 0 results for '${secretQuery}' in spoilerSafe=true, got ${safeHits.length}`,
  );
  const fullHits = searchGuide(secretQuery, false);
  assert.ok(
    fullHits.length > 0,
    `Expected >=1 result for '${secretQuery}' in spoilerSafe=false, got 0`,
  );
}

// 4. Empty/whitespace queries return curated spoiler-safe quick jumps spanning all 6 categories
const safeQuickJumps = searchGuide('', true, 24);
const whitespaceQuickJumps = searchGuide('   ', true, 24);
assert.ok(safeQuickJumps.length >= 6 && safeQuickJumps.length <= 24);
assert.deepEqual(whitespaceQuickJumps, safeQuickJumps, 'Whitespace query must match empty quick jumps');
assert.deepEqual(
  [...new Set(safeQuickJumps.map((r) => r.category))].sort(),
  [
    '22 Jobs',
    'Achievements',
    'Bestiary',
    'Chests & Items',
    'Magic & Shops',
    'Walkthrough',
  ],
  'Quick jumps must span all 6 guide categories',
);
assert.equal(
  safeQuickJumps.find((r) => r.targetId === 'bestiary-225')?.title,
  '#225 The Sovereign of the Final Realm',
  'Quick jumps must respect spoilerSafe=true',
);
assert.equal(
  searchGuide('', false, 24).find((r) => r.targetId === 'bestiary-225')?.title,
  '#225 Cloud of Darkness',
  'Quick jumps must reveal spoiler names when spoilerSafe=false',
);
assert.equal(searchGuide('', true, 6).length, 6, 'Empty query must respect limit');

// 5. Core player queries succeed under spoilerSafe=true
assert.ok(searchGuide('Castle Hein', true).some((r) => r.targetId === 'step-08-castle-hein'));
assert.ok(searchGuide('Nepto Dragon', true).some((r) => r.targetId === 'bestiary-198'));
assert.ok(searchGuide('Yellow Dragon', true).some((r) => r.targetId === 'bestiary-185'));
assert.ok(searchGuide('Onion Sword', true).some((r) => r.targetId === 'item-weapon-onion-sword'));
assert.ok(searchGuide('Ribbon', true).some((r) => r.targetId === 'item-armor-ribbon'));
assert.ok(searchGuide('Reflective Mail', true).some((r) => r.targetId === 'item-armor-reflective-mail'));
assert.ok(searchGuide("Demon's Sigh", true).some((r) => r.targetId === 'item-usable-demons-sigh'));
assert.ok(searchGuide('Shuriken', true).some((r) => r.targetId === 'item-weapon-shuriken'));
assert.ok(searchGuide('Bahamur', true).some((r) => r.targetId === 'spell-summon-bahamur'));
assert.ok(searchGuide('Arise', true).some((r) => r.targetId === 'spell-white-arise'));
assert.ok(searchGuide('Dragoon', true).some((r) => r.targetId === 'job-dragoon'));
assert.ok(searchGuide('Bladeblitz', true).some((r) => r.view === 'jobs' && r.targetId === 'job-dark-knight'));
assert.ok(searchGuide('Draw Attacks', true).some((r) => r.view === 'jobs' && r.targetId === 'job-viking'));
assert.ok(searchGuide('Critical Defense', true).some((r) => r.view === 'jobs' && r.targetId === 'job-viking'));
assert.ok(searchGuide('Barrage', true).some((r) => r.view === 'jobs' && r.targetId === 'job-ranger'));
assert.ok(searchGuide('Alchemy', true).some((r) => r.view === 'jobs' && r.targetId === 'job-scholar'));
assert.ok(searchGuide('Study', true).some((r) => r.view === 'jobs' && r.targetId === 'job-scholar'));
assert.ok(searchGuide('Boost', true).some((r) => r.view === 'jobs' && r.targetId === 'job-black-belt'));
assert.ok(searchGuide('Kick', true).some((r) => r.view === 'jobs' && r.targetId === 'job-black-belt'));
assert.ok(searchGuide('Terrain', true).some((r) => r.view === 'jobs' && r.targetId === 'job-geomancer'));
assert.equal(searchGuide('Paeon', true)[0]?.targetId, 'bard-pr-paeon');
assert.equal(searchGuide('Minuet', true)[0]?.targetId, 'bard-pr-minuet');
assert.equal(searchGuide('Elegy', true)[0]?.targetId, 'bard-pr-elegy');
assert.equal(searchGuide('Requiem', true)[0]?.targetId, 'bard-pr-requiem');
assert.ok(searchGuide('Wind Slash', true).some((r) => r.view === 'jobs' && r.targetId === 'terrain-wind-slash'));
assert.ok(searchGuide('Earthquake', true).some((r) => r.view === 'jobs' && r.targetId === 'terrain-earthquake'));
assert.ok(searchGuide('Sinkhole', true).some((r) => r.view === 'jobs' && r.targetId === 'terrain-sinkhole'));
assert.ok(searchGuide('Zantetsuken', true).some((r) => r.view === 'jobs' && r.targetId === 'summon-cmp-odin'));
assert.ok(searchGuide('Mega Flare', true).some((r) => r.view === 'jobs' && r.targetId === 'summon-cmp-bahamut'));
assert.ok(searchGuide('Advance', true).some((r) => r.view === 'jobs' && r.targetId === 'job-warrior'));
assert.ok(searchGuide('Retaliate', true).some((r) => r.view === 'jobs' && r.targetId === 'job-monk'));
assert.ok(searchGuide('Souleater', true).some((r) => r.view === 'jobs' && r.targetId === 'job-dark-knight'));
assert.ok(searchGuide('Provoke', true).some((r) => r.view === 'jobs' && r.targetId === 'job-viking'));
assert.ok(searchGuide('Item Detector', true).some((r) => r.targetId === 'ach-item-detector'));
assert.ok(searchGuide('Adventurous Wayfarer', true).some((r) => r.targetId === 'ach-adventurous-wayfarer'));
assert.ok(searchGuide('Gungnir', true).some((r) => r.targetId === 'delta-gungnir-ultima-fuma'));

// 5b. Fenced 3D Remake Bonus search probes
assert.ok(searchGuide('Topapa', true).some((r) => r.targetId === 'mognet-topapa'));
assert.ok(searchGuide('Ultima Weapon', true).some((r) => r.targetId === 'r3d-quest-cid-aeon-ultima'));
assert.ok(searchGuide('Iron Giant', true).some((r) => r.targetId === 'r3d-boss-iron-giant'));
assert.ok(searchGuide('Aeon', true).some((r) => r.targetId === 'r3d-boss-aeon'));
assert.ok(searchGuide('Healing Copse', true).some((r) => r.view === 'remake-3d'));
assert.ok(searchGuide('Metal Card', true).some((r) => r.targetId === 'r3d-boss-iron-giant'));

// Search result labels use plain language without breaking existing shorthand queries.
for (const item of [...safeIndex, ...fullIndex]) {
  assert.doesNotMatch(`${item.title} ${item.subtitle}`, /\b(?:PR|JL|JEXP)\b/, item.id);
}
assert.ok(searchGuide('PR Command', true).some((r) => r.id === 'search-ability-job-ranger-0'));
assert.ok(searchGuide('JL/110', true).some((r) => r.id === 'search-3d-cmd-advance'));
assert.ok(searchGuide('JEXP curve', true).some((r) => r.targetId === 'ref-stats'));

console.log(
  `[audit-search] PASS — ${safeIndex.length} indexed items across 7 categories (6 core PR + fenced 3D Remake Bonus), zero spoiler leaks in spoilerSafe=true, all spoiler & player queries verified.`,
);
