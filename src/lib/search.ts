import type { SearchResultItem } from '../types/guide';
import { ACHIEVEMENTS, EDITION_DELTAS } from '../data/achievementsAndEditions';
import { BESTIARY, BESTIARY_BY_NO } from '../data/bestiary';
import {
  BARD_SONGS_3D,
  BARD_SONGS_PR,
  CHEST_LOCATIONS,
  GEOMANCER_TERRAIN_GROUPS,
  GEOMANCER_TERRAIN_SPELLS,
  HP_GROWTH_AND_JL_RULES,
  JOB_CLASSES,
  MASTERY_3D_ITEMS,
  PARTY_PRESETS,
  SUMMON_EFFECT_TABLE,
} from '../data/chestsAndJobs';
import { ITEMS_ENCYCLOPEDIA } from '../data/itemsEncyclopedia';
import { MAGIC_SPELLS, TOWN_SHOPS } from '../data/magicAndShops';
import {
  AEON_MINI_BOSS_CARD,
  IRON_GIANT_BOSS,
  IRON_GIANT_CAVE_ENEMIES,
  LEGENDARY_SMITH_LOCATIONS,
  MOGNET_CORRESPONDENTS,
  MOGNET_QUESTS,
} from '../data/remake3DBonus';
import { WALKTHROUGH_STEPS } from '../data/walkthrough';

interface IndexedSearchEntry {
  item: SearchResultItem;
  sortTitle: string;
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

  // 5. 22 PR Job Classes, PR Abilities, 3D-Only Commands, Deep Mechanics Tables & 6 Party Presets
  const abilityKindLabel = {
    command: 'PR Command',
    passive: 'PR Passive',
    magic: 'PR Magic',
  } as const;

  for (const job of JOB_CLASSES) {
    const abilityKeywords = job.prAbilities.map((a) => `${a.name} ${a.kind} ${a.detail}`);
    const masteryKeywords = job.mastery3d
      ? [job.mastery3d.card, job.mastery3d.item, job.mastery3d.slot, job.mastery3d.stats]
      : [];

    items.push({
      id: `search-job-${job.id}`,
      title: `${job.name} (${job.crystal})`,
      subtitle: `${job.role} · ${job.signatureCommands}`,
      category: '22 Jobs',
      view: 'jobs',
      targetId: job.id,
      keywords: redactSpoilerTerms(
        [
          job.name,
          job.crystal,
          job.role,
          job.signatureCommands,
          job.strengths,
          job.bestUseWindows,
          job.endgameGear,
          job.equippableWeapons,
          job.equippableArmor,
          job.lv99Mp ?? '',
          job.remake3dDelta,
          ...abilityKeywords,
          ...masteryKeywords,
          'job class crystal ability stats',
        ]
          .filter(Boolean)
          .join(' '),
        spoilerSafe,
      ),
    });

    // Dedicated index entry for each job-specific PR Command / Passive / Magic ability
    for (let idx = 0; idx < job.prAbilities.length; idx += 1) {
      const ability = job.prAbilities[idx];
      if (!ability || ability.name === 'Attack / Items') continue;
      items.push({
        id: `search-ability-${job.id}-${idx}`,
        title: `${ability.name} — ${job.name} (${abilityKindLabel[ability.kind]})`,
        subtitle: `${job.crystal} · ${ability.detail}`,
        category: '22 Jobs',
        view: 'jobs',
        targetId: job.id,
        keywords: redactSpoilerTerms(
          [
            ability.name,
            ability.kind,
            ability.detail,
            job.name,
            job.crystal,
            'job ability command passive pixel remaster',
          ].join(' '),
          spoilerSafe,
        ),
      });
    }
  }

  // Dedicated 3D-Remake-Only Command warnings pointing to their exact job dossier
  const REMAKE_3D_ONLY_COMMANDS: readonly {
    id: string;
    name: string;
    jobId: string;
    jobName: string;
    summary: string;
  }[] = [
    {
      id: 'advance',
      name: 'Advance',
      jobId: 'job-warrior',
      jobName: 'Warrior',
      summary: '3D Remake exclusive (NOT in Pixel Remaster): deals & takes (1.5 + JL/110)× damage.',
    },
    {
      id: 'retaliate',
      name: 'Retaliate',
      jobId: 'job-monk',
      jobName: 'Monk',
      summary: '3D Remake exclusive (NOT in Pixel Remaster): acts first, +JL DEF, 2× physical counter.',
    },
    {
      id: 'provoke',
      name: 'Provoke',
      jobId: 'job-viking',
      jobName: 'Viking',
      summary: '3D Remake exclusive (PR Viking uses Draw Attacks + Critical Defense instead): 1-enemy taunt + -(JL/2)% DEF.',
    },
    {
      id: 'souleater',
      name: 'Souleater',
      jobId: 'job-dark-knight',
      jobName: 'Dark Knight',
      summary: '3D Remake exclusive (PR Dark Knight uses 0-HP Bladeblitz instead): sacrifices 20% current HP for dark AoE.',
    },
  ];

