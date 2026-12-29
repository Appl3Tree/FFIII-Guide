import type { SearchResultItem } from '../types/guide';
import { ACHIEVEMENTS, EDITION_DELTAS } from '../data/achievementsAndEditions';
import { BESTIARY, BESTIARY_BY_NO } from '../data/bestiary';
import { CHEST_LOCATIONS, JOB_CLASSES, PARTY_PRESETS } from '../data/chestsAndJobs';
import { ITEMS_ENCYCLOPEDIA } from '../data/itemsEncyclopedia';
import { MAGIC_SPELLS, TOWN_SHOPS } from '../data/magicAndShops';
import { WALKTHROUGH_STEPS } from '../data/walkthrough';

interface IndexedSearchEntry {
  item: SearchResultItem;
  titleLower: string;
  subtitleLower: string;
  haystack: string;
}

const QUICK_JUMP_TARGET_IDS: readonly string[] = [
  'step-04-vikings-cove-nepto-temple',
  'step-08-castle-hein',
  'step-13-saronia-dragon-spire-garuda',
  'step-18-cave-of-shadows-earth-crystal-dogas-grotto',
  'step-21-crystal-tower-mirror-gate',
  'bestiary-198',
  'bestiary-185',
  'bestiary-225',
  'spell-white-arise',
  'spell-summon-bahamur',
  'shop-eureka',
  'loc-castle-hein',
  'loc-world-of-darkness',
  'item-armor-ribbon',
  'item-weapon-excalibur',
  'item-weapon-onion-sword',
  'job-ninja',
  'job-sage',
  'job-dragoon',
  'preset-final-four-ribbons',
  'ach-master-of-iii',
  'ach-item-detector',
  'ach-adventurous-wayfarer',
  'delta-gungnir-ultima-fuma',
];

const cachedIndices: {
  safe?: readonly IndexedSearchEntry[];
  full?: readonly IndexedSearchEntry[];
} = {};

const cachedQuickJumps: {
  safe?: readonly SearchResultItem[];
  full?: readonly SearchResultItem[];
} = {};

function pickText(safeText: string, spoilerText: string | undefined, spoilerSafe: boolean): string {
  if (spoilerSafe || !spoilerText) return safeText;
  return spoilerText;
}

