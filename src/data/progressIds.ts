import type { PlaystyleMode, PreCutoffGate } from '../types/guide';
import { ACHIEVEMENTS } from './achievementsAndEditions';
import { BESTIARY_SUMMARY_ROWS } from './bestiaryMeta';
import { CHEST_LOCATIONS, JOB_CLASSES } from './chestsAndJobs';
import { MAGIC_SPELLS } from './magicAndShops';
import { WALKTHROUGH_STEPS } from './walkthrough';

export interface PlaystyleSummary {
  mode: PlaystyleMode;
  label: string;
  description: string;
  done: number;
  total: number;
  percent: number;
}

export const PLAYSTYLE_META: Record<
  PlaystyleMode,
  { label: string; shortLabel: string; description: string }
> = {
  story: {
    label: 'Story / Casual · Zero Missables',
    shortLabel: 'Story',
    description:
      'All 22 chronological stops, essential key items, and EVERY permanent missable (19 missable chests, 3 missable hidden items, 20 missable Bestiary entries, Living Woods, Falgabard Chocobo Wood #8, Eureka 5 weapons)—zero rare-spawn grinding.',
  },
  platinum: {
    label: 'Platinum / Achievements',
    shortLabel: 'Platinum',
    description:
      'Every requirement for Master of III: all 22 stops, route pickups, 367 chests, 61 hidden items, 22 Jobs, 8 Summons, 225 Bestiary entries (incl. Crystal Tower Dragons & King Behemoth), and all 31 achievements.',
  },
  '100%': {
    label: 'True 100% Completion',
    shortLabel: 'True 100%',
    description:
      'Everything in Platinum plus all 56 Pixel Remaster Magic Spells (24 White + 24 Black + 8 Summons)—every checklist item in the guide.',
  },
};

const STEP_CHECK_IDS: readonly string[] = WALKTHROUGH_STEPS.map((step) => step.checkId);
const ALL_PICKUP_IDS: readonly string[] = WALKTHROUGH_STEPS.flatMap((step) =>
  step.pickupChecks.map((pickup) => pickup.id),
);
const STORY_PICKUP_IDS: readonly string[] = WALKTHROUGH_STEPS.flatMap((step) =>
  step.pickupChecks
    .filter(
      (pickup) =>
        pickup.category === 'key-item' ||
        pickup.recovery === 'permanent-missable' ||
        pickup.recovery === 'pre-saronia-sea',
    )
    .map((pickup) => pickup.id),
);
const CHEST_LOCATION_IDS: readonly string[] = CHEST_LOCATIONS.map((loc) => loc.id);
const MISSABLE_CHEST_LOCATION_IDS: readonly string[] = CHEST_LOCATIONS.filter(
  (loc) => loc.missableChestCount > 0 || loc.missableHiddenCount > 0,
).map((loc) => loc.id);
const JOB_CLASS_IDS: readonly string[] = JOB_CLASSES.map((job) => job.id);
const BESTIARY_IDS: readonly string[] = BESTIARY_SUMMARY_ROWS.map(([, id]) => id);
const MISSABLE_BESTIARY_IDS: readonly string[] = BESTIARY_SUMMARY_ROWS.filter(
  ([, , , isMissable]) => isMissable,
).map(([, id]) => id);
const ACHIEVEMENT_IDS: readonly string[] = ACHIEVEMENTS.map((ach) => ach.id);
const SUMMON_SPELL_IDS: readonly string[] = MAGIC_SPELLS.filter(
  (spell) => spell.school === 'summon',
).map((spell) => spell.id);
const MAGIC_SPELL_IDS: readonly string[] = MAGIC_SPELLS.map((spell) => spell.id);
const PERMANENT_PONR_CHECK_IDS: readonly string[] = WALKTHROUGH_STEPS.flatMap((step) =>
  step.gate?.isPermanentPonr ? step.gate.requiredCheckIds : [],
);

export const ALL_PROGRESS_IDS: readonly string[] = [
  ...STEP_CHECK_IDS,
  ...ALL_PICKUP_IDS,
  ...CHEST_LOCATION_IDS,
  ...JOB_CLASS_IDS,
  ...BESTIARY_IDS,
  ...ACHIEVEMENT_IDS,
  ...MAGIC_SPELL_IDS,
];

