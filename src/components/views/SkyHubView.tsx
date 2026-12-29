import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Layers,
  Package,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../../data/achievementsAndEditions';
import { BESTIARY_COUNT, BESTIARY_SUMMARY_ROWS } from '../../data/bestiaryMeta';
import { CHEST_LOCATIONS, JOB_CLASSES } from '../../data/chestsAndJobs';
import { MAGIC_SPELLS } from '../../data/magicAndShops';
import { PLAYSTYLE_META, evaluateGate, getPlaystyleSummary } from '../../data/progressIds';
import { WALKTHROUGH_STEPS } from '../../data/walkthrough';
import type { ActiveView, GuidePlatform, PlaystyleMode } from '../../types/guide';
import { PlaystyleSelect } from '../ui/PlaystyleSelect';
import { SkyCrystalCrest } from '../ui/SkyCrystalCrest';
import { SkyRouteSchematic } from '../ui/SkyRouteSchematic';
import { SpoilerText } from '../ui/SpoilerText';

interface SkyHubViewProps {
  checked: Record<string, boolean>;
  playstyle: PlaystyleMode;
  spoilerSafe: boolean;
  platform: GuidePlatform;
  onChangePlaystyle: (mode: PlaystyleMode) => void;
  onChangePlatform: (platform: GuidePlatform) => void;
  onNavigate: (view: ActiveView, targetId?: string) => void;
}

const DRAGON_NOS: Readonly<Record<string, true>> = {
  '185': true,
  '186': true,
  '187': true,
};

