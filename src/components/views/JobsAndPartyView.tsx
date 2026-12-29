import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { JOB_CLASSES, PARTY_PRESETS } from '../../data/chestsAndJobs';
import type { GuidePlatform, JobClassEntry } from '../../types/guide';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { CrystalJobWheelSchematic } from '../ui/CrystalJobWheelSchematic';

interface JobsAndPartyViewProps {
  checked: Record<string, boolean>;
  platform: GuidePlatform;
  highlightId?: string | null;
  highlightNonce?: number;
  onToggleChecked: (id: string, value?: boolean) => void;
}

const CRYSTAL_FILTERS: readonly ('all' | JobClassEntry['crystal'])[] = [
  'all',
  'Starter',
  'Wind Crystal',
  'Fire Crystal',
  'Water Crystal',
  'Earth Crystal',
];

const CRYSTAL_PILL: Record<JobClassEntry['crystal'], string> = {
  Starter: 'crystal-starter',
  'Wind Crystal': 'crystal-wind',
  'Fire Crystal': 'crystal-fire',
  'Water Crystal': 'crystal-water',
  'Earth Crystal': 'crystal-earth',
};

export function JobsAndPartyView({
  checked,
  platform,
  highlightId,
  highlightNonce = 0,
  onToggleChecked,
}: JobsAndPartyViewProps) {
  const [crystalFilter, setCrystalFilter] = useState<'all' | JobClassEntry['crystal']>('all');
  const [remainingOnly, setRemainingOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);
  const jumpTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!highlightId) return;
    const matchedJob = JOB_CLASSES.find(
      (j) => j.id === highlightId || j.name.toLowerCase() === highlightId.toLowerCase(),
    );
    const matchedPreset = PARTY_PRESETS.find((p) => p.id === highlightId);
    if (!matchedJob && !matchedPreset) return;

    if (matchedJob) {
      setCrystalFilter('all');
      setRemainingOnly(false);
      setQuery('');
    }
    const targetId = matchedJob?.id ?? matchedPreset?.id ?? highlightId;
    setFocusedId(targetId);
    const timerId = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 40);
    return () => window.clearTimeout(timerId);
  }, [highlightId, highlightNonce]);

  const counts = useMemo(() => {
    const done = JOB_CLASSES.filter((j) => Boolean(checked[j.id])).length;
    return {
      done,
      total: JOB_CLASSES.length,
      percent: Math.round((done / Math.max(JOB_CLASSES.length, 1)) * 100),
    };
  }, [checked]);

  const jobHaystacks = useMemo(() => {
    const map = new Map<string, string>();
    for (const job of JOB_CLASSES) {
      map.set(
        job.id,
        `${job.name} ${job.crystal} ${job.role} ${job.signatureCommands} ${job.strengths} ${job.bestUseWindows} ${job.endgameGear}`.toLowerCase(),
      );
    }
    return map;
  }, []);

  const visibleJobs = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return JOB_CLASSES.filter((job) => {
      if (crystalFilter !== 'all' && job.crystal !== crystalFilter) return false;
      if (remainingOnly && checked[job.id]) return false;
      if (!q) return true;
      return jobHaystacks.get(job.id)?.includes(q) ?? false;
    });
  }, [crystalFilter, remainingOnly, checked, deferredQuery, jobHaystacks]);

  function handleSelectSchematicJob(jobId: string) {
    setCrystalFilter('all');
    setRemainingOnly(false);
    setQuery('');
    setFocusedId(jobId);
    if (jumpTimerRef.current !== null) {
      window.clearTimeout(jumpTimerRef.current);
    }
    jumpTimerRef.current = window.setTimeout(() => {
      jumpTimerRef.current = null;
      document.getElementById(jobId)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 30);
  }

  return (
    <div className="space-y-6">
      {/* Header & Interactive 22-Job Matrix */}
      <section className="ff3-window overflow-hidden">
        <div className="ff3-window-header flex flex-wrap items-center justify-between gap-3 px-3.5 py-4 sm:px-5">
          <div className="space-y-1">
            <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
              22 Crystal Jobs &amp; Curated Party Presets
            </h1>
            <p className="text-xs text-sky-100 sm:text-sm">
              Verified Pixel Remaster 2D/Famicom unlock order (Onion Knight start → Wind → Fire → Water → Earth + Eureka Sage &amp; Ninja) with boss-ready party formations.
            </p>
          </div>
          <div className="rounded bg-black/30 px-3 py-1.5 text-right font-mono text-xs text-sky-200">
            <div className="text-sm font-bold text-white">
              {counts.done} / {counts.total} ({counts.percent}%)
            </div>
            <div>Jobs Unlocked &amp; Tracked</div>
          </div>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-ink-secondary">
                <Layers className="h-4 w-4 text-crystal" aria-hidden="true" />
                <span>22-Job Unlock Progress</span>
              </span>
              <span className="font-mono font-bold text-ink">
                {counts.done} / {counts.total}
              </span>
            </div>
            <progress
              className="ff3-progress ff3-progress-crystal"
              value={counts.done}
              max={Math.max(counts.total, 1)}
              aria-label="Job classes unlocked"
            />
          </div>

          <div className="ff3-prism-banner flex items-start gap-2.5 rounded-lg p-3 text-xs">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-sky-800 dark:text-sky-300"
              aria-hidden="true"
            />
            <p className="leading-relaxed text-ink-secondary">
              <strong className="text-ink">Pixel Remaster Job Level Rules:</strong> Zero Capacity Point penalty and zero Job Adjustment Phase. Performing <strong className="text-ink">5 actions</strong> (including Defend) raises Job Level by +1 (max +1 per battle, cap Lv.99). <strong className="text-ink">Job Master</strong> trophy needs only <em>one</em> job at Lv.99.
              {platform === '3d-remake'
                ? ' (On 3D Remake, jobs shift tiers—e.g., Red Mage/Thief at Wind, Knight/Scholar at Fire—and switching imposes a multi-battle stat penalty.)'
                : ''}
            </p>
          </div>

          <CrystalJobWheelSchematic
            jobs={JOB_CLASSES}
            checked={checked}
            selectedJobId={focusedId}
            onSelectJob={handleSelectSchematicJob}
          />
        </div>
      </section>

      {/* 22 Job Dossiers */}
      <section className="space-y-3" aria-label="22 Job class dossiers">
        <div className="ff3-window space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-ink">
              All 22 Pixel Remaster Job Dossiers
            </h2>
            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Dragoon, Scholar, Ninja, Garuda, Throw..."
                className="ff3-input pl-9 text-xs"
                aria-label="Search 22 job classes"
              />
            </div>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t ff3-divider pt-2.5"
            role="group"
            aria-label="Filter jobs by crystal tier"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {CRYSTAL_FILTERS.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  aria-pressed={crystalFilter === tier}
                  onClick={() => setCrystalFilter(tier)}
                  className={`ff3-btn px-2.5 py-1 text-xs ${crystalFilter === tier ? 'ff3-btn-cerulean' : ''}`}
                >
                  {tier === 'all' ? `All (${JOB_CLASSES.length})` : tier}
                </button>
              ))}
            </div>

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

        {visibleJobs.length === 0 ? (
          <div className="ff3-window p-8 text-center">
            <Layers className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
            <p className="mt-2 font-display text-base font-bold text-ink">
              No job dossiers match your filter.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {visibleJobs.map((job) => {
              const lowerName = job.name.toLowerCase();
              const isEureka = lowerName === 'sage' || lowerName === 'ninja';

              return (
                <article
                  key={job.id}
                  id={job.id}
                  className={`ff3-window flex flex-col gap-2.5 p-4 scroll-mt-24 ${
                    focusedId === job.id ? 'ff3-target-highlight' : ''
                  }`}
                >
                  <CheckBoxRow
                    id={`chk-${job.id}`}
                    checked={Boolean(checked[job.id])}
                    onToggle={() => onToggleChecked(job.id)}
                    label={job.name}
                    badge={
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        <span className={`ff3-pill ${CRYSTAL_PILL[job.crystal]}`}>
                          {job.crystal}
                        </span>
                        {isEureka && (
                          <span className="ff3-pill crystal-darkness">
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            <span>Eureka Unlock</span>
                          </span>
                        )}
                      </span>
                    }
                    subtitle={<span className="font-medium text-ink-secondary">{job.role}</span>}
                  />

                  <div className="space-y-1.5 px-1 text-xs">
                    <p className="text-ink-secondary">
                      <strong className="text-ink">Signature Commands:</strong>{' '}
                      {job.signatureCommands}
                    </p>
                    <p className="text-ink-secondary">
                      <strong className="text-ink">Strengths:</strong> {job.strengths}
                    </p>
                    <p className="text-ink-secondary">
                      <strong className="text-ink">Best Use Windows:</strong> {job.bestUseWindows}
                    </p>
                    <p className="border-t ff3-divider pt-1.5 text-ink-muted">
                      <strong className="text-ink">Endgame Gear:</strong> {job.endgameGear}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Curated Party Presets */}
      <section className="ff3-window overflow-hidden" aria-label="Curated party presets">
        <div className="ff3-window-header flex flex-wrap items-center justify-between gap-2 px-3.5 py-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-sky-200" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-white">
              Curated Party Presets (Early → Garuda → Endgame)
            </h2>
          </div>
          <span className="font-mono text-[11px] text-sky-200">
            {PARTY_PRESETS.length} Battle-Tested Formations
          </span>
        </div>

        <div className="grid gap-3 p-4 md:grid-cols-2 sm:p-5">
          {PARTY_PRESETS.map((preset) => (
            <article
              key={preset.id}
              id={preset.id}
              className={`ff3-panel flex flex-col gap-2.5 p-4 scroll-mt-24 ${
                focusedId === preset.id ? 'ff3-target-highlight' : ''
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-ink">{preset.name}</h3>
                <span className="rounded bg-sky-950/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-crystal dark:bg-sky-300/15">
                  {preset.window}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {preset.composition.map((member, slotIdx) => (
                  <div
                    key={`${preset.id}-slot-${slotIdx}`}
                    className="ff3-panel-muted px-2 py-1.5 text-center"
                  >
                    <span className="block font-mono text-[10px] uppercase text-ink-muted">
                      Slot {slotIdx + 1}
                    </span>
                    <span className="block text-xs font-bold text-ink">{member}</span>
                  </div>
                ))}
              </div>

              <p className="text-xs leading-relaxed text-ink-secondary">
                <strong className="text-ink">Why It Works:</strong> {preset.whyItWorks}
              </p>

              <div className="mt-auto flex items-start gap-2 rounded-md border border-amber-700/45 bg-amber-500/10 px-2.5 py-2 text-xs text-ink-secondary dark:border-amber-300/45 dark:bg-amber-400/15">
                <AlertTriangle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-800 dark:text-amber-300"
                  aria-hidden="true"
                />
                <span>
                  <strong className="text-ink">Watch Out For:</strong> {preset.watchOutFor}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
