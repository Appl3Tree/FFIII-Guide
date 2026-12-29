import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CompanionState } from '../src/types/guide';
import {
  COMPANION_KEY,
  DEFAULT_COMPANION,
  isPlaystyleMode,
  loadCompanionState,
  subscribeCompanion,
  updateCompanion,
} from '../src/lib/companionStorage';
import { hasRedactedSpoiler, resolveSpoilerText } from '../src/lib/spoiler';
import {
  createDefaultState,
  loadLocalState,
  saveLocalState,
  STORAGE_KEY,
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

interface MockWindow {
  localStorage: Storage;
  addEventListener: (
    type: string,
    listener: (event: StorageEvent) => void,
  ) => void;
  removeEventListener: (
    type: string,
    listener: (event: StorageEvent) => void,
  ) => void;
  dispatchStorageEvent: (key: string | null) => void;
  storageListenerCount: () => number;
}

let originalWindowDescriptor: PropertyDescriptor | undefined;
let mockStorage: MemoryStorage;
let mockWindow: MockWindow;

function createMockWindow(storageOrGetter: Storage | (() => Storage)): MockWindow {
  const storageListeners = new Set<(event: StorageEvent) => void>();

  const win: Record<string, unknown> = {
    addEventListener(type: string, listener: (event: StorageEvent) => void) {
      if (type === 'storage') {
        storageListeners.add(listener);
      }
    },
    removeEventListener(type: string, listener: (event: StorageEvent) => void) {
      if (type === 'storage') {
        storageListeners.delete(listener);
      }
    },
    dispatchStorageEvent(key: string | null) {
      const event = { key } as StorageEvent;
      for (const listener of [...storageListeners]) {
        listener(event);
      }
    },
    storageListenerCount() {
      return storageListeners.size;
    },
  };

  if (typeof storageOrGetter === 'function') {
    Object.defineProperty(win, 'localStorage', {
      configurable: true,
      get: storageOrGetter,
    });
  } else {
    Object.defineProperty(win, 'localStorage', {
      configurable: true,
      value: storageOrGetter,
    });
  }

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: win,
  });

  return win as unknown as MockWindow;
}