const labelEntries: [string, string][] = [];
for (const step of WALKTHROUGH_STEPS) {
  labelEntries.push([step.checkId, `Step ${step.order}: ${step.title}`]);
  for (const pickup of step.pickupChecks) {
    labelEntries.push([pickup.id, pickup.label]);
  }
}
for (const loc of CHEST_LOCATIONS) {
  const parts: string[] = [];
  if (loc.chestCount > 0) parts.push(`${loc.chestCount} chests`);
  if (loc.hiddenItemCount > 0) parts.push(`${loc.hiddenItemCount} hidden`);
  const missCount = loc.missableChestCount + loc.missableHiddenCount;
  const missTag = missCount > 0 ? ` · ${missCount} missable` : '';
  labelEntries.push([loc.id, `${loc.name} (${parts.join(', ')}${missTag})`]);
}
for (const job of JOB_CLASSES) {
  labelEntries.push([job.id, `${job.name} (${job.crystal})`]);
}
for (const [no, id, name] of BESTIARY_SUMMARY_ROWS) {
  labelEntries.push([id, `#${no} ${name}`]);
}
for (const ach of ACHIEVEMENTS) {
  labelEntries.push([ach.id, `${ach.name} (${ach.trophyGrade})`]);
}
for (const spell of MAGIC_SPELLS) {
  const schoolLabel =
    spell.school === 'white' ? 'White' : spell.school === 'black' ? 'Black' : 'Summon';
  labelEntries.push([spell.id, `${spell.name} (${schoolLabel} Lv.${spell.level})`]);
}

export const PROGRESS_LABELS: Readonly<Record<string, string>> = Object.fromEntries(labelEntries);

// Story / Casual · Zero Missables ALWAYS includes every permanent missable & permanent PONR check (deduped)
const STORY_IDS: readonly string[] = Array.from(
  new Set([
    ...STEP_CHECK_IDS,
    ...STORY_PICKUP_IDS,
    ...MISSABLE_CHEST_LOCATION_IDS,
    ...MISSABLE_BESTIARY_IDS,
    ...PERMANENT_PONR_CHECK_IDS,
  ]),
);

const PLATINUM_IDS: readonly string[] = [
  ...STEP_CHECK_IDS,
  ...ALL_PICKUP_IDS,
  ...CHEST_LOCATION_IDS,
  ...JOB_CLASS_IDS,
  ...BESTIARY_IDS,
  ...ACHIEVEMENT_IDS,
  ...SUMMON_SPELL_IDS,
];

// 1:1 Hub Parity: TRUE_100_IDS equals ALL_PROGRESS_IDS cleanly (zero orphan keys!)
const TRUE_100_IDS: readonly string[] = ALL_PROGRESS_IDS;

const PLAYSTYLE_SETS: Record<PlaystyleMode, ReadonlySet<string>> = {
  story: new Set(STORY_IDS),
  platinum: new Set(PLATINUM_IDS),
  '100%': new Set(TRUE_100_IDS),
};

export function getPlaystyleIds(mode: PlaystyleMode): readonly string[] {
  if (mode === 'story') return STORY_IDS;
  if (mode === 'platinum') return PLATINUM_IDS;
  return TRUE_100_IDS;
}

export function getPlaystyleSummary(
  mode: PlaystyleMode,
  checked: Record<string, boolean>,
): PlaystyleSummary {
  const ids = getPlaystyleIds(mode);
  let done = 0;
  for (const id of ids) {
    if (checked[id]) done += 1;
  }
  const total = ids.length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const meta = PLAYSTYLE_META[mode];
  return {
    mode,
    label: meta.label,
    description: meta.description,
    done,
    total,
    percent,
  };
}

/**
 * Evaluates a PreCutoffGate under the active PlaystyleMode.
 * - Permanent PONR gates hold ALL requiredCheckIds across ALL playstyles (including Story / Zero Missables).
 * - In '100%' mode every single requiredCheckId on any gate MUST be checked before isSafe is true.
 */
export function evaluateGate(
  gate: PreCutoffGate,
  mode: PlaystyleMode,
  checked: Record<string, boolean>,
): { remainingIds: string[]; completedIds: string[]; isSafe: boolean } {
  const relevantIds =
    mode === '100%' || gate.isPermanentPonr
      ? gate.requiredCheckIds
      : gate.requiredCheckIds.filter((id) => PLAYSTYLE_SETS[mode].has(id));

  const completedIds: string[] = [];
  const remainingIds: string[] = [];

  for (const id of relevantIds) {
    if (checked[id]) {
      completedIds.push(id);
    } else {
      remainingIds.push(id);
    }
  }

  return {
    remainingIds,
    completedIds,
    isSafe: remainingIds.length === 0,
  };
}
