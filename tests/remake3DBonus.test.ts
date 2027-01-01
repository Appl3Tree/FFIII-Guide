import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MASTERY_3D_ITEMS } from '../src/data/chestsAndJobs';
import { ALL_PROGRESS_IDS, getPlaystyleIds } from '../src/data/progressIds';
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
} from '../src/data/remake3DBonus';
import { COMPANION_KEY } from '../src/lib/companionStorage';
import {
  ALLOWED_REMAKE3D_IDS,
  loadRemake3DChecked,
  MAX_REMAKE_3D_STORAGE_BYTES,
  REMAKE_3D_STORAGE_KEY,
  sanitizeRemake3DChecked,
  saveRemake3DChecked,
} from '../src/lib/remake3DStorage';
import {
  getScopedStorageKey,
  STORAGE_KEY,
  THEME_MIRROR_KEY,
} from '../src/lib/storage';

class MemoryStorage implements Storage {
  private readonly store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? (this.store.get(key) ?? null) : null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) {
      collectStrings(item, out);
    }
  } else if (typeof value === 'object' && value !== null) {
    for (const prop of Object.values(value)) {
      collectStrings(prop, out);
    }
  }
  return out;
}

let originalWindowDescriptor: PropertyDescriptor | undefined;
let mockStorage: MemoryStorage;

function installMockWindow(storage: Storage | (() => Storage)): void {
  const mockWin: Record<string, unknown> = {};
  if (typeof storage === 'function') {
    Object.defineProperty(mockWin, 'localStorage', {
      configurable: true,
      get: storage,
    });
  } else {
    Object.defineProperty(mockWin, 'localStorage', {
      configurable: true,
      value: storage,
    });
  }

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: mockWin,
  });
}