function redactSpoilerTerms(text: string, spoilerSafe: boolean): string {
  if (!spoilerSafe) return text;
  return text
    .replace(/\bCloud of Darkness\b/gi, 'The Sovereign of the Final Realm')
    .replace(/\bWorld of Darkness\b/gi, 'Final Realm')
    .replace(/\bXande's Clone\b/gi, 'Mirror Guardian')
    .replace(/\bFlooded Surface World\b/gi, 'Outer Ocean')
    .replace(/\bAria's Sacrifice\b/gi, 'Temple of Water')
    .replace(/\bDoga & Unei's Sacrifice\b/gi, "Twin Masters' Trial");
}

function createSearchItems(spoilerSafe: boolean): SearchResultItem[] {
  const items: SearchResultItem[] = [];

  // 1. Walkthrough (22 chronological stops)
  for (const step of WALKTHROUGH_STEPS) {
    const resolvedTitle = pickText(step.title, step.spoilerTitle, spoilerSafe);
    const bossNames = (step.bossCards ?? []).map((boss) =>
      pickText(boss.name, boss.spoilerName, spoilerSafe),
    );
    const pickupLabels = step.pickupChecks.map((p) => p.label);
    const shopTowns = (step.inlineShops ?? []).map((s) => s.town);
    const missParts: string[] = [];
    if (step.missableChestCount > 0) missParts.push(`${step.missableChestCount} missable chests`);
    if (step.missableHiddenCount > 0) missParts.push(`${step.missableHiddenCount} missable hidden`);
    const missTag = missParts.length > 0 ? ` · ${missParts.join(', ')}` : '';

    items.push({
      id: `search-walkthrough-${step.id}`,
      title: `Step ${step.order}: ${resolvedTitle}`,
      subtitle: `${step.location} · ${step.cumulativeChests}/367 chests · ${step.cumulativeHiddenItems}/61 hidden${missTag}`,
      category: 'Walkthrough',
      view: 'walkthrough',
      targetId: step.id,
      keywords: redactSpoilerTerms(
        [
          step.actTitle,
          step.crystalTag === 'darkness'
            ? spoilerSafe
              ? 'final realm final spire'
              : 'world of darkness cloud of darkness final spire'
            : `${step.crystalTag} crystal`,
          step.location,
          step.summary,
          step.isOneTimeDungeon ? 'one-time dungeon missable ponr' : '',
          step.gate ? `${step.gate.title} ${step.gate.warning}` : '',
          ...bossNames,
          ...pickupLabels,
          ...shopTowns,
        ]
          .filter(Boolean)
          .join(' '),
        spoilerSafe,
      ),
    });
  }

  // 2. Bestiary (all 225 entries)
  for (const entry of BESTIARY) {
    const resolvedName = pickText(entry.name, entry.spoilerName, spoilerSafe);
    const locDisplay = redactSpoilerTerms(entry.locations, spoilerSafe);
    items.push({
      id: `search-bestiary-${entry.no}`,
      title: `#${entry.no} ${resolvedName}`,
      subtitle: `HP ${entry.hp} · ATK ${entry.attack} · DEF ${entry.defense} · ${entry.gil.toLocaleString()} Gil · ${locDisplay}`,
      category: 'Bestiary',
      view: 'bestiary',
      targetId: entry.id,
      keywords: redactSpoilerTerms(
        [
          entry.no,
          `#${entry.no}`,
          resolvedName,
          locDisplay,
          entry.weaknesses,
          entry.elementalResistances,
          entry.statusImmunities,
          ...entry.drops.map((d) => `${d.item} ${d.kind}`),
          entry.notes,
          entry.isBoss ? 'boss' : '',
          entry.isMissable ? `missable ${entry.missableCutoff ?? ''}` : '',
          entry.isRare ? `rare spawn ${entry.rareRate ?? ''}` : '',
        ]
          .filter(Boolean)
          .join(' '),
        spoilerSafe,
      ),
    });
  }

  // 3. Magic Spells (all 56: 24 White + 24 Black + 8 Summons) & Town Shops (all 20)
  for (const spell of MAGIC_SPELLS) {
    const schoolLabel =
      spell.school === 'white'
        ? 'White Magic'
        : spell.school === 'black'
          ? 'Black Magic'
          : 'Summon Magic';
    items.push({
      id: `search-spell-${spell.id}`,
      title: `${spell.name} (${schoolLabel} Lv.${spell.level})`,
      subtitle: `${spell.cost} · ${spell.town}`,
      category: 'Magic & Shops',
      view: 'magic',
      targetId: spell.id,
      keywords: [
        spell.name,
        schoolLabel,
        `lv.${spell.level}`,
        `level ${spell.level}`,
        spell.cost,
        spell.town,
        spell.effect,
        spell.jobs,
        spell.recommended ? 'recommended essential spell' : 'optional',
      ]
        .filter(Boolean)
        .join(' '),
    });
  }

  for (const shop of TOWN_SHOPS) {
    const inventoryNames = [
      ...shop.weapons.map((w) => w.name),
      ...shop.armor.map((a) => a.name),
      ...shop.items.map((it) => it.name),
      ...shop.magic.map((m) => m.name),
    ];
    items.push({
      id: `search-shop-${shop.id}`,
      title: `${shop.town} Shops`,
      subtitle: `Act ${shop.act} · ${shop.region} · ${shop.weapons.length} weapons · ${shop.armor.length} armor · ${shop.magic.length} spells`,
      category: 'Magic & Shops',
      view: 'magic',
      targetId: shop.id,
      keywords: [shop.town, shop.region, 'shop vendor merchant buy', ...inventoryNames].join(' '),
    });
  }

  // 4. Chest & Hidden-Item Locations (46 = 367 chests / 61 hidden) & Items Encyclopedia (196)
  for (const loc of CHEST_LOCATIONS) {
    const resolvedName = pickText(loc.name, loc.spoilerName, spoilerSafe);
    const counts: string[] = [];
    if (loc.chestCount > 0) counts.push(`${loc.chestCount} chests`);
    if (loc.hiddenItemCount > 0) counts.push(`${loc.hiddenItemCount} hidden`);
    const missTotal = loc.missableChestCount + loc.missableHiddenCount;
    items.push({
      id: `search-chest-${loc.id}`,
      title: `${resolvedName} (${counts.join(' · ')})`,
      subtitle:
        missTotal > 0
          ? `Act ${loc.act} · PERMANENTLY MISSABLE (${loc.missableChestCount} chests, ${loc.missableHiddenCount} hidden)`
          : `Act ${loc.act} · Revisitable`,
      category: 'Chests & Items',
      view: 'chests',
      targetId: loc.id,
      keywords: redactSpoilerTerms(
        [
          resolvedName,
          'chest treasure hidden item detector',
          missTotal > 0 ? 'missable one-time ponr' : 'revisitable',
          ...loc.notableLoot,
          loc.notes,
        ]
          .filter(Boolean)
          .join(' '),
        spoilerSafe,
      ),
    });
  }

  const itemCategoryLabels = {
    weapon: 'Weapon',
    armor: 'Armor',
    consumable: 'Usable Item',
    'key-item': 'Key Item',
  } as const;

  for (const item of ITEMS_ENCYCLOPEDIA) {
    const catLabel = itemCategoryLabels[item.category];
    const droppedByTerms = item.droppedByNos.map((no) => {
      const enemy = BESTIARY_BY_NO[no];
      if (!enemy) return `#${no}`;
      return `#${no} ${pickText(enemy.name, enemy.spoilerName, spoilerSafe)}`;
    });

    items.push({
      id: `search-item-${item.id}`,
      title: item.name,
      subtitle: `${catLabel} · ${item.subCategory} · ${item.stats} · ${item.cost}`,
      category: 'Chests & Items',
      view: 'chests',
      targetId: item.id,
      keywords: redactSpoilerTerms(
        [
          item.name,
          catLabel,
          item.category,
          item.subCategory,
          item.stats,
          item.cost,
          item.jobs ?? '',
          item.effect,
          item.sources,
          item.recovery,
          ...droppedByTerms,
        ]
          .filter(Boolean)
          .join(' '),
        spoilerSafe,
      ),
    });
  }

  // 5. 22 PR Job Classes & 6 Party Presets
  for (const job of JOB_CLASSES) {
    items.push({
      id: `search-job-${job.id}`,
      title: `${job.name} (${job.crystal})`,
      subtitle: `${job.role} · ${job.signatureCommands}`,
      category: '22 Jobs',
      view: 'jobs',
      targetId: job.id,
      keywords: [
        job.name,
        job.crystal,
        job.role,
        job.signatureCommands,
        job.strengths,
        job.bestUseWindows,
        job.endgameGear,
        'job class crystal',
      ].join(' '),
    });
  }

  for (const preset of PARTY_PRESETS) {
    items.push({
      id: `search-preset-${preset.id}`,
      title: preset.name,
      subtitle: `${preset.window} · ${preset.composition.join(' / ')}`,
      category: '22 Jobs',
      view: 'jobs',
      targetId: preset.id,
      keywords: [
        preset.name,
        preset.window,
        ...preset.composition,
        preset.whyItWorks,
        preset.watchOutFor,
        'party preset build team composition',
      ].join(' '),
    });
  }

  // 6. Achievements (31) & Edition Deltas (8)
  for (const ach of ACHIEVEMENTS) {
    items.push({
      id: `search-ach-${ach.id}`,
      title: ach.name,
      subtitle: `${ach.trophyGrade} · ${redactSpoilerTerms(ach.condition, spoilerSafe)}`,
      category: 'Achievements',
      view: 'achievements',
      targetId: ach.id,
      keywords: redactSpoilerTerms(
        [
          ach.name,
          ach.trophyGrade,
          ach.condition,
          ach.category,
          ach.tip,
          ach.missable ? 'missable' : '',
          'trophy achievement',
          ach.xboxIncluded ? 'xbox' : 'playstation steam platinum',
        ]
          .filter(Boolean)
          .join(' '),
        spoilerSafe,
      ),
    });
  }

  for (const delta of EDITION_DELTAS) {
    items.push({
      id: `search-delta-${delta.id}`,
      title: delta.title,
      subtitle: `${delta.editions} · ${delta.pixelRemasterStatus}`,
      category: 'Achievements',
      view: 'achievements',
      targetId: delta.id,
      keywords: redactSpoilerTerms(
        `${delta.title} ${delta.editions} ${delta.pixelRemasterStatus} ${delta.details} 3d remake ds psp steam famicom version difference`,
        spoilerSafe,
      ),
    });
  }

  return items;
}

function getCachedIndex(spoilerSafe: boolean): readonly IndexedSearchEntry[] {
  const key = spoilerSafe ? 'safe' : 'full';
  const existing = cachedIndices[key];
  if (existing) return existing;

  const built: IndexedSearchEntry[] = createSearchItems(spoilerSafe).map((item) => {
    const titleLower = item.title.toLowerCase();
    const subtitleLower = item.subtitle.toLowerCase();
    return {
      item,
      titleLower,
      subtitleLower,
      haystack: `${titleLower} ${subtitleLower} ${item.keywords.toLowerCase()}`,
    };
  });
  cachedIndices[key] = built;
  return built;
}

function getQuickJumps(spoilerSafe: boolean): readonly SearchResultItem[] {
  const key = spoilerSafe ? 'safe' : 'full';
  const existing = cachedQuickJumps[key];
  if (existing) return existing;

  const byTarget = new Map<string, SearchResultItem>();
  for (const entry of getCachedIndex(spoilerSafe)) {
    byTarget.set(entry.item.targetId, entry.item);
  }
  const picks: SearchResultItem[] = [];
  for (const targetId of QUICK_JUMP_TARGET_IDS) {
    const match = byTarget.get(targetId);
    if (match) picks.push(match);
  }
  cachedQuickJumps[key] = picks;
  return picks;
}

export function buildSearchIndex(spoilerSafe: boolean): SearchResultItem[] {
  return getCachedIndex(spoilerSafe).map((entry) => entry.item);
}

export function searchGuide(
  query: string,
  spoilerSafe: boolean,
  limit = 24,
): SearchResultItem[] {
  const cap = Math.max(1, limit);
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return getQuickJumps(spoilerSafe).slice(0, cap);
  }

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const index = getCachedIndex(spoilerSafe);
  const scored: { item: SearchResultItem; score: number }[] = [];

  for (const entry of index) {
    let matchedAll = true;
    for (const token of tokens) {
      if (!entry.haystack.includes(token)) {
        matchedAll = false;
        break;
      }
    }
    if (!matchedAll) continue;

    let score = 0;
    if (entry.titleLower === normalized) score += 100;
    else if (entry.titleLower.startsWith(normalized)) score += 60;
    else if (entry.titleLower.includes(normalized)) score += 40;
    if (entry.subtitleLower.includes(normalized)) score += 20;

    for (const token of tokens) {
      if (entry.titleLower.includes(token)) score += 15;
      else if (entry.subtitleLower.includes(token)) score += 8;
      else score += 4;
    }

    scored.push({ item: entry.item, score });
  }

  scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));
  return scored.slice(0, cap).map((entry) => entry.item);
}
