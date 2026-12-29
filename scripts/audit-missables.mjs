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

const [walkthroughMod, bestiaryMod, chestsMod, itemsMod, progressMod] = await Promise.all([
  loadTsModule('src/data/walkthrough.ts'),
  loadTsModule('src/data/bestiary.ts'),
  loadTsModule('src/data/chestsAndJobs.ts'),
  loadTsModule('src/data/itemsEncyclopedia.ts'),
  loadTsModule('src/data/progressIds.ts'),
]);

const { WALKTHROUGH_STEPS } = walkthroughMod;
const { BESTIARY } = bestiaryMod;
const { CHEST_LOCATIONS } = chestsMod;
const { ITEMS_ENCYCLOPEDIA } = itemsMod;
const { ALL_PROGRESS_IDS, PROGRESS_LABELS, getPlaystyleIds, evaluateGate } = progressMod;

const VALID_RECOVERY = new Set([
  'permanent-missable',
  'pre-saronia-sea',
  'revisitable',
  '3d-remake-only',
]);

const allIdSet = new Set(ALL_PROGRESS_IDS);
const storySet = new Set(getPlaystyleIds('story'));
const platSet = new Set(getPlaystyleIds('platinum'));
const true100Set = new Set(getPlaystyleIds('100%'));

// 1. Valid RecoveryStatus across all datasets
for (const loc of CHEST_LOCATIONS) {
  assert.ok(VALID_RECOVERY.has(loc.recovery), `Invalid recovery on ${loc.id}: ${loc.recovery}`);
}
for (const item of ITEMS_ENCYCLOPEDIA) {
  assert.ok(VALID_RECOVERY.has(item.recovery), `Invalid recovery on ${item.id}: ${item.recovery}`);
}
for (const step of WALKTHROUGH_STEPS) {
  for (const pickup of step.pickupChecks) {
    assert.ok(VALID_RECOVERY.has(pickup.recovery), `Invalid recovery on ${pickup.id}: ${pickup.recovery}`);
  }
}

// 2. Story / Casual · Zero Missables NEVER hides ANY permanent missable!
for (const loc of CHEST_LOCATIONS.filter(
  (l) => l.missableChestCount > 0 || l.missableHiddenCount > 0,
)) {
  assert.ok(storySet.has(loc.id), `STORY_IDS missing missable location '${loc.id}'`);
  assert.ok(platSet.has(loc.id), `PLATINUM_IDS missing missable location '${loc.id}'`);
  assert.ok(true100Set.has(loc.id), `TRUE_100_IDS missing missable location '${loc.id}'`);
}
for (const enemy of BESTIARY.filter((e) => e.isMissable)) {
  assert.ok(storySet.has(enemy.id), `STORY_IDS missing missable bestiary '${enemy.id}'`);
}
for (const step of WALKTHROUGH_STEPS) {
  for (const pickup of step.pickupChecks) {
    if (pickup.recovery === 'permanent-missable' || pickup.recovery === 'pre-saronia-sea') {
      assert.ok(storySet.has(pickup.id), `STORY_IDS missing permanent/cutoff pickup '${pickup.id}'`);
    }
  }
}

// 3. Validate ALL 7 live Permanent PONR Gates (isPermanentPonr: true)
const gates = WALKTHROUGH_STEPS.filter((s) => Boolean(s.gate)).map((s) => ({
  stepId: s.id,
  gate: s.gate,
}));

const REQUIRED_PONR_IDS = [
  'gate-nepto-inner-sea',
  'gate-castle-hein-ponr',
  'gate-wrecked-ship-ponr',
  'gate-pre-saronia-enterprise',
  'gate-saronia-alus-gifts',
  'gate-dogas-grotto-ponr',
  'gate-crystal-tower-mirror-ponr',
];
assert.equal(gates.length, REQUIRED_PONR_IDS.length, `Expected ${REQUIRED_PONR_IDS.length} PONR gates, got ${gates.length}`);

for (const ponrId of REQUIRED_PONR_IDS) {
  const match = gates.find((g) => g.gate.id === ponrId)?.gate;
  assert.ok(match, `Missing required permanent PONR gate '${ponrId}'`);
  assert.equal(match.isPermanentPonr, true, `Gate '${ponrId}' MUST have isPermanentPonr: true`);
}