describe('FF III 3D Remake Bonus data accuracy & cardinalities', () => {
  it('defines all 4 edition rows with exact Famicom/Pixel Remaster vs. 3D Remake fencing', () => {
    expect(REMAKE_EDITION_MATRIX).toHaveLength(4);

    const famicom = REMAKE_EDITION_MATRIX.find((row) => /Famicom/i.test(row.edition));
    const pixelRemaster = REMAKE_EDITION_MATRIX.find((row) => /Pixel Remaster/i.test(row.edition));
    const ds3d = REMAKE_EDITION_MATRIX.find((row) => /Nintendo DS/i.test(row.edition));
    const solo3d = REMAKE_EDITION_MATRIX.find((row) => /Solo 3D/i.test(row.edition));

    expect(famicom?.hasBonusQuests).toBe(false);
    expect(pixelRemaster?.hasBonusQuests).toBe(false);
    expect(ds3d?.hasBonusQuests).toBe(true);
    expect(solo3d?.hasBonusQuests).toBe(true);

    expect(ds3d?.note).toContain('May 20, 2014');
    expect(ds3d?.note).toContain('7 letters');
    expect(solo3d?.mognetAccess).toMatch(/removed/i);
  });

  it('defines exactly 6 Mognet NPC correspondents totaling 25 letters with zero Doga correspondent', () => {
    expect(MOGNET_RULES.length).toBeGreaterThanOrEqual(4);
    expect(new Set(MOGNET_RULES.map((r) => r.id)).size).toBe(MOGNET_RULES.length);

    expect(MOGNET_CORRESPONDENTS).toHaveLength(6);
    expect(MOGNET_CORRESPONDENTS.map((c) => c.id)).toEqual([
      'mognet-topapa',
      'mognet-takka',
      'mognet-sara',
      'mognet-cid',
      'mognet-four-old-men',
      'mognet-alus',
    ]);
    expect(MOGNET_CORRESPONDENTS.map((c) => c.leadCharacter)).toEqual([
      'Luneth',
      'Refia',
      'Ingus',
      'Anyone',
      'Anyone',
      'Arc',
    ]);

    const letterCounts = MOGNET_CORRESPONDENTS.map((c) => c.letterTitles.length);
    expect(letterCounts).toEqual([4, 5, 4, 4, 4, 4]);
    expect(letterCounts.reduce((sum, n) => sum + n, 0)).toBe(25);

    for (const correspondent of MOGNET_CORRESPONDENTS) {
      expect(correspondent.id).not.toMatch(/doga/i);
      expect(correspondent.name).not.toMatch(/doga/i);
    }
  });

  it('defines all 4 Mognet sidequests and #162 Aeon with verified 3D Remake facts', () => {
    expect(MOGNET_QUESTS).toHaveLength(4);
    expect(MOGNET_QUESTS.map((q) => q.id)).toEqual([
      'r3d-quest-onion-knight',
      'r3d-quest-sara-pendant',
      'r3d-quest-cid-aeon-ultima',
      'r3d-quest-iron-giant-cave',
    ]);

    const onionQuest = MOGNET_QUESTS[0];
    expect(onionQuest.steps.join(' ')).toContain('375 HP');
    expect(onionQuest.steps.join(' ')).toContain('Crystal Fragment');
    expect(onionQuest.tip).toContain('Level 92');
    expect(onionQuest.tip).toContain('Level 93');
    expect(onionQuest.tip).toContain('+12');
    expect(onionQuest.tip).toContain('Level 99');

    const ultimaQuest = MOGNET_QUESTS[2];
    expect(ultimaQuest.steps.join(' ')).toContain('Unknown Metal');
    expect(ultimaQuest.steps.join(' ')).toContain('Orichalcum');
    expect(ultimaQuest.reward).toContain('Attack 155');
    expect(ultimaQuest.reward).toContain('+15');
    expect(ultimaQuest.reward).toContain('One Sword to Slay Them All');
    expect(ultimaQuest.tip).toMatch(/NOT scale with current HP/i);

    const caveQuest = MOGNET_QUESTS[3];
    expect(caveQuest.steps.join(' ')).toContain('True Heroes');
    expect(caveQuest.steps.join(' ')).toContain('Saronian Legend');
    expect(caveQuest.steps.join(' ')).toContain('Nautilus');
    expect(caveQuest.steps.join(' ')).toContain('Dalg Continent');

    expect(AEON_MINI_BOSS_CARD.id).toBe('r3d-boss-aeon');
    expect(AEON_MINI_BOSS_CARD.bestiaryNo).toBe('162');
    expect(AEON_MINI_BOSS_CARD.level).toBe(43);
    expect(AEON_MINI_BOSS_CARD.hp).toBe('10,060');
    expect(AEON_MINI_BOSS_CARD.threat).toContain('Earthquake');
    expect(AEON_MINI_BOSS_CARD.rewards).toContain('Unknown Metal');
  });

  it('defines all 10 Legendary Smith locations (6 Floating Continent + 4 Surface World) and matches 23 Mastery items', () => {
    expect(LEGENDARY_SMITH_RULES).toHaveLength(4);
    expect(new Set(LEGENDARY_SMITH_RULES.map((r) => r.id)).size).toBe(4);

    expect(LEGENDARY_SMITH_LOCATIONS).toHaveLength(10);
    expect(new Set(LEGENDARY_SMITH_LOCATIONS.map((l) => l.id)).size).toBe(10);
    for (const loc of LEGENDARY_SMITH_LOCATIONS) {
      expect(loc.id.startsWith('smith-loc-')).toBe(true);
    }

    const floating = LEGENDARY_SMITH_LOCATIONS.filter(
      (loc) => loc.region === 'Floating Continent',
    );
    const surface = LEGENDARY_SMITH_LOCATIONS.filter(
      (loc) => loc.region === 'Surface World',
    );
    expect(floating).toHaveLength(6);
    expect(surface).toHaveLength(4);
    expect(floating.map((l) => l.town)).toEqual([
      'Ur',
      'Castle Sasune',
      'Healing Copse',
      'Village of the Ancients',
      'Gysahl',
      'Dwarven Hollows',
    ]);
    expect(surface.map((l) => l.town)).toEqual([
      'Replito',
      'Saronia Castle',
      "Doga's Village",
      'Ancient Ruins',
    ]);

    expect(MASTERY_3D_ITEMS).toHaveLength(23);
    expect(new Set(MASTERY_3D_ITEMS.map((m) => m.id)).size).toBe(23);
  });

  it('defines the 3 ??? Cave Dragons and #226 Iron Giant (Meteor -> Swipe, zero Cleave/Whirlwind Slash)', () => {
    expect(IRON_GIANT_CAVE_SUMMARY.location).toContain('Nautilus');
    expect(IRON_GIANT_CAVE_SUMMARY.location).toContain('Floating Continent');
    expect(IRON_GIANT_CAVE_SUMMARY.location).toContain('Dalg Continent');
    expect(IRON_GIANT_CAVE_SUMMARY.preparationChecklist.length).toBeGreaterThanOrEqual(4);

    expect(IRON_GIANT_CAVE_ENEMIES).toHaveLength(3);
    expect(
      IRON_GIANT_CAVE_ENEMIES.map((e) => ({
        id: e.id,
        no: e.bestiaryNo,
        name: e.name,
        level: e.level,
        hp: e.hp,
      })),
    ).toEqual([
      { id: 'r3d-enemy-yellow-dragon', no: '185', name: 'Yellow Dragon', level: 50, hp: '79,999' },
      { id: 'r3d-enemy-green-dragon', no: '186', name: 'Green Dragon', level: 60, hp: '89,999' },
      { id: 'r3d-enemy-red-dragon', no: '187', name: 'Red Dragon', level: 70, hp: '99,999' },
    ]);
    expect(IRON_GIANT_CAVE_ENEMIES[0].rewards).toContain('Onion Helm');
    expect(IRON_GIANT_CAVE_ENEMIES[0].threat).toContain('Silence');
    expect(IRON_GIANT_CAVE_ENEMIES[1].rewards).toContain('Onion Gauntlets');
    expect(IRON_GIANT_CAVE_ENEMIES[1].threat).toContain('Confuse');
    expect(IRON_GIANT_CAVE_ENEMIES[2].rewards).toContain('Onion Armor');
    expect(IRON_GIANT_CAVE_ENEMIES[2].threat).toContain('Poison');

    expect(IRON_GIANT_BOSS.id).toBe('r3d-boss-iron-giant');
    expect(IRON_GIANT_BOSS.bestiaryNo).toBe('226');
    expect(IRON_GIANT_BOSS.level).toBe(81);
    expect(IRON_GIANT_BOSS.hp).toBe('199,999');
    expect(IRON_GIANT_BOSS.combatStats).toContain('Attack 255');
    expect(IRON_GIANT_BOSS.combatStats).toContain('Defense 150');
    expect(IRON_GIANT_BOSS.combatStats).toContain('4 actions');
    expect(IRON_GIANT_BOSS.phaseOne).toContain('Meteor');
    expect(IRON_GIANT_BOSS.phaseTwo).toContain('35%');
    expect(IRON_GIANT_BOSS.phaseTwo).toContain('70,000');
    expect(IRON_GIANT_BOSS.phaseTwo).toContain('Swipe');
    expect(IRON_GIANT_BOSS.strategy).toHaveLength(3);
    expect(IRON_GIANT_BOSS.rewards).toContain('Metal Card');
    expect(IRON_GIANT_BOSS.rewards).toContain('Steely Resolve');

    expect(ALL_REMAKE3D_CHECK_IDS).toHaveLength(6);
    expect(new Set(ALL_REMAKE3D_CHECK_IDS).size).toBe(6);
    expect(ALL_REMAKE3D_CHECK_IDS).toEqual([
      'r3d-quest-onion-knight',
      'r3d-quest-sara-pendant',
      'r3d-quest-cid-aeon-ultima',
      'r3d-quest-iron-giant-cave',
      'r3d-boss-aeon',
      'r3d-boss-iron-giant',
    ]);
  });
});

