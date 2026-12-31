import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  ChevronDown,
  Flame,
  HeartPulse,
  Layers,
  Mountain,
  Music,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  BARD_SONGS_3D,
  BARD_SONGS_PR,
  GEOMANCER_3D_CONTRAST_NOTE,
  GEOMANCER_TERRAIN_GROUPS,
  GEOMANCER_TERRAIN_SPELLS,
  HP_GROWTH_AND_JL_RULES,
  JOB_CLASSES,
  MASTERY_3D_ITEMS,
  PARTY_PRESETS,
  SUMMON_EFFECT_TABLE,
} from '../../data/chestsAndJobs';
import type { GuidePlatform, JobAbilityEntry, JobClassEntry } from '../../types/guide';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { CrystalJobWheelSchematic } from '../ui/CrystalJobWheelSchematic';

interface JobsAndPartyViewProps {
  checked: Record<string, boolean>;
  platform: GuidePlatform;
  spoilerSafe?: boolean;
  highlightId?: string | null;
  highlightNonce?: number;
  onToggleChecked: (id: string, value?: boolean) => void;
}

type DeepRefTab = 'terrain' | 'bard' | 'summons' | 'stats' | 'mastery3d';
type StatSortKey = 'order' | 'str' | 'agi' | 'vit' | 'int' | 'spr';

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

const ABILITY_KIND_META: Record<
  JobAbilityEntry['kind'],
  { short: string; label: string; pillClass: string }
> = {
  command: { short: 'CMD', label: 'Command', pillClass: 'crystal-water' },
  passive: { short: 'PAS', label: 'Passive', pillClass: 'crystal-wind' },
  magic: { short: 'MAG', label: 'Magic', pillClass: 'crystal-darkness' },
};

const DEEP_REF_TABS: readonly {
  id: DeepRefTab;
  label: string;
  shortCount: string;
}[] = [
  { id: 'terrain', label: 'Geomancer Terrain', shortCount: '8 Spells · A–E' },
  { id: 'bard', label: 'Bard Songs', shortCount: '4 Songs + 3D Notes' },
  { id: 'summons', label: 'Evoker vs. Summoner', shortCount: '8 Summons' },
  { id: 'stats', label: 'Lv.99 Stats & HP', shortCount: '22 Jobs' },
  { id: 'mastery3d', label: '3D Lv.99 Mastery', shortCount: '23 Items' },
];

const STAT_SORT_KEYS: readonly { key: StatSortKey; label: string }[] = [
  { key: 'order', label: 'Unlock Order' },
  { key: 'str', label: 'STR' },
  { key: 'agi', label: 'AGI' },
  { key: 'vit', label: 'VIT (HP)' },
  { key: 'int', label: 'INT' },
  { key: 'spr', label: 'SPR' },
];

function resolveDeepRefTab(targetId: string): DeepRefTab | null {
  if (
    targetId === 'ref-terrain' ||
    GEOMANCER_TERRAIN_SPELLS.some((s) => s.id === targetId) ||
    GEOMANCER_TERRAIN_GROUPS.some((g) => g.id === targetId)
  ) {
    return 'terrain';
  }
  if (
    targetId === 'ref-bard' ||
    BARD_SONGS_PR.some((s) => s.id === targetId) ||
    BARD_SONGS_3D.some((s) => s.id === targetId)
  ) {
    return 'bard';
  }
  if (targetId === 'ref-summons' || SUMMON_EFFECT_TABLE.some((s) => s.id === targetId)) {
    return 'summons';
  }
  if (targetId === 'ref-stats' || targetId.startsWith('stat-row-')) {
    return 'stats';
  }
  if (targetId === 'ref-mastery3d' || MASTERY_3D_ITEMS.some((m) => m.id === targetId)) {
    return 'mastery3d';
  }
  return null;
}

