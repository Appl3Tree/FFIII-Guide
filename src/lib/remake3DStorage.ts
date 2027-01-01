export const REMAKE_3D_STORAGE_KEY = 'ff3-guide-3d-bonus-v1';
export const MAX_REMAKE_3D_STORAGE_BYTES = 4096;

export const ALLOWED_REMAKE3D_IDS: ReadonlySet<string> = new Set([
  'r3d-quest-onion-knight',
  'r3d-quest-sara-pendant',
  'r3d-quest-cid-aeon-ultima',
  'r3d-quest-iron-giant-cave',
  'r3d-boss-aeon',
  'r3d-boss-iron-giant',
]);

const UTF8_ENCODER = new TextEncoder();

function createEmptyChecked(): Record<string, boolean> {
  return Object.create(null) as Record<string, boolean>;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function getSafeLocalStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function sanitizeRemake3DChecked(raw: unknown): Record<string, boolean> {
  const out = createEmptyChecked();
  if (!isPlainRecord(raw)) {
    return out;
  }
  for (const [key, val] of Object.entries(raw)) {
    if (
      val === true &&
      ALLOWED_REMAKE3D_IDS.has(key) &&
      key !== '__proto__' &&
      key !== 'constructor' &&
      key !== 'prototype'
    ) {
      out[key] = true;
    }
  }
  return out;
}

export function loadRemake3DChecked(): Record<string, boolean> {
  const storage = getSafeLocalStorage();
  if (!storage) return createEmptyChecked();
  try {
    const raw = storage.getItem(REMAKE_3D_STORAGE_KEY);
    if (
      !raw ||
      raw.length > MAX_REMAKE_3D_STORAGE_BYTES ||
      UTF8_ENCODER.encode(raw).byteLength > MAX_REMAKE_3D_STORAGE_BYTES
    ) {
      return createEmptyChecked();
    }
    return sanitizeRemake3DChecked(JSON.parse(raw));
  } catch {
    return createEmptyChecked();
  }
}

export function saveRemake3DChecked(checked: Record<string, boolean>): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    const clean = sanitizeRemake3DChecked(checked);
    storage.setItem(REMAKE_3D_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