describe('Pixel Remaster 448-ID isolation', () => {
  it('keeps Pixel Remaster progress at exact 448 IDs with zero overlap against any 3D Remake ID', () => {
    expect(ALL_PROGRESS_IDS).toHaveLength(448);
    expect(getPlaystyleIds('100%')).toHaveLength(448);

    const progressSet = new Set(ALL_PROGRESS_IDS);
    const remakeIds = [
      ...ALL_REMAKE3D_CHECK_IDS,
      ...MOGNET_RULES.map((r) => r.id),
      ...MOGNET_CORRESPONDENTS.map((c) => c.id),
      ...MOGNET_QUESTS.map((q) => q.id),
      AEON_MINI_BOSS_CARD.id,
      ...LEGENDARY_SMITH_RULES.map((r) => r.id),
      ...LEGENDARY_SMITH_LOCATIONS.map((l) => l.id),
      ...IRON_GIANT_CAVE_ENEMIES.map((e) => e.id),
      IRON_GIANT_BOSS.id,
      ...MASTERY_3D_ITEMS.map((m) => m.id),
    ];

    for (const id of remakeIds) {
      expect(progressSet.has(id)).toBe(false);
    }
    for (const mode of ['story', 'platinum', '100%'] as const) {
      const modeSet = new Set(getPlaystyleIds(mode));
      for (const id of ALL_REMAKE3D_CHECK_IDS) {
        expect(modeSet.has(id)).toBe(false);
      }
    }
  });
});

