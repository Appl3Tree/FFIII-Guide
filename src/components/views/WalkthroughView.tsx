import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Compass,
  Flame,
  Focus,
  Layers,
  Package,
  ShieldAlert,
  Sparkles,
  Sun,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENT_BY_ID } from '../../data/achievementsAndEditions';
import { BESTIARY_BY_NO } from '../../data/bestiary';
import { CHEST_LOCATION_BY_ID, JOB_BY_ID, SUMMON_EFFECT_TABLE } from '../../data/chestsAndJobs';
import { SPELL_BY_ID } from '../../data/magicAndShops';
import { PLAYSTYLE_META, evaluateGate, getPlaystyleSummary } from '../../data/progressIds';
import { WALKTHROUGH_STEPS } from '../../data/walkthrough';
import type { UseWakeLockResult } from '../../hooks/useWakeLock';
import { resolveSpoilerText } from '../../lib/spoiler';
import type {
  ActiveView,
  GuidePlatform,
  PlaystyleMode,
  RoutePickupCheck,
  WalkthroughStep,
} from '../../types/guide';
import { BossQuickCardPanel } from '../ui/BossQuickCardPanel';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { InlineShopPanel } from '../ui/InlineShopPanel';
import { PreCutoffGateCard } from '../ui/PreCutoffGateCard';
import { RecoveryBadge } from '../ui/RecoveryBadge';
import { SpoilerText } from '../ui/SpoilerText';

interface WalkthroughViewProps {
  checked: Record<string, boolean>;
  playstyle: PlaystyleMode;
  focusMode: boolean;
  spoilerSafe: boolean;
  platform: GuidePlatform;
  highlightId?: string | null;
  highlightNonce?: number;
  keepAwake: boolean;
  wakeLock: UseWakeLockResult;
  focusedStepId: string | null;
  onToggleKeepAwake: () => void;
  onChangeFocusedStepId: (stepId: string) => void;
  onToggleChecked: (id: string, value?: boolean) => void;
  onToggleFocusMode: () => void;
  onNavigate: (view: ActiveView, targetId?: string) => void;
}

const CRYSTAL_LABELS: Record<
  WalkthroughStep['crystalTag'],
  { safeLabel: string; spoilerLabel: string; className: string }
> = {
  wind: { safeLabel: 'Wind Crystal', spoilerLabel: 'Wind Crystal', className: 'crystal-wind' },
  fire: { safeLabel: 'Fire Crystal', spoilerLabel: 'Fire Crystal', className: 'crystal-fire' },
  water: { safeLabel: 'Water Crystal', spoilerLabel: 'Water Crystal', className: 'crystal-water' },
  earth: { safeLabel: 'Earth Crystal', spoilerLabel: 'Earth Crystal', className: 'crystal-earth' },
  darkness: {
    safeLabel: 'Final Realm',
    spoilerLabel: 'World of Darkness',
    className: 'crystal-darkness',
  },
};

const PICKUP_CATEGORY_LABELS: Record<RoutePickupCheck['category'], string> = {
  'chest-sweep': 'Chest Sweep',
  'hidden-item': 'Hidden Item',
  'key-item': 'Key Item',
  'missable-bestiary': 'Missable Bestiary',
  'rare-spawn': 'Rare Spawn',
  summon: 'Summon',
};

const MINI_STOP = 3;
const TOAD_STOP = 5;
const jobUnlockStops = new Map<string, number>();
for (const step of WALKTHROUGH_STEPS) {
  for (const jobId of step.linkedJobIds ?? []) {
    jobUnlockStops.set(JOB_BY_ID[jobId].name, step.order);
  }
}

function jobIsAvailable(jobName: string, stepOrder: number): boolean {
  const unlockStop = jobUnlockStops.get(jobName);
  return unlockStop !== undefined && stepOrder >= unlockStop;
}

function filterEarnedImmunities(immunities: string, stepOrder: number): string {
  if (stepOrder >= TOAD_STOP) return immunities;
  return immunities
    .split(', ')
    .filter((item) => item !== 'Toad' && (stepOrder >= MINI_STOP || item !== 'Mini'))
    .join(', ');
}