  for (const cmd3d of REMAKE_3D_ONLY_COMMANDS) {
    items.push({
      id: `search-3d-cmd-${cmd3d.id}`,
      title: `${cmd3d.name} — ${cmd3d.jobName} (3D Remake Only)`,
      subtitle: cmd3d.summary,
      category: '22 Jobs',
      view: 'jobs',
      targetId: cmd3d.jobId,
      keywords: `${cmd3d.name} ${cmd3d.jobName} ${cmd3d.summary} 3d remake ds psp command delta ability`,
    });
  }

  // Geomancer Terrain (8 PR Spells + 5 Groups A–E)
  for (const spell of GEOMANCER_TERRAIN_SPELLS) {
    items.push({
      id: `search-${spell.id}`,
      title: `${spell.name} — Geomancer Terrain (PR)`,
      subtitle: `${spell.target} · ${spell.element} · Groups ${spell.groups.join(', ')} · ${spell.effect}`,
      category: '22 Jobs',
      view: 'jobs',
      targetId: spell.id,
      keywords: redactSpoilerTerms(
        `${spell.name} ${spell.jpName} ${spell.target} ${spell.element} ${spell.effect} geomancer terrain group ${spell.groups.join(' ')}`,
        spoilerSafe,
      ),
    });
  }

  for (const grp of GEOMANCER_TERRAIN_GROUPS) {
    const resolvedDungeons = pickText(grp.dungeons, grp.spoilerDungeons, spoilerSafe);
    items.push({
      id: `search-${grp.id}`,
      title: `Geomancer Terrain Group ${grp.group}`,
      subtitle: `${grp.spells.join(', ')} · ${grp.overworld}`,
      category: '22 Jobs',
      view: 'jobs',
      targetId: grp.id,
      keywords: redactSpoilerTerms(
        `geomancer terrain group ${grp.group} ${grp.spells.join(' ')} ${grp.overworld} ${resolvedDungeons}`,
        spoilerSafe,
      ),
    });
  }

  // Bard Songs (4 PR Job-Level Songs + 5 3D Harp-Tied Songs)
  for (const song of [...BARD_SONGS_PR, ...BARD_SONGS_3D]) {
    const isPr = song.edition === 'pixel-remaster';
    const editionTag = isPr ? 'PR' : '3D Remake';
    items.push({
      id: `search-${song.id}`,
      title: isPr ? `${song.name} — Bard Song` : `${song.name} — Bard Song (3D Remake Harp)`,
      subtitle: `${editionTag} · ${song.unlockRequirement} · ${song.target} · ${song.duration}`,
      category: '22 Jobs',
      view: 'jobs',
      targetId: song.id,
      keywords: redactSpoilerTerms(
        `${song.name} ${song.jpName ?? ''} bard sing song harp ${editionTag} pixel remaster ${song.unlockRequirement} ${song.target} ${song.duration} ${song.effect}`,
        spoilerSafe,
      ),
    });
  }

  // Evoker vs. Summoner Comparison (All 8 Eidolons)
  for (const row of SUMMON_EFFECT_TABLE) {
    items.push({
      id: `search-${row.id}`,
      title: `${row.highLevel.name} / ${row.eidolon} (Evoker vs. Summoner)`,
      subtitle: `Lv.${row.level} ${row.spellName} · Evoker: ${row.evokerWhite.name} / ${row.evokerBlack.name} · Summoner: ${row.highLevel.name}`,
      category: '22 Jobs',
      view: 'jobs',
      targetId: row.id,
      keywords: redactSpoilerTerms(
        [
          row.eidolon,
          row.spellName,
          row.evokerWhite.name,
          row.evokerWhite.effect,
          row.evokerWhite.powerOrHit,
          row.evokerBlack.name,
          row.evokerBlack.effect,
          row.evokerBlack.powerOrHit,
          row.highLevel.name,
          row.highLevel.effect,
          row.highLevel.powerOrHit,
          'evoker summoner sage summon eidolon white black high-level',
        ].join(' '),
        spoilerSafe,
      ),
    });
  }