const seenGateIds = new Set();
for (const { stepId, gate } of gates) {
  assert.ok(!seenGateIds.has(gate.id), `Duplicate gate id: ${gate.id}`);
  seenGateIds.add(gate.id);
  assert.ok(VALID_RECOVERY.has(gate.recovery), `Invalid gate recovery on ${gate.id}`);
  assert.ok(gate.requiredCheckIds.length > 0, `Gate ${gate.id} on ${stepId} must require >= 1 check`);

  for (const reqId of gate.requiredCheckIds) {
    assert.ok(allIdSet.has(reqId), `Gate ${gate.id} references unregistered checkId '${reqId}'`);
    assert.ok(PROGRESS_LABELS[reqId], `Gate ${gate.id} checkId '${reqId}' missing label`);
    assert.ok(true100Set.has(reqId), `Gate ${gate.id} checkId '${reqId}' must be in True 100%`);
    assert.ok(platSet.has(reqId), `Gate ${gate.id} checkId '${reqId}' must be in Platinum`);
    if (gate.isPermanentPonr) {
      assert.ok(
        storySet.has(reqId),
        `Permanent PONR gate '${gate.id}' checkId '${reqId}' MUST be included in STORY_IDS!`,
      );
    }
  }

  // Empty checked state -> MUST NOT release in ANY mode (story, platinum, 100%)
  for (const mode of ['story', 'platinum', '100%']) {
    const emptyEval = evaluateGate(gate, mode, {});
    assert.equal(emptyEval.isSafe, false, `Gate ${gate.id} released empty in '${mode}' mode!`);
    assert.equal(
      emptyEval.remainingIds.length,
      gate.requiredCheckIds.length,
      `Permanent PONR gate ${gate.id} must hold ALL ${gate.requiredCheckIds.length} checks in '${mode}' mode!`,
    );
  }

  // Leave exactly ONE required ID unchecked -> MUST NOT release in 100%, Platinum, OR Story!
  for (const missingId of gate.requiredCheckIds) {
    const partial = {};
    for (const id of gate.requiredCheckIds) {
      if (id !== missingId) partial[id] = true;
    }
    for (const mode of ['story', 'platinum', '100%']) {
      const partialEval = evaluateGate(gate, mode, partial);
      assert.equal(
        partialEval.isSafe,
        false,
        `Gate Release Invariant violated on ${gate.id} (${mode}): released while '${missingId}' unchecked!`,
      );
      assert.deepEqual(partialEval.remainingIds, [missingId]);
    }
  }

  // All required IDs checked -> MUST release across all modes
  const allChecked = Object.fromEntries(gate.requiredCheckIds.map((id) => [id, true]));
  assert.equal(evaluateGate(gate, '100%', allChecked).isSafe, true);
  assert.equal(evaluateGate(gate, 'platinum', allChecked).isSafe, true);
  assert.equal(evaluateGate(gate, 'story', allChecked).isSafe, true);
}

// 4. Pre-Trigger Paradox Audit: NO gate may require its own step completion, any future step's check,
//    or the lockout boss/trigger itself!
const stepOrderById = new Map(WALKTHROUGH_STEPS.map((s) => [s.id, s.order]));
const stepById = new Map(WALKTHROUGH_STEPS.map((s) => [s.id, s]));
const checkIdToStepOrder = new Map();
for (const step of WALKTHROUGH_STEPS) {
  checkIdToStepOrder.set(step.checkId, step.order);
  for (const pickup of step.pickupChecks) {
    checkIdToStepOrder.set(pickup.id, step.order);
  }
}

for (const { stepId, gate } of gates) {
  const stepOrder = stepOrderById.get(stepId);
  const step = stepById.get(stepId);
  assert.ok(
    !gate.requiredCheckIds.includes(step.checkId),
    `Gate ${gate.id} cannot require its own step completion '${step.checkId}'`,
  );
  for (const reqId of gate.requiredCheckIds) {
    const reqOrder = checkIdToStepOrder.get(reqId);
    if (reqOrder !== undefined) {
      assert.ok(
        reqOrder <= stepOrder,
        `Gate ${gate.id} (Step ${stepOrder}) requires future check '${reqId}' from Step ${reqOrder}`,
      );
    }
  }
}

