import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  Compass,
  Hammer,
  Info,
  Mail,
  MapPin,
  Search,
  ShieldAlert,
  Sparkles,
  Swords,
} from 'lucide-react';
import { MASTERY_3D_ITEMS } from '../../data/chestsAndJobs';
import {
  AEON_MINI_BOSS_CARD,
  ALL_REMAKE3D_CHECK_IDS,
  IRON_GIANT_BOSS,
  IRON_GIANT_CAVE_ENEMIES,
  IRON_GIANT_CAVE_SUMMARY,
  LEGENDARY_SMITH_LOCATIONS,
  LEGENDARY_SMITH_RULES,
  MOGNET_CORRESPONDENTS,
  MOGNET_QUESTS,
  MOGNET_RULES,
  REMAKE_EDITION_MATRIX,
} from '../../data/remake3DBonus';
import {
  ALLOWED_REMAKE3D_IDS,
  loadRemake3DChecked,
  REMAKE_3D_STORAGE_KEY,
  sanitizeRemake3DChecked,
  saveRemake3DChecked,
} from '../../lib/remake3DStorage';
import { CheckBoxRow } from '../ui/CheckBoxRow';
import { RecoveryBadge } from '../ui/RecoveryBadge';

interface Remake3DBonusViewProps {
  highlightId?: string | null;
  highlightNonce?: number;
}

type Remake3DSubTab = 'mognet' | 'iron-giant' | 'mastery-gear';

const SUB_TAB_ORDER: readonly Remake3DSubTab[] = ['mognet', 'iron-giant', 'mastery-gear'];

const CRYSTAL_GROUPS = [
  'All',
  '3D Starter',
  'Wind Crystal',
  'Fire Crystal',
  'Water Crystal',
  'Earth Crystal',
  'Secret Quest',
] as const;

type CrystalFilter = (typeof CRYSTAL_GROUPS)[number];

