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
      detail: 'Castle Hein (11), Wrecked Ship (2), and Doga\'s Grotto (6) — one-visit dungeons that close forever.',
      view: 'chests' as const,
      progressClass: 'ff3-progress-crimson',
    },
    {
      key: 'hidden',
      title: 'Missable Hidden Items',
      done: metrics.missableHiddenDone,
      total: metrics.missableHiddenTotal,
      detail: 'Castle Hein Mini spell (prison cell soldier) plus SW Saronia Dragon Mail & Wind Spear while Prince Alus is with you.',
      view: 'chests' as const,
      progressClass: 'ff3-progress-amber',
    },
    {
      key: 'bestiary',
      title: 'Missable Bestiary',
      done: metrics.missableBestiaryDone,
      total: metrics.missableBestiaryTotal,
      detail: 'Floating Continent Sea (5), Surface Sea (5), Castle Hein (5), Doga\'s Grotto (4), and #198 Nepto Dragon (1).',
      view: 'bestiary' as const,
      progressClass: 'ff3-progress-crimson',
    },
  ] as const;

  const sectionCards = [
    {
      view: 'walkthrough' as const,
      title: 'Step-by-Step Walkthrough',
      icon: Compass,
      count: `${metrics.stepsDone} / ${orderedSteps.length} stops`,
      value: metrics.stepsDone,
      max: orderedSteps.length,
      note: 'All 22 story stops with cutoff checklists, boss guides, and town shop tips.',
    },
    {
      view: 'chests' as const,
      title: 'Chests, Hidden & Items',
      icon: Package,
      count: `${metrics.chestsDone}/${metrics.totalChests} chests · ${metrics.hiddenDone}/${metrics.totalHidden} hidden`,
      value: metrics.chestsDone + metrics.hiddenDone,
      max: metrics.totalChests + metrics.totalHidden,
      note: 'All 367 treasure chests (19 missable), 61 hidden items (3 missable), and 196 Pixel Remaster weapons, armor, and items.',
    },
    {
      view: 'magic' as const,
      title: 'Magic & Town Shops',
      icon: Sparkles,
      count: `${metrics.spellsDone} / ${MAGIC_SPELLS.length} spells`,
      value: metrics.spellsDone,
      max: MAGIC_SPELLS.length,
      note: 'All 56 Pixel Remaster spells (24 White, 24 Black, 8 Summons) plus every town shop and Eureka secret vendor.',
    },
    {
      view: 'jobs' as const,
      title: '22 Jobs & Party Setups',
      icon: Layers,
      count: `${metrics.jobsDone} / ${JOB_CLASSES.length} jobs`,
      value: metrics.jobsDone,
      max: JOB_CLASSES.length,
      note: 'Interactive Four-Crystal 22-Job Unlock Chart, full job guides, and ready-made boss party setups.',
    },
    {
      view: 'bestiary' as const,
      title: 'Bestiary Tracker',
      icon: BookOpen,
      count: `${metrics.bestiaryDone} / ${BESTIARY_COUNT} entries`,
      value: metrics.bestiaryDone,
      max: BESTIARY_COUNT,
      note: 'All 225 Pixel Remaster monsters (#001–#225), 20 missables, and Crystal Tower Dragon Onion drops.',
    },
    {
      view: 'achievements' as const,
      title: 'Achievements & 3D Notes',
      icon: Trophy,
      count: `${metrics.achievementsDone} / ${ACHIEVEMENTS.length} achievements`,
      value: metrics.achievementsDone,
      max: ACHIEVEMENTS.length,
      note: 'All 31 PlayStation/Steam (30 Xbox) achievements plus optional Pixel Remaster vs. 3D Remake notes.',
    },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Hero Sky-Crystal Overview */}
      <section className="ff3-window overflow-hidden">
        <div className="ff3-window-header px-3.5 py-5 sm:px-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 grow basis-full items-start gap-3.5 sm:basis-96">
              <SkyCrystalCrest className="h-12 w-12 shrink-0" decorative={false} />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-sky-200">
                  Floating Continent · Zero-Missable Guide
                </p>
                <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  Final Fantasy III · Sky Crystal 100% Guide
                </h1>
                <p className="max-w-2xl text-xs leading-relaxed text-sky-100 sm:text-sm">
                  Complete Pixel Remaster guide tracking all 367 treasure chests (19 missable), 61 hidden items (3 missable), 225 bestiary entries (20 missable), 56 spells, 22 jobs in 2D crystal order, and 31 achievements—plus optional DS / PSP / Steam 3D Remake notes.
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
                      · {nextGate.isPermanentPonr ? 'Next One-Time Cutoff' : 'Next Gate'}:{' '}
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
                  className={`flex min-w-0 flex-col gap-2 rounded-lg p-3.5 text-left transition-colors ${
                    cleared
                      ? 'ff3-gate-safe'
                      : 'ff3-gate-cutoff hover:border-sky-600 dark:hover:border-sky-300'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <span className="min-w-0 font-display text-sm font-bold text-ink">{card.title}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold text-ink">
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
                Pixel Remaster Basics: Free Job Switching, 5 Ribbons &amp; Revisitable Lake Dohr
              </p>
              <p className="leading-relaxed text-ink-secondary">
                You can switch freely between all <strong className="text-ink">22 jobs</strong> with no cost and no stat penalty (<strong className="text-ink">5 battle actions = +1 Job Level</strong>, up to 1 level per battle). There are <strong className="text-ink">5 Ribbons</strong> to collect (1 in Eureka plus 4 in the final area), and <strong className="text-ink">Lake Dohr</strong> stays revisitable in Pixel Remaster.
                {platform === '3d-remake'
                  ? ' If you are playing the DS / PSP / Steam 3D Remake instead, expect a Freelancer start, temporary stat penalties after switching jobs, different Crystal job orders, Mognet quests, the #226 Iron Giant superboss, stealing Gungnir from Odin at Thief Job Level 71+, and Legendary Smith Lv.99 mastery gear.'
                  : ' Switch on 3D Remake Notes above if you are playing the DS, PSP, Mobile, or Steam 3D version.'}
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
              Adjusts your checklist goal and progress bar without ever hiding permanent missable warnings.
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

      {/* Interactive 22-Stop Sky-Crystal Route Overview */}
      <section
        className="ff3-window p-4 sm:p-5"
        aria-label="Route and Point-of-No-Return overview"
      >
        <SkyRouteSchematic
          steps={orderedSteps}
          checked={checked}
          activeStepId={currentStep?.id}
          spoilerSafe={spoilerSafe}
          onSelectStep={(stepId) => onNavigate('walkthrough', stepId)}
        />
      </section>

      {/* 6-Card Section Overview */}
      <section
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        aria-label="Guide sections overview"
      >
        {sectionCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.view}
              type="button"
              onClick={() => onNavigate(card.view)}
              className="ff3-window flex min-w-0 flex-col gap-2.5 p-4 text-left transition-colors hover:border-sky-600 dark:hover:border-sky-300"
            >
              <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                <span className="inline-flex min-w-0 items-center gap-2 font-display text-sm font-bold text-ink">
                  <Icon className="h-4 w-4 shrink-0 text-crystal" aria-hidden="true" />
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

      {/* Clearly Fenced Optional 3D Remake Bonus Guide Entry */}
      <section
        className={`ff3-window p-5 ${
          platform === '3d-remake' ? 'border-violet-600/60 dark:border-violet-400/60' : ''
        }`}
        aria-label="Optional 3D Remake bonus guide"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-crystal">
              Optional 3D Remake Only · Not in Pixel Remaster
            </p>
            <h2 className="font-display text-base font-bold text-ink">
              Playing Final Fantasy III (3D Remake) on DS, PSP, Mobile, or Steam 3D?
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-ink-secondary">
              Open the fenced 3D Remake guide for all <strong>6 Mognet correspondents (25 letters)</strong>, <strong>Onion Knight</strong>, <strong>Sara’s Pendant &amp; Ultima Weapon</strong>, all <strong>10 Legendary Smith spots &amp; 23 Mastery items</strong>, and the underwater <strong>??? Cave &amp; #226 Iron Giant</strong>. Kept completely separate from your 448 Pixel Remaster save.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('remake-3d', 'mognet')}
              className="ff3-btn ff3-btn-cerulean px-3 py-2 text-xs"
            >
              <span>Mognet &amp; Quests</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('remake-3d', 'iron-giant')}
              className="ff3-btn px-3 py-2 text-xs"
            >
              <span>??? &amp; Iron Giant</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