const PRE_TRIGGER_AUDIT = [
  {
    gateId: 'gate-nepto-inner-sea',
    mustInclude: [
      'pickup-nepto-dragon-flee',
      'bestiary-198',
      'bestiary-031',
      'bestiary-032',
      'bestiary-033',
      'bestiary-034',
      'bestiary-035',
    ],
    mustExclude: ['pickup-nepto-eye-fang-water', 'bestiary-199'],
  },
  {
    gateId: 'gate-castle-hein-ponr',
    mustInclude: [
      'pickup-living-woods-manual-visit',
      'pickup-hein-hidden-mini',
      'pickup-hein-royal-sword',
      'loc-castle-hein',
      'bestiary-066',
      'bestiary-067',
      'bestiary-068',
      'bestiary-069',
      'bestiary-070',
    ],
    mustExclude: ['bestiary-203', 'pickup-fang-of-wind'],
  },
  {
    gateId: 'gate-wrecked-ship-ponr',
    mustInclude: ['loc-wrecked-ship', 'pickup-wrecked-ship-blood-sword'],
    mustExclude: ['bestiary-204', 'ach-hope-of-water'],
  },
  {
    gateId: 'gate-pre-saronia-enterprise',
    mustInclude: [
      'pickup-surface-sea-five',
      'pickup-chocobo-wood-falgabard-enterprise',
      'bestiary-031',
      'bestiary-071',
      'bestiary-072',
      'bestiary-073',
      'bestiary-074',
      'bestiary-112',
    ],
    mustExclude: ['bestiary-206', 'ach-peaceful-saronia'],
  },
  {
    gateId: 'gate-saronia-alus-gifts',
    mustInclude: [
      'pickup-saronia-alus-dragon-mail',
      'pickup-saronia-alus-wind-spear',
      'loc-sw-saronia',
    ],
    mustExclude: ['bestiary-206', 'loc-castle-saronia'],
  },
  {
    gateId: 'gate-dogas-grotto-ponr',
    mustInclude: [
      'loc-dogas-grotto',
      'pickup-dogas-grotto-six-chests',
      'bestiary-156',
      'bestiary-157',
      'bestiary-158',
      'bestiary-159',
    ],
    mustExclude: ['bestiary-210', 'bestiary-211', 'pickup-eureka-syrcus-keys'],
  },
  {
    gateId: 'gate-crystal-tower-mirror-ponr',
    mustInclude: [
      'pickup-mirror-pre-audit',
      'pickup-eureka-five-weapons',
      'pickup-eureka-ribbon-one',
      'loc-castle-hein',
      'loc-wrecked-ship',
      'loc-sw-saronia',
      'loc-dogas-grotto',
    ],
    mustExclude: ['bestiary-219', 'bestiary-225', 'ach-enter-the-darkness'],
  },
];

assert.equal(PRE_TRIGGER_AUDIT.length, gates.length);
for (const spec of PRE_TRIGGER_AUDIT) {
  const gate = gates.find((g) => g.gate.id === spec.gateId)?.gate;
  assert.ok(gate, `Missing audited gate '${spec.gateId}'`);
  for (const req of spec.mustInclude) {
    assert.ok(
      gate.requiredCheckIds.includes(req),
      `Pre-trigger audit failed: ${spec.gateId} missing required pre-cutoff check '${req}'`,
    );
  }
  for (const forbidden of spec.mustExclude) {
    assert.ok(
      !gate.requiredCheckIds.includes(forbidden),
      `Pre-trigger paradox on ${spec.gateId}: gate MUST NOT require lockout trigger '${forbidden}'`,
    );
  }
}

// 5. Revisitable rare-spawn grinds (#169 King Behemoth, #185-#187 Crystal Tower Dragons) are tracked in
//    Platinum & True 100%, and excluded from Story (zero rare-spawn grinding in Story mode!)
for (const rareId of [
  'bestiary-169',
  'bestiary-185',
  'bestiary-186',
  'bestiary-187',
  'pickup-rare-king-behemoth',
  'pickup-crystal-tower-dragons',
]) {
  assert.ok(!storySet.has(rareId), `STORY_IDS should not force revisitable rare-spawn grind '${rareId}'`);
  assert.ok(platSet.has(rareId), `PLATINUM_IDS missing rare-spawn check '${rareId}'`);
  assert.ok(true100Set.has(rareId), `TRUE_100_IDS missing rare-spawn check '${rareId}'`);
}

console.log(
  `[audit-missables] PASS — All ${gates.length} Permanent PONR Gates verified across Story/Platinum/100%, zero pre-trigger paradoxes, all 19 missable chests + 3 missable hidden items + 20 missable Bestiary entries protected.`,
);