export function Remake3DBonusView({
  highlightId,
  highlightNonce = 0,
}: Remake3DBonusViewProps) {
  const [subTab, setSubTab] = useState<Remake3DSubTab>('mognet');
  const [masteryCrystal, setMasteryCrystal] = useState<CrystalFilter>('All');
  const [masteryQuery, setMasteryQuery] = useState('');

  const subTabRefs = useRef<Record<Remake3DSubTab, HTMLButtonElement | null>>({
    mognet: null,
    'iron-giant': null,
    'mastery-gear': null,
  });

  const handleSubTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, current: Remake3DSubTab) => {
    const idx = SUB_TAB_ORDER.indexOf(current);
    if (idx < 0) return;
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % SUB_TAB_ORDER.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + SUB_TAB_ORDER.length) % SUB_TAB_ORDER.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = SUB_TAB_ORDER.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      const nextTab = SUB_TAB_ORDER[nextIdx];
      setSubTab(nextTab);
      subTabRefs.current[nextTab]?.focus();
    }
  };

  const [remakeChecked, setRemakeChecked] = useState<Record<string, boolean>>(() =>
    loadRemake3DChecked(),
  );
  const remakeCheckedRef = useRef<Record<string, boolean>>(remakeChecked);
  remakeCheckedRef.current = remakeChecked;

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      try {
        if (event.storageArea && event.storageArea !== window.localStorage) {
          return;
        }
      } catch {
        return;
      }
      if (event.key === REMAKE_3D_STORAGE_KEY || event.key === null) {
        const reloaded = loadRemake3DChecked();
        remakeCheckedRef.current = reloaded;
        setRemakeChecked(reloaded);
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const toggleRemakeCheck = (id: string) => {
    if (!ALLOWED_REMAKE3D_IDS.has(id)) return;
    const next = sanitizeRemake3DChecked(remakeCheckedRef.current);
    if (next[id]) {
      delete next[id];
    } else {
      next[id] = true;
    }
    remakeCheckedRef.current = next;
    setRemakeChecked(next);
    saveRemake3DChecked(next);
  };

  const resetRemakeTracker = () => {
    const empty = sanitizeRemake3DChecked({});
    remakeCheckedRef.current = empty;
    setRemakeChecked(empty);
    saveRemake3DChecked(empty);
  };

  useEffect(() => {
    if (!highlightId) return;

    if (
      highlightId === 'mognet' ||
      highlightId.startsWith('mognet-') ||
      highlightId.startsWith('r3d-quest-') ||
      highlightId === 'r3d-boss-aeon'
    ) {
      setSubTab('mognet');
    } else if (
      highlightId === 'iron-giant' ||
      highlightId === 'r3d-boss-iron-giant' ||
      highlightId.startsWith('r3d-enemy-')
    ) {
      setSubTab('iron-giant');
    } else if (
      highlightId === 'mastery-gear' ||
      highlightId.startsWith('smith-loc-') ||
      highlightId.startsWith('r3d-mastery3d-')
    ) {
      setSubTab('mastery-gear');
      setMasteryCrystal('All');
      setMasteryQuery('');
    }

    const isSectionContainer =
      highlightId === 'mognet' ||
      highlightId === 'iron-giant' ||
      highlightId === 'mastery-gear' ||
      highlightId === IRON_GIANT_BOSS.id;

    const timerId = window.setTimeout(() => {
      const target = document.getElementById(highlightId);
      if (target) {
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({
          behavior: reduced ? 'auto' : 'smooth',
          block: isSectionContainer ? 'start' : 'center',
        });
      }
    }, 60);
    return () => window.clearTimeout(timerId);
  }, [highlightId, highlightNonce]);

  const totalDone = useMemo(
    () => ALL_REMAKE3D_CHECK_IDS.filter((id) => Boolean(remakeChecked[id])).length,
    [remakeChecked],
  );

  const totalLetters = useMemo(
    () => MOGNET_CORRESPONDENTS.reduce((sum, c) => sum + c.letterTitles.length, 0),
    [],
  );

  const floatingSmithSpots = useMemo(
    () => LEGENDARY_SMITH_LOCATIONS.filter((loc) => loc.region === 'Floating Continent'),
    [],
  );
  const surfaceSmithSpots = useMemo(
    () => LEGENDARY_SMITH_LOCATIONS.filter((loc) => loc.region === 'Surface World'),
    [],
  );

  const filteredMastery = useMemo(() => {
    const q = masteryQuery.trim().toLowerCase();
    return MASTERY_3D_ITEMS.filter((entry) => {
      if (masteryCrystal !== 'All' && entry.crystal3d !== masteryCrystal) return false;
      if (!q) return true;
      return `${entry.jobName} ${entry.crystal3d} ${entry.card} ${entry.item} ${entry.slot} ${entry.stats} ${entry.note ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [masteryCrystal, masteryQuery]);

  return (
    <div className="space-y-6">
      {/* Fenced 3D Remake Edition Header */}
      <section className="ff3-window overflow-hidden">
        <div className="ff3-window-header flex flex-wrap items-start justify-between gap-4 px-5 py-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <RecoveryBadge status="3d-remake-only" />
              <span className="rounded border border-sky-200/50 bg-sky-300/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-100">
                NOT in Pixel Remaster · Optional Reference
              </span>
            </div>
            <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
              3D Remake Bonus Guide (Mognet, Mastery Gear &amp; Iron Giant)
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-sky-100 sm:text-sm">
              Complete playable route for <em>Final Fantasy III (3D Remake)</em> on Nintendo DS, PSP, iOS/Android 3D, and Steam 3D — covering all <strong>6 Mognet correspondents ({totalLetters} letters)</strong>, <strong>Onion Knight</strong>, <strong>Ultima Weapon</strong>, all <strong>10 Legendary Smith spots &amp; 23 Job Level 99 Mastery items</strong>, and the underwater <strong>??? Cave &amp; #226 Iron Giant</strong>. Playing Pixel Remaster? You can skip this page completely.
            </p>
          </div>

          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <span className="font-mono text-xs font-bold text-amber-200">
              Local 3D Tracker: {totalDone} / {ALL_REMAKE3D_CHECK_IDS.length} Milestones
            </span>
            <span className="text-[11px] text-sky-100/90">
              Saved on this device only · Separate from your 448 Pixel Remaster save
            </span>
            {totalDone > 0 && (
              <button
                type="button"
                onClick={resetRemakeTracker}
                className="ff3-rail-btn mt-0.5 text-[11px]"
              >
                Reset Local 3D Checks
              </button>
            )}
          </div>
        </div>

        {/* Edition Fence Matrix */}
        <div className="space-y-4 p-4 sm:p-5">
          <div className="ff3-panel-muted flex items-start gap-2.5 rounded-lg border ff3-divider p-3 text-xs text-ink-secondary">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-crystal" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong className="text-ink">Zero impact on Pixel Remaster 100%:</strong> Pixel Remaster follows the 1990 Famicom structure (unnamed Warriors of Light starting as Onion Knights) and does <strong>not</strong> include Mognet, Ultima Weapon, Legendary Smith Job Level 99 gear, or the underwater ??? Cave / #226 Iron Giant. Checking milestones below never changes your 448 Pixel Remaster checklist or cloud save.
            </p>
          </div>

          <div className="w-full overflow-x-auto rounded-lg border ff3-divider">
            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
              <thead>
                <tr className="ff3-panel-muted border-b ff3-divider font-mono text-[11px] text-ink">
                  <th scope="col" className="px-3 py-2 font-bold">Edition</th>
                  <th scope="col" className="px-3 py-2 font-bold">3D Bonus Content</th>
                  <th scope="col" className="px-3 py-2 font-bold">Mognet Unlock Method</th>
                  <th scope="col" className="px-3 py-2 font-bold">Key Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y ff3-divider">
                {REMAKE_EDITION_MATRIX.map((row) => (
                  <tr key={row.edition}>
                    <th scope="row" className="px-3 py-2 font-semibold text-ink">
                      {row.edition}
                    </th>
                    <td className="px-3 py-2 font-mono text-[11px] font-semibold">
                      <span
                        className={
                          row.hasBonusQuests
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-ink-muted'
                        }
                      >
                        {row.hasBonusQuests ? 'Included' : 'Not Included'}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-crystal">
                      {row.mognetAccess}
                    </td>
                    <td className="px-3 py-2 text-ink-secondary">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 3 Calm Sub-Tabs */}
          <div
            className="flex flex-wrap items-center gap-2 border-t ff3-divider pt-3"
            role="tablist"
            aria-label="3D Remake bonus guide sections"
          >
            <button
              ref={(el) => {
                subTabRefs.current.mognet = el;
              }}
              id="ff3-r3d-tab-mognet"
              type="button"
              role="tab"
              aria-selected={subTab === 'mognet'}
              aria-controls="mognet"
              tabIndex={subTab === 'mognet' ? 0 : -1}
              onClick={() => setSubTab('mognet')}
              onKeyDown={(e) => handleSubTabKeyDown(e, 'mognet')}
              className={`ff3-btn px-3 py-1.5 text-xs ${
                subTab === 'mognet' ? 'ff3-btn-cerulean' : ''
              }`}
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mognet Chains &amp; 4 Sidequests ({totalLetters} Letters)</span>
            </button>
            <button
              ref={(el) => {
                subTabRefs.current['iron-giant'] = el;
              }}
              id="ff3-r3d-tab-iron-giant"
              type="button"
              role="tab"
              aria-selected={subTab === 'iron-giant'}
              aria-controls="iron-giant"
              tabIndex={subTab === 'iron-giant' ? 0 : -1}
              onClick={() => setSubTab('iron-giant')}
              onKeyDown={(e) => handleSubTabKeyDown(e, 'iron-giant')}
              className={`ff3-btn px-3 py-1.5 text-xs ${
                subTab === 'iron-giant' ? 'ff3-btn-cerulean' : ''
              }`}
            >
              <Swords className="h-3.5 w-3.5" aria-hidden="true" />
              <span>??? Cave &amp; #226 Iron Giant</span>
            </button>
            <button
              ref={(el) => {
                subTabRefs.current['mastery-gear'] = el;
              }}
              id="ff3-r3d-tab-mastery-gear"
              type="button"
              role="tab"
              aria-selected={subTab === 'mastery-gear'}
              aria-controls="mastery-gear"
              tabIndex={subTab === 'mastery-gear' ? 0 : -1}
              onClick={() => setSubTab('mastery-gear')}
              onKeyDown={(e) => handleSubTabKeyDown(e, 'mastery-gear')}
              className={`ff3-btn px-3 py-1.5 text-xs ${
                subTab === 'mastery-gear' ? 'ff3-btn-cerulean' : ''
              }`}
            >
              <Hammer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Legendary Smith (10 Spots) &amp; 23 Mastery Items</span>
            </button>
          </div>
        </div>
      </section>

      {/* SUB-TAB 1: MOGNET LETTER CHAINS & 4 MAJOR SIDEQUESTS */}
      {subTab === 'mognet' && (
        <div
          id="mognet"
          role="tabpanel"
          aria-labelledby="ff3-r3d-tab-mognet"
          className="space-y-6 scroll-mt-24"
        >
          {/* How Mognet Works (DS vs. Solo Ports) */}
          <section className="ff3-window overflow-hidden" aria-label="How 3D Remake Mognet works">
            <div className="ff3-window-header flex items-center gap-2 px-5 py-3">
              <Compass className="h-4 w-4 text-sky-200" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-white">
                How Mognet Works (Solo Ports vs. Nintendo DS)
              </h2>
            </div>
            <div className="grid gap-3 p-4 md:grid-cols-2 sm:p-5">
              {MOGNET_RULES.map((rule) => (
                <article key={rule.id} className="ff3-panel space-y-1.5 p-3.5 text-xs">
                  <h3 className="font-display text-sm font-bold text-ink">{rule.title}</h3>
                  <p className="leading-relaxed text-ink-secondary">{rule.detail}</p>
                </article>
              ))}
            </div>
          </section>

          {/* All 6 NPC Correspondents (25 Letters — No Doga) */}
          <section className="ff3-window overflow-hidden" aria-label="All 6 Mognet NPC correspondents">
            <div className="ff3-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-sky-200" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-white">
                  All 6 Mognet Correspondents ({totalLetters} Total Letters)
                </h2>
              </div>
              <span className="font-mono text-xs text-sky-100">
                Put the required hero in Slot 1 before talking to a Moogle
              </span>
            </div>

            <div className="grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-3 sm:p-5">
              {MOGNET_CORRESPONDENTS.map((npc) => (
                <article
                  key={npc.id}
                  id={npc.id}
                  className={`ff3-panel flex flex-col gap-2 p-4 text-xs scroll-mt-24 ${
                    highlightId === npc.id ? 'ff3-target-highlight' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-ink">{npc.name}</h3>
                      <p className="text-[11px] text-ink-muted">{npc.town}</p>
                    </div>
                    <span className="ff3-pill recovery-3d">Lead: {npc.leadCharacter}</span>
                  </div>

                  <ol className="list-decimal space-y-0.5 pl-4 text-ink-secondary">
                    {npc.letterTitles.map((title) => (
                      <li key={title}>{title}</li>
                    ))}
                  </ol>

                  <div className="mt-auto space-y-1 border-t ff3-divider pt-2 text-[11px] leading-relaxed text-ink-secondary">
                    <p>
                      <strong className="text-ink">Starts:</strong> {npc.firstLetterAfter}
                    </p>
                    <p>
                      <strong className="text-crystal">Final Letter:</strong> {npc.finalLetterHint}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* All 4 Major Mognet Sidequests + #162 Aeon */}
          <section className="ff3-window overflow-hidden" aria-label="4 Mognet sidequest walkthroughs">
            <div className="ff3-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-sky-200" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-white">
                  Step-by-Step Mognet Sidequest Routes
                </h2>
              </div>
              <span className="font-mono text-xs text-sky-100">
                Onion Knight · Sara’s Pendant · Cid’s Basement &amp; Ultima Weapon · ??? Cave
              </span>
            </div>

            <div className="space-y-4 p-4 sm:p-5">
              <div className="grid gap-4 lg:grid-cols-2">
                {MOGNET_QUESTS.map((quest) => (
                  <article
                    key={quest.id}
                    id={quest.id}
                    className={`ff3-panel flex flex-col gap-2.5 p-4 text-xs scroll-mt-24 ${
                      highlightId === quest.id ? 'ff3-target-highlight' : ''
                    }`}
                  >
                    <CheckBoxRow
                      id={`chk-${quest.id}`}
                      checked={Boolean(remakeChecked[quest.id])}
                      onToggle={() => toggleRemakeCheck(quest.id)}
                      label={quest.title}
                      badge={<span className="ff3-pill recovery-3d">3D Quest</span>}
                    />
                    <p className="pl-1 leading-relaxed text-ink-secondary">
                      <strong className="text-ink">Prerequisite:</strong> {quest.prerequisite}
                    </p>
                    <ol className="list-decimal space-y-1 pl-5 leading-relaxed text-ink-secondary">
                      {quest.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                    <p className="rounded border ff3-divider bg-[var(--bg-panel-muted)] px-2.5 py-1.5 leading-relaxed text-ink-secondary">
                      <strong className="text-crystal">Reward:</strong> {quest.reward}
                    </p>
                    {quest.tip && (
                      <p className="text-[11px] leading-relaxed text-ink-muted">{quest.tip}</p>
                    )}
                  </article>
                ))}
              </div>

              {/* #162 Aeon Mini-Boss Card */}
              <article
                id={AEON_MINI_BOSS_CARD.id}
                className={`ff3-panel space-y-2 p-4 text-xs scroll-mt-24 ${
                  highlightId === AEON_MINI_BOSS_CARD.id ? 'ff3-target-highlight' : ''
                }`}
              >
                <CheckBoxRow
                  id={`chk-${AEON_MINI_BOSS_CARD.id}`}
                  checked={Boolean(remakeChecked[AEON_MINI_BOSS_CARD.id])}
                  onToggle={() => toggleRemakeCheck(AEON_MINI_BOSS_CARD.id)}
                  label={`#${AEON_MINI_BOSS_CARD.bestiaryNo} ${AEON_MINI_BOSS_CARD.name} (Cid’s Basement Quest Boss)`}
                  badge={
                    <span className="inline-flex flex-wrap gap-1.5">
                      <span className="ff3-pill recovery-3d">HP {AEON_MINI_BOSS_CARD.hp}</span>
                      <span className="rounded bg-sky-950/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-muted dark:bg-white/10">
                        Lv. {AEON_MINI_BOSS_CARD.level}
                      </span>
                    </span>
                  }
                />
                <div className="space-y-1 pl-1 leading-relaxed text-ink-secondary">
                  <p>
                    <strong className="text-ink">Stats:</strong> {AEON_MINI_BOSS_CARD.combatStats}
                  </p>
                  <p>
                    <strong className="text-ink">Attacks &amp; Strategy:</strong>{' '}
                    {AEON_MINI_BOSS_CARD.threat}
                  </p>
                  <p>
                    <strong className="text-crystal">Rewards:</strong> {AEON_MINI_BOSS_CARD.rewards}
                  </p>
                </div>
              </article>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 2: ??? CAVE & #226 IRON GIANT */}
      {subTab === 'iron-giant' && (
        <div
          id="iron-giant"
          role="tabpanel"
          aria-labelledby="ff3-r3d-tab-iron-giant"
          className="space-y-6 scroll-mt-24"
        >
          {/* ??? Cave Overview & Dragon Farming */}
          <section className="ff3-window overflow-hidden" aria-label="Underwater ??? Cave and Onion gear dragons">
            <div className="ff3-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-sky-200" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-white">
                  Underwater ??? Cave (Iron Giant’s Cave) &amp; Onion Gear Dragons
                </h2>
              </div>
              <span className="ff3-pill recovery-3d">Nautilus Submarine Required</span>
            </div>

            <div className="space-y-4 p-4 sm:p-5 text-xs">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="ff3-panel space-y-1.5 p-3.5">
                  <h3 className="font-display text-sm font-bold text-ink">How to Find the Entrance</h3>
                  <p className="leading-relaxed text-ink-secondary">
                    {IRON_GIANT_CAVE_SUMMARY.location}
                  </p>
                </div>
                <div className="ff3-panel space-y-1.5 p-3.5">
                  <h3 className="font-display text-sm font-bold text-ink">
                    Best Endgame Leveling &amp; Onion Gear Farm
                  </h3>
                  <p className="leading-relaxed text-ink-secondary">
                    {IRON_GIANT_CAVE_SUMMARY.farmingTip}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 lg:grid-cols-3">
                {IRON_GIANT_CAVE_ENEMIES.map((enemy) => (
                  <article
                    key={enemy.id}
                    id={enemy.id}
                    className={`ff3-panel space-y-1.5 p-3.5 scroll-mt-24 ${
                      highlightId === enemy.id ? 'ff3-target-highlight' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-ink">
                        #{enemy.bestiaryNo} {enemy.name}
                      </h3>
                      <span className="font-mono text-[11px] font-bold text-crystal">
                        Lv. {enemy.level} · {enemy.hp} HP
                      </span>
                    </div>
                    <p className="leading-relaxed text-ink-secondary">
                      <strong className="text-ink">Stats:</strong> {enemy.combatStats}
                    </p>
                    <p className="leading-relaxed text-ink-secondary">
                      <strong className="text-ink">Watch Out:</strong> {enemy.threat}
                    </p>
                    <p className="rounded border ff3-divider bg-[var(--bg-panel-muted)] px-2 py-1 text-[11px] text-ink-secondary">
                      <strong className="text-crystal">Drops:</strong> {enemy.rewards}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* #226 Iron Giant Superboss Dossier */}
          <section
            id={IRON_GIANT_BOSS.id}
            className={`ff3-window overflow-hidden scroll-mt-24 ${
              highlightId === IRON_GIANT_BOSS.id ? 'ff3-target-highlight' : ''
            }`}
            aria-label="#226 Iron Giant Superboss guide"
          >
            <div className="ff3-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-white">
                  #{IRON_GIANT_BOSS.bestiaryNo} {IRON_GIANT_BOSS.name} — 3D Remake Superboss
                </h2>
              </div>
              <span className="font-mono text-xs font-bold text-amber-200">
                Level {IRON_GIANT_BOSS.level} · {IRON_GIANT_BOSS.hp} HP · 4 Actions / Turn
              </span>
            </div>

            <div className="space-y-4 p-4 sm:p-5 text-xs">
              <CheckBoxRow
                id={`chk-${IRON_GIANT_BOSS.id}`}
                checked={Boolean(remakeChecked[IRON_GIANT_BOSS.id])}
                onToggle={() => toggleRemakeCheck(IRON_GIANT_BOSS.id)}
                label={`Defeat #${IRON_GIANT_BOSS.bestiaryNo} ${IRON_GIANT_BOSS.name} (${IRON_GIANT_BOSS.hp} HP)`}
                badge={<span className="ff3-pill recovery-3d">Metal Card · Steely Resolve</span>}
              />

              <div className="grid gap-3 md:grid-cols-2">
                <div className="ff3-panel space-y-1.5 p-3.5 leading-relaxed text-ink-secondary">
                  <p>
                    <strong className="text-ink">Combat Stats:</strong> {IRON_GIANT_BOSS.combatStats}
                  </p>
                  <p>
                    <strong className="text-ink">Affinities:</strong> {IRON_GIANT_BOSS.affinities}
                  </p>
                  <p>
                    <strong className="text-crystal">Rewards:</strong> {IRON_GIANT_BOSS.rewards}
                  </p>
                </div>

                <div className="ff3-panel space-y-1.5 p-3.5 leading-relaxed text-ink-secondary">
                  <p>
                    <strong className="text-ink">Phase 1 (100% down to ~35% HP):</strong>{' '}
                    {IRON_GIANT_BOSS.phaseOne}
                  </p>
                  <p>
                    <strong className="text-ink">Phase 2 (Below ~35% / ~70,000 HP):</strong>{' '}
                    {IRON_GIANT_BOSS.phaseTwo}
                  </p>
                </div>
              </div>

              <div className="ff3-panel space-y-2 p-4">
                <h3 className="font-display text-sm font-bold text-ink">
                  Pre-Fight Preparation Checklist
                </h3>
                <ul className="list-disc space-y-1 pl-5 leading-relaxed text-ink-secondary">
                  {IRON_GIANT_CAVE_SUMMARY.preparationChecklist.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-ink">
                  3 Verified Winning Party Setups
                </h3>
                <div className="grid gap-3 lg:grid-cols-3">
                  {IRON_GIANT_BOSS.strategy.map((strat) => (
                    <article key={strat.title} className="ff3-panel space-y-1.5 p-3.5">
                      <h4 className="font-display text-xs font-bold text-crystal">
                        {strat.title}
                      </h4>
                      <p className="leading-relaxed text-ink-secondary">{strat.detail}</p>
                    </article>
                  ))}
                </div>
              </div>

              <p className="text-[11px] italic text-ink-muted">{IRON_GIANT_BOSS.sourceCaveat}</p>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 3: LEGENDARY SMITH (10 SPOTS) & ALL 23 JOB LV.99 MASTERY ITEMS */}
      {subTab === 'mastery-gear' && (
        <div
          id="mastery-gear"
          role="tabpanel"
          aria-labelledby="ff3-r3d-tab-mastery-gear"
          className="space-y-6 scroll-mt-24"
        >
          {/* Legendary Smith Rules & 10 Random Locations */}
          <section className="ff3-window overflow-hidden" aria-label="Legendary Smith rules and 10 spawn locations">
            <div className="ff3-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Hammer className="h-4 w-4 text-sky-200" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-white">
                  Legendary Smith — Rules &amp; All 10 Random Locations
                </h2>
              </div>
              <span className="font-mono text-xs text-sky-100">
                Fastest loop: bounce between Gysahl &amp; Healing Copse
              </span>
            </div>

            <div className="space-y-4 p-4 sm:p-5 text-xs">
              <div className="grid gap-3 md:grid-cols-2">
                {LEGENDARY_SMITH_RULES.map((rule) => (
                  <article key={rule.id} className="ff3-panel space-y-1.5 p-3.5">
                    <h3 className="font-display text-sm font-bold text-ink">{rule.title}</h3>
                    <p className="leading-relaxed text-ink-secondary">{rule.detail}</p>
                  </article>
                ))}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="ff3-panel space-y-2 p-4">
                  <h3 className="font-display text-sm font-bold text-crystal">
                    Floating Continent (6 Spots)
                  </h3>
                  <ul className="space-y-1.5">
                    {floatingSmithSpots.map((spot) => (
                      <li
                        key={spot.id}
                        id={spot.id}
                        className={`ff3-panel-muted rounded border ff3-divider px-2.5 py-1.5 scroll-mt-24 ${
                          highlightId === spot.id ? 'ff3-target-highlight' : ''
                        }`}
                      >
                        <strong className="text-ink">{spot.town}:</strong>{' '}
                        <span className="text-ink-secondary">{spot.exactSpot}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="ff3-panel space-y-2 p-4">
                  <h3 className="font-display text-sm font-bold text-crystal">
                    Surface World (4 Spots)
                  </h3>
                  <ul className="space-y-1.5">
                    {surfaceSmithSpots.map((spot) => (
                      <li
                        key={spot.id}
                        id={spot.id}
                        className={`ff3-panel-muted rounded border ff3-divider px-2.5 py-1.5 scroll-mt-24 ${
                          highlightId === spot.id ? 'ff3-target-highlight' : ''
                        }`}
                      >
                        <strong className="text-ink">{spot.town}:</strong>{' '}
                        <span className="text-ink-secondary">{spot.exactSpot}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* All 23 Job Lv.99 Mastery Items (Direct Single Source of Truth from MASTERY_3D_ITEMS) */}
          <section className="ff3-window overflow-hidden" aria-label="All 23 Job Level 99 Mastery items">
            <div className="ff3-window-header flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  All 23 Job Level 99 Mastery Items &amp; Cards ({filteredMastery.length} Shown)
                </h2>
                <p className="text-xs text-sky-100">
                  Freelancer + all 22 Crystal &amp; Onion jobs — equippable exclusively by that job.
                </p>
              </div>
            </div>

            <div className="space-y-4 p-4 sm:p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={masteryQuery}
                    onChange={(e) => setMasteryQuery(e.target.value)}
                    placeholder="Filter 23 mastery items by job, item name, slot, or effect (e.g. Gigantic Axe, Muramasa, Reflect)..."
                    aria-label="Filter 23 3D Remake Job Level 99 Mastery items"
                    className="ff3-input w-full py-1.5 pl-8 pr-3 text-xs"
                  />
                </div>
                <select
                  value={masteryCrystal}
                  onChange={(e) => setMasteryCrystal(e.target.value as CrystalFilter)}
                  aria-label="Filter 23 Mastery items by crystal tier"
                  className="ff3-select px-3 py-1.5 text-xs"
                >
                  {CRYSTAL_GROUPS.map((grp) => (
                    <option key={grp} value={grp}>
                      {grp === 'All' ? 'All Crystal Tiers (23)' : grp}
                    </option>
                  ))}
                </select>
              </div>

              {filteredMastery.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-muted">
                  No mastery items matched that filter. Clear the search box or pick &ldquo;All Crystal Tiers&rdquo;.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {filteredMastery.map((entry) => {
                    const cardId = `r3d-${entry.id}`;
                    return (
                    <article
                      key={entry.id}
                      id={cardId}
                      className={`ff3-panel space-y-1.5 p-3.5 text-xs scroll-mt-24 ${
                        highlightId === cardId ? 'ff3-target-highlight' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-ink">
                          {entry.jobName} — {entry.item}
                        </h3>
                        <span className="inline-flex flex-wrap gap-1">
                          <span className="rounded bg-sky-950/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-muted dark:bg-white/10">
                            {entry.slot}
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-crystal">
                            {entry.crystal3d}
                          </span>
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-ink-muted">
                        Mastery Trophy: {entry.card}
                      </p>
                      <p className="leading-relaxed text-ink-secondary">
                        <strong className="text-ink">Stats &amp; Effect:</strong> {entry.stats}
                      </p>
                      {entry.note && (
                        <p className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] text-ink">
                          <strong>Note:</strong> {entry.note}
                        </p>
                      )}
                    </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