describe('Spoiler-safety and plain 13+ player voice across remake3DBonus.ts', () => {
  const allCopyStrings = collectStrings([
    REMAKE_EDITION_MATRIX,
    MOGNET_RULES,
    MOGNET_CORRESPONDENTS,
    MOGNET_QUESTS,
    AEON_MINI_BOSS_CARD,
    LEGENDARY_SMITH_RULES,
    LEGENDARY_SMITH_LOCATIONS,
    IRON_GIANT_CAVE_SUMMARY,
    IRON_GIANT_CAVE_ENEMIES,
    IRON_GIANT_BOSS,
  ]);

  it('contains zero spoiler terms and zero fabricated Iron Giant moves', () => {
    const combined = allCopyStrings.join('\n');
    const forbiddenSpoilers = [
      /Cloud of Darkness/i,
      /World of Darkness/i,
      /Xande's Clone/i,
      /Doga & Unei's Sacrifice/i,
      /Aria's Sacrifice/i,
      /Flooded Surface World/i,
      /Doga dies/i,
      /Unei dies/i,
      /Aria dies/i,
      /\bsacrifice\b/i,
      /\bCleave\b/i,
      /\bWhirlwind Slash\b/i,
    ];

    for (const pattern of forbiddenSpoilers) {
      expect(combined).not.toMatch(pattern);
    }
  });

  it('uses plain 13+ player voice with zero forbidden acronyms or developer jargon', () => {
    const combined = allCopyStrings.join('\n');
    const forbiddenAcronyms =
      /\b(?:AoE|DPS|RNG|MDEF|EVA|ACC|ATK|DEF|STR|SPR|INT|STA|AGI|VIT|MND|PR|JL|JEXP|PONR|QoL|BiS|CEV|JLV|TODO|TBD)\b/;
    const forbiddenJargon =
      /\b(?:datamined|telemetry|canonical|hydration|meta|monolith|payload|schema|bi-directional|unverified|single-source|GameFAQs|dossiers?|ledgers?|parity|invariant|mitigation|corroborated|localStorage|Firestore)\b/i;

    expect(combined).not.toMatch(forbiddenAcronyms);
    expect(combined).not.toMatch(forbiddenJargon);

    // "Unknown" may appear ONLY inside the official key item name "Unknown Metal".
    const withoutOfficialMetal = combined.replace(/Unknown Metal/g, '');
    expect(withoutOfficialMetal).not.toMatch(/\bunknown\b/i);
  });
});