export function JobsAndPartyView({
  checked,
  platform,
  spoilerSafe = true,
  highlightId,
  highlightNonce = 0,
  onToggleChecked,
}: JobsAndPartyViewProps) {
  const [crystalFilter, setCrystalFilter] = useState<'all' | JobClassEntry['crystal']>('all');
  const [remainingOnly, setRemainingOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [expandedMechanics, setExpandedMechanics] = useState<Record<string, boolean>>({});
  const [expanded3dDeltas, setExpanded3dDeltas] = useState<Record<string, boolean>>({});
  const [deepRefTab, setDeepRefTab] = useState<DeepRefTab>('terrain');
  const [statSort, setStatSort] = useState<StatSortKey>('order');

  const deferredQuery = useDeferredValue(query);
  const jumpTimerRef = useRef<number | null>(null);
  const refTabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    return () => {
      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!highlightId) return;

    const matchedRefTab = resolveDeepRefTab(highlightId);
    if (matchedRefTab) {
      setDeepRefTab(matchedRefTab);
      setFocusedId(highlightId);
      const timerId = window.setTimeout(() => {
        document.getElementById(highlightId)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 60);
      return () => window.clearTimeout(timerId);
    }

    const matchedJob = JOB_CLASSES.find(
      (j) => j.id === highlightId || j.name.toLowerCase() === highlightId.toLowerCase(),
    );
    const matchedPreset = PARTY_PRESETS.find((p) => p.id === highlightId);
    if (!matchedJob && !matchedPreset) return;

    if (matchedJob) {
      setCrystalFilter('all');
      setRemainingOnly(false);
      setQuery('');
      setExpandedMechanics((prev) => ({ ...prev, [matchedJob.id]: true }));
      setExpanded3dDeltas((prev) => ({ ...prev, [matchedJob.id]: true }));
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
      const abilityText = job.prAbilities.map((a) => `${a.name} ${a.kind} ${a.detail}`).join(' ');
      const masteryText = job.mastery3d
        ? `${job.mastery3d.card} ${job.mastery3d.item} ${job.mastery3d.slot} ${job.mastery3d.stats}`
        : '';
      map.set(
        job.id,
        `${job.name} ${job.crystal} ${job.role} ${job.signatureCommands} ${job.strengths} ${job.bestUseWindows} ${job.endgameGear} ${abilityText} ${job.remake3dDelta} ${job.equippableWeapons} ${job.equippableArmor} ${job.lv99Mp ?? ''} ${masteryText}`.toLowerCase(),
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

  const sortedMatrixJobs = useMemo(() => {
    if (statSort === 'order') return JOB_CLASSES;
    return [...JOB_CLASSES].sort(
      (a, b) => b.lv99Stats[statSort] - a.lv99Stats[statSort] || a.name.localeCompare(b.name),
    );
  }, [statSort]);

  const allVisibleExpanded = useMemo(
    () => visibleJobs.length > 0 && visibleJobs.every((job) => Boolean(expandedMechanics[job.id])),
    [visibleJobs, expandedMechanics],
  );

  function toggleAllVisibleMechanics() {
    const nextOpen = !allVisibleExpanded;
    setExpandedMechanics((prev) => {
      const next = { ...prev };
      for (const job of visibleJobs) {
        next[job.id] = nextOpen;
      }
      return next;
    });
  }

  function handleJumpToJob(jobId: string) {
    setCrystalFilter('all');
    setRemainingOnly(false);
    setQuery('');
    setFocusedId(jobId);
    setExpandedMechanics((prev) => ({ ...prev, [jobId]: true }));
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

  function handleDeepRefTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % DEEP_REF_TABS.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + DEEP_REF_TABS.length) % DEEP_REF_TABS.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = DEEP_REF_TABS.length - 1;
    }
    if (nextIdx === null) return;
    e.preventDefault();
    const nextTab = DEEP_REF_TABS[nextIdx];
    if (nextTab) {
      setDeepRefTab(nextTab.id);
      refTabRefs.current[nextIdx]?.focus();
    }
  }

  function renderRefTabIcon(id: DeepRefTab) {
    switch (id) {
      case 'terrain':
        return <Mountain className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
      case 'bard':
        return <Music className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
      case 'summons':
        return <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
      case 'stats':
        return <BarChart3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
      case 'mastery3d':
        return <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    }
  }

  const geomancer3dContrast = spoilerSafe
    ? GEOMANCER_3D_CONTRAST_NOTE
    : GEOMANCER_3D_CONTRAST_NOTE.replace(/\bFinal Realm\b/g, 'World of Darkness');

  return (
    <div className="space-y-6">
      {/* Header & Interactive 22-Job Matrix */}
      <section className="ff3-window overflow-hidden">
        <div className="ff3-window-header flex flex-wrap items-center justify-between gap-3 px-3.5 py-4 sm:px-5">
          <div className="space-y-1">
            <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
              22 Jobs, Abilities &amp; Party Setups
            </h1>
            <p className="text-xs text-sky-100 sm:text-sm">
              Complete Pixel Remaster abilities, exact formulas, Lv.99 stats &amp; MP pools, optional 3D Remake differences, and ready-made boss party setups.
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
              <strong className="text-ink">Pixel Remaster Job Rules:</strong> Switching jobs is free and has no stat penalty. Taking <strong className="text-ink">5 actions in battle</strong> (Defend and Guard count; Row and Flee do not) raises Job Level by +1 (up to +1 per battle, max Job Level 99). <strong className="text-ink">HP is the only stat you keep when you switch jobs</strong>, and each level-up uses your current job&apos;s base Vitality (VIT)—leveling as a Viking or Black Belt lets you reach 9,999 HP.
              {platform === '3d-remake'
                ? ' With 3D Remake Notes active, all 3D command changes, Job EXP scaling, and Legendary Smith Lv.99 Mastery rewards are highlighted below.'
                : ''}
            </p>
          </div>

          <CrystalJobWheelSchematic
            jobs={JOB_CLASSES}
            checked={checked}
            selectedJobId={focusedId}
            onSelectJob={handleJumpToJob}
          />
        </div>
      </section>

      {/* 22 Job Guides */}
      <section className="space-y-3" aria-label="22 Job class guides">
        <div className="ff3-window space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-ink">
              All 22 Pixel Remaster Job Guides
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
                placeholder="Search Bladeblitz, Critical Defense, Kick, Alchemy..."
                className="ff3-input pl-9 text-xs"
                aria-label="Search 22 job classes and abilities"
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

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={toggleAllVisibleMechanics}
                className="ff3-btn px-2.5 py-1 text-xs"
              >
                <span>{allVisibleExpanded ? 'Collapse Mechanics' : 'Expand All Mechanics'}</span>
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

        {visibleJobs.length === 0 ? (
          <div className="ff3-window p-8 text-center">
            <Layers className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
            <p className="mt-2 font-display text-base font-bold text-ink">
              No jobs match your filter.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {visibleJobs.map((job) => {
              const lowerName = job.name.toLowerCase();
              const isEureka = lowerName === 'sage' || lowerName === 'ninja';
              const isMechanicsOpen = Boolean(expandedMechanics[job.id]);
              const is3dOpen = expanded3dDeltas[job.id] ?? platform === '3d-remake';

              const statCells: readonly { label: string; value: number }[] = [
                { label: 'STR', value: job.lv99Stats.str },
                { label: 'AGI', value: job.lv99Stats.agi },
                { label: 'VIT', value: job.lv99Stats.vit },
                { label: 'INT', value: job.lv99Stats.int },
                { label: 'SPR', value: job.lv99Stats.spr },
              ];

              return (
                <article
                  key={job.id}
                  id={job.id}
                  className={`ff3-window flex min-w-0 flex-col gap-2.5 p-3.5 sm:p-4 scroll-mt-24 ${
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

                  {/* PR Command, Passive & Magic Ability Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 px-0.5" aria-label={`${job.name} Pixel Remaster abilities`}>
                    {job.prAbilities.map((ability) => {
                      const meta = ABILITY_KIND_META[ability.kind];
                      return (
                        <span
                          key={`${job.id}-${ability.name}`}
                          className={`ff3-pill ${meta.pillClass}`}
                        >
                          <span className="font-mono text-[10px] font-bold uppercase">
                            {meta.short}
                          </span>
                          <span>{ability.name}</span>
                        </span>
                      );
                    })}
                  </div>

                  {/* Lv.99 Base Stats Strip + MP Pool */}
                  <div className="space-y-1.5">
                    <div
                      className="grid grid-cols-5 gap-1.5"
                      aria-label={`${job.name} Level 99 base stats`}
                    >
                      {statCells.map((cell) => (
                        <div
                          key={`${job.id}-${cell.label}`}
                          className="ff3-panel-muted px-1 py-1 text-center"
                        >
                          <span className="block font-mono text-[10px] font-semibold text-ink-muted">
                            {cell.label}
                          </span>
                          <span
                            className={`block font-mono text-xs font-bold ${
                              cell.value === 99 ? 'text-crystal' : 'text-ink'
                            }`}
                          >
                            {cell.value}
                          </span>
                        </div>
                      ))}
                    </div>
                    {job.lv99Mp && (
                      <div className="ff3-panel-muted flex flex-wrap items-center justify-between gap-1 px-2.5 py-1 text-[11px]">
                        <span className="font-semibold text-ink-secondary">
                          Lv.99 MP (Lv.1–8)
                        </span>
                        <span className="break-all font-mono font-bold text-crystal">
                          {job.lv99Mp}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Core Summary & Equipment */}
                  <div className="space-y-1.5 px-0.5 text-xs">
                    <p className="leading-relaxed text-ink-secondary">
                      <strong className="text-ink">Strengths:</strong> {job.strengths}
                    </p>
                    <p className="leading-relaxed text-ink-secondary">
                      <strong className="text-ink">When to Use It:</strong> {job.bestUseWindows}
                    </p>
                    <div className="grid gap-1 border-t ff3-divider pt-1.5 sm:grid-cols-2">
                      <p className="text-ink-secondary">
                        <strong className="text-ink">Weapons:</strong> {job.equippableWeapons}
                      </p>
                      <p className="text-ink-secondary">
                        <strong className="text-ink">Armor:</strong> {job.equippableArmor}
                      </p>
                    </div>
                    <p className="text-ink-muted">
                      <strong className="text-ink">Endgame Gear:</strong> {job.endgameGear}
                    </p>
                  </div>

                  {/* Collapsible Exact PR Mechanics */}
                  <div className="ff3-panel-muted overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={isMechanicsOpen}
                      aria-controls={`${job.id}-pr-mechanics`}
                      onClick={() =>
                        setExpandedMechanics((prev) => ({
                          ...prev,
                          [job.id]: !prev[job.id],
                        }))
                      }
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold text-ink transition-colors hover:bg-sky-500/10"
                    >
                      <span>
                        Ability Formulas &amp; Details ({job.prAbilities.length})
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${
                          isMechanicsOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isMechanicsOpen && (
                      <div
                        id={`${job.id}-pr-mechanics`}
                        className="space-y-2 border-t ff3-divider px-3 py-2.5 text-xs"
                      >
                        {job.prAbilities.map((ability) => {
                          const meta = ABILITY_KIND_META[ability.kind];
                          return (
                            <div key={`${job.id}-detail-${ability.name}`} className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className={`ff3-pill ${meta.pillClass}`}>
                                  {meta.label}
                                </span>
                                <span className="font-bold text-ink">{ability.name}</span>
                              </div>
                              <p className="leading-relaxed text-ink-secondary">
                                {ability.detail}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* 3D Remake Delta & Lv.99 Mastery Callout */}
                  <div
                    className={`mt-auto overflow-hidden rounded-md border ${
                      platform === '3d-remake'
                        ? 'border-violet-700/55 bg-violet-500/10 dark:border-violet-300/60 dark:bg-violet-500/15'
                        : 'border-violet-700/35 bg-violet-500/5 dark:border-violet-300/35 dark:bg-violet-500/10'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={is3dOpen}
                      aria-controls={`${job.id}-3d-delta`}
                      onClick={() =>
                        setExpanded3dDeltas((prev) => ({
                          ...prev,
                          [job.id]: !is3dOpen,
                        }))
                      }
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold text-ink transition-colors hover:bg-violet-500/10"
                    >
                      <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="ff3-pill recovery-3d">
                          {platform === '3d-remake' ? '3D Remake Active' : '3D Remake Note'}
                        </span>
                        {job.mastery3d && (
                          <span className="truncate font-normal text-ink-secondary">
                            Lv.99 Mastery: <strong className="text-ink">{job.mastery3d.item}</strong>
                          </span>
                        )}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${
                          is3dOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {is3dOpen && (
                      <div
                        id={`${job.id}-3d-delta`}
                        className="space-y-2 border-t border-violet-700/25 px-3 py-2.5 text-xs dark:border-violet-300/25"
                      >
                        <p className="leading-relaxed text-ink-secondary">
                          <strong className="text-ink">3D Differences:</strong> {job.remake3dDelta}
                        </p>
                        {job.mastery3d && (
                          <div className="ff3-panel px-2.5 py-2 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span className="font-bold text-ink">
                                {job.mastery3d.item} ({job.mastery3d.slot})
                              </span>
                              <span className="font-mono text-[11px] font-semibold text-crystal">
                                {job.mastery3d.card}
                              </span>
                            </div>
                            <p className="mt-0.5 text-ink-secondary">{job.mastery3d.stats}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Deep Job Abilities & Mechanics Reference (Tabbed) */}
      <section
        id="jobs-deep-reference"
        className="ff3-window overflow-hidden scroll-mt-24"
        aria-label="Deep job abilities and mechanics reference"
      >
        <div className="ff3-window-header space-y-3 px-3.5 py-4 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h2 className="font-display text-lg font-bold text-white">
                Job Abilities &amp; Stats
              </h2>
              <p className="text-xs text-sky-100">
                Exact Pixel Remaster formulas and optional 3D Remake comparisons — Terrain, Bard Songs, Eidolons, Lv.99 Stats &amp; HP Growth, and 23 Mastery Items.
              </p>
            </div>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Job mechanics reference tables"
          >
            {DEEP_REF_TABS.map((tab, idx) => (
              <button
                key={tab.id}
                id={`ff3-jobref-tab-${tab.id}`}
                ref={(el) => {
                  refTabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={deepRefTab === tab.id}
                aria-controls={`ff3-jobref-panel-${tab.id}`}
                tabIndex={deepRefTab === tab.id ? 0 : -1}
                onClick={() => setDeepRefTab(tab.id)}
                onKeyDown={(e) => handleDeepRefTabKeyDown(e, idx)}
                className={`ff3-rail-btn text-xs ${
                  deepRefTab === tab.id ? 'ff3-rail-btn-active' : ''
                }`}
              >
                {renderRefTabIcon(tab.id)}
                <span>{tab.label}</span>
                <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px]">
                  {tab.shortCount}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {/* TAB 1: GEOMANCER TERRAIN */}
          {deepRefTab === 'terrain' && (
            <div
              id="ff3-jobref-panel-terrain"
              role="tabpanel"
              aria-labelledby="ff3-jobref-tab-terrain"
              className="space-y-4"
            >
              <div
                id="ref-terrain"
                className="ff3-prism-banner space-y-1 rounded-lg p-3 text-xs scroll-mt-24"
              >
                <p className="font-bold text-ink">
                  Pixel Remaster Geomancer Terrain Rules (8 Non-Elemental Spells · 5 Groups A–E)
                </p>
                <p className="leading-relaxed text-ink-secondary">
                  <strong className="text-ink">0 MP cost</strong>,{' '}
                  <strong className="text-ink">never backfires</strong> (unlike the original Famicom version), and{' '}
                  <strong className="text-ink">all 8 Pixel Remaster spells are Non-Elemental</strong>. Terrain ignores Back Row, Mini attack penalties, and enemy Magic Defense or resistances. Every spell in the current area&apos;s group is available starting at <strong className="text-ink">Job Level 1</strong>, and higher Job Level, Intellect (INT), and Spirit (SPR) raise damage modestly.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-sm font-bold text-ink">
                  All 8 Pixel Remaster Terrain Spells
                </h3>
                <div className="overflow-x-auto rounded-md border ff3-divider">
                  <table className="w-full min-w-[620px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="ff3-panel-muted border-b ff3-divider font-mono text-[11px] uppercase text-ink-secondary">
                        <th className="px-3 py-2">Terrain Spell (EN / JP)</th>
                        <th className="px-3 py-2">Target</th>
                        <th className="px-3 py-2">Element</th>
                        <th className="px-3 py-2">Effect &amp; Scaling</th>
                        <th className="px-3 py-2">Groups</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y ff3-divider">
                      {GEOMANCER_TERRAIN_SPELLS.map((spell) => (
                        <tr
                          key={spell.id}
                          id={spell.id}
                          className={`scroll-mt-24 transition-colors hover:bg-sky-500/5 ${
                            focusedId === spell.id ? 'ff3-target-highlight bg-sky-500/10' : ''
                          }`}
                        >
                          <td className="px-3 py-2 font-semibold text-ink">
                            <span>{spell.name}</span>
                            <span className="ml-1.5 font-mono text-[11px] font-normal text-ink-muted">
                              ({spell.jpName})
                            </span>
                          </td>
                          <td className="px-3 py-2 text-ink-secondary">{spell.target}</td>
                          <td className="px-3 py-2 font-mono text-[11px] text-crystal">
                            {spell.element}
                          </td>
                          <td className="px-3 py-2 text-ink-secondary">
                            {spell.hasInstantDeath && (
                              <span className="ff3-pill recovery-missable mr-1.5">
                                Instant Death
                              </span>
                            )}
                            <span>{spell.effect}</span>
                          </td>
                          <td className="px-3 py-2">
                            <span className="inline-flex flex-wrap gap-1">
                              {spell.groups.map((grp) => (
                                <span
                                  key={`${spell.id}-g-${grp}`}
                                  className="rounded bg-sky-950/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-crystal dark:bg-sky-300/15"
                                >
                                  {grp}
                                </span>
                              ))}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-sm font-bold text-ink">
                  Pixel Remaster Terrain Groups A–E &amp; Where Each Triggers
                </h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {GEOMANCER_TERRAIN_GROUPS.map((grp) => {
                    const dungeonText = spoilerSafe
                      ? grp.dungeons
                      : (grp.spoilerDungeons ?? grp.dungeons);
                    return (
                      <article
                        key={grp.id}
                        id={grp.id}
                        className={`ff3-panel space-y-2 p-3 text-xs scroll-mt-24 ${
                          focusedId === grp.id ? 'ff3-target-highlight' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="ff3-pill crystal-water font-mono">
                            Group {grp.group}
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted">
                            {grp.spells.length} Spells
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {grp.spells.map((sp) => (
                            <span
                              key={`${grp.id}-${sp}`}
                              className="rounded bg-sky-950/10 px-2 py-0.5 font-semibold text-ink dark:bg-sky-300/15"
                            >
                              {sp}
                            </span>
                          ))}
                        </div>
                        <p className="leading-relaxed text-ink-secondary">
                          <strong className="text-ink">Overworld:</strong> {grp.overworld}
                        </p>
                        <p className="leading-relaxed text-ink-secondary">
                          <strong className="text-ink">Dungeons:</strong> {dungeonText}
                        </p>
                      </article>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-md border border-violet-700/45 bg-violet-500/10 p-3 text-xs text-ink-secondary dark:border-violet-300/50 dark:bg-violet-500/15">
                <span className="ff3-pill recovery-3d mr-2">3D Remake Contrast</span>
                <span className="leading-relaxed">{geomancer3dContrast}</span>
              </div>
            </div>
          )}

          {/* TAB 2: BARD SONGS */}
          {deepRefTab === 'bard' && (
            <div
              id="ff3-jobref-panel-bard"
              role="tabpanel"
              aria-labelledby="ff3-jobref-tab-bard"
              className="space-y-4"
            >
              <div
                id="ref-bard"
                className="ff3-prism-banner space-y-1 rounded-lg p-3 text-xs scroll-mt-24"
              >
                <p className="font-bold text-ink">
                  How Sing Works in Pixel Remaster
                </p>
                <p className="leading-relaxed text-ink-secondary">
                  Sing goes first each turn, costs 0 MP, and works no matter which harp you equip. The four songs unlock permanently at Bard Job Levels 1, 10, 20, and 30. Alternate Minuet and Elegy to keep both active. Each boost lasts two turns: the first uses the Bard&apos;s Job Level, and the second uses each ally&apos;s Job Level.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-sm font-bold text-ink">
                  Pixel Remaster — 4 Job-Level Songs
                </h3>
                <div className="overflow-x-auto rounded-md border ff3-divider">
                  <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="ff3-panel-muted border-b ff3-divider font-mono text-[11px] uppercase text-ink-secondary">
                        <th className="px-3 py-2">Song (EN / JP)</th>
                        <th className="px-3 py-2">Unlock</th>
                        <th className="px-3 py-2">Target</th>
                        <th className="px-3 py-2">Duration</th>
                        <th className="px-3 py-2">Exact Effect &amp; Formula</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y ff3-divider">
                      {BARD_SONGS_PR.map((song) => (
                        <tr
                          key={song.id}
                          id={song.id}
                          className={`scroll-mt-24 transition-colors hover:bg-sky-500/5 ${
                            focusedId === song.id ? 'ff3-target-highlight bg-sky-500/10' : ''
                          }`}
                        >
                          <td className="px-3 py-2 font-bold text-ink">
                            <span>{song.name}</span>
                            {song.jpName && (
                              <span className="ml-1.5 font-mono text-[11px] font-normal text-ink-muted">
                                ({song.jpName})
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono font-semibold text-crystal">
                            {song.unlockRequirement}
                          </td>
                          <td className="px-3 py-2 text-ink-secondary">{song.target}</td>
                          <td className="px-3 py-2 font-mono text-ink-secondary">
                            {song.duration}
                          </td>
                          <td className="px-3 py-2 leading-relaxed text-ink-secondary">
                            {song.effect}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-sm font-bold text-ink">
                    3D Remake — 5 Harp-Tied Songs
                  </h3>
                  <span className="ff3-pill recovery-3d">
                    {platform === '3d-remake' ? '3D Remake Active' : '3D Remake Comparison'}
                  </span>
                </div>
                <p className="text-xs text-ink-secondary">
                  In 3D Remake, Sing depends on <strong className="text-ink">which Harp is equipped</strong> — you must swap Harps mid-battle to alternate songs, and 3D Requiem deals massive % Current HP damage instead of status ailments!
                </p>
                <div className="overflow-x-auto rounded-md border border-violet-700/40 dark:border-violet-300/40">
                  <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="ff3-panel-muted border-b ff3-divider font-mono text-[11px] uppercase text-ink-secondary">
                        <th className="px-3 py-2">Song</th>
                        <th className="px-3 py-2">Required Harp (3D)</th>
                        <th className="px-3 py-2">Target</th>
                        <th className="px-3 py-2">Duration</th>
                        <th className="px-3 py-2">3D Remake Effect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y ff3-divider">
                      {BARD_SONGS_3D.map((song) => (
                        <tr
                          key={song.id}
                          id={song.id}
                          className={`scroll-mt-24 transition-colors hover:bg-violet-500/5 ${
                            focusedId === song.id ? 'ff3-target-highlight bg-violet-500/10' : ''
                          }`}
                        >
                          <td className="px-3 py-2 font-bold text-ink">{song.name}</td>
                          <td className="px-3 py-2 font-semibold text-ink">
                            {song.unlockRequirement}
                          </td>
                          <td className="px-3 py-2 text-ink-secondary">{song.target}</td>
                          <td className="px-3 py-2 font-mono text-ink-secondary">
                            {song.duration}
                          </td>
                          <td className="px-3 py-2 leading-relaxed text-ink-secondary">
                            {song.effect}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: EVOKER VS. SUMMONER */}
          {deepRefTab === 'summons' && (
            <div
              id="ff3-jobref-panel-summons"
              role="tabpanel"
              aria-labelledby="ff3-jobref-tab-summons"
              className="space-y-4"
            >
              <div
                id="ref-summons"
                className="ff3-prism-banner space-y-1 rounded-lg p-3 text-xs scroll-mt-24"
              >
                <p className="font-bold text-ink">
                  Evoker (50/50 White vs. Black) vs. Summoner &amp; Pixel Remaster Sage (100% High-Level)
                </p>
                <p className="leading-relaxed text-ink-secondary">
                  <strong className="text-ink">Evoker</strong> has a 50% chance for the White effect and a 50% chance for the Black effect each time you cast. Black effects that hit one enemy target the front enemy and take on bonuses from elemental rods.{' '}
                  <strong className="text-ink">Summoner and Sage</strong> always cast the high-level effect in Pixel Remaster. Buy Lv. 1–5 scrolls in Replito or Doga&apos;s Village. Earn Lv. 6–8 scrolls by defeating Odin, Leviathan, and Bahamut; Eureka sells replacements after all three are defeated.
                </p>
                <p className="leading-relaxed text-ink-secondary">
                  <span className="ff3-pill recovery-3d mr-1">3D Remake Note</span> Sage uses the same 50/50 effects as Evoker.
                </p>
              </div>

              <div className="overflow-x-auto rounded-md border ff3-divider">
                <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="ff3-panel-muted border-b ff3-divider font-mono text-[11px] uppercase text-ink-secondary">
                      <th className="px-3 py-2">Lv / Eidolon</th>
                      <th className="px-3 py-2">Scroll &amp; Price</th>
                      <th className="px-3 py-2">Evoker — White (50%)</th>
                      <th className="px-3 py-2">Evoker — Black (50%)</th>
                      <th className="px-3 py-2">Summoner &amp; Pixel Remaster Sage — High-Level (100%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y ff3-divider">
                    {SUMMON_EFFECT_TABLE.map((row) => (
                      <tr
                        key={row.id}
                        id={row.id}
                        className={`scroll-mt-24 transition-colors hover:bg-sky-500/5 ${
                          focusedId === row.id ? 'ff3-target-highlight bg-sky-500/10' : ''
                        }`}
                      >
                        <td className="px-3 py-2.5">
                          <span className="ff3-pill crystal-earth font-mono">
                            Lv.{row.level}
                          </span>
                          <div className="mt-1 font-bold text-ink">{row.eidolon}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-mono font-semibold text-crystal">
                            {row.spellName}
                          </div>
                          <div className="font-mono text-[11px] text-ink-muted">{row.cost}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-ink">{row.evokerWhite.name}</div>
                          <div className="text-ink-secondary">{row.evokerWhite.effect}</div>
                          <div className="mt-0.5 font-mono text-[11px] text-ink-muted">
                            {row.evokerWhite.powerOrHit}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-ink">{row.evokerBlack.name}</div>
                          <div className="text-ink-secondary">{row.evokerBlack.effect}</div>
                          <div className="mt-0.5 font-mono text-[11px] text-ink-muted">
                            {row.evokerBlack.powerOrHit}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-crystal">{row.highLevel.name}</div>
                          <div className="text-ink-secondary">{row.highLevel.effect}</div>
                          <div className="mt-0.5 font-mono text-[11px] font-semibold text-ink">
                            {row.highLevel.powerOrHit}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: LV.99 STAT & HP-VIT MATRIX */}
          {deepRefTab === 'stats' && (
            <div
              id="ff3-jobref-panel-stats"
              role="tabpanel"
              aria-labelledby="ff3-jobref-tab-stats"
              className="space-y-4"
            >
              <div id="ref-stats" className="grid gap-3 md:grid-cols-2 scroll-mt-24">
                <div className="ff3-panel space-y-2 p-3.5 text-xs">
                  <div className="flex items-center gap-2">
                    <HeartPulse className="h-4 w-4 text-crystal" aria-hidden="true" />
                    <h3 className="font-display text-sm font-bold text-ink">
                      HP Growth: How to Reach 9,999 HP
                    </h3>
                  </div>
                  <p className="leading-relaxed text-ink-secondary">
                    <strong className="text-ink">What You Keep:</strong>{' '}
                    {HP_GROWTH_AND_JL_RULES.hpRetentionRule}
                  </p>
                  <p className="rounded bg-sky-950/10 px-2.5 py-1.5 font-mono text-[11px] text-ink dark:bg-sky-300/15">
                    {HP_GROWTH_AND_JL_RULES.hpFormula}
                  </p>
                  <ul className="space-y-1.5 pt-1">
                    {HP_GROWTH_AND_JL_RULES.topHpJobs.map((hpJob) => (
                      <li key={hpJob.jobId} className="leading-relaxed text-ink-secondary">
                        <button
                          type="button"
                          onClick={() => handleJumpToJob(hpJob.jobId)}
                          className="font-bold text-crystal underline-offset-2 hover:underline"
                        >
                          {hpJob.jobName} (VIT {hpJob.lv99Vit})
                        </button>
                        : {hpJob.guidance}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="ff3-panel space-y-2 p-3.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-crystal" aria-hidden="true" />
                    <h3 className="font-display text-sm font-bold text-ink">
                      Job Level (1–99) Growth: Pixel Remaster vs. 3D Remake
                    </h3>
                  </div>
                  <p className="leading-relaxed text-ink-secondary">
                    <strong className="text-ink">Pixel Remaster:</strong>{' '}
                    {HP_GROWTH_AND_JL_RULES.prJobLevelRule}
                  </p>
                  <p className="leading-relaxed text-ink-secondary">
                    <strong className="text-ink">Actions That Count:</strong>{' '}
                    {HP_GROWTH_AND_JL_RULES.prActionNotes}
                  </p>
                  <div className="rounded border border-violet-700/40 bg-violet-500/10 p-2.5 dark:border-violet-300/40 dark:bg-violet-500/15">
                    <p className="leading-relaxed text-ink-secondary">
                      <span className="ff3-pill recovery-3d mr-1.5">3D Remake</span>
                      {HP_GROWTH_AND_JL_RULES.remake3dJobLevelRule}
                    </p>
                    <p className="mt-1 leading-relaxed text-ink-secondary">
                      <strong className="text-ink">Adjustment Phase:</strong>{' '}
                      {HP_GROWTH_AND_JL_RULES.remake3dAdjustmentRule}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-ink">
                  All 22 Pixel Remaster Jobs — Lv.99 Base Stats, MP Pools &amp; Equipment
                </h3>
                <div
                  className="flex flex-wrap items-center gap-1"
                  role="group"
                  aria-label="Sort Lv. 99 job stats"
                >
                  <span className="mr-1 text-xs font-semibold text-ink-muted">Sort:</span>
                  {STAT_SORT_KEYS.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      aria-pressed={statSort === s.key}
                      onClick={() => setStatSort(s.key)}
                      className={`ff3-btn px-2 py-1 text-[11px] ${
                        statSort === s.key ? 'ff3-btn-cerulean' : ''
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-md border ff3-divider">
                <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="ff3-panel-muted border-b ff3-divider font-mono text-[11px] uppercase text-ink-secondary">
                      <th className="px-2.5 py-2">Job</th>
                      <th className="px-2 py-2 text-center">STR</th>
                      <th className="px-2 py-2 text-center">AGI</th>
                      <th className="px-2 py-2 text-center">VIT</th>
                      <th className="px-2 py-2 text-center">INT</th>
                      <th className="px-2 py-2 text-center">SPR</th>
                      <th className="px-2.5 py-2">Lv.99 MP (Lv.1–8)</th>
                      <th className="px-2.5 py-2">Weapons</th>
                      <th className="px-2.5 py-2">Armor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y ff3-divider">
                    {sortedMatrixJobs.map((job) => (
                      <tr
                        key={`matrix-${job.id}`}
                        id={`stat-row-${job.id}`}
                        className={`scroll-mt-24 transition-colors hover:bg-sky-500/5 ${
                          focusedId === `stat-row-${job.id}`
                            ? 'ff3-target-highlight bg-sky-500/10'
                            : ''
                        }`}
                      >
                        <td className="px-2.5 py-2">
                          <button
                            type="button"
                            onClick={() => handleJumpToJob(job.id)}
                            className="font-bold text-crystal underline-offset-2 hover:underline"
                          >
                            {job.name}
                          </button>
                          <div className="text-[10px] text-ink-muted">{job.crystal}</div>
                        </td>
                        {(['str', 'agi', 'vit', 'int', 'spr'] as const).map((statKey) => {
                          const val = job.lv99Stats[statKey];
                          return (
                            <td
                              key={`${job.id}-m-${statKey}`}
                              className={`px-2 py-2 text-center font-mono ${
                                val === 99
                                  ? 'font-extrabold text-crystal'
                                  : 'font-medium text-ink'
                              }`}
                            >
                              {val}
                            </td>
                          );
                        })}
                        <td className="px-2.5 py-2 font-mono text-[11px] text-ink-secondary">
                          {job.lv99Mp ?? '—'}
                        </td>
                        <td className="px-2.5 py-2 text-ink-secondary">{job.equippableWeapons}</td>
                        <td className="px-2.5 py-2 text-ink-secondary">{job.equippableArmor}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: 3D REMAKE LV.99 MASTERY (ALL 23 ITEMS) */}
          {deepRefTab === 'mastery3d' && (
            <div
              id="ff3-jobref-panel-mastery3d"
              role="tabpanel"
              aria-labelledby="ff3-jobref-tab-mastery3d"
              className="space-y-4"
            >
              <div
                id="ref-mastery3d"
                className="rounded-lg border border-violet-700/50 bg-violet-500/10 p-3 text-xs dark:border-violet-300/55 dark:bg-violet-500/15 scroll-mt-24"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="ff3-pill recovery-3d">3D Remake Only — Not in Pixel Remaster</span>
                  <strong className="text-ink">
                    All 23 Legendary Smith Lv.99 Mastery Items &amp; Mastery Cards
                  </strong>
                </div>
                <p className="mt-1.5 leading-relaxed text-ink-secondary">
                  After completing Princess Sara&apos;s Pendant &amp; Cid&apos;s Orichalcum (Ultima Weapon) Mognet quests in the 3D Remake (DS / PSP / Steam 3D / Mobile), speaking to the wandering <strong className="text-ink">Legendary Smith</strong> with any job at <strong className="text-ink">Job Level 99</strong> awards its exclusive Mastery Item and Mastery Card (required to unlock the <strong className="text-ink">??? Cave</strong> &amp; Iron Giant superboss). Includes 3D starter <strong className="text-ink">Freelancer</strong> + all 22 Core Jobs.
                </p>
              </div>

              <div className="overflow-x-auto rounded-md border border-violet-700/40 dark:border-violet-300/40">
                <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="ff3-panel-muted border-b ff3-divider font-mono text-[11px] uppercase text-ink-secondary">
                      <th className="px-2.5 py-2">#</th>
                      <th className="px-3 py-2">Job (3D Crystal)</th>
                      <th className="px-3 py-2">Mastery Card</th>
                      <th className="px-3 py-2">Mastery Item</th>
                      <th className="px-3 py-2">Slot</th>
                      <th className="px-3 py-2">Stats &amp; Special Effects</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y ff3-divider">
                    {MASTERY_3D_ITEMS.map((entry, idx) => {
                      const linkedJobId = entry.jobId;
                      return (
                      <tr
                        key={entry.id}
                        id={entry.id}
                        className={`scroll-mt-24 transition-colors hover:bg-violet-500/5 ${
                          focusedId === entry.id ? 'ff3-target-highlight bg-violet-500/10' : ''
                        }`}
                      >
                        <td className="px-2.5 py-2 font-mono text-ink-muted">{idx}</td>
                        <td className="px-3 py-2">
                          {linkedJobId ? (
                            <button
                              type="button"
                              onClick={() => handleJumpToJob(linkedJobId)}
                              className="font-bold text-crystal underline-offset-2 hover:underline"
                            >
                              {entry.jobName}
                            </button>
                          ) : (
                            <span className="font-bold text-ink">{entry.jobName}</span>
                          )}
                          <div className="text-[10px] text-ink-muted">{entry.crystal3d}</div>
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-ink-secondary">
                          {entry.card}
                        </td>
                        <td className="px-3 py-2 font-bold text-ink">{entry.item}</td>
                        <td className="px-3 py-2 text-ink-secondary">{entry.slot}</td>
                        <td className="px-3 py-2 text-ink-secondary">
                          <div>{entry.stats}</div>
                          {entry.note && (
                            <div className="mt-0.5 text-[11px] italic text-ink-muted">
                              {entry.note}
                            </div>
                          )}
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Curated Party Presets */}
      <section className="ff3-window overflow-hidden" aria-label="Curated party presets">
        <div className="ff3-window-header flex flex-wrap items-center justify-between gap-2 px-3.5 py-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-sky-200" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-white">
              Suggested Parties
            </h2>
          </div>
          <span className="font-mono text-[11px] text-sky-200">
            {PARTY_PRESETS.length} lineups
          </span>
        </div>

        <div className="grid gap-3 p-4 md:grid-cols-2 sm:p-5">
          {PARTY_PRESETS.map((preset) => (
            <article
              key={preset.id}
              id={preset.id}
              className={`ff3-panel flex min-w-0 flex-col gap-2.5 p-4 scroll-mt-24 ${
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