  // HP Growth & Job Level Mechanics Reference
  items.push({
    id: 'search-ref-stats-hp-vit',
    title: 'Lv.99 Job Stat Matrix, 9,999 HP VIT Growth & Job Level Rules',
    subtitle: 'Viking / Black Belt 99 VIT leveling · PR 5 actions = +1 JL vs. 3D JEXP curve',
    category: '22 Jobs',
    view: 'jobs',
    targetId: 'ref-stats',
    keywords: [
      'hp growth vit formula 9999 hp leveling job level jexp 5 actions',
      HP_GROWTH_AND_JL_RULES.hpRetentionRule,
      HP_GROWTH_AND_JL_RULES.hpFormula,
      HP_GROWTH_AND_JL_RULES.prJobLevelRule,
      HP_GROWTH_AND_JL_RULES.remake3dJobLevelRule,
    ].join(' '),
  });

  // 3D Remake Legendary Smith Lv.99 Mastery Items (All 23)
  for (const mastery of MASTERY_3D_ITEMS) {
    items.push({
      id: `search-${mastery.id}`,
      title: `${mastery.item} — ${mastery.jobName} Mastery (3D Remake)`,
      subtitle: `3D Remake Exclusive · ${mastery.card} · ${mastery.slot} · ${mastery.stats}`,
      category: '22 Jobs',
      view: 'jobs',
      targetId: mastery.id,
      keywords: [
        mastery.item,
        mastery.card,
        mastery.jobName,
        mastery.crystal3d,
        mastery.slot,
        mastery.stats,
        mastery.note ?? '',
        '3d remake legendary smith mastery item card job level 99',
      ]
        .filter(Boolean)
        .join(' '),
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
      keywords: redactSpoilerTerms(
        [
          preset.name,
          preset.window,
          ...preset.composition,
          preset.whyItWorks,
          preset.watchOutFor,
          'party preset build team composition',
        ].join(' '),
        spoilerSafe,
      ),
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

  // 7. Fenced 3D Remake Bonus Guide (Mognet, Sidequests, Legendary Smith, ??? Cave & #226 Iron Giant)
  for (const npc of MOGNET_CORRESPONDENTS) {
    items.push({
      id: `search-r3d-${npc.id}`,
      title: `Mognet: ${npc.name} (${npc.town})`,
      subtitle: `3D Remake Exclusive · Lead: ${npc.leadCharacter} · ${npc.letterTitles.length} letters`,
      category: '3D Remake Bonus',
      view: 'remake-3d',
      targetId: npc.id,
      keywords: redactSpoilerTerms(
        `${npc.name} ${npc.town} ${npc.leadCharacter} ${npc.letterTitles.join(' ')} ${npc.firstLetterAfter} ${npc.finalLetterHint} mognet mail letter 3d remake ds psp steam`,
        spoilerSafe,
      ),
    });
  }

  for (const quest of MOGNET_QUESTS) {
    items.push({
      id: `search-r3d-${quest.id}`,
      title: `${quest.title} (3D Remake)`,
      subtitle: `3D Remake Exclusive Sidequest · ${quest.reward}`,
      category: '3D Remake Bonus',
      view: 'remake-3d',
      targetId: quest.id,
      keywords: redactSpoilerTerms(
        `${quest.title} ${quest.prerequisite} ${quest.steps.join(' ')} ${quest.reward} ${quest.tip ?? ''} mognet sidequest 3d remake ds psp steam`,
        spoilerSafe,
      ),
    });
  }

  items.push({
    id: `search-r3d-${AEON_MINI_BOSS_CARD.id}`,
    title: `#${AEON_MINI_BOSS_CARD.bestiaryNo} ${AEON_MINI_BOSS_CARD.name} (Cid's Basement · 3D Remake)`,
    subtitle: `3D Remake Quest Boss · Level ${AEON_MINI_BOSS_CARD.level} · ${AEON_MINI_BOSS_CARD.hp} HP`,
    category: '3D Remake Bonus',
    view: 'remake-3d',
    targetId: AEON_MINI_BOSS_CARD.id,
    keywords: redactSpoilerTerms(
      `${AEON_MINI_BOSS_CARD.name} ${AEON_MINI_BOSS_CARD.bestiaryNo} ${AEON_MINI_BOSS_CARD.combatStats} ${AEON_MINI_BOSS_CARD.threat} ${AEON_MINI_BOSS_CARD.rewards} cid basement unknown metal orichalcum 3d remake`,
      spoilerSafe,
    ),
  });

  for (const enemy of IRON_GIANT_CAVE_ENEMIES) {
    items.push({
      id: `search-r3d-${enemy.id}`,
      title: `#${enemy.bestiaryNo} ${enemy.name} (??? Cave · 3D Remake)`,
      subtitle: `3D Remake Exclusive Farm · Level ${enemy.level} · ${enemy.hp} HP`,
      category: '3D Remake Bonus',
      view: 'remake-3d',
      targetId: enemy.id,
      keywords: redactSpoilerTerms(
        `${enemy.name} ${enemy.bestiaryNo} ${enemy.combatStats} ${enemy.threat} ${enemy.rewards} ??? cave iron giant onion gear dragon 3d remake`,
        spoilerSafe,
      ),
    });
  }

  items.push({
    id: `search-r3d-${IRON_GIANT_BOSS.id}`,
    title: `#${IRON_GIANT_BOSS.bestiaryNo} ${IRON_GIANT_BOSS.name} (??? Cave Superboss · 3D Remake)`,
    subtitle: `3D Remake Exclusive Superboss · Level ${IRON_GIANT_BOSS.level} · ${IRON_GIANT_BOSS.hp} HP`,
    category: '3D Remake Bonus',
    view: 'remake-3d',
    targetId: IRON_GIANT_BOSS.id,
    keywords: redactSpoilerTerms(
      `${IRON_GIANT_BOSS.name} ${IRON_GIANT_BOSS.bestiaryNo} ${IRON_GIANT_BOSS.combatStats} ${IRON_GIANT_BOSS.phaseOne} ${IRON_GIANT_BOSS.phaseTwo} ${IRON_GIANT_BOSS.rewards} ${IRON_GIANT_BOSS.strategy.map((s) => `${s.title} ${s.detail}`).join(' ')} ??? cave metal card steely resolve 3d remake superboss`,
      spoilerSafe,
    ),
  });

  for (const spot of LEGENDARY_SMITH_LOCATIONS) {
    items.push({
      id: `search-r3d-${spot.id}`,
      title: `Legendary Smith Spot: ${spot.town} (${spot.region})`,
      subtitle: `3D Remake Exclusive · ${spot.exactSpot}`,
      category: '3D Remake Bonus',
      view: 'remake-3d',
      targetId: spot.id,
      keywords: redactSpoilerTerms(
        `legendary smith master smith ${spot.town} ${spot.region} ${spot.exactSpot} job level 99 mastery item 3d remake`,
        spoilerSafe,
      ),
    });
  }

  return items;
}

const DISPLAY_TERMS = {
  PR: 'Pixel Remaster',
  JL: 'Job Level',
  JEXP: 'Job EXP',
} as const;

const DISPLAY_TERM_PATTERN = /\b(?:PR|JL|JEXP)\b/g;

function getCachedIndex(spoilerSafe: boolean): readonly IndexedSearchEntry[] {
  const key = spoilerSafe ? 'safe' : 'full';
  const existing = cachedIndices[key];
  if (existing) return existing;

  const built: IndexedSearchEntry[] = createSearchItems(spoilerSafe).map((item) => {
    const titleLower = item.title.toLowerCase();
    const subtitleLower = item.subtitle.toLowerCase();
    // Keep the original text for matching, scoring, and tie-breaking. Expand labels only for display.
    const title = item.title.replace(
      DISPLAY_TERM_PATTERN,
      (term) => DISPLAY_TERMS[term as keyof typeof DISPLAY_TERMS],
    );
    const subtitle = item.subtitle.replace(
      DISPLAY_TERM_PATTERN,
      (term) => DISPLAY_TERMS[term as keyof typeof DISPLAY_TERMS],
    );
    const expanded =
      title !== item.title || subtitle !== item.subtitle
        ? ` ${title.toLowerCase()} ${subtitle.toLowerCase()}`
        : '';
    return {
      item: title === item.title && subtitle === item.subtitle ? item : { ...item, title, subtitle },
      sortTitle: item.title,
      titleLower,
      subtitleLower,
      haystack: `${titleLower} ${subtitleLower}${expanded} ${item.keywords.toLowerCase()}`,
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
  const scored: { entry: IndexedSearchEntry; score: number }[] = [];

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

    scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score || a.entry.sortTitle.localeCompare(b.entry.sortTitle));
  return scored.slice(0, cap).map(({ entry }) => entry.item);
}
