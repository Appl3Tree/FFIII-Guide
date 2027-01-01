import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Award, Layers, Trophy } from 'lucide-react';
import { ACHIEVEMENTS, EDITION_DELTAS } from '../../data/achievementsAndEditions';
import type { AchievementEntry, GuidePlatform } from '../../types/guide';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { RecoveryBadge } from '../ui/RecoveryBadge';

interface AchievementsViewProps {
  checked: Record<string, boolean>;
  platform: GuidePlatform;
  highlightId?: string | null;
  highlightNonce?: number;
  onToggleChecked: (id: string, value?: boolean) => void;
  onChangePlatform: (platform: GuidePlatform) => void;
  onJumpToStep: (stepId: string) => void;
  onOpenRemake3D?: (targetId?: string) => void;
}

type StorefrontMode = 'ps-steam' | 'xbox';

const GRADE_STYLES: Record<AchievementEntry['trophyGrade'], string> = {
  Platinum: 'crystal-water',
  Gold: 'crystal-earth',
  Silver: 'crystal-wind',
  Bronze: 'crystal-starter',
};

const CATEGORY_LABELS: Record<AchievementEntry['category'], string> = {
  story: 'Story',
  collectible: 'Collectible',
  bestiary: 'Bestiary',
  jobs: 'Jobs',
  magic: 'Magic',
};

