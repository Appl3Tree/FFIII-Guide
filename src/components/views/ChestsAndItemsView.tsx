import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  FlaskConical,
  KeyRound,
  Package,
  Search,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { BESTIARY_BY_NO } from '../../data/bestiary';
import { CHEST_LOCATIONS } from '../../data/chestsAndJobs';
import { ITEMS_ENCYCLOPEDIA } from '../../data/itemsEncyclopedia';
import { resolveSpoilerText } from '../../lib/spoiler';
import type { ItemCatalogCategory } from '../../types/guide';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { RecoveryBadge } from '../ui/RecoveryBadge';

type EncyclopediaTab = 'chests' | ItemCatalogCategory;

interface ChestsAndItemsViewProps {
  checked: Record<string, boolean>;
  spoilerSafe: boolean;
  highlightId?: string | null;
  highlightNonce?: number;
  onToggleChecked: (id: string, value?: boolean) => void;
  onJumpToStep: (stepId: string) => void;
  onJumpToBestiary: (bestiaryNo: string) => void;
}

const CATEGORY_PILL_CLASS: Record<ItemCatalogCategory, string> = {
  weapon: 'crystal-fire',
  armor: 'crystal-water',
  consumable: 'crystal-wind',
  'key-item': 'crystal-earth',
};

const CATEGORY_META: Record<
  ItemCatalogCategory,
  { heading: string; description: string; placeholder: string }
> = {
  weapon: {
    heading: 'Pixel Remaster Weapons List (84 Weapons)',
    description:
      'Every Pixel Remaster Knife, Sword, Dark Blade, Staff, Rod, Bow, Arrow, Book, Claw, Hammer, Axe, Spear, Throwing weapon, Bell, and Harp—excluding 3D Remake-only gear like Gungnir or Ultima Weapon.',
    placeholder:
      'Search weapons by name, Onion Sword, Excalibur, Masamune, Shuriken, job, or enemy...',
  },
  armor: {
    heading: 'Pixel Remaster Armor & Shields List (64 Pieces)',
    description:
      'All 10 Shields, 16 Helms, 25 Body pieces, and 13 Arm pieces including all 5 Ribbons, Crystal Mail, and Onion Armor—excluding 3D Remake-only Fuma Garb.',
    placeholder:
      'Search armor by name, Ribbon, Onion Shield, Crystal Mail, Genji, resistance, or enemy...',
  },
  consumable: {
    heading: 'Pixel Remaster Usable & Battle Items (36 Items)',
    description:
      'All 36 field consumables, Magic Keys, Gysahl Greens, and spell-casting battle items including Demon\'s Sigh, Chocobo\'s Wrath, and Shining Curtain.',
    placeholder:
      'Search items by name, Elixir, Demon\'s Sigh, Chocobo\'s Wrath, effect, or enemy...',
  },
  'key-item': {
    heading: 'Pixel Remaster Key Items (12 Story Items)',
    description:
      'Every Pixel Remaster story item from the Canoe and Nepto Eye to the Four Fangs, Noah\'s Lute, Eureka Key, and Syrcus Key.',
    placeholder:
      'Search key items by name, Canoe, Fang, Levigrass Shoes, Noah\'s Lute, or Eureka Key...',
  },
};