describe('FF III companion storage isolation, sanitization, error resilience, and cross-tab sync', () => {
  beforeEach(() => {
    originalWindowDescriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      'window',
    );
    mockStorage = new MemoryStorage();
    mockWindow = createMockWindow(mockStorage);
    const resetUnsub = subscribeCompanion(() => {});
    mockWindow.dispatchStorageEvent(null);
    resetUnsub();
  });

  afterEach(() => {
    if (originalWindowDescriptor) {
      Object.defineProperty(globalThis, 'window', originalWindowDescriptor);
    } else {
      Reflect.deleteProperty(globalThis, 'window');
    }
  });

  it('uses ff-guides:companion:ff3 and validates playstyle modes strictly', () => {
    expect(COMPANION_KEY).toBe('ff-guides:companion:ff3');
    expect(DEFAULT_COMPANION).toEqual({
      playstyle: '100%',
      focusMode: false,
      currentLabel: '',
      nextCutoff: '',
      updatedAt: 0,
    });

    expect(isPlaystyleMode('story')).toBe(true);
    expect(isPlaystyleMode('platinum')).toBe(true);
    expect(isPlaystyleMode('100%')).toBe(true);
    expect(isPlaystyleMode('casual')).toBe(false);
    expect(isPlaystyleMode('')).toBe(false);
    expect(isPlaystyleMode(null)).toBe(false);
    expect(isPlaystyleMode('__proto__')).toBe(false);
  });

  it('maintains strict cloud-sync isolation between ff-guides:companion:ff3 and ff3Guide.state.v2', () => {
    updateCompanion({
      playstyle: 'platinum',
      focusMode: true,
      currentLabel: 'Act II · Castle Hein',
      nextCutoff: 'Castle Hein 11 chests and hidden Mini before defeating Hein',
    });

    expect(mockStorage.getItem(COMPANION_KEY)).not.toBeNull();
    expect(mockStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(mockStorage.getItem(`${STORAGE_KEY}:guest`)).toBeNull();
    expect(loadLocalState(null)).toEqual(createDefaultState());

    saveLocalState(
      {
        ...createDefaultState(),
        checked: { 'step-01': true },
        notes: 'Progress save',
        updatedAt: 1234,
      },
      null,
    );

    const companion = loadCompanionState();
    expect(companion.playstyle).toBe('platinum');
    expect(companion.focusMode).toBe(true);
    expect(companion.currentLabel).toBe('Act II · Castle Hein');
  });

  it('strips C0, C1 & BiDi characters and enforces a 120-char cap on currentLabel and nextCutoff', () => {
    const updated = updateCompanion({
      currentLabel: `  \u0000\u001b\u009BAct III\n\t · Saronia\u202E Castle ${'A'.repeat(160)}  `,
      nextCutoff: `\u0007Before\r\n Doga's Grotto\u007F\u009D Cutoff ${'B'.repeat(160)}`,
    });

    const hasControlOrBidi = (text: string): boolean =>
      Array.from(text).some((ch) => {
        const code = ch.charCodeAt(0);
        return (
          code <= 0x1f ||
          (code >= 0x7f && code <= 0x9f) ||
          code === 0x202e
        );
      });

    expect(updated.currentLabel.length).toBe(120);
    expect(updated.currentLabel.startsWith('Act III · Saronia Castle ')).toBe(
      true,
    );
    expect(hasControlOrBidi(updated.currentLabel)).toBe(false);

    expect(updated.nextCutoff.length).toBe(120);
    expect(updated.nextCutoff.startsWith("Before Doga's Grotto Cutoff ")).toBe(
      true,
    );
    expect(hasControlOrBidi(updated.nextCutoff)).toBe(false);

    // Surrogate pair right at the 120-char boundary is not split.
    const pairBound = updateCompanion({
      currentLabel: `${'Z'.repeat(119)}\uD83D\uDD25`,
    });
    expect(pairBound.currentLabel.length).toBe(119);
  });

  it('falls back safely when window.localStorage getter throws or contains corrupt data', () => {
    mockStorage.setItem(COMPANION_KEY, 'not-valid-json{{{');
    expect(loadCompanionState()).toEqual(DEFAULT_COMPANION);

    const throwingWin = createMockWindow(() => {
      throw new Error('SecurityError: localStorage blocked');
    });
    expect(throwingWin.storageListenerCount()).toBe(0);

    const listener = vi.fn();
    const unsub = subscribeCompanion(listener);

    expect(() => loadCompanionState()).not.toThrow();
    expect(loadCompanionState()).toEqual(DEFAULT_COMPANION);

    const updated = updateCompanion({
      playstyle: 'story',
      focusMode: true,
      currentLabel: 'Altar Cave',
    });
    expect(updated.playstyle).toBe('story');
    expect(updated.focusMode).toBe(true);
    expect(loadCompanionState().playstyle).toBe('story');
    expect(listener).toHaveBeenCalledTimes(1);

    unsub();
  });

  it('propagates cross-tab storage events for ff-guides:companion:ff3 and cleans up listeners', () => {
    const listener = vi.fn();
    const unsub = subscribeCompanion(listener);

    expect(mockWindow.storageListenerCount()).toBe(1);

    // Unrelated storage key must NOT trigger companion subscribers.
    mockWindow.dispatchStorageEvent(`${STORAGE_KEY}:guest`);
    expect(listener).toHaveBeenCalledTimes(0);

    // Matching companion key triggers reload.
    mockStorage.setItem(
      COMPANION_KEY,
      JSON.stringify({
        playstyle: 'story',
        focusMode: true,
        currentLabel: 'Canaan',
        nextCutoff: 'Castle Hein 11 chests',
        updatedAt: 4242,
      }),
    );
    mockWindow.dispatchStorageEvent(COMPANION_KEY);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(loadCompanionState()).toEqual({
      playstyle: 'story',
      focusMode: true,
      currentLabel: 'Canaan',
      nextCutoff: 'Castle Hein 11 chests',
      updatedAt: 4242,
    });

    // Storage clear (key === null) also notifies subscribers.
    mockStorage.clear();
    mockWindow.dispatchStorageEvent(null);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(loadCompanionState()).toEqual(DEFAULT_COMPANION);

    unsub();
    expect(mockWindow.storageListenerCount()).toBe(0);
    mockWindow.dispatchStorageEvent(COMPANION_KEY);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe('FF III spoiler text resolution and redaction checks', () => {
  it('resolves safeText vs spoilerText based on spoilerSafe and per-item revealed state', () => {
    expect(
      resolveSpoilerText('True Master of Darkness', 'Cloud of Darkness', true, false),
    ).toBe('True Master of Darkness');
    expect(
      resolveSpoilerText('True Master of Darkness', 'Cloud of Darkness', true, true),
    ).toBe('Cloud of Darkness');
    expect(
      resolveSpoilerText('True Master of Darkness', 'Cloud of Darkness', false, false),
    ).toBe('Cloud of Darkness');
    expect(
      resolveSpoilerText('True Master of Darkness', 'Cloud of Darkness', false, true),
    ).toBe('Cloud of Darkness');
  });

  it('reports hasRedactedSpoiler accurately and ignores empty or identical spoilerText', () => {
    expect(
      hasRedactedSpoiler('Final Realm', 'World of Darkness', true),
    ).toBe(true);
    expect(
      hasRedactedSpoiler('Final Realm', 'World of Darkness', false),
    ).toBe(false);
    expect(hasRedactedSpoiler('Goblin', undefined, true)).toBe(false);
    expect(hasRedactedSpoiler('Goblin', '   ', true)).toBe(false);
    expect(hasRedactedSpoiler('Ur', 'Ur', true)).toBe(false);
    expect(resolveSpoilerText('Goblin', '   ', true, true)).toBe('Goblin');
  });
});

describe('Companion storage partial-patch preservation, timestamp hardening, and QuotaExceeded resilience', () => {
  beforeEach(() => {
    originalWindowDescriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      'window',
    );
    mockStorage = new MemoryStorage();
    mockWindow = createMockWindow(mockStorage);
    const resetUnsub = subscribeCompanion(() => {});
    mockWindow.dispatchStorageEvent(null);
    resetUnsub();
  });

  afterEach(() => {
    if (originalWindowDescriptor) {
      Object.defineProperty(globalThis, 'window', originalWindowDescriptor);
    } else {
      Reflect.deleteProperty(globalThis, 'window');
    }
  });

  it('preserves untouched fields on partial updates and sanitizes malformed records and unbounded timestamps', () => {
    updateCompanion({
      playstyle: 'platinum',
      focusMode: true,
      currentLabel: 'Act III · Saronia',
      nextCutoff: 'Grab SW Saronia Dragon Mail & Wind Spear while Alus is guest',
    });

    const patched = updateCompanion({ focusMode: false, updatedAt: 1e20 });
    expect(patched.playstyle).toBe('platinum');
    expect(patched.focusMode).toBe(false);
    expect(patched.currentLabel).toBe('Act III · Saronia');
    expect(patched.nextCutoff).toBe(
      'Grab SW Saronia Dragon Mail & Wind Spear while Alus is guest',
    );
    expect(patched.updatedAt).toBeLessThanOrEqual(8_640_000_000_000_000);
    expect(patched.updatedAt).toBeGreaterThan(0);

    mockStorage.setItem(
      COMPANION_KEY,
      JSON.stringify({
        playstyle: 'invalid-mode',
        focusMode: true,
        currentLabel: 'Amur',
        nextCutoff: 999,
        updatedAt: 1e20,
      }),
    );

    expect(loadCompanionState()).toEqual({
      playstyle: '100%',
      focusMode: true,
      currentLabel: 'Amur',
      nextCutoff: '',
      updatedAt: 0,
    });
  });

  it('handles storage write quota errors gracefully without losing in-session state', () => {
    const quotaStorage: Storage = {
      get length() {
        return 0;
      },
      clear() {},
      getItem() {
        throw new Error('QuotaExceededError');
      },
      key() {
        return null;
      },
      removeItem() {},
      setItem() {
        throw new Error('QuotaExceededError');
      },
    };
    createMockWindow(quotaStorage);

    const listener = vi.fn();
    const unsub = subscribeCompanion(listener);

    const next = updateCompanion({
      playstyle: 'story',
      currentLabel: 'Eureka',
    });
    expect(next.playstyle).toBe('story');
    expect(next.currentLabel).toBe('Eureka');
    expect(loadCompanionState().currentLabel).toBe('Eureka');
    expect(listener).toHaveBeenCalledTimes(1);

    unsub();
  });

  it('returns in-memory fallback when setItem throws QuotaExceededError while getItem returns stale pre-quota data', () => {
    // Seed pre-quota state in storage first (simulating real browser localStorage).
    updateCompanion({
      playstyle: '100%',
      focusMode: false,
      currentLabel: 'Act I · Altar Cave',
      nextCutoff: 'Castle Hein 11 chests',
    });

    let quotaExceeded = true;
    const realBrowserQuotaStorage: Storage = {
      get length() {
        return mockStorage.length;
      },
      clear() {
        mockStorage.clear();
      },
      getItem(key: string) {
        // Real browsers keep returning stale pre-quota data from getItem!
        return mockStorage.getItem(key);
      },
      key(index: number) {
        return mockStorage.key(index);
      },
      removeItem(key: string) {
        mockStorage.removeItem(key);
      },
      setItem(key: string, value: string) {
        if (quotaExceeded) {
          throw new DOMException(
            'Setting the value exceeded the quota.',
            'QuotaExceededError',
          );
        }
        mockStorage.setItem(key, value);
      },
    };
    createMockWindow(realBrowserQuotaStorage);

    const observedFromListener: CompanionState[] = [];
    const unsub = subscribeCompanion(() => {
      observedFromListener.push(loadCompanionState());
    });

    const next = updateCompanion({
      playstyle: 'platinum',
      focusMode: true,
      currentLabel: 'Act II · Castle Hein',
    });

    // Underlying storage still holds stale pre-quota JSON.
    expect(JSON.parse(mockStorage.getItem(COMPANION_KEY) ?? '{}')).toMatchObject({
      playstyle: '100%',
      focusMode: false,
      currentLabel: 'Act I · Altar Cave',
    });

    // loadCompanionState() MUST return the fallback state, never reverting to stale getItem().
    expect(next.playstyle).toBe('platinum');
    expect(next.focusMode).toBe(true);
    expect(loadCompanionState()).toEqual(next);
    expect(observedFromListener).toHaveLength(1);
    expect(observedFromListener[0]).toEqual(next);

    // Subsequent partial patches while still over quota build on fallbackState.
    const second = updateCompanion({ currentLabel: "Act IV · Doga's Grotto" });
    expect(second.playstyle).toBe('platinum');
    expect(second.focusMode).toBe(true);
    expect(loadCompanionState().currentLabel).toBe("Act IV · Doga's Grotto");

    // Once quota recovers, writes persist to storage and clear fallback cleanly.
    quotaExceeded = false;
    const recovered = updateCompanion({ focusMode: false });
    expect(recovered.focusMode).toBe(false);
    expect(JSON.parse(mockStorage.getItem(COMPANION_KEY) ?? '{}')).toMatchObject({
      focusMode: false,
    });
    expect(loadCompanionState().focusMode).toBe(false);

    unsub();
  });
});