export function SkyHubView({
  checked,
  playstyle,
  spoilerSafe,
  platform,
  onChangePlaystyle,
  onChangePlatform,
  onNavigate,
}: SkyHubViewProps) {
  const orderedSteps = useMemo(
    () => [...WALKTHROUGH_STEPS].sort((a, b) => a.order - b.order),
    [],
  );

  const activeSummary = useMemo(
    () => getPlaystyleSummary(playstyle, checked),
    [playstyle, checked],
  );

  const currentStep = useMemo(
    () => orderedSteps.find((s) => !checked[s.checkId]) ?? orderedSteps[orderedSteps.length - 1],
    [orderedSteps, checked],
  );

  const nextGate = useMemo(() => {
    for (const step of orderedSteps) {
      if (!step.gate) continue;
      const res = evaluateGate(step.gate, playstyle, checked);
      if (res.remainingIds.length > 0) {
        return {
          step,
          title: step.gate.title,
          remaining: res.remainingIds.length,
          isPermanentPonr: step.gate.isPermanentPonr,
        };
      }
    }
    return null;
  }, [orderedSteps, playstyle, checked]);

  const metrics = useMemo(() => {
    const stepsDone = orderedSteps.filter((s) => Boolean(checked[s.checkId])).length;
    const totalChests = CHEST_LOCATIONS.reduce((sum, loc) => sum + loc.chestCount, 0);
    const chestsDone = CHEST_LOCATIONS.reduce(
      (sum, loc) => sum + (checked[loc.id] ? loc.chestCount : 0),
      0,
    );
    const missableChestsTotal = CHEST_LOCATIONS.reduce(
      (sum, loc) => sum + loc.missableChestCount,
      0,
    );
    const missableChestsDone = CHEST_LOCATIONS.reduce(
      (sum, loc) => sum + (checked[loc.id] ? loc.missableChestCount : 0),
      0,
    );

    const totalHidden = CHEST_LOCATIONS.reduce((sum, loc) => sum + loc.hiddenItemCount, 0);
    const hiddenDone = CHEST_LOCATIONS.reduce(
      (sum, loc) => sum + (checked[loc.id] ? loc.hiddenItemCount : 0),
      0,
    );
    const missableHiddenTotal = CHEST_LOCATIONS.reduce(
      (sum, loc) => sum + loc.missableHiddenCount,
      0,
    );
    const missableHiddenDone = CHEST_LOCATIONS.reduce(
      (sum, loc) => sum + (checked[loc.id] ? loc.missableHiddenCount : 0),
      0,
    );

    const bestiaryDone = BESTIARY_SUMMARY_ROWS.filter(([, id]) => Boolean(checked[id])).length;
    const missableBestiary = BESTIARY_SUMMARY_ROWS.filter(([, , , isMissable]) => isMissable);
    const missableBestiaryDone = missableBestiary.filter(([, id]) => Boolean(checked[id])).length;
    const rareDragons = BESTIARY_SUMMARY_ROWS.filter(([no]) => Boolean(DRAGON_NOS[no]));
    const rareDragonsDone = rareDragons.filter(([, id]) => Boolean(checked[id])).length;

    const spellsDone = MAGIC_SPELLS.filter((s) => Boolean(checked[s.id])).length;
    const jobsDone = JOB_CLASSES.filter((j) => Boolean(checked[j.id])).length;
    const achievementsDone = ACHIEVEMENTS.filter((a) => Boolean(checked[a.id])).length;

    return {
      stepsDone,
      totalChests,
      chestsDone,
      missableChestsTotal,
      missableChestsDone,
      totalHidden,
      hiddenDone,
      missableHiddenTotal,
      missableHiddenDone,
      bestiaryDone,
      missableBestiaryTotal: missableBestiary.length,
      missableBestiaryDone,
      rareDragonsDone,
      rareDragonsTotal: rareDragons.length,
      spellsDone,
      jobsDone,
      achievementsDone,
    };
  }, [orderedSteps, checked]);

  const missableCards = [
    {
      key: 'chests',
      title: 'Missable Chests',
      done: metrics.missableChestsDone,
      total: metrics.missableChestsTotal,
      detail: 'Castle Hein (11) · Wrecked Ship (2) · Doga\'s Grotto (6) — hard one-visit locks.',
      view: 'chests' as const,
      progressClass: 'ff3-progress-crimson',
    },
    {
      key: 'hidden',
      title: 'Missable Hidden Items',
      done: metrics.missableHiddenDone,
      total: metrics.missableHiddenTotal,
      detail: 'Castle Hein Mini scroll (cell soldier) · SW Saronia Dragon Mail & Wind Spear (Alus guest).',
      view: 'chests' as const,
      progressClass: 'ff3-progress-amber',
    },
    {
      key: 'bestiary',
      title: 'Missable Bestiary',
      done: metrics.missableBestiaryDone,
      total: metrics.missableBestiaryTotal,
      detail: 'Floating Continent Sea (5) · Surface Sea (5) · Castle Hein (5) · Doga\'s Grotto (4) · #198 Nepto Dragon (1).',
      view: 'bestiary' as const,
      progressClass: 'ff3-progress-crimson',
    },
  ] as const;

  const sectionCards = [
    {
      view: 'walkthrough' as const,
      title: 'Chronological Walkthrough',
      icon: Compass,
      count: `${metrics.stepsDone} / ${orderedSteps.length} stops`,
      value: metrics.stepsDone,
      max: orderedSteps.length,
      note: '22 verified stops with live PONR gates, boss quick-cards, and zero-redirect inline dossiers.',
    },
    {
      view: 'chests' as const,
      title: '367 Chests, 61 Hidden & Items',
      icon: Package,
      count: `${metrics.chestsDone}/${metrics.totalChests} ch · ${metrics.hiddenDone}/${metrics.totalHidden} hid`,
      value: metrics.chestsDone + metrics.hiddenDone,
      max: metrics.totalChests + metrics.totalHidden,
      note: 'All 367 chests (19 missable), 61 hidden items (3 missable), and 196 verified PR encyclopedia items.',
    },
    {
      view: 'magic' as const,
      title: 'Magic & Town Shops',
      icon: Sparkles,
      count: `${metrics.spellsDone} / ${MAGIC_SPELLS.length} spells`,
      value: metrics.spellsDone,
      max: MAGIC_SPELLS.length,
      note: 'All 56 PR spells (24 White, 24 Black, 8 Summons) plus complete Town & Eureka secret shop stock.',
    },
    {
      view: 'jobs' as const,
      title: '22 Jobs & Party Presets',
      icon: Layers,
      count: `${metrics.jobsDone} / ${JOB_CLASSES.length} jobs`,
      value: metrics.jobsDone,
      max: JOB_CLASSES.length,
      note: 'Interactive Four-Crystal 22-Job Unlock Matrix, job dossiers, and curated boss party setups.',
    },
    {
      view: 'bestiary' as const,
      title: 'Bestiary Tracker',
      icon: BookOpen,
      count: `${metrics.bestiaryDone} / ${BESTIARY_COUNT} entries`,
      value: metrics.bestiaryDone,
      max: BESTIARY_COUNT,
      note: 'All 225 PR monsters (#001–#225), 20 missables, and Crystal Tower #185–#187 Dragon Onion drops.',
    },
    {
      view: 'achievements' as const,
      title: 'Trophies & 3D Deltas',
      icon: Trophy,
      count: `${metrics.achievementsDone} / ${ACHIEVEMENTS.length} trophies`,
      value: metrics.achievementsDone,
      max: ACHIEVEMENTS.length,
      note: 'All 31 PS4/Steam (30 Xbox) achievements plus Pixel Remaster vs. 3D Remake edition differences.',
    },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Hero Sky-Crystal Prism Ledger */}
      <section className="ff3-window overflow-hidden">
        <div className="ff3-window-header px-3.5 py-5 sm:px-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <SkyCrystalCrest className="h-12 w-12 shrink-0" decorative={false} />
              <div className="space-y-1">
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-200">
                  Floating Continent · Zero-Missable Ledger
                </p>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  Final Fantasy III · Sky Crystal 100% Guide
                </h1>
                <p className="max-w-2xl text-xs leading-relaxed text-sky-100 sm:text-sm">
                  Pixel Remaster baseline tracking all 367 treasure chests (19 missable), 61 hidden items (3 missable), 225 bestiary entries (20 missable), 56 spells, 22 jobs in 2D crystal order, and 31 achievements—with DS / PSP / Steam 3D Remake edition notes.
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start gap-2 sm:items-end">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Guide edition notes"
              >
                <button
                  type="button"
                  aria-pressed={platform === 'pixel-remaster'}
                  onClick={() => onChangePlatform('pixel-remaster')}
                  className={`ff3-rail-btn text-xs ${
                    platform === 'pixel-remaster' ? 'ff3-rail-btn-active' : ''
                  }`}
                >
                  Pixel Remaster
                </button>
                <button
                  type="button"
                  aria-pressed={platform === '3d-remake'}
                  onClick={() => onChangePlatform('3d-remake')}
                  className={`ff3-rail-btn text-xs ${
                    platform === '3d-remake' ? 'ff3-rail-btn-active' : ''
                  }`}
                >
                  3D Remake Notes
                </button>
              </div>
            </div>
          </div>

          {/* Primary Resume & Progress Row */}
          <div className="mt-5 grid gap-4 border-t border-sky-200/25 pt-4 lg:grid-cols-3">
            <div className="space-y-1.5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-sky-100">
                <span className="font-semibold">
                  Active Goal:{' '}
                  <strong className="text-yellow-200">{PLAYSTYLE_META[playstyle].label}</strong>
                </span>
                <span className="font-mono font-bold text-white">
                  {activeSummary.done} / {activeSummary.total} ({activeSummary.percent}%)
                </span>
              </div>
              <progress
                className="ff3-progress ff3-progress-crystal ff3-progress-header"
                value={activeSummary.done}
                max={Math.max(activeSummary.total, 1)}
                aria-label="Overall playstyle completion"
              />
              {currentStep && (
                <p className="text-xs text-sky-100">
                  <strong>Next Stop:</strong> Step #{String(currentStep.order).padStart(2, '0')} —{' '}
                  <SpoilerText
                    safeText={currentStep.title}
                    spoilerText={currentStep.spoilerTitle}
                    spoilerSafe={spoilerSafe}
                  />
                  {nextGate ? (
                    <span className="ml-2 font-mono text-yellow-200">
                      · {nextGate.isPermanentPonr ? 'Next PONR Gate' : 'Next Gate'}:{' '}
                      {nextGate.remaining} remaining
                    </span>
                  ) : (
                    <span className="ml-2 font-mono text-emerald-300">
                      · All Cutoff Gates Cleared
                    </span>
                  )}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-start gap-2 lg:justify-end">
              {currentStep && (
                <button
                  type="button"
                  onClick={() => onNavigate('walkthrough', currentStep.id)}
                  className="ff3-btn ff3-btn-primary px-4 py-2.5 text-sm"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  <span>Resume Walkthrough</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Permanent Missables Watch Counter */}
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className="h-5 w-5 shrink-0 text-rose-700 dark:text-rose-300"
                aria-hidden="true"
              />
              <h2 className="font-display text-base font-bold text-ink">
                Permanent Missables Watch
              </h2>
            </div>
            <span className="font-mono text-xs text-ink-muted">
              Enter Living Woods manually pre-Hein · Rare Dragons #185–#187:{' '}
              <strong
                className={
                  metrics.rareDragonsDone >= metrics.rareDragonsTotal
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-accent'
                }
              >
                {metrics.rareDragonsDone}/{metrics.rareDragonsTotal} Logged
              </strong>
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {missableCards.map((card) => {
              const cleared = card.done >= card.total && card.total > 0;
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => onNavigate(card.view)}
                  className={`flex flex-col gap-2 rounded-lg border-2 p-3.5 text-left transition-colors ${
                    cleared
                      ? 'ff3-gate-safe'
                      : 'ff3-gate-ponr hover:border-sky-600 dark:hover:border-sky-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-ink">{card.title}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-ink">
                      {cleared ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300"
                          aria-hidden="true"
                        />
                      ) : (
                        <ShieldAlert
                          className="h-3.5 w-3.5 text-rose-700 dark:text-rose-300"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {card.done} / {card.total}
                      </span>
                    </span>
                  </div>
                  <progress
                    className={`ff3-progress ff3-progress-sm ${cleared ? 'ff3-progress-emerald' : card.progressClass}`}
                    value={card.done}
                    max={Math.max(card.total, 1)}
                    aria-label={`${card.title} cleared`}
                  />
                  <p className="text-xs leading-relaxed text-ink-secondary">{card.detail}</p>
                </button>
              );
            })}
          </div>

          {/* Pixel Remaster Sky-Crystal Mechanics Banner */}
          <div className="ff3-prism-banner flex flex-wrap items-start gap-3 rounded-lg p-3.5 text-xs">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-sky-800 dark:text-sky-300"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-bold text-ink">
                Pixel Remaster Baseline: Zero Job Switch Penalty, 5 Ribbons &amp; Revisitable Lake Dohr
              </p>
              <p className="leading-relaxed text-ink-secondary">
                Switch freely across all <strong className="text-ink">22 jobs</strong> with zero Capacity Point cost and zero Job Adjustment Phase (<strong className="text-ink">5 actions = +1 Job Lv.</strong>, max 1 per battle). Collect all <strong className="text-ink">5 Ribbons</strong> (Eureka B2 + 4 late-game chests) and note that <strong className="text-ink">Lake Dohr</strong> remains revisitable in PR.
                {platform === '3d-remake'
                  ? ' On the DS / PSP / Steam 3D Remake, expect Freelancer start, Job Adjustment Phase penalties, reordered Crystal jobs, Mognet quests, #226 Iron Giant, Thief Lv.71+ Odin Gungnir steals, and Legendary Smith mastery gear.'
                  : ' Toggle 3D Remake Notes above if playing DS / PSP / Steam 3D.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Playstyle Goal Cards */}
      <section className="ff3-window p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Choose Your Completion Playstyle
            </h2>
            <p className="text-xs text-ink-muted">
              Scopes live PONR cutoff gates and dashboard progress without hiding permanent missable warnings.
            </p>
          </div>
        </div>
        <PlaystyleSelect
          value={playstyle}
          onChange={onChangePlaystyle}
          checked={checked}
          variant="cards"
          idPrefix="hub-playstyle"
        />
      </section>

      {/* Interactive 22-Stop Sky-Crystal Progression & PONR Schematic */}
      <section
        className="ff3-window p-4 sm:p-5"
        aria-label="Progression and Point-of-No-Return schematic"
      >
        <SkyRouteSchematic
          steps={orderedSteps}
          checked={checked}
          activeStepId={currentStep?.id}
          spoilerSafe={spoilerSafe}
          onSelectStep={(stepId) => onNavigate('walkthrough', stepId)}
        />
      </section>

      {/* 6-Card Section Ledger */}
      <section
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        aria-label="Guide sections overview"
      >
        {sectionCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.view}
              type="button"
              onClick={() => onNavigate(card.view)}
              className="ff3-window flex flex-col gap-2.5 p-4 text-left transition-colors hover:border-sky-600 dark:hover:border-sky-300"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-ink">
                  <Icon className="h-4 w-4 text-crystal" aria-hidden="true" />
                  <span>{card.title}</span>
                </span>
                <span className="font-mono text-xs font-bold text-crystal">{card.count}</span>
              </div>
              <progress
                className="ff3-progress ff3-progress-sm"
                value={card.value}
                max={Math.max(card.max, 1)}
                aria-label={`${card.title} progress`}
              />
              <p className="text-xs leading-relaxed text-ink-secondary">{card.note}</p>
            </button>
          );
        })}
      </section>
    </div>
  );
}