export function ChestsAndItemsView({
  checked,
  spoilerSafe,
  highlightId,
  highlightNonce = 0,
  onToggleChecked,
  onJumpToStep,
  onJumpToBestiary,
}: ChestsAndItemsViewProps) {
  const [activeTab, setActiveTab] = useState<EncyclopediaTab>('chests');
  const [query, setQuery] = useState('');
  const [actFilter, setActFilter] = useState<'all' | 1 | 2 | 3 | 4>('all');
  const [missableOnly, setMissableOnly] = useState(false);
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const [remainingOnly, setRemainingOnly] = useState(false);
  const [subCategoryFilter, setSubCategoryFilter] = useState<string>('all');
  const [dropsOnly, setDropsOnly] = useState(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function handleSelectTab(nextTab: EncyclopediaTab) {
    setActiveTab(nextTab);
    setSubCategoryFilter('all');
    setDropsOnly(false);
    setMissableOnly(false);
    setHiddenOnly(false);
    setFocusedId(null);
  }

  useEffect(() => {
    if (!highlightId) return;

    const matchedChest = CHEST_LOCATIONS.find((loc) => loc.id === highlightId);
    if (matchedChest) {
      setActiveTab('chests');
      setQuery('');
      setActFilter('all');
      setMissableOnly(false);
      setHiddenOnly(false);
      setRemainingOnly(false);
      setFocusedId(matchedChest.id);
      const timerId = window.setTimeout(() => {
        document.getElementById(matchedChest.id)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 50);
      return () => window.clearTimeout(timerId);
    }

    const matchedItem =
      ITEMS_ENCYCLOPEDIA.find((item) => item.id === highlightId) ??
      ITEMS_ENCYCLOPEDIA.find(
        (item) => item.name.toLowerCase() === highlightId.toLowerCase(),
      );

    if (matchedItem) {
      setActiveTab(matchedItem.category);
      setQuery('');
      setSubCategoryFilter('all');
      setDropsOnly(false);
      setMissableOnly(false);
      setFocusedId(matchedItem.id);
      const timerId = window.setTimeout(() => {
        document.getElementById(matchedItem.id)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 50);
      return () => window.clearTimeout(timerId);
    }
  }, [highlightId, highlightNonce]);

  const totals = useMemo(() => {
    const totalChests = CHEST_LOCATIONS.reduce((sum, l) => sum + l.chestCount, 0);
    const doneChests = CHEST_LOCATIONS.reduce(
      (sum, l) => sum + (checked[l.id] ? l.chestCount : 0),
      0,
    );
    const totalMissableChests = CHEST_LOCATIONS.reduce(
      (sum, l) => sum + l.missableChestCount,
      0,
    );
    const doneMissableChests = CHEST_LOCATIONS.reduce(
      (sum, l) => sum + (checked[l.id] ? l.missableChestCount : 0),
      0,
    );
    const totalHidden = CHEST_LOCATIONS.reduce((sum, l) => sum + l.hiddenItemCount, 0);
    const doneHidden = CHEST_LOCATIONS.reduce(
      (sum, l) => sum + (checked[l.id] ? l.hiddenItemCount : 0),
      0,
    );
    const totalMissableHidden = CHEST_LOCATIONS.reduce(
      (sum, l) => sum + l.missableHiddenCount,
      0,
    );
    const doneMissableHidden = CHEST_LOCATIONS.reduce(
      (sum, l) => sum + (checked[l.id] ? l.missableHiddenCount : 0),
      0,
    );
    const locationsDone = CHEST_LOCATIONS.filter((l) => Boolean(checked[l.id])).length;
    return {
      totalChests,
      doneChests,
      totalMissableChests,
      doneMissableChests,
      totalHidden,
      doneHidden,
      totalMissableHidden,
      doneMissableHidden,
      locationsDone,
    };
  }, [checked]);

  const locationHaystacks = useMemo(() => {
    const map = new Map<string, string>();
    for (const loc of CHEST_LOCATIONS) {
      const displayName = resolveSpoilerText(loc.name, loc.spoilerName, spoilerSafe, false);
      map.set(
        loc.id,
        `${displayName} ${loc.notes} ${loc.notableLoot.join(' ')}`.toLowerCase(),
      );
    }
    return map;
  }, [spoilerSafe]);

  const encyclopediaHaystacks = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of ITEMS_ENCYCLOPEDIA) {
      const dropperText = item.droppedByNos
        .map((rawNo) => {
          const no = rawNo.replace(/^#/, '').padStart(3, '0');
          const monster = BESTIARY_BY_NO[no];
          if (!monster) return `#${no} ${no}`;
          const name = resolveSpoilerText(monster.name, monster.spoilerName, spoilerSafe, false);
          return `#${no} ${no} ${name}`;
        })
        .join(' ');
      map.set(
        item.id,
        `${item.name} ${item.subCategory} ${item.stats} ${item.cost} ${item.jobs ?? ''} ${item.effect} ${item.sources} ${dropperText}`.toLowerCase(),
      );
    }
    return map;
  }, [spoilerSafe]);

  const categoryCounts = useMemo(() => {
    const counts: Record<ItemCatalogCategory, number> = {
      weapon: 0,
      armor: 0,
      consumable: 0,
      'key-item': 0,
    };
    for (const item of ITEMS_ENCYCLOPEDIA) {
      counts[item.category] += 1;
    }
    return counts;
  }, []);

  const filteredLocations = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return CHEST_LOCATIONS.filter((loc) => {
      if (actFilter !== 'all' && loc.act !== actFilter) return false;
      if (missableOnly && loc.missableChestCount === 0 && loc.missableHiddenCount === 0) {
        return false;
      }
      if (hiddenOnly && loc.hiddenItemCount === 0) return false;
      if (remainingOnly && checked[loc.id]) return false;
      if (!q) return true;
      return locationHaystacks.get(loc.id)?.includes(q) ?? false;
    });
  }, [deferredQuery, actFilter, missableOnly, hiddenOnly, remainingOnly, checked, locationHaystacks]);

  const activeCategoryItems = useMemo(() => {
    if (activeTab === 'chests') return [];
    return ITEMS_ENCYCLOPEDIA.filter((item) => item.category === activeTab);
  }, [activeTab]);

  const subCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of activeCategoryItems) {
      counts.set(item.subCategory, (counts.get(item.subCategory) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [activeCategoryItems]);

  const hasDropsInCategory = useMemo(
    () => activeCategoryItems.some((item) => item.droppedByNos.length > 0),
    [activeCategoryItems],
  );

  const filteredEncyclopediaItems = useMemo(() => {
    if (activeTab === 'chests') return [];
    const q = deferredQuery.trim().toLowerCase();
    return activeCategoryItems.filter((item) => {
      if (subCategoryFilter !== 'all' && item.subCategory !== subCategoryFilter) return false;
      if (dropsOnly && item.droppedByNos.length === 0) return false;
      if (
        missableOnly &&
        item.recovery !== 'permanent-missable' &&
        item.recovery !== 'pre-saronia-sea'
      ) {
        return false;
      }
      if (!q) return true;
      return encyclopediaHaystacks.get(item.id)?.includes(q) ?? false;
    });
  }, [
    activeTab,
    activeCategoryItems,
    deferredQuery,
    subCategoryFilter,
    dropsOnly,
    missableOnly,
    encyclopediaHaystacks,
  ]);

  const activeCategoryMeta = activeTab === 'chests' ? null : CATEGORY_META[activeTab];

  const encyclopediaTabs = useMemo(
    () =>
      [
        {
          id: 'chests' as const,
          label: `${totals.totalChests} Chests & ${totals.totalHidden} Hidden`,
          icon: Package,
        },
        {
          id: 'weapon' as const,
          label: `Weapons (${categoryCounts.weapon})`,
          icon: Swords,
        },
        {
          id: 'armor' as const,
          label: `Armor (${categoryCounts.armor})`,
          icon: Shield,
        },
        {
          id: 'consumable' as const,
          label: `Usable Items (${categoryCounts.consumable})`,
          icon: FlaskConical,
        },
        {
          id: 'key-item' as const,
          label: `Key Items (${categoryCounts['key-item']})`,
          icon: KeyRound,
        },
      ] as const,
    [categoryCounts, totals.totalChests, totals.totalHidden],
  );

  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % encyclopediaTabs.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + encyclopediaTabs.length) % encyclopediaTabs.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = encyclopediaTabs.length - 1;
    }
    if (nextIdx === null) return;
    e.preventDefault();
    const target = encyclopediaTabs[nextIdx];
    if (target) {
      handleSelectTab(target.id);
      tabRefs.current[nextIdx]?.focus();
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Roving Tablist */}
      <section className="ff3-window overflow-hidden">
        <div className="ff3-window-header px-3.5 py-4 sm:px-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
                367 Chests, 61 Hidden Items &amp; Item Guide
              </h1>
              <p className="text-xs text-sky-100 sm:text-sm">
                Every Pixel Remaster treasure chest (19 missable) and hidden item (3 missable), plus all {ITEMS_ENCYCLOPEDIA.length} Weapons, Armor, Usable Items, and Key Items.
              </p>
            </div>
            <div className="rounded bg-black/30 px-3 py-1.5 text-right font-mono text-xs text-sky-200">
              <div className="text-sm font-bold text-white">
                {totals.doneChests}/{totals.totalChests} Chests · {totals.doneHidden}/{totals.totalHidden} Hidden
              </div>
              <div>
                Missables {totals.doneMissableChests}/{totals.totalMissableChests} chests ·{' '}
                {totals.doneMissableHidden}/{totals.totalMissableHidden} hidden · Areas{' '}
                {totals.locationsDone}/{CHEST_LOCATIONS.length}
              </div>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Chests and Item Encyclopedia categories"
            className="mt-4 flex flex-wrap gap-1.5 border-t border-sky-200/25 pt-3"
          >
            {encyclopediaTabs.map((tab, idx) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`ff3-enc-tab-${tab.id}`}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`ff3-enc-panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => handleSelectTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`ff3-rail-btn text-xs ${selected ? 'ff3-rail-btn-active' : ''}`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="space-y-3 p-4 sm:p-5">
          {activeTab === 'chests' ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="ff3-panel space-y-1 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink-secondary">Total Chests</span>
                    <span className="font-mono font-bold text-ink">
                      {totals.doneChests} / {totals.totalChests}
                    </span>
                  </div>
                  <progress
                    className="ff3-progress ff3-progress-crystal"
                    value={totals.doneChests}
                    max={Math.max(totals.totalChests, 1)}
                    aria-label="Total chests opened"
                  />
                </div>
                <div className="ff3-panel space-y-1 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 font-semibold text-ink-secondary">
                      <Sparkles className="h-3.5 w-3.5 text-crystal" aria-hidden="true" />
                      <span>Item Detector Hidden</span>
                    </span>
                    <span className="font-mono font-bold text-ink">
                      {totals.doneHidden} / {totals.totalHidden}
                    </span>
                  </div>
                  <progress
                    className="ff3-progress ff3-progress-amber"
                    value={totals.doneHidden}
                    max={Math.max(totals.totalHidden, 1)}
                    aria-label="Hidden items found"
                  />
                </div>
                <div className="ff3-panel space-y-1 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 font-semibold text-rose-800 dark:text-rose-300">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Permanent Missables</span>
                    </span>
                    <span className="font-mono font-bold text-ink">
                      {totals.doneMissableChests}/{totals.totalMissableChests} chests ·{' '}
                      {totals.doneMissableHidden}/{totals.totalMissableHidden} hidden
                    </span>
                  </div>
                  <progress
                    className="ff3-progress ff3-progress-crimson"
                    value={totals.doneMissableChests + totals.doneMissableHidden}
                    max={Math.max(totals.totalMissableChests + totals.totalMissableHidden, 1)}
                    aria-label="Missable chests and hidden items cleared"
                  />
                </div>
              </div>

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
                    placeholder="Search Castle Hein, Ribbon, Blood Sword, Dragon Mail, Eureka, or loot..."
                    className="ff3-input pl-9"
                    aria-label="Search chest and hidden item locations"
                  />
                </div>

                <div
                  className="flex flex-wrap items-center gap-1"
                  role="group"
                  aria-label="Filter locations by Act"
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

                <button
                  type="button"
                  aria-pressed={missableOnly}
                  onClick={() => setMissableOnly((prev) => !prev)}
                  className={`ff3-btn px-2.5 py-1.5 text-xs ${missableOnly ? 'ff3-btn-danger' : ''}`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Missable Only</span>
                </button>

                <button
                  type="button"
                  aria-pressed={hiddenOnly}
                  onClick={() => setHiddenOnly((prev) => !prev)}
                  className={`ff3-btn px-2.5 py-1.5 text-xs ${hiddenOnly ? 'ff3-btn-primary' : ''}`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Has Hidden Items</span>
                </button>

                <button
                  type="button"
                  aria-pressed={remainingOnly}
                  onClick={() => setRemainingOnly((prev) => !prev)}
                  className={`ff3-btn px-2.5 py-1.5 text-xs ${remainingOnly ? 'ff3-btn-primary' : ''}`}
                >
                  <span>Remaining Only</span>
                </button>
              </div>
            </>
          ) : (
            activeCategoryMeta && (
              <>
                <div className="ff3-panel-muted p-3 text-xs">
                  <p className="font-display text-sm font-bold text-ink">
                    {activeCategoryMeta.heading}
                  </p>
                  <p className="mt-0.5 leading-relaxed text-ink-secondary">
                    {activeCategoryMeta.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-[200px] flex-1">
                    <Search
                      className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={activeCategoryMeta.placeholder}
                      className="ff3-input pl-9"
                      aria-label={`Search ${activeCategoryMeta.heading}`}
                    />
                  </div>

                  {hasDropsInCategory && (
                    <button
                      type="button"
                      aria-pressed={dropsOnly}
                      onClick={() => setDropsOnly((prev) => !prev)}
                      className={`ff3-btn px-2.5 py-1.5 text-xs ${dropsOnly ? 'ff3-btn-primary' : ''}`}
                    >
                      <span>Enemy Drops Only</span>
                    </button>
                  )}

                  <button
                    type="button"
                    aria-pressed={missableOnly}
                    onClick={() => setMissableOnly((prev) => !prev)}
                    className={`ff3-btn px-2.5 py-1.5 text-xs ${missableOnly ? 'ff3-btn-danger' : ''}`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Missable / Cutoff</span>
                  </button>
                </div>

                {subCategories.length > 1 && (
                  <div
                    className="flex flex-wrap items-center gap-1.5 border-t ff3-divider pt-2.5"
                    role="group"
                    aria-label="Filter by item subcategory"
                  >
                    <button
                      type="button"
                      aria-pressed={subCategoryFilter === 'all'}
                      onClick={() => setSubCategoryFilter('all')}
                      className={`ff3-btn px-2.5 py-1 text-xs ${subCategoryFilter === 'all' ? 'ff3-btn-cerulean' : ''}`}
                    >
                      All ({activeCategoryItems.length})
                    </button>
                    {subCategories.map((sub) => (
                      <button
                        key={sub.name}
                        type="button"
                        aria-pressed={subCategoryFilter === sub.name}
                        onClick={() => setSubCategoryFilter(sub.name)}
                        className={`ff3-btn px-2.5 py-1 text-xs ${subCategoryFilter === sub.name ? 'ff3-btn-cerulean' : ''}`}
                      >
                        {sub.name} ({sub.count})
                      </button>
                    ))}
                  </div>
                )}
              </>
            )
          )}
        </div>
      </section>

      {/* Active Tab Panel */}
      {activeTab === 'chests' ? (
        <div
          id="ff3-enc-panel-chests"
          role="tabpanel"
          aria-labelledby="ff3-enc-tab-chests"
          className="space-y-3"
        >
          {filteredLocations.length === 0 ? (
            <div className="ff3-window p-8 text-center">
              <Package className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
              <p className="mt-2 font-display text-base font-bold text-ink">
                No chest or hidden-item locations match your filter.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredLocations.map((loc) => {
                const countParts: string[] = [];
                if (loc.chestCount > 0) {
                  countParts.push(`${loc.chestCount} ${loc.chestCount === 1 ? 'chest' : 'chests'}`);
                }
                if (loc.hiddenItemCount > 0) countParts.push(`${loc.hiddenItemCount} hidden`);
                const monoTag = countParts.join(' · ') || '0 chests';

                return (
                  <article
                    key={loc.id}
                    id={loc.id}
                    className={`ff3-window flex flex-col gap-3 p-4 scroll-mt-24 ${
                      focusedId === loc.id ? 'ff3-target-highlight' : ''
                    }`}
                  >
                    <CheckBoxRow
                      id={`chk-${loc.id}`}
                      checked={Boolean(checked[loc.id])}
                      onToggle={() => onToggleChecked(loc.id)}
                      monoTag={monoTag}
                      label={resolveSpoilerText(loc.name, loc.spoilerName, spoilerSafe, false)}
                      badge={
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-sky-950/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-secondary dark:bg-white/10 dark:text-sky-200">
                            Act {loc.act}
                          </span>
                          {loc.missableChestCount > 0 && (
                            <span className="ff3-pill recovery-missable">
                              {loc.missableChestCount} Missable {loc.missableChestCount === 1 ? 'Chest' : 'Chests'}
                            </span>
                          )}
                          {loc.missableHiddenCount > 0 && (
                            <span className="ff3-pill recovery-missable">
                              {loc.missableHiddenCount} Missable Hidden
                            </span>
                          )}
                          <RecoveryBadge status={loc.recovery} compact />
                        </span>
                      }
                    />

                    <div className="space-y-1.5 px-1 text-xs">
                      <p className="leading-relaxed text-ink-secondary">
                        <strong className="text-ink">Notable Loot:</strong>{' '}
                        {loc.notableLoot.join(', ')}
                      </p>
                      <p className="leading-relaxed text-ink-muted">{loc.notes}</p>
                    </div>

                    <div className="mt-auto pt-1">
                      <button
                        type="button"
                        onClick={() => onJumpToStep(loc.walkthroughStepId)}
                        className="ff3-btn px-2.5 py-1 text-xs"
                      >
                        <span>Jump to Walkthrough Step</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div
          id={`ff3-enc-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`ff3-enc-tab-${activeTab}`}
          className="space-y-3"
        >
          {filteredEncyclopediaItems.length === 0 ? (
            <div className="ff3-window p-8 text-center">
              <Search className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
              <p className="mt-2 font-display text-base font-bold text-ink">
                No entries match your filter.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredEncyclopediaItems.map((item) => (
                <article
                  key={item.id}
                  id={item.id}
                  className={`ff3-window flex flex-col gap-2.5 p-4 scroll-mt-24 ${
                    focusedId === item.id ? 'ff3-target-highlight' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="font-display text-base font-bold text-ink">{item.name}</h2>
                        <span className={`ff3-pill ${CATEGORY_PILL_CLASS[item.category]}`}>
                          {item.subCategory}
                        </span>
                      </div>
                      <p className="font-mono text-xs font-semibold text-ink-secondary">
                        {item.stats}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="font-mono text-xs font-bold text-amber-accent">
                        {item.cost}
                      </span>
                      <RecoveryBadge status={item.recovery} compact />
                    </div>
                  </div>

                  {item.jobs && (
                    <p className="text-xs leading-relaxed text-ink-secondary">
                      <strong className="text-ink">Equippable Jobs:</strong> {item.jobs}
                    </p>
                  )}
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    <strong className="text-ink">Effect:</strong> {item.effect}
                  </p>
                  <p className="text-xs leading-relaxed text-ink-muted">
                    <strong className="text-ink">Sources:</strong> {item.sources}
                  </p>

                  {item.droppedByNos.length > 0 && (
                    <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t ff3-divider pt-2.5 text-xs">
                      <span className="font-semibold text-ink-muted">Dropped By:</span>
                      {item.droppedByNos.map((rawNo) => {
                        const no = rawNo.replace(/^#/, '').padStart(3, '0');
                        const monster = BESTIARY_BY_NO[no];
                        const monsterName = monster
                          ? resolveSpoilerText(monster.name, monster.spoilerName, spoilerSafe, false)
                          : `Entry #${no}`;
                        return (
                          <button
                            key={`${item.id}-drop-${no}`}
                            type="button"
                            onClick={() => onJumpToBestiary(no)}
                            className="inline-flex min-h-6 items-center gap-1 rounded border border-sky-700/50 bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-ink transition-colors hover:bg-sky-500/25 dark:border-sky-300/50 dark:text-sky-100"
                            title={`Jump to Bestiary #${no} ${monsterName}`}
                          >
                            <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>
                              #{no} {monsterName}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
