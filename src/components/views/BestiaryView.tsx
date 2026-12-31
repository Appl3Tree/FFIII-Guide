import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckSquare,
  Flame,
  Search,
  Sparkles,
  Square,
  Swords,
} from 'lucide-react';
import { BESTIARY } from '../../data/bestiary';
import { resolveSpoilerText } from '../../lib/spoiler';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { SpoilerText } from '../ui/SpoilerText';

interface BestiaryViewProps {
  checked: Record<string, boolean>;
  spoilerSafe: boolean;
  highlightId?: string | null;
  highlightNonce?: number;
  onToggleChecked: (id: string, value?: boolean) => void;
  onSetManyChecked: (ids: readonly string[], value: boolean) => void;
}

export function BestiaryView({
  checked,
  spoilerSafe,
  highlightId,
  highlightNonce = 0,
  onToggleChecked,
  onSetManyChecked,
}: BestiaryViewProps) {
  const [query, setQuery] = useState('');
  const [actFilter, setActFilter] = useState<'all' | 1 | 2 | 3 | 4>('all');
  const [tagFilter, setTagFilter] = useState<
    'all' | 'missable' | 'rare' | 'bosses' | 'drops' | 'remaining' | 'done'
  >('all');
  const [focusedEntryId, setFocusedEntryId] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    if (!highlightId) return;
    const normalized = highlightId.replace(/^#/, '').padStart(3, '0');
    const matched = BESTIARY.find(
      (entry) =>
        entry.id === highlightId ||
        entry.no === highlightId ||
        entry.no === normalized,
    );
    if (!matched) return;
    setFocusedEntryId(matched.id);
    setActFilter('all');
    setTagFilter('all');
    setQuery('');
    const timerId = window.setTimeout(() => {
      document.getElementById(matched.id)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 40);
    return () => window.clearTimeout(timerId);
  }, [highlightId, highlightNonce]);

  const stats = useMemo(() => {
    const done = BESTIARY.filter((m) => Boolean(checked[m.id])).length;
    const bosses = BESTIARY.filter((m) => m.isBoss);
    const bossesDone = bosses.filter((m) => Boolean(checked[m.id])).length;
    const missables = BESTIARY.filter((m) => m.isMissable);
    const remainingMissables = missables.filter((m) => !checked[m.id]);
    const rares = BESTIARY.filter((m) => m.isRare);
    const remainingRares = rares.filter((m) => !checked[m.id]);
    return {
      done,
      total: BESTIARY.length,
      percent: Math.round((done / Math.max(BESTIARY.length, 1)) * 100),
      bossesDone,
      bossesTotal: bosses.length,
      missables,
      remainingMissables,
      rares,
      remainingRares,
    };
  }, [checked]);

  const haystacks = useMemo(() => {
    const map = new Map<string, string>();
    for (const entry of BESTIARY) {
      const searchableName = spoilerSafe
        ? entry.name
        : `${entry.name} ${entry.spoilerName ?? ''}`;
      const dropsText = entry.drops.map((d) => `${d.kind} ${d.item}`).join(' ');
      map.set(
        entry.id,
        `${entry.no} ${searchableName} ${entry.locations} ${entry.weaknesses} ${entry.elementalResistances} ${entry.statusImmunities} ${dropsText} ${entry.missableCutoff ?? ''} ${entry.notes}`.toLowerCase(),
      );
    }
    return map;
  }, [spoilerSafe]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase().replace(/^#/, '');
    return BESTIARY.filter((entry) => {
      if (actFilter !== 'all' && entry.act !== actFilter) return false;
      if (tagFilter === 'missable' && !entry.isMissable) return false;
      if (tagFilter === 'rare' && !entry.isRare) return false;
      if (tagFilter === 'bosses' && !entry.isBoss) return false;
      if (tagFilter === 'drops' && entry.drops.length === 0) return false;
      if (tagFilter === 'remaining' && checked[entry.id]) return false;
      if (tagFilter === 'done' && !checked[entry.id]) return false;
      if (!q) return true;
      return haystacks.get(entry.id)?.includes(q) ?? false;
    });
  }, [deferredQuery, actFilter, tagFilter, checked, haystacks]);

  const visibleIds = useMemo(() => filtered.map((e) => e.id), [filtered]);

  return (
    <div className="space-y-6">
      {/* Header & Progress */}
      <section className="ff3-window overflow-hidden">
        <div className="ff3-window-header px-3.5 py-4 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
                Bestiary Tracker (225 Pixel Remaster Entries)
              </h1>
              <p className="mt-1 text-xs text-sky-100 sm:text-sm">
                Complete #001 Goblin through{' '}
                {spoilerSafe ? '#225 Final Boss' : '#225 Cloud of Darkness'} reference—20 permanent-risk missables plus Crystal Tower #185–#187 Dragon Onion drop tables.
              </p>
            </div>
            <div className="rounded bg-black/30 px-3 py-1.5 text-right font-mono text-xs text-sky-200">
              <div className="text-sm font-bold text-white">
                {stats.done} / {stats.total} ({stats.percent}%)
              </div>
              <div>
                Missables {stats.missables.length - stats.remainingMissables.length}/
                {stats.missables.length} · Bosses {stats.bossesDone}/{stats.bossesTotal}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <progress
            className="ff3-progress ff3-progress-crystal"
            value={stats.done}
            max={Math.max(stats.total, 1)}
            aria-label="Bestiary completion"
          />

          {/* Permanent Missables & Rare Dragons Watch */}
          {(stats.remainingMissables.length > 0 || stats.remainingRares.length > 0) && (
            <div className="grid gap-3 lg:grid-cols-2">
              {stats.remainingMissables.length > 0 && (
                <div className="ff3-gate-cutoff rounded-md p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 font-bold text-ink">
                      <AlertTriangle
                        className="h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300"
                        aria-hidden="true"
                      />
                      <span>
                        Permanent Missables Still Unlogged ({stats.remainingMissables.length}/
                        {stats.missables.length})
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setTagFilter('missable')}
                      className="ff3-btn px-2.5 py-1 text-xs"
                    >
                      Filter 20 Missable
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {stats.remainingMissables.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setFocusedEntryId(m.id);
                          setActFilter('all');
                          setTagFilter('all');
                          setQuery(m.no);
                        }}
                        className="min-h-6 rounded border border-rose-700/50 bg-rose-600/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-ink hover:bg-rose-600/25 dark:border-rose-300/50 dark:text-rose-100"
                      >
                        #{m.no} {resolveSpoilerText(m.name, m.spoilerName, spoilerSafe, false)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {stats.remainingRares.length > 0 && (
                <div className="ff3-gate-pending rounded-md p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 font-bold text-ink">
                      <Sparkles
                        className="h-4 w-4 shrink-0 text-amber-800 dark:text-amber-300"
                        aria-hidden="true"
                      />
                      <span>Rare Spawns &amp; Dragons Still Needed ({stats.remainingRares.length})</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setTagFilter('rare')}
                      className="ff3-btn px-2.5 py-1 text-xs"
                    >
                      Filter Rare Dragons
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {stats.remainingRares.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setFocusedEntryId(r.id);
                          setActFilter('all');
                          setTagFilter('all');
                          setQuery(r.no);
                        }}
                        className="min-h-6 rounded border border-amber-700/50 bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-ink hover:bg-amber-500/25 dark:border-amber-300/50 dark:text-amber-100"
                      >
                        #{r.no} {resolveSpoilerText(r.name, r.spoilerName, spoilerSafe, false)}
                        {r.rareRate ? ` (${r.rareRate})` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Search & Act Filters */}
          <div className="flex flex-wrap items-center gap-2 border-t ff3-divider pt-3">
            <div className="relative min-w-[200px] flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search #185, Yellow Dragon, Onion Sword, Hein, Garuda, Sea Dragon, Nepto..."
                className="ff3-input pl-9"
                aria-label="Search 225 bestiary entries"
              />
            </div>

            <div
              className="flex flex-wrap items-center gap-1"
              role="group"
              aria-label="Filter bestiary by Act"
            >
              {(['all', 1, 2, 3, 4] as const).map((act) => (
                <button
                  key={String(act)}
                  type="button"
                  aria-pressed={actFilter === act}
                  onClick={() => setActFilter(act)}
                  className={`ff3-btn px-2.5 py-1.5 text-xs ${actFilter === act ? 'ff3-btn-cerulean' : ''}`}
                >
                  {act === 'all' ? 'All Acts' : `Act ${act}`}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter Pills & Bulk Check */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter bestiary by category"
            >
              {(
                [
                  ['all', 'All'],
                  ['missable', '20 Missable'],
                  ['rare', 'Rare Dragons'],
                  ['bosses', 'Bosses'],
                  ['drops', 'Drops / Steals'],
                  ['remaining', 'Remaining'],
                  ['done', 'Logged'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={tagFilter === key}
                  onClick={() => setTagFilter(key)}
                  className={`ff3-btn px-2.5 py-1 text-xs ${
                    tagFilter === key
                      ? key === 'missable'
                        ? 'ff3-btn-danger'
                        : 'ff3-btn-primary'
                      : ''
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {visibleIds.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSetManyChecked(visibleIds, true)}
                  className="ff3-btn px-2.5 py-1 text-xs"
                  title="Mark all currently filtered monsters as logged"
                >
                  <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mark {visibleIds.length} Shown</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetManyChecked(visibleIds, false)}
                  className="ff3-btn px-2.5 py-1 text-xs"
                  title="Uncheck all currently filtered monsters"
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear Shown</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bestiary Grid */}
      {filtered.length === 0 ? (
        <div className="ff3-window p-8 text-center">
          <BookOpen className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
          <p className="mt-2 font-display text-base font-bold text-ink">
            No bestiary entries match your filter.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((entry) => {
            const steals = entry.drops.filter((d) => d.kind === 'steal');
            const drops = entry.drops.filter((d) => d.kind === 'drop');

            return (
              <article
                key={entry.id}
                id={entry.id}
                data-bestiary-no={entry.no}
                className={`ff3-window flex flex-col gap-2.5 p-3.5 scroll-mt-24 ${
                  focusedEntryId === entry.id ? 'ff3-target-highlight' : ''
                }`}
              >
                <CheckBoxRow
                  id={`chk-${entry.id}`}
                  checked={Boolean(checked[entry.id])}
                  onToggle={() => onToggleChecked(entry.id)}
                  monoTag={`#${entry.no}`}
                  label={
                    <SpoilerText
                      safeText={entry.name}
                      spoilerText={entry.spoilerName}
                      spoilerSafe={spoilerSafe}
                    />
                  }
                  badge={
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-sky-950/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-secondary dark:bg-white/10 dark:text-sky-200">
                        Act {entry.act}
                      </span>
                      {entry.isMissable && (
                        <span className="ff3-pill recovery-missable">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          <span>Missable</span>
                        </span>
                      )}
                      {entry.isBoss && (
                        <span className="ff3-pill crystal-fire">
                          <Swords className="h-3 w-3" aria-hidden="true" />
                          <span>Boss</span>
                        </span>
                      )}
                      {entry.isRare && (
                        <span className="ff3-pill recovery-saronia">
                          <Flame className="h-3 w-3" aria-hidden="true" />
                          <span>Rare{entry.rareRate ? ` · ${entry.rareRate}` : ''}</span>
                        </span>
                      )}
                    </span>
                  }
                />

                {/* Missable Cutoff Warning */}
                {entry.isMissable && entry.missableCutoff && (
                  <p className="rounded border border-rose-700/45 bg-rose-700/10 px-2.5 py-1 text-xs font-semibold text-rose-950 dark:border-rose-400/45 dark:bg-rose-500/20 dark:text-rose-100">
                    Cutoff: {entry.missableCutoff}
                  </p>
                )}

                {/* 5-Column Stat Strip (grid-cols-3 sm:grid-cols-5, col-span-2 sm:col-span-1 on Gil) */}
                <dl className="grid grid-cols-3 gap-1.5 text-center font-mono text-xs sm:grid-cols-5">
                  <div className="ff3-panel-muted p-1.5">
                    <dt className="text-[10px] uppercase text-ink-muted">HP</dt>
                    <dd className="font-bold text-ink">{entry.hp}</dd>
                  </div>
                  <div className="ff3-panel-muted p-1.5">
                    <dt className="text-[10px] uppercase text-ink-muted">ATK</dt>
                    <dd className="font-bold text-ink">{entry.attack}</dd>
                  </div>
                  <div className="ff3-panel-muted p-1.5">
                    <dt className="text-[10px] uppercase text-ink-muted">DEF</dt>
                    <dd className="font-bold text-ink">{entry.defense}</dd>
                  </div>
                  <div className="ff3-panel-muted col-span-2 p-1.5 sm:col-span-1">
                    <dt className="text-[10px] uppercase text-ink-muted">Gil</dt>
                    <dd className="font-bold text-amber-accent">
                      {entry.gil.toLocaleString('en-US')}
                    </dd>
                  </div>
                  <div className="ff3-panel-muted p-1.5">
                    <dt className="text-[10px] uppercase text-ink-muted">EXP</dt>
                    <dd className="font-bold text-ink">{entry.exp.toLocaleString('en-US')}</dd>
                  </div>
                </dl>

                {/* Separated Weaknesses / Elemental Resists / Status Immunities */}
                <div className="space-y-1 px-0.5 text-xs">
                  <p className="text-ink-secondary">
                    <strong className="text-orange-800 dark:text-orange-300">Weaknesses:</strong>{' '}
                    {entry.weaknesses}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-sky-800 dark:text-sky-300">Elemental Resists:</strong>{' '}
                    {entry.elementalResistances}
                  </p>
                  <p className="text-ink-secondary">
                    <strong className="text-purple-800 dark:text-purple-300">
                      Status Immunities:
                    </strong>{' '}
                    {entry.statusImmunities}
                  </p>
                </div>

                {/* Structured Drops & Steals */}
                <div className="space-y-1 px-0.5 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <strong className="text-ink">Drops:</strong>
                    {drops.length > 0 ? (
                      drops.map((d) => (
                        <span
                          key={`${entry.id}-drop-${d.item}`}
                          className="rounded border border-sky-700/40 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink dark:border-sky-300/40 dark:bg-sky-400/15 dark:text-sky-100"
                        >
                          {d.item}
                        </span>
                      ))
                    ) : (
                      <span className="text-ink-muted">None</span>
                    )}
                  </div>

                  {steals.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <strong className="text-ink">Steal:</strong>
                      {steals.map((s) => (
                        <span
                          key={`${entry.id}-steal-${s.item}`}
                          className="rounded border border-emerald-700/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink dark:border-emerald-300/40 dark:bg-emerald-400/15 dark:text-emerald-100"
                        >
                          {s.item}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-auto space-y-1 border-t ff3-divider pt-2 text-xs">
                  <p className="text-ink-secondary">
                    <strong className="text-ink">Locations:</strong> {entry.locations}
                  </p>
                  <p className="text-ink-muted">{entry.notes}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