describe('remake3DStorage security, UTF-8 byte cap, isolation, and resilience', () => {
  beforeEach(() => {
    originalWindowDescriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      'window',
    );
    mockStorage = new MemoryStorage();
    installMockWindow(mockStorage);
  });

  afterEach(() => {
    if (originalWindowDescriptor) {
      Object.defineProperty(globalThis, 'window', originalWindowDescriptor);
    } else {
      Reflect.deleteProperty(globalThis, 'window');
    }
  });

  it('enforces exact 6-ID allowlist parity with ALL_REMAKE3D_CHECK_IDS and isolates its storage key', () => {
    expect(ALLOWED_REMAKE3D_IDS.size).toBe(6);
    expect([...ALLOWED_REMAKE3D_IDS].sort()).toEqual([...ALL_REMAKE3D_CHECK_IDS].sort());

    expect(REMAKE_3D_STORAGE_KEY).toBe('ff3-guide-3d-bonus-v1');
    expect(REMAKE_3D_STORAGE_KEY).not.toBe(STORAGE_KEY);
    expect(REMAKE_3D_STORAGE_KEY).not.toBe(THEME_MIRROR_KEY);
    expect(REMAKE_3D_STORAGE_KEY).not.toBe(COMPANION_KEY);
    expect(REMAKE_3D_STORAGE_KEY).not.toBe(getScopedStorageKey(null));
    expect(REMAKE_3D_STORAGE_KEY).not.toBe(getScopedStorageKey('user-123'));

    mockStorage.setItem(STORAGE_KEY, '{"sentinel":"pr-save"}');
    mockStorage.setItem(COMPANION_KEY, '{"sentinel":"companion"}');

    saveRemake3DChecked({ 'r3d-boss-iron-giant': true });
    expect(mockStorage.getItem(STORAGE_KEY)).toBe('{"sentinel":"pr-save"}');
    expect(mockStorage.getItem(COMPANION_KEY)).toBe('{"sentinel":"companion"}');
    expect(loadRemake3DChecked()).toEqual({ 'r3d-boss-iron-giant': true });
  });

  it('rejects prototype-pollution keys, non-allowlisted IDs, non-true values, and non-plain objects with null-prototype output', () => {
    const pollutedRaw = JSON.parse(
      '{"__proto__":true,"constructor":true,"prototype":true,"toString":true,"valueOf":true,"hasOwnProperty":true,"r3d-boss-iron-giant":true,"r3d-quest-onion-knight":false,"r3d-boss-aeon":"true","step-01-altar-cave-ur":true}',
    );

    const cleaned = sanitizeRemake3DChecked(pollutedRaw);
    expect(Object.getPrototypeOf(cleaned)).toBeNull();
    expect(Object.keys(cleaned)).toEqual(['r3d-boss-iron-giant']);
    expect(cleaned['r3d-boss-iron-giant']).toBe(true);
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(Object.prototype, 'r3d-boss-iron-giant')).toBe(
      false,
    );

    for (const invalid of [null, undefined, 'string', 42, true, [], new Date(), new Map()]) {
      const out = sanitizeRemake3DChecked(invalid);
      expect(Object.getPrototypeOf(out)).toBeNull();
      expect(Object.keys(out)).toEqual([]);
    }

    const emptyOut = sanitizeRemake3DChecked({});
    expect(Object.getPrototypeOf(emptyOut)).toBeNull();
    expect(Object.keys(emptyOut)).toEqual([]);
  });

  it('sanitizes on save and preserves only allowed true entries on round-trip', () => {
    const dirty = JSON.parse(
      '{"__proto__":true,"constructor":true,"r3d-quest-sara-pendant":true,"r3d-boss-aeon":true,"r3d-quest-onion-knight":false,"unknown-id":true}',
    ) as Record<string, boolean>;

    saveRemake3DChecked(dirty);
    const persistedRaw = mockStorage.getItem(REMAKE_3D_STORAGE_KEY);
    expect(persistedRaw).not.toBeNull();
    expect(JSON.parse(persistedRaw!)).toEqual({
      'r3d-quest-sara-pendant': true,
      'r3d-boss-aeon': true,
    });

    const loaded = loadRemake3DChecked();
    expect(Object.getPrototypeOf(loaded)).toBeNull();
    expect(Object.keys(loaded).sort()).toEqual([
      'r3d-boss-aeon',
      'r3d-quest-sara-pendant',
    ]);
  });

  it('enforces the 4 KiB UTF-8 byte cap for both ASCII and multi-byte UTF-8 payloads', () => {
    expect(MAX_REMAKE_3D_STORAGE_BYTES).toBe(4096);

    const baseJson = '{"r3d-boss-aeon":true}';
    const exactLimitAscii = `${baseJson}${' '.repeat(MAX_REMAKE_3D_STORAGE_BYTES - baseJson.length)}`;
    expect(new TextEncoder().encode(exactLimitAscii).byteLength).toBe(4096);
    mockStorage.setItem(REMAKE_3D_STORAGE_KEY, exactLimitAscii);
    const exactLoaded = loadRemake3DChecked();
    expect(Object.getPrototypeOf(exactLoaded)).toBeNull();
    expect(exactLoaded['r3d-boss-aeon']).toBe(true);

    const overLimitAscii = `${exactLimitAscii} `;
    expect(new TextEncoder().encode(overLimitAscii).byteLength).toBe(4097);
    mockStorage.setItem(REMAKE_3D_STORAGE_KEY, overLimitAscii);
    const overAsciiLoaded = loadRemake3DChecked();
    expect(Object.getPrototypeOf(overAsciiLoaded)).toBeNull();
    expect(Object.keys(overAsciiLoaded)).toEqual([]);

    // Multi-byte UTF-8: char length is well under 4096, but UTF-8 byteLength exceeds 4096.
    const multiByteOver = `{"r3d-boss-aeon":true,"pad":"${'★'.repeat(1400)}"}`;
    expect(multiByteOver.length).toBeLessThan(MAX_REMAKE_3D_STORAGE_BYTES);
    expect(new TextEncoder().encode(multiByteOver).byteLength).toBeGreaterThan(
      MAX_REMAKE_3D_STORAGE_BYTES,
    );
    mockStorage.setItem(REMAKE_3D_STORAGE_KEY, multiByteOver);
    const overMultiByteLoaded = loadRemake3DChecked();
    expect(Object.getPrototypeOf(overMultiByteLoaded)).toBeNull();
    expect(Object.keys(overMultiByteLoaded)).toEqual([]);

    // Multi-byte UTF-8 within 4096 bytes loads cleanly.
    const multiByteUnder = `{"r3d-boss-aeon":true,"pad":"${'★'.repeat(1000)}"}`;
    expect(new TextEncoder().encode(multiByteUnder).byteLength).toBeLessThanOrEqual(
      MAX_REMAKE_3D_STORAGE_BYTES,
    );
    mockStorage.setItem(REMAKE_3D_STORAGE_KEY, multiByteUnder);
    const underMultiByteLoaded = loadRemake3DChecked();
    expect(Object.getPrototypeOf(underMultiByteLoaded)).toBeNull();
    expect(underMultiByteLoaded['r3d-boss-aeon']).toBe(true);
  });

  it('returns null-prototype empty objects and never throws on empty, corrupt, throwing, quota, or SSR paths', () => {
    // Empty storage
    const emptyLoaded = loadRemake3DChecked();
    expect(Object.getPrototypeOf(emptyLoaded)).toBeNull();
    expect(Object.keys(emptyLoaded)).toEqual([]);

    // Corrupt JSON
    mockStorage.setItem(REMAKE_3D_STORAGE_KEY, '{not-valid-json');
    const corruptLoaded = loadRemake3DChecked();
    expect(Object.getPrototypeOf(corruptLoaded)).toBeNull();
    expect(Object.keys(corruptLoaded)).toEqual([]);

    // Throwing localStorage getter (privacy mode / SecurityError)
    installMockWindow(() => {
      throw new Error('SecurityError');
    });
    const getterErrLoaded = loadRemake3DChecked();
    expect(Object.getPrototypeOf(getterErrLoaded)).toBeNull();
    expect(Object.keys(getterErrLoaded)).toEqual([]);
    expect(() => saveRemake3DChecked({ 'r3d-boss-aeon': true })).not.toThrow();

    // Throwing getItem and QuotaExceededError setItem
    const throwingStorage: Storage = {
      length: 0,
      clear: () => {},
      key: () => null,
      removeItem: () => {},
      getItem: () => {
        throw new Error('Read failure');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    installMockWindow(throwingStorage);
    const getErrLoaded = loadRemake3DChecked();
    expect(Object.getPrototypeOf(getErrLoaded)).toBeNull();
    expect(Object.keys(getErrLoaded)).toEqual([]);
    expect(() => saveRemake3DChecked({ 'r3d-boss-iron-giant': true })).not.toThrow();

    // SSR environment (window === undefined)
    Reflect.deleteProperty(globalThis, 'window');
    const ssrLoaded = loadRemake3DChecked();
    expect(Object.getPrototypeOf(ssrLoaded)).toBeNull();
    expect(Object.keys(ssrLoaded)).toEqual([]);
    expect(() => saveRemake3DChecked({ 'r3d-boss-iron-giant': true })).not.toThrow();
  });
});