export function AchievementsView({
  checked,
  platform,
  highlightId,
  highlightNonce = 0,
  onToggleChecked,
  onChangePlatform,
  onJumpToStep,
  onOpenRemake3D,
}: AchievementsViewProps) {
  const [storefront, setStorefront] = useState<StorefrontMode>('ps-steam');
  const [category, setCategory] = useState<'all' | AchievementEntry['category']>('all');
  const [missableOnly, setMissableOnly] = useState(false);
  const [remainingOnly, setRemainingOnly] = useState(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);

  useEffect(() => {
    if (!highlightId) return;
    const targetAch = ACHIEVEMENTS.find((a) => a.id === highlightId);
    if (targetAch && !targetAch.xboxIncluded) {
      setStorefront('ps-steam');
    }
    setCategory('all');
    setMissableOnly(false);
    setRemainingOnly(false);
    setFocusedId(highlightId);
    const timerId = window.setTimeout(() => {
      document.getElementById(highlightId)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 40);
    return () => window.clearTimeout(timerId);
  }, [highlightId, highlightNonce]);

  const scopedAchievements = useMemo(
    () =>
      storefront === 'xbox'
        ? ACHIEVEMENTS.filter((a) => a.xboxIncluded)
        : ACHIEVEMENTS,
    [storefront],
  );

  const summary = useMemo(() => {
    const done = scopedAchievements.filter((a) => Boolean(checked[a.id])).length;
    const total = scopedAchievements.length;
    const missableTotal = scopedAchievements.filter((a) => a.missable).length;
    const byGrade = {
      Platinum: scopedAchievements.filter((a) => a.trophyGrade === 'Platinum').length,
      Gold: scopedAchievements.filter((a) => a.trophyGrade === 'Gold').length,
      Silver: scopedAchievements.filter((a) => a.trophyGrade === 'Silver').length,
      Bronze: scopedAchievements.filter((a) => a.trophyGrade === 'Bronze').length,
    };
    return {
      done,
      total,
      missableTotal,
      percent: Math.round((done / Math.max(total, 1)) * 100),
      byGrade,
    };
  }, [scopedAchievements, checked]);

  const visibleAchievements = useMemo(() => {
    return scopedAchievements.filter((ach) => {
      if (category !== 'all' && ach.category !== category) return false;
      if (missableOnly && !ach.missable) return false;
      if (remainingOnly && checked[ach.id]) return false;
      return true;
    });
  }, [scopedAchievements, category, missableOnly, remainingOnly, checked]);

  return (
    <div className="space-y-6">
      {/* Header & Progress */}
      <section className="ff3-window overflow-hidden">
        <div className="ff3-window-header flex flex-wrap items-center justify-between gap-3 px-3.5 py-4 sm:px-5">
          <div className="space-y-1">
            <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
              Achievements, Trophies &amp; 3D Remake Notes
            </h1>
            <p className="text-xs text-sky-100 sm:text-sm">
              All 31 Pixel Remaster trophies (30 on Xbox without Master of III) plus optional DS / PSP / Steam 3D Remake differences.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Achievement storefront"
          >
            <button
              type="button"
              aria-pressed={storefront === 'ps-steam'}
              onClick={() => setStorefront('ps-steam')}
              className={`ff3-rail-btn text-xs ${storefront === 'ps-steam' ? 'ff3-rail-btn-active' : ''}`}
            >
              PS4 / Steam (31)
            </button>
            <button
              type="button"
              aria-pressed={storefront === 'xbox'}
              onClick={() => setStorefront('xbox')}
              className={`ff3-rail-btn text-xs ${storefront === 'xbox' ? 'ff3-rail-btn-active' : ''}`}
            >
              Xbox (30)
            </button>
          </div>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-ink-secondary">
                <Trophy className="h-4 w-4 text-crystal" aria-hidden="true" />
                <span>
                  {storefront === 'xbox' ? 'Xbox Achievements' : 'PlayStation / Steam Trophies'}
                </span>
              </span>
              <span className="font-mono font-bold text-ink">
                {summary.done} / {summary.total} ({summary.percent}%)
              </span>
            </div>
            <progress
              className="ff3-progress ff3-progress-crystal"
              value={summary.done}
              max={Math.max(summary.total, 1)}
              aria-label="Achievements unlocked"
            />
            <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11px] text-ink-muted">
              {summary.byGrade.Platinum > 0 && <span>Platinum: {summary.byGrade.Platinum}</span>}
              <span>Gold: {summary.byGrade.Gold}</span>
              <span>Silver: {summary.byGrade.Silver}</span>
              <span>Bronze: {summary.byGrade.Bronze}</span>
              <span>· Missable: {summary.missableTotal}</span>
              <span>· Boost settings do NOT disable trophies · Switch has no system trophies.</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t ff3-divider pt-3">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter achievements by category"
            >
              {(['all', 'story', 'collectible', 'bestiary', 'jobs', 'magic'] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={category === cat}
                    onClick={() => setCategory(cat)}
                    className={`ff3-btn px-2.5 py-1 text-xs ${category === cat ? 'ff3-btn-cerulean' : ''}`}
                  >
                    {cat === 'all' ? 'All Categories' : CATEGORY_LABELS[cat]}
                  </button>
                ),
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={missableOnly}
                onClick={() => setMissableOnly((prev) => !prev)}
                className={`ff3-btn px-2.5 py-1 text-xs ${missableOnly ? 'ff3-btn-danger' : ''}`}
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Missable Only</span>
              </button>
              <button
                type="button"
                aria-pressed={remainingOnly}
                onClick={() => setRemainingOnly((prev) => !prev)}
                className={`ff3-btn px-2.5 py-1 text-xs ${remainingOnly ? 'ff3-btn-primary' : ''}`}
              >
                <span>Remaining Only</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Achievement List */}
      <section className="grid gap-3 md:grid-cols-2" aria-label="Achievements list">
        {visibleAchievements.map((ach) => (
          <article
            key={ach.id}
            id={ach.id}
            className={`ff3-window flex flex-col gap-2.5 p-4 scroll-mt-24 ${
              focusedId === ach.id ? 'ff3-target-highlight' : ''
            }`}
          >
            <CheckBoxRow
              id={`chk-${ach.id}`}
              checked={Boolean(checked[ach.id])}
              onToggle={() => onToggleChecked(ach.id)}
              label={ach.name}
              badge={
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <span className={`ff3-pill ${GRADE_STYLES[ach.trophyGrade]}`}>
                    <Award className="h-3 w-3" aria-hidden="true" />
                    <span>{ach.trophyGrade}</span>
                  </span>
                  <span className="rounded bg-sky-950/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-ink-secondary dark:bg-white/10 dark:text-sky-200">
                    {CATEGORY_LABELS[ach.category]}
                  </span>
                  {ach.missable && <span className="ff3-pill recovery-missable">Missable</span>}
                  {!ach.xboxIncluded && (
                    <span className="rounded border border-slate-500/40 px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                      PS / Steam Only
                    </span>
                  )}
                </span>
              }
              subtitle={
                <span className="mt-1 block space-y-1">
                  <span className="block text-ink-secondary">{ach.condition}</span>
                  <span className="block text-ink-muted">{ach.tip}</span>
                </span>
              }
            />

            {ach.linkedStepId && (
              <div className="px-1">
                <button
                  type="button"
                  onClick={() => onJumpToStep(ach.linkedStepId!)}
                  className="ff3-btn px-2.5 py-1 text-xs"
                >
                  <span>Jump to Walkthrough Step</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </article>
        ))}
      </section>

      {/* Edition Delta Reference: Pixel Remaster vs. 3D Remake */}
      <section className="ff3-window overflow-hidden" aria-label="Edition differences reference">
        <div className="ff3-window-header flex flex-wrap items-center justify-between gap-2 px-3.5 py-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-sky-200" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-white">
              Edition Differences: Pixel Remaster vs. 3D Remake (DS / PSP / Steam 3D)
            </h2>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Edition differences emphasis"
          >
            <button
              type="button"
              aria-pressed={platform === 'pixel-remaster'}
              onClick={() => onChangePlatform('pixel-remaster')}
              className={`ff3-rail-btn text-xs ${platform === 'pixel-remaster' ? 'ff3-rail-btn-active' : ''}`}
            >
              Pixel Remaster Focus
            </button>
            <button
              type="button"
              aria-pressed={platform === '3d-remake'}
              onClick={() => onChangePlatform('3d-remake')}
              className={`ff3-rail-btn text-xs ${platform === '3d-remake' ? 'ff3-rail-btn-active' : ''}`}
            >
              Highlight 3D Remake Notes
            </button>
          </div>
        </div>

        <div className="grid gap-3 p-4 md:grid-cols-2 sm:p-5">
          {EDITION_DELTAS.map((delta) => (
            <article
              key={delta.id}
              id={delta.id}
              className={`space-y-2 rounded-lg p-3.5 scroll-mt-24 ${
                platform === '3d-remake' ? 'recovery-3d border-2' : 'ff3-panel'
              } ${focusedId === delta.id ? 'ff3-target-highlight' : ''}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-ink">{delta.title}</h3>
                <RecoveryBadge status="3d-remake-only" compact />
              </div>
              <p className="font-mono text-[11px] font-semibold text-crystal">
                {delta.editions} · {delta.pixelRemasterStatus}
              </p>
              <p className="text-xs leading-relaxed text-ink-secondary">{delta.details}</p>
              {onOpenRemake3D &&
                (delta.id === 'delta-iron-giant-mognet' ||
                  delta.id === 'delta-gungnir-ultima-fuma') && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRemake3D(
                          delta.id === 'delta-iron-giant-mognet' ? 'mognet' : 'mastery-gear',
                        )
                      }
                      className="ff3-btn ff3-btn-cerulean px-3 py-1.5 text-xs"
                    >
                      <span>
                        {delta.id === 'delta-iron-giant-mognet'
                          ? 'Open 3D Mognet & #226 Iron Giant Guide'
                          : 'Open Legendary Smith & 23 Mastery Items Guide'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