export function WalkthroughView({
  checked,
  playstyle,
  focusMode,
  spoilerSafe,
  platform,
  highlightId,
  highlightNonce = 0,
  keepAwake,
  wakeLock,
  focusedStepId,
  onToggleKeepAwake,
  onChangeFocusedStepId,
  onToggleChecked,
  onToggleFocusMode,
  onNavigate,
}: WalkthroughViewProps) {
  const [actFilter, setActFilter] = useState<'all' | 1 | 2 | 3 | 4>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'remaining' | 'done'>('all');
  const [cutoffOnly, setCutoffOnly] = useState(false);
  const [pulsedStepId, setPulsedStepId] = useState<string | null>(null);
  const [gateBlockMessage, setGateBlockMessage] = useState<string | null>(null);
  const [gateBlockedStepId, setGateBlockedStepId] = useState<string | null>(null);
  const jumpTimerRef = useRef<number | null>(null);
  const focusModeRef = useRef(focusMode);
  focusModeRef.current = focusMode;

  const orderedSteps = useMemo(
    () => [...WALKTHROUGH_STEPS].sort((a, b) => a.order - b.order),
    [],
  );

  const nextUncheckedIndex = useMemo(() => {
    const idx = orderedSteps.findIndex((s) => !checked[s.checkId]);
    return idx === -1 ? Math.max(orderedSteps.length - 1, 0) : idx;
  }, [orderedSteps, checked]);

  const effectiveFocusedStepId =
    focusedStepId ?? orderedSteps[nextUncheckedIndex]?.id ?? orderedSteps[0]?.id ?? '';

  useEffect(() => {
    if (focusMode && !focusedStepId && orderedSteps[nextUncheckedIndex]) {
      onChangeFocusedStepId(orderedSteps[nextUncheckedIndex].id);
    }
  }, [focusMode, focusedStepId, orderedSteps, nextUncheckedIndex, onChangeFocusedStepId]);

  useEffect(() => {
    return () => {
      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!highlightId) return;
    const matched = orderedSteps.find((s) => s.id === highlightId || s.checkId === highlightId);
    if (!matched) return;
    onChangeFocusedStepId(matched.id);
    setPulsedStepId(matched.id);
    if (!focusModeRef.current) {
      setActFilter('all');
      setStatusFilter('all');
      setCutoffOnly(false);
    }
    const timerId = window.setTimeout(() => {
      document.getElementById(`step-${matched.id}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 40);
    return () => window.clearTimeout(timerId);
  }, [highlightId, highlightNonce, orderedSteps, onChangeFocusedStepId]);

  const focusedIndex = useMemo(() => {
    const idx = orderedSteps.findIndex((s) => s.id === effectiveFocusedStepId);
    return idx === -1 ? nextUncheckedIndex : idx;
  }, [orderedSteps, effectiveFocusedStepId, nextUncheckedIndex]);

  const focusedStep = orderedSteps[focusedIndex];

  useEffect(() => {
    setGateBlockMessage(null);
    setGateBlockedStepId(null);
  }, [focusedStep?.id, focusMode]);

  useEffect(() => {
    if (!gateBlockMessage) return;
    if (!focusedStep?.gate) {
      setGateBlockMessage(null);
      return;
    }
    const gateEval = evaluateGate(focusedStep.gate, playstyle, checked);
    if (gateEval.isSafe) {
      setGateBlockMessage(null);
    } else {
      const count = gateEval.remainingIds.length;
      const nextMessage = `Check off the ${count} remaining ${count === 1 ? 'item' : 'items'} below before moving on.`;
      if (nextMessage !== gateBlockMessage) {
        setGateBlockMessage(nextMessage);
      }
    }
  }, [gateBlockMessage, focusedStep, playstyle, checked]);

  const playstyleSummary = useMemo(
    () => getPlaystyleSummary(playstyle, checked),
    [playstyle, checked],
  );

  const completedStepCount = useMemo(
    () => orderedSteps.filter((s) => Boolean(checked[s.checkId])).length,
    [orderedSteps, checked],
  );

  const nextOpenGate = useMemo(() => {
    for (const step of orderedSteps) {
      if (!step.gate) continue;
      const result = evaluateGate(step.gate, playstyle, checked);
      if (result.remainingIds.length > 0) {
        return { step, gate: step.gate, remaining: result.remainingIds.length };
      }
    }
    return null;
  }, [orderedSteps, playstyle, checked]);

  const visibleSteps = useMemo(() => {
    if (focusMode && focusedStep) {
      return [focusedStep];
    }
    return orderedSteps.filter((step) => {
      if (actFilter !== 'all' && step.act !== actFilter) return false;
      const done = Boolean(checked[step.checkId]);
      if (statusFilter === 'remaining' && done) return false;
      if (statusFilter === 'done' && !done) return false;
      if (
        cutoffOnly &&
        !step.isOneTimeDungeon &&
        !step.gate?.isPermanentPonr &&
        step.missableChestCount === 0 &&
        step.missableHiddenCount === 0
      ) {
        return false;
      }
      return true;
    });
  }, [focusMode, focusedStep, orderedSteps, actFilter, statusFilter, cutoffOnly, checked]);

  function jumpToStep(stepId: string) {
    onChangeFocusedStepId(stepId);
    setPulsedStepId(stepId);
    if (!focusMode) {
      setActFilter('all');
      setStatusFilter('all');
      setCutoffOnly(false);
      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
      }
      jumpTimerRef.current = window.setTimeout(() => {
        jumpTimerRef.current = null;
        document.getElementById(`step-${stepId}`)?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 30);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function checkStepGate(step: WalkthroughStep): boolean {
    if (!step.gate) return true;
    const gateEval = evaluateGate(step.gate, playstyle, checked);
    if (!gateEval.isSafe) {
      const count = gateEval.remainingIds.length;
      setGateBlockedStepId(step.id);
      setGateBlockMessage(
        `Check off the ${count} remaining ${count === 1 ? 'item' : 'items'} below before marking this stop complete.`,
      );
      document.getElementById(`gate-${step.gate.id}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return false;
    }
    return true;
  }

  function handleToggleStepComplete(step: WalkthroughStep, stepDone: boolean) {
    if (!stepDone && !checkStepGate(step)) {
      return;
    }
    setGateBlockMessage(null);
    setGateBlockedStepId(null);
    onToggleChecked(step.checkId);
  }

  function handleCompleteAndAdvance(step: WalkthroughStep) {
    if (!checkStepGate(step)) {
      return;
    }
    setGateBlockMessage(null);
    setGateBlockedStepId(null);
    if (!checked[step.checkId]) {
      onToggleChecked(step.checkId, true);
    }
    const next = orderedSteps[focusedIndex + 1];
    if (next) {
      onChangeFocusedStepId(next.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <div className="space-y-5">
      {/* Companion Control Bar */}
      <section className="ff3-window overflow-hidden">
        <div className="ff3-window-header flex flex-wrap items-center justify-between gap-3 px-3.5 py-4 sm:px-5">
          <div className="space-y-1">
            <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
              Step-by-Step 100% Walkthrough
            </h1>
            <p className="text-xs text-sky-100 sm:text-sm">
              22 stops · 367 chests (19 missable) · 61 hidden items (3 missable) · cutoff checklists, boss guides, and town shop tips.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!focusMode && !focusedStepId && orderedSteps[nextUncheckedIndex]) {
                  onChangeFocusedStepId(orderedSteps[nextUncheckedIndex].id);
                }
                onToggleFocusMode();
              }}
              aria-pressed={focusMode}
              className={`ff3-rail-btn ${focusMode ? 'ff3-rail-btn-active' : ''}`}
            >
              <Focus className="h-4 w-4" aria-hidden="true" />
              <span>{focusMode ? 'Focus Mode: ON' : 'Focus Mode'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleKeepAwake}
              disabled={!wakeLock.supported && !keepAwake}
              aria-pressed={keepAwake}
              className={`ff3-rail-btn ${wakeLock.status === 'active' ? 'ff3-rail-btn-active' : ''}`}
              title={
                !wakeLock.supported
                  ? 'This browser cannot keep the screen awake'
                  : 'Keep your device screen awake while playing'
              }
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span>
                {!wakeLock.supported
                  ? 'Keep Screen Awake Unavailable'
                  : wakeLock.status === 'active'
                    ? 'Screen Awake: ON'
                    : keepAwake && wakeLock.status === 'error'
                      ? 'Awake Unavailable'
                      : 'Keep Screen Awake'}
              </span>
            </button>
          </div>
        </div>

        {/* Progress & Next Cutoff Strip */}
        <div className="space-y-3 p-4 sm:p-5">
          {keepAwake && wakeLock.status === 'error' && wakeLock.error && (
            <p
              role="status"
              className="rounded-md border border-amber-700/50 bg-amber-500/15 px-3 py-2 text-xs font-medium text-ink dark:border-amber-300/50 dark:text-amber-100"
            >
              Could not keep the screen awake. Check your browser or battery saver settings.
            </p>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            <div className="ff3-panel min-w-0 space-y-1.5 p-3">
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                <span className="font-semibold text-ink-secondary">
                  {PLAYSTYLE_META[playstyle].shortLabel} Progress
                </span>
                <span className="font-mono font-bold text-ink">
                  {playstyleSummary.done} / {playstyleSummary.total} ({playstyleSummary.percent}%)
                </span>
              </div>
              <progress
                className="ff3-progress ff3-progress-crystal"
                value={playstyleSummary.done}
                max={Math.max(playstyleSummary.total, 1)}
                aria-label="Active playstyle completion progress"
              />
              <p className="font-mono text-[11px] text-ink-muted">
                Walkthrough Stops: {completedStepCount} / {orderedSteps.length} cleared
              </p>
            </div>

            {nextOpenGate ? (
              <div
                className={`flex min-w-0 flex-col items-start justify-between gap-2 rounded-md p-3 sm:flex-row sm:items-center ${
                  nextOpenGate.gate.isPermanentPonr ? 'ff3-gate-cutoff' : 'ff3-gate-pending'
                }`}
              >
                <div className="w-full min-w-0 space-y-0.5 sm:flex-1">
                  <p className="flex items-start gap-1.5 text-xs font-bold text-ink">
                    {nextOpenGate.gate.isPermanentPonr ? (
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300"
                        aria-hidden="true"
                      />
                    ) : (
                      <ShieldAlert
                        className="mt-0.5 h-4 w-4 shrink-0 text-amber-800 dark:text-amber-300"
                        aria-hidden="true"
                      />
                    )}
                    <span className="min-w-0 break-words">
                      {nextOpenGate.gate.isPermanentPonr
                        ? 'Next Point of No Return'
                        : 'Before You Go'}{' '}
                      · {nextOpenGate.remaining} Remaining
                    </span>
                  </p>
                  <p className="break-words text-xs text-ink-secondary sm:truncate">
                    Step #{String(nextOpenGate.step.order).padStart(2, '0')}:{' '}
                    {nextOpenGate.gate.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToStep(nextOpenGate.step.id)}
                  className="ff3-btn ff3-btn-primary shrink-0 px-3 py-1.5 text-xs"
                >
                  View Checklist
                </button>
              </div>
            ) : (
              <div className="ff3-gate-safe flex min-w-0 items-center gap-2 rounded-md p-3 text-xs">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300"
                  aria-hidden="true"
                />
                <span className="min-w-0 font-semibold text-ink">
                  All Cutoff &amp; Preparation Checklists Complete
                </span>
              </div>
            )}
          </div>

          {/* Focus Mode Step Jumper OR Full-List Filters */}
          {focusMode ? (
            <div className="flex flex-wrap items-center gap-2 border-t ff3-divider pt-3">
              <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:flex-1">
                <button
                  type="button"
                  disabled={focusedIndex <= 0}
                  onClick={() => {
                    const prev = orderedSteps[focusedIndex - 1];
                    if (prev) onChangeFocusedStepId(prev.id);
                  }}
                  className="ff3-btn shrink-0 px-2.5 py-1.5 text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <label htmlFor="ff3-focus-step-select" className="sr-only">
                  Select active walkthrough stop
                </label>
                <select
                  id="ff3-focus-step-select"
                  value={effectiveFocusedStepId}
                  onChange={(e) => onChangeFocusedStepId(e.target.value)}
                  className="ff3-select w-full min-w-0 max-w-full text-xs sm:w-auto sm:flex-1"
                >
                  {orderedSteps.map((s) => (
                    <option key={s.id} value={s.id}>
                      {`#${String(s.order).padStart(2, '0')} · ${resolveSpoilerText(s.title, s.spoilerTitle, spoilerSafe, false)}${checked[s.checkId] ? ' [Done]' : ''}`}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={focusedIndex >= orderedSteps.length - 1}
                  onClick={() => {
                    const next = orderedSteps[focusedIndex + 1];
                    if (next) onChangeFocusedStepId(next.id);
                  }}
                  className="ff3-btn shrink-0 px-2.5 py-1.5 text-xs"
                >
                  <span>Preview Next</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  const firstOpen = orderedSteps[nextUncheckedIndex];
                  if (firstOpen) onChangeFocusedStepId(firstOpen.id);
                }}
                className="ff3-btn shrink-0 px-2.5 py-1.5 text-xs"
              >
                <Compass className="h-3.5 w-3.5 text-crystal" aria-hidden="true" />
                <span>Jump to Next Unchecked</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t ff3-divider pt-3">
              <div
                className="flex flex-wrap items-center gap-1"
                role="group"
                aria-label="Filter walkthrough by Act"
              >
                {(['all', 1, 2, 3, 4] as const).map((act) => (
                  <button
                    key={String(act)}
                    type="button"
                    aria-pressed={actFilter === act}
                    onClick={() => setActFilter(act)}
                    className={`ff3-btn px-2.5 py-1 text-xs ${actFilter === act ? 'ff3-btn-cerulean' : ''}`}
                  >
                    {act === 'all' ? 'All Acts' : `Act ${act}`}
                  </button>
                ))}
              </div>

              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Filter walkthrough by status"
              >
                {(
                  [
                    ['all', 'All'],
                    ['remaining', 'Remaining'],
                    ['done', 'Cleared'],
                  ] as const
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={statusFilter === st}
                    onClick={() => setStatusFilter(st)}
                    className={`ff3-btn px-2.5 py-1 text-xs ${statusFilter === st ? 'ff3-btn-primary' : ''}`}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={cutoffOnly}
                  onClick={() => setCutoffOnly((prev) => !prev)}
                  className={`ff3-btn px-2.5 py-1 text-xs ${cutoffOnly ? 'ff3-btn-danger' : ''}`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cutoffs / Missables</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Step Cards */}
      {visibleSteps.length === 0 ? (
        <div className="ff3-window p-8 text-center">
          <Compass className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
          <p className="mt-2 font-display text-base font-bold text-ink">
            No walkthrough stops match the active filters.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleSteps.map((step) => {
            const stepDone = Boolean(checked[step.checkId]);
            const crystal = CRYSTAL_LABELS[step.crystalTag];

            const linkedChestLocs = (step.linkedChestLocationIds ?? [])
              .map((id) => CHEST_LOCATION_BY_ID[id])
              .filter((c): c is NonNullable<typeof c> => Boolean(c));

            const linkedMonsters = (step.linkedBestiaryNos ?? [])
              .map((no) => BESTIARY_BY_NO[no.replace(/^#/, '').padStart(3, '0')])
              .filter((m): m is NonNullable<typeof m> => Boolean(m));

            const linkedSpells = (step.linkedSpellIds ?? [])
              .map((id) => SPELL_BY_ID[id])
              .filter((s): s is NonNullable<typeof s> => Boolean(s));

            const linkedJobs = step.linkedJobIds?.map((id) => JOB_BY_ID[id]) ?? [];
            const canSteal = jobIsAvailable('Thief', step.order);
            const knowsSummonJobs = jobIsAvailable('Summoner', step.order) && jobIsAvailable('Sage', step.order);

            const linkedAchievements = (step.linkedAchievementIds ?? [])
              .map((id) => ACHIEVEMENT_BY_ID[id])
              .filter((a): a is NonNullable<typeof a> => Boolean(a));

            return (
              <article
                key={step.id}
                id={`step-${step.id}`}
                className={`ff3-window overflow-hidden scroll-mt-24 ${
                  pulsedStepId === step.id ? 'ff3-target-highlight' : ''
                }`}
              >
                {/* Step Header */}
                <div className="ff3-window-header px-3.5 py-3.5 sm:px-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-black/35 px-2 py-0.5 font-mono text-xs font-bold text-sky-200">
                          STOP #{String(step.order).padStart(2, '0')}
                        </span>
                        <span className="rounded bg-white/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-100">
                          {step.actTitle}
                        </span>
                        <span className={`ff3-pill ${crystal.className}`}>
                          {spoilerSafe ? crystal.safeLabel : crystal.spoilerLabel}
                        </span>
                        {step.isOneTimeDungeon && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-white">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            <span>One-Time Dungeon</span>
                          </span>
                        )}
                      </div>
                      <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                        <SpoilerText
                          safeText={step.title}
                          spoilerText={step.spoilerTitle}
                          spoilerSafe={spoilerSafe}
                        />
                      </h2>
                      <p className="font-mono text-xs text-sky-100/90">
                        {step.location} · Recommended: {step.recommendedLevel}
                      </p>
                    </div>

                    <div className="flex flex-col items-start gap-1.5 sm:items-end sm:text-right">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs tabular-nums text-sky-100/85">
                        <span>
                          {step.cumulativeChests}/367 chests
                          {step.chestDelta > 0 && ` (+${step.chestDelta})`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {step.cumulativeHiddenItems}/61 hidden
                          {step.hiddenItemDelta > 0 && ` (+${step.hiddenItemDelta})`}
                        </span>
                        {(step.missableChestCount > 0 || step.missableHiddenCount > 0) && (
                          <span className="inline-flex items-center rounded-full bg-rose-500/25 px-2 py-0.5 text-[11px] font-semibold text-rose-100">
                            {[
                              step.missableChestCount > 0
                                ? `${step.missableChestCount} missable ${step.missableChestCount === 1 ? 'chest' : 'chests'}`
                                : null,
                              step.missableHiddenCount > 0
                                ? `${step.missableHiddenCount} missable hidden`
                                : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleStepComplete(step, stepDone)}
                        aria-pressed={stepDone}
                        className={`ff3-rail-btn text-xs ${stepDone ? 'ff3-rail-btn-active' : ''}`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{stepDone ? 'Stop Cleared' : 'Mark Stop Complete'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Step Body */}
                <div className="space-y-4 p-4 sm:p-5">
                  {/* Crimson One-Time Dungeon Banner */}
                  {step.isOneTimeDungeon && (
                    <div
                      role="note"
                      className="ff3-cutoff-banner flex items-start gap-2.5 rounded-lg p-3 text-xs"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-bold uppercase tracking-wide">
                          ONE-TIME DUNGEON — PERMANENT POINT OF NO RETURN
                        </p>
                        <p className="mt-0.5 leading-relaxed">
                          You cannot come back after completing this area. Finish the checklist below before you move on.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Summary */}
                  <p className="text-sm leading-relaxed text-ink-secondary">{step.summary}</p>

                  {/* Numbered Route Directions */}
                  <div className="ff3-panel p-3.5">
                    <h3 className="font-display text-xs font-bold uppercase tracking-wider text-crystal">
                      Route Directions
                    </h3>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink">
                      {step.directions.map((line, i) => (
                        <li key={`${step.id}-dir-${i}`}>{line}</li>
                      ))}
                    </ol>
                  </div>

                  {/* Cutoff Checklist */}
                  {step.gate && (
                    <div id={`gate-${step.gate.id}`} className="scroll-mt-24 space-y-2">
                      {gateBlockMessage &&
                        gateBlockedStepId === step.id &&
                        !evaluateGate(step.gate, playstyle, checked).isSafe && (
                        <p
                          role="alert"
                          className="flex items-start gap-2 rounded-md border border-rose-700/60 bg-rose-600/15 px-3 py-2 text-xs font-semibold text-rose-950 dark:border-rose-300/60 dark:bg-rose-500/20 dark:text-rose-100"
                        >
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{gateBlockMessage}</span>
                        </p>
                      )}
                      <PreCutoffGateCard
                        gate={step.gate}
                        playstyle={playstyle}
                        checked={checked}
                        onToggleChecked={(id) => onToggleChecked(id)}
                      />
                    </div>
                  )}

                  {/* Key Pickups & Route Checks */}
                  {step.pickupChecks.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="font-display text-xs font-bold uppercase tracking-wider text-ink-muted">
                        Key Pickups, Hidden Items &amp; Milestones ({step.pickupChecks.length})
                      </h3>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {step.pickupChecks.map((pickup) => (
                          <CheckBoxRow
                            key={pickup.id}
                            id={`pickup-${pickup.id}`}
                            checked={Boolean(checked[pickup.id])}
                            onToggle={() => onToggleChecked(pickup.id)}
                            label={pickup.label}
                            monoTag={PICKUP_CATEGORY_LABELS[pickup.category]}
                            badge={<RecoveryBadge status={pickup.recovery} compact />}
                            subtitle={
                              <>
                                <span>{pickup.location}</span>
                                {pickup.note ? <span> — {pickup.note}</span> : null}
                              </>
                            }
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Boss Guides */}
                  {step.bossCards && step.bossCards.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="font-display text-xs font-bold uppercase tracking-wider text-crystal">
                        Boss Guides
                      </h3>
                      <div className="grid gap-3 lg:grid-cols-2">
                        {step.bossCards.map((boss) => (
                          <BossQuickCardPanel
                            key={boss.id}
                            boss={boss}
                            spoilerSafe={spoilerSafe}
                            onJumpToBestiary={(no) => onNavigate('bestiary', no)}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Inline Town & Magic Shop Panel */}
                  {step.inlineShops && step.inlineShops.length > 0 && (
                    <InlineShopPanel
                      shops={step.inlineShops}
                      onJumpToTown={(shopId) => onNavigate('magic', shopId)}
                    />
                  )}

                  {/* Inline Collapsible Reference Panels */}
                  <div className="grid gap-2.5 md:grid-cols-2">
                    {linkedChestLocs.length > 0 && (
                      <details className="ff3-details">
                        <summary>
                          <span className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-crystal" aria-hidden="true" />
                            <span>
                              Chest &amp; Hidden Item Checklists (
                              {linkedChestLocs.filter((c) => Boolean(checked[c.id])).length}/
                              {linkedChestLocs.length} ·{' '}
                              {linkedChestLocs.reduce((acc, c) => acc + c.chestCount, 0)} chests /{' '}
                              {linkedChestLocs.reduce((acc, c) => acc + c.hiddenItemCount, 0)} hidden)
                            </span>
                          </span>
                          <ChevronDown
                            className="ff3-details-chevron h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                        </summary>
                        <div className="space-y-2 p-3">
                          {linkedChestLocs.map((loc) => {
                            const tagParts: string[] = [];
                            if (loc.chestCount > 0) tagParts.push(`${loc.chestCount} chests`);
                            if (loc.hiddenItemCount > 0) tagParts.push(`${loc.hiddenItemCount} hidden`);
                            if (loc.missableChestCount > 0) {
                              tagParts.push(`${loc.missableChestCount} missable chests`);
                            }
                            if (loc.missableHiddenCount > 0) {
                              tagParts.push(`${loc.missableHiddenCount} missable hidden`);
                            }
                            return (
                              <CheckBoxRow
                                key={loc.id}
                                id={`inline-chest-${step.id}-${loc.id}`}
                                checked={Boolean(checked[loc.id])}
                                onToggle={() => onToggleChecked(loc.id)}
                                compact
                                monoTag={tagParts.join(' · ')}
                                label={resolveSpoilerText(loc.name, loc.spoilerName, spoilerSafe, false)}
                                badge={<RecoveryBadge status={loc.recovery} compact />}
                                subtitle={
                                  <>
                                    <span className="block text-ink-secondary">
                                      <strong>Notable:</strong> {loc.notableLoot.join(', ')}
                                    </span>
                                    <span className="block">{loc.notes}</span>
                                  </>
                                }
                              />
                            );
                          })}
                        </div>
                      </details>
                    )}

                    {linkedMonsters.length > 0 && (
                      <details className="ff3-details">
                        <summary>
                          <span className="flex items-center gap-2">
                            <BookOpen className="h-4 w-4 text-crystal" aria-hidden="true" />
                            <span>
                              Enemies in This Area (
                              {linkedMonsters.filter((m) => Boolean(checked[m.id])).length}/
                              {linkedMonsters.length})
                            </span>
                          </span>
                          <ChevronDown
                            className="ff3-details-chevron h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                        </summary>
                        <div className="space-y-2 p-3">
                          {linkedMonsters.map((m) => {
                            const immunities = filterEarnedImmunities(m.statusImmunities, step.order);
                            const drops = canSteal ? m.drops : m.drops.filter((d) => d.kind === 'drop');
                            return (
                              <CheckBoxRow
                                key={m.id}
                                id={`inline-bestiary-${step.id}-${m.id}`}
                                checked={Boolean(checked[m.id])}
                                onToggle={() => onToggleChecked(m.id)}
                                compact
                                monoTag={`#${m.no}`}
                                label={
                                  <SpoilerText
                                    safeText={m.name}
                                    spoilerText={m.spoilerName}
                                    spoilerSafe={spoilerSafe}
                                  />
                                }
                                badge={
                                  <span className="inline-flex flex-wrap items-center gap-1.5">
                                    {m.isMissable && (
                                      <span className="ff3-pill recovery-missable">Missable</span>
                                    )}
                                    {m.isBoss && <span className="ff3-pill crystal-fire">Boss</span>}
                                    {m.isRare && (
                                      <span className="ff3-pill recovery-saronia">
                                        <Flame className="h-3 w-3" aria-hidden="true" />
                                        <span>Rare{m.rareRate ? ` ${m.rareRate}` : ''}</span>
                                      </span>
                                    )}
                                  </span>
                                }
                                subtitle={
                                  <span className="mt-1 block space-y-1">
                                    <span className="flex flex-wrap gap-x-2.5 gap-y-0.5 font-mono text-[11px] font-semibold text-ink">
                                      <span>HP {m.hp}</span>
                                      <span>ATK {m.attack}</span>
                                      <span>DEF {m.defense}</span>
                                      <span>Gil {m.gil.toLocaleString('en-US')}</span>
                                      <span>EXP {m.exp.toLocaleString('en-US')}</span>
                                    </span>
                                    <span className="block space-y-0.5 text-ink-secondary">
                                      <span className="block">
                                        <strong className="text-orange-800 dark:text-orange-300">
                                          Weaknesses:
                                        </strong>{' '}
                                        {m.weaknesses}
                                      </span>
                                      <span className="block">
                                        <strong className="text-sky-800 dark:text-sky-300">
                                          Elemental Resistances:
                                        </strong>{' '}
                                        {m.elementalResistances}
                                      </span>
                                      {immunities && (
                                        <span className="block">
                                          <strong className="text-purple-800 dark:text-purple-300">
                                            Status Immunities:
                                          </strong>{' '}
                                          {immunities}
                                        </span>
                                      )}
                                    </span>
                                    <span className="flex flex-wrap items-center gap-1 text-ink-secondary">
                                      <strong className="text-ink">{canSteal ? 'Drops & Steals:' : 'Drops:'}</strong>
                                      {drops.length > 0 ? (
                                        drops.map((d) => (
                                          <span
                                            key={`${step.id}-${m.id}-${d.kind}-${d.item}`}
                                            className="rounded border border-sky-700/40 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink dark:border-sky-300/40 dark:bg-sky-400/15 dark:text-sky-100"
                                          >
                                            {d.kind === 'steal' ? `Steal: ${d.item}` : d.item}
                                          </span>
                                        ))
                                      ) : (
                                        <span className="text-ink-muted">None</span>
                                      )}
                                    </span>
                                    <span className="block text-ink-muted">{m.notes}</span>
                                  </span>
                                }
                              />
                            );
                          })}
                        </div>
                      </details>
                    )}

                    {linkedSpells.length > 0 && (
                      <details className="ff3-details">
                        <summary>
                          <span className="flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-crystal" aria-hidden="true" />
                            <span>
                              Spells Here (
                              {linkedSpells.filter((s) => Boolean(checked[s.id])).length}/
                              {linkedSpells.length})
                            </span>
                          </span>
                          <ChevronDown
                            className="ff3-details-chevron h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                        </summary>
                        <div className="space-y-2 p-3">
                          {linkedSpells.map((spell) => {
                            const casters = spell.jobs.split(', ')
                              .filter((job) => jobIsAvailable(job, step.order))
                              .join(', ');
                            const summon = spell.school === 'summon' && !knowsSummonJobs
                              ? SUMMON_EFFECT_TABLE.find((row) => row.spellId === spell.id)
                              : undefined;
                            return (
                              <CheckBoxRow
                                key={spell.id}
                                id={`inline-spell-${step.id}-${spell.id}`}
                                checked={Boolean(checked[spell.id])}
                                onToggle={() => onToggleChecked(spell.id)}
                                compact
                                monoTag={`Lv.${spell.level} ${spell.school === 'white' ? 'White' : spell.school === 'black' ? 'Black' : 'Summon'}`}
                                label={spell.name}
                                badge={
                                  <span className="font-mono text-[11px] font-bold text-amber-accent">
                                    {spell.cost}
                                  </span>
                                }
                                subtitle={
                                  <>
                                    <span className="block text-ink-secondary">
                                      {summon ? `Summons ${summon.eidolon}.` : spell.effect}
                                    </span>
                                    {casters && <span className="block">Usable by: {casters}</span>}
                                  </>
                                }
                              />
                            );
                          })}
                        </div>
                      </details>
                    )}

                    {linkedJobs.length > 0 && (
                      <details className="ff3-details">
                        <summary>
                          <span className="flex items-center gap-2">
                            <Layers className="h-4 w-4 text-crystal" aria-hidden="true" />
                            <span>
                              Job Checklist (
                              {linkedJobs.filter((j) => Boolean(checked[j.id])).length}/
                              {linkedJobs.length})
                            </span>
                          </span>
                          <ChevronDown
                            className="ff3-details-chevron h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                        </summary>
                        <div className="space-y-2 p-3">
                          {linkedJobs.map((job) => (
                            <CheckBoxRow
                              key={job.id}
                              id={`inline-job-${step.id}-${job.id}`}
                              checked={Boolean(checked[job.id])}
                              onToggle={() => onToggleChecked(job.id)}
                              compact
                              label={job.name}
                              subtitle={
                                <span className="block text-ink-secondary">
                                  {job.walkthroughIntro}
                                </span>
                              }
                            />
                          ))}
                        </div>
                      </details>
                    )}

                    {linkedAchievements.length > 0 && (
                      <details className="ff3-details">
                        <summary>
                          <span className="flex items-center gap-2">
                            <Trophy className="h-4 w-4 text-crystal" aria-hidden="true" />
                            <span>
                              Step Achievements (
                              {linkedAchievements.filter((a) => Boolean(checked[a.id])).length}/
                              {linkedAchievements.length})
                            </span>
                          </span>
                          <ChevronDown
                            className="ff3-details-chevron h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                        </summary>
                        <div className="space-y-2 p-3">
                          {linkedAchievements.map((ach) => (
                            <CheckBoxRow
                              key={ach.id}
                              id={`inline-ach-${step.id}-${ach.id}`}
                              checked={Boolean(checked[ach.id])}
                              onToggle={() => onToggleChecked(ach.id)}
                              compact
                              monoTag={ach.trophyGrade}
                              label={ach.name}
                              badge={
                                ach.missable ? (
                                  <span className="ff3-pill recovery-missable">Missable</span>
                                ) : undefined
                              }
                              subtitle={<span className="text-ink-secondary">{ach.condition}</span>}
                            />
                          ))}
                        </div>
                      </details>
                    )}
                  </div>

                  {step.editionNote && (
                    <details className="ff3-details" open={platform === '3d-remake'}>
                      <summary>
                        <span>Optional: 3D Remake Differences</span>
                        <ChevronDown className="ff3-details-chevron h-4 w-4 shrink-0" aria-hidden="true" />
                      </summary>
                      <p className="p-3 text-xs leading-relaxed text-ink-secondary">{step.editionNote}</p>
                    </details>
                  )}

                  {/* Focus Mode Bottom Thumb-Friendly Nav */}
                  {focusMode && (
                    <div className="space-y-2 border-t ff3-divider pt-4">
                      {gateBlockMessage &&
                        gateBlockedStepId === step.id &&
                        (!step.gate || !evaluateGate(step.gate, playstyle, checked).isSafe) && (
                        <p className="text-xs font-semibold text-rose-800 dark:text-rose-200">
                          {gateBlockMessage}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={focusedIndex <= 0}
                            onClick={() => {
                              const prev = orderedSteps[focusedIndex - 1];
                              if (prev) {
                                onChangeFocusedStepId(prev.id);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }
                            }}
                            className="ff3-btn px-3.5 py-2 text-xs sm:px-4 sm:py-2.5 sm:text-sm"
                          >
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                            <span>Previous Step</span>
                          </button>

                          {focusedIndex < orderedSteps.length - 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = orderedSteps[focusedIndex + 1];
                                if (next) {
                                  onChangeFocusedStepId(next.id);
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }
                              }}
                              className="ff3-btn px-3.5 py-2 text-xs sm:px-4 sm:py-2.5 sm:text-sm"
                            >
                              <span>Preview Next</span>
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCompleteAndAdvance(step)}
                          className="ff3-btn ff3-btn-emerald px-4 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm"
                        >
                          <span>
                            {focusedIndex < orderedSteps.length - 1
                              ? 'Complete Step & Advance'
                              : 'Complete Finale'}
                          </span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
