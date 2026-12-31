import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Coins, Search, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { MAGIC_SPELLS, TOWN_SHOPS } from '../../data/magicAndShops';
import type { GuidePlatform, MagicSpell, TownShopEntry } from '../../types/guide';
import { CheckBoxRow } from '../ui/CheckBoxRow';

interface MagicAndShopsViewProps {
  checked: Record<string, boolean>;
  platform: GuidePlatform;
  highlightId?: string | null;
  highlightNonce?: number;
  onToggleChecked: (id: string, value?: boolean) => void;
}

const MAGIC_TABS = ['spells', 'shops'] as const;
const SPELL_LEVELS: readonly MagicSpell['level'][] = [1, 2, 3, 4, 5, 6, 7, 8];
const SHOP_REGIONS: readonly TownShopEntry['region'][] = [
  'Floating Continent',
  'Surface World',
  'Saronia',
  'Endgame',
];

const SCHOOL_BADGE: Record<MagicSpell['school'], { label: string; className: string }> = {
  white: { label: 'White', className: 'crystal-wind' },
  black: { label: 'Black', className: 'crystal-darkness' },
  summon: { label: 'Summon', className: 'crystal-earth' },
};

export function MagicAndShopsView({
  checked,
  platform,
  highlightId,
  highlightNonce = 0,
  onToggleChecked,
}: MagicAndShopsViewProps) {
  const [activeTab, setActiveTab] = useState<'spells' | 'shops'>('spells');
  const [query, setQuery] = useState('');
  const [school, setSchool] = useState<'all' | MagicSpell['school']>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | MagicSpell['level']>('all');
  const [recommendedOnly, setRecommendedOnly] = useState(false);
  const [remainingOnly, setRemainingOnly] = useState(false);
  const [regionFilter, setRegionFilter] = useState<'all' | TownShopEntry['region']>('all');
  const [selectedTownId, setSelectedTownId] = useState<string>('all');
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!highlightId) return;
    const matchedTown = TOWN_SHOPS.find(
      (t) =>
        t.id === highlightId || t.town.toLowerCase() === highlightId.toLowerCase(),
    );
    if (matchedTown) {
      setActiveTab('shops');
      setQuery('');
      setRegionFilter('all');
      setSelectedTownId(matchedTown.id);
      setFocusedId(matchedTown.id);
      const timerId = window.setTimeout(() => {
        document.getElementById(matchedTown.id)?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 40);
      return () => window.clearTimeout(timerId);
    }

    const matchedSpell = MAGIC_SPELLS.find(
      (s) => s.id === highlightId || s.name.toLowerCase() === highlightId.toLowerCase(),
    );
    if (matchedSpell) {
      setActiveTab('spells');
      setQuery('');
      setSchool('all');
      setLevelFilter('all');
      setRecommendedOnly(false);
      setRemainingOnly(false);
      setFocusedId(matchedSpell.id);
      const timerId = window.setTimeout(() => {
        document.getElementById(matchedSpell.id)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 40);
      return () => window.clearTimeout(timerId);
    }
  }, [highlightId, highlightNonce]);

  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % MAGIC_TABS.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + MAGIC_TABS.length) % MAGIC_TABS.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = MAGIC_TABS.length - 1;
    }
    if (nextIdx === null) return;
    e.preventDefault();
    const nextTab = MAGIC_TABS[nextIdx];
    if (nextTab) {
      setActiveTab(nextTab);
      tabRefs.current[nextIdx]?.focus();
    }
  }

  const counts = useMemo(() => {
    const white = MAGIC_SPELLS.filter((s) => s.school === 'white');
    const black = MAGIC_SPELLS.filter((s) => s.school === 'black');
    const summon = MAGIC_SPELLS.filter((s) => s.school === 'summon');
    return {
      totalDone: MAGIC_SPELLS.filter((s) => Boolean(checked[s.id])).length,
      whiteDone: white.filter((s) => Boolean(checked[s.id])).length,
      blackDone: black.filter((s) => Boolean(checked[s.id])).length,
      summonDone: summon.filter((s) => Boolean(checked[s.id])).length,
      whiteTotal: white.length,
      blackTotal: black.length,
      summonTotal: summon.length,
    };
  }, [checked]);

  const spellHaystacks = useMemo(() => {
    const map = new Map<string, string>();
    for (const spell of MAGIC_SPELLS) {
      map.set(
        spell.id,
        `lv.${spell.level} level ${spell.level} ${spell.name} ${spell.school} ${spell.town} ${spell.cost} ${spell.effect} ${spell.jobs}`.toLowerCase(),
      );
    }
    return map;
  }, []);

  const townHaystacks = useMemo(() => {
    const map = new Map<string, string>();
    for (const shop of TOWN_SHOPS) {
      const parts = [
        shop.town,
        shop.region,
        ...shop.weapons.map((w) => `${w.name} ${w.note ?? ''}`),
        ...shop.armor.map((a) => `${a.name} ${a.note ?? ''}`),
        ...shop.items.map((it) => `${it.name} ${it.note ?? ''}`),
        ...shop.magic.map((m) => `${m.name} ${m.school} lv.${m.level}`),
      ];
      map.set(shop.id, parts.join(' ').toLowerCase());
    }
    return map;
  }, []);

  const filteredSpells = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return MAGIC_SPELLS.filter((spell) => {
      if (school !== 'all' && spell.school !== school) return false;
      if (levelFilter !== 'all' && spell.level !== levelFilter) return false;
      if (recommendedOnly && !spell.recommended) return false;
      if (remainingOnly && checked[spell.id]) return false;
      if (!q) return true;
      return spellHaystacks.get(spell.id)?.includes(q) ?? false;
    });
  }, [deferredQuery, school, levelFilter, recommendedOnly, remainingOnly, checked, spellHaystacks]);

  const visibleTowns = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return TOWN_SHOPS.filter((shop) => {
      if (regionFilter !== 'all' && shop.region !== regionFilter) return false;
      if (selectedTownId !== 'all' && shop.id !== selectedTownId) return false;
      if (!q) return true;
      return townHaystacks.get(shop.id)?.includes(q) ?? false;
    });
  }, [deferredQuery, regionFilter, selectedTownId, townHaystacks]);

  return (
    <div className="space-y-6">
      {/* Header Window */}
      <section className="ff3-window overflow-hidden">
        <div className="ff3-window-header flex flex-wrap items-center justify-between gap-3 px-3.5 py-4 sm:px-5">
          <div className="space-y-1">
            <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
              Magic Spells (56) &amp; Town / Eureka Shops
            </h1>
            <p className="text-xs text-sky-100 sm:text-sm">
              All 24 White, 24 Black, and 8 Summon spells plus every Pixel Remaster town vendor and Eureka hidden shop.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Magic spells or Town shops"
          >
            <button
              id="ff3-magic-tab-spells"
              ref={(el) => {
                tabRefs.current[0] = el;
              }}
              type="button"
              role="tab"
              aria-selected={activeTab === 'spells'}
              aria-controls="ff3-magic-panel-spells"
              tabIndex={activeTab === 'spells' ? 0 : -1}
              onClick={() => setActiveTab('spells')}
              onKeyDown={(e) => handleTabKeyDown(e, 0)}
              className={`ff3-rail-btn ${activeTab === 'spells' ? 'ff3-rail-btn-active' : ''}`}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>56 Magic Spells</span>
            </button>
            <button
              id="ff3-magic-tab-shops"
              ref={(el) => {
                tabRefs.current[1] = el;
              }}
              type="button"
              role="tab"
              aria-selected={activeTab === 'shops'}
              aria-controls="ff3-magic-panel-shops"
              tabIndex={activeTab === 'shops' ? 0 : -1}
              onClick={() => setActiveTab('shops')}
              onKeyDown={(e) => handleTabKeyDown(e, 1)}
              className={`ff3-rail-btn ${activeTab === 'shops' ? 'ff3-rail-btn-active' : ''}`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Town &amp; Eureka Shops ({TOWN_SHOPS.length})</span>
            </button>
          </div>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {/* Casting & Summon Behavior Callout */}
          <div className="ff3-panel-muted space-y-1.5 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="font-display text-sm text-ink">
                {platform === '3d-remake'
                  ? 'Pixel Remaster Magic Tiers & Summons (vs. 3D Remake)'
                  : 'Pixel Remaster Magic Tiers & Summon Rules'}
              </strong>
              <span className="font-mono font-bold text-crystal">
                White {counts.whiteDone}/{counts.whiteTotal} · Black {counts.blackDone}/{counts.blackTotal} · Summons {counts.summonDone}/{counts.summonTotal}
              </span>
            </div>
            <p className="leading-relaxed text-ink-secondary">
              <strong className="text-ink">Red Mage</strong> casts Lv.1–5 White/Black;{' '}
              <strong className="text-ink">White/Black Mage</strong> cast Lv.1–7;{' '}
              <strong className="text-ink">Devout</strong> (White), <strong className="text-ink">Magus</strong> (Black), and{' '}
              <strong className="text-ink">Sage</strong> (White + Black + Summon) unlock Lv.8 magic from Eureka.{' '}
              <strong className="text-ink">Evoker</strong> randomly rolls a summon&apos;s White or Black effect, while{' '}
              <strong className="text-ink">Summoner &amp; Sage</strong> cast the guaranteed high-tier Combination effect. Eureka&apos;s duplicate summon shop unlocks only after defeating Odin, Leviathan, and Bahamut.
            </p>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink-secondary">Spell Collection Progress</span>
              <span className="font-mono font-bold text-ink">
                {counts.totalDone} / {MAGIC_SPELLS.length}
              </span>
            </div>
            <progress
              className="ff3-progress ff3-progress-crystal"
              value={counts.totalDone}
              max={Math.max(MAGIC_SPELLS.length, 1)}
              aria-label="Magic spells collected"
            />
          </div>

          {/* Search & Tab-Specific Filters */}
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
                placeholder={
                  activeTab === 'spells'
                    ? 'Search Curaja, Flare, Bahamur, Mini, Toad, Eureka, or Doga\'s Village...'
                    : 'Search town, Eureka secret shop, Shuriken, Crystal Mail, or spell stock...'
                }
                className="ff3-input pl-9"
                aria-label="Filter magic spells or town shops"
              />
            </div>

            {activeTab === 'spells' ? (
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Filter spells by school"
              >
                {(
                  [
                    ['all', `All (${MAGIC_SPELLS.length})`],
                    ['white', `White (${counts.whiteTotal})`],
                    ['black', `Black (${counts.blackTotal})`],
                    ['summon', `Summons (${counts.summonTotal})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={school === key}
                    onClick={() => setSchool(key)}
                    className={`ff3-btn px-2.5 py-1.5 text-xs ${school === key ? 'ff3-btn-cerulean' : ''}`}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={recommendedOnly}
                  onClick={() => setRecommendedOnly((prev) => !prev)}
                  className={`ff3-btn px-2.5 py-1.5 text-xs ${recommendedOnly ? 'ff3-btn-primary' : ''}`}
                >
                  <Star className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Core Picks</span>
                </button>
                <button
                  type="button"
                  aria-pressed={remainingOnly}
                  onClick={() => setRemainingOnly((prev) => !prev)}
                  className={`ff3-btn px-2.5 py-1.5 text-xs ${remainingOnly ? 'ff3-btn-primary' : ''}`}
                >
                  <span>Remaining</span>
                </button>
              </div>
            ) : (
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Filter town shops by region"
              >
                <button
                  type="button"
                  aria-pressed={regionFilter === 'all' && selectedTownId === 'all'}
                  onClick={() => {
                    setRegionFilter('all');
                    setSelectedTownId('all');
                  }}
                  className={`ff3-btn px-2.5 py-1.5 text-xs ${
                    regionFilter === 'all' && selectedTownId === 'all' ? 'ff3-btn-cerulean' : ''
                  }`}
                >
                  All Regions
                </button>
                {SHOP_REGIONS.map((region) => (
                  <button
                    key={region}
                    type="button"
                    aria-pressed={regionFilter === region}
                    onClick={() => {
                      setSelectedTownId('all');
                      setRegionFilter(region);
                    }}
                    className={`ff3-btn px-2.5 py-1.5 text-xs ${regionFilter === region ? 'ff3-btn-cerulean' : ''}`}
                  >
                    {region}
                  </button>
                ))}
              </div>
            )}
          </div>

          {activeTab === 'spells' && (
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter spells by level">
              <button
                type="button"
                aria-pressed={levelFilter === 'all'}
                onClick={() => setLevelFilter('all')}
                className={`ff3-btn px-2.5 py-1 text-xs ${levelFilter === 'all' ? 'ff3-btn-cerulean' : ''}`}
              >
                All Levels
              </button>
              {SPELL_LEVELS.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  aria-pressed={levelFilter === lv}
                  onClick={() => setLevelFilter(lv)}
                  className={`ff3-btn px-2 py-1 font-mono text-xs ${levelFilter === lv ? 'ff3-btn-primary' : ''}`}
                >
                  Lv.{lv}
                </button>
              ))}
            </div>
          )}

          {activeTab === 'shops' && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Jump to town shop">
              <button
                type="button"
                aria-pressed={selectedTownId === 'all'}
                onClick={() => setSelectedTownId('all')}
                className={`ff3-btn px-2.5 py-1 text-xs ${selectedTownId === 'all' ? 'ff3-btn-primary' : ''}`}
              >
                All Towns
              </button>
              {TOWN_SHOPS.map((shop) => (
                <button
                  key={shop.id}
                  type="button"
                  aria-pressed={selectedTownId === shop.id}
                  onClick={() => {
                    setRegionFilter('all');
                    setSelectedTownId((prev) => (prev === shop.id ? 'all' : shop.id));
                  }}
                  className={`ff3-btn px-2.5 py-1 text-xs ${selectedTownId === shop.id ? 'ff3-btn-primary' : ''}`}
                >
                  {shop.town}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Active Panel */}
      {activeTab === 'spells' ? (
        <div
          id="ff3-magic-panel-spells"
          role="tabpanel"
          aria-labelledby="ff3-magic-tab-spells"
          className="grid gap-3 md:grid-cols-2"
        >
          {filteredSpells.length === 0 ? (
            <div className="ff3-window col-span-full p-8 text-center">
              <Sparkles className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
              <p className="mt-2 font-display text-base font-bold text-ink">
                No magic spells match your filter.
              </p>
            </div>
          ) : (
            filteredSpells.map((spell) => {
              const badge = SCHOOL_BADGE[spell.school];
              return (
                <article
                  key={spell.id}
                  id={spell.id}
                  className={`ff3-window flex flex-col gap-2.5 p-4 scroll-mt-24 ${
                    focusedId === spell.id ? 'ff3-target-highlight' : ''
                  }`}
                >
                  <CheckBoxRow
                    id={`chk-${spell.id}`}
                    checked={Boolean(checked[spell.id])}
                    onToggle={() => onToggleChecked(spell.id)}
                    monoTag={`Lv.${spell.level}`}
                    label={spell.name}
                    badge={
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        <span className={`ff3-pill ${badge.className}`}>{badge.label}</span>
                        <span className="font-mono text-xs font-bold text-amber-accent">
                          {spell.cost}
                        </span>
                        {spell.recommended && (
                          <span className="ff3-pill recovery-saronia">
                            <Star className="h-3 w-3" aria-hidden="true" />
                            <span>Core Pick</span>
                          </span>
                        )}
                      </span>
                    }
                  />

                  <p className="px-1 text-xs leading-relaxed text-ink-secondary">{spell.effect}</p>
                  <div className="mt-auto space-y-1 border-t ff3-divider px-1 pt-2 text-xs">
                    <p className="text-ink-muted">
                      <strong className="text-ink">Where to Get It:</strong> {spell.town}
                    </p>
                    <p className="text-ink-muted">
                      <strong className="text-ink">Casters:</strong> {spell.jobs}
                    </p>
                  </div>
                </article>
              );
            })
          )}
        </div>
      ) : (
        <div
          id="ff3-magic-panel-shops"
          role="tabpanel"
          aria-labelledby="ff3-magic-tab-shops"
          className="space-y-4"
        >
          {visibleTowns.length === 0 ? (
            <div className="ff3-window p-8 text-center">
              <ShoppingBag className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
              <p className="mt-2 font-display text-base font-bold text-ink">
                No town shops match your filter.
              </p>
            </div>
          ) : (
            visibleTowns.map((shop) => (
              <article
                key={shop.id}
                id={shop.id}
                className={`ff3-window overflow-hidden scroll-mt-24 ${
                  focusedId === shop.id ? 'ff3-target-highlight' : ''
                }`}
              >
                <div className="ff3-window-header flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Coins className="h-4 w-4 text-sky-200" aria-hidden="true" />
                    <h2 className="font-display text-base font-bold text-white">{shop.town}</h2>
                    <span className="rounded bg-white/15 px-2 py-0.5 font-mono text-[11px] text-sky-100">
                      Act {shop.act}
                    </span>
                  </div>
                  <span className="rounded-full bg-black/30 px-2.5 py-0.5 font-mono text-[11px] font-bold text-sky-200">
                    {shop.region}
                  </span>
                </div>

                <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 sm:p-5">
                  {(
                    [
                      ['Weapons', shop.weapons],
                      ['Armor & Shields', shop.armor],
                      ['Items', shop.items],
                    ] as const
                  ).map(([title, list]) => (
                    <div key={`${shop.id}-${title}`} className="ff3-panel space-y-2 p-3">
                      <h3 className="border-b ff3-divider pb-1 font-display text-xs font-bold uppercase tracking-wider text-crystal">
                        {title}
                      </h3>
                      {list.length === 0 ? (
                        <p className="text-xs text-ink-muted">Not stocked here.</p>
                      ) : (
                        <ul className="space-y-1.5 text-xs">
                          {list.map((entry) => (
                            <li
                              key={`${shop.id}-${title}-${entry.name}`}
                              className="flex items-start justify-between gap-2"
                            >
                              <span className="min-w-0 text-ink">
                                <span className="font-medium">{entry.name}</span>
                                {entry.note && (
                                  <span className="block text-[11px] text-ink-muted">
                                    {entry.note}
                                  </span>
                                )}
                              </span>
                              <span className="shrink-0 font-mono font-semibold text-amber-accent">
                                {entry.cost.toLocaleString('en-US')}G
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}

                  <div className="ff3-panel space-y-2 p-3">
                    <h3 className="border-b ff3-divider pb-1 font-display text-xs font-bold uppercase tracking-wider text-crystal">
                      Magic &amp; Summons
                    </h3>
                    {shop.magic.length === 0 ? (
                      <p className="text-xs text-ink-muted">Not stocked here.</p>
                    ) : (
                      <ul className="space-y-1.5 text-xs">
                        {shop.magic.map((entry) => (
                          <li
                            key={`${shop.id}-magic-${entry.name}`}
                            className="flex items-start justify-between gap-2"
                          >
                            <span className="min-w-0 text-ink">
                              <span className="font-medium">{entry.name}</span>
                              <span className="block font-mono text-[11px] text-ink-muted">
                                Lv.{entry.level} {entry.school}
                              </span>
                            </span>
                            <span className="shrink-0 font-mono font-semibold text-amber-accent">
                              {entry.cost.toLocaleString('en-US')}G
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
