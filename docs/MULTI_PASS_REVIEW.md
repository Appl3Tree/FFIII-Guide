# Final Fantasy III — Independent 6-Pass Review & Remediation Log

This document records the complete 6-pass independent audit of `FFIII-Guide` plus the queued cloud-save concurrency hardening, along with the exact remediation applied and verified for every finding.

## Executive Summary

| Pass | Reviewer Focus | Findings Identified | Critical | High | Medium | Low | Resolved | Open |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pass 1 | Senior Full-Stack Developer (+ Sync Concurrency) | 2 | 0 | 0 | 2 | 0 | 2 | 0 |
| Pass 2 | Principal UI/UX Designer | 2 | 0 | 1 | 0 | 1 | 2 | 0 |
| Pass 3 | Veteran FF III 100% Completionist & Fact-Checker | 1 | 0 | 0 | 1 | 0 | 1 | 0 |
| Pass 4 | Application Security Engineer | 2 | 0 | 0 | 0 | 2 | 2 | 0 |
| Pass 5 | Performance Engineer | 2 | 0 | 1 | 1 | 0 | 2 | 0 |
| Pass 6 | QA & Accessibility Engineer | 5 | 0 | 2 | 1 | 2 | 5 | 0 |
| **Total** | **All 6 Passes + Concurrency Race** | **14** | **0** | **4** | **5** | **5** | **14** | **0** |

**Unresolved Critical / High / Medium / Low findings:** `0`.
**Inline `style=` attributes across `src/` and `index.html`:** `0` (strict production `style-src 'self'` CSP preserved).

---

## Pass 1 — Senior Full-Stack Developer & Sync Concurrency

### Verified Baseline
- All 7 views (`skyhub`, `walkthrough`, `chests`, `magic`, `jobs`, `bestiary`, `achievements`) are wired inside `ViewBoundary` + `Suspense`, with monotonic `highlightTarget` `{ id, nonce }` jumps and timer cleanup.
- All 15 `InlineShopPanel` instances carry verified `targetShopId` links against `TOWN_SHOPS`.
- `ALL_PROGRESS_IDS` holds exact `448` unique IDs (`story: 72`, `platinum: 400`, `100%: 448`) with 1:1 `TRUE_100_IDS === ALL_PROGRESS_IDS` Hub parity.
- Local companion telemetry (`ff-guides:companion:ff3`) is isolated from Firestore sync payloads; `buildResetGuideState` preserves `preferences` and `notes`; `QuotaExceededError` preserves in-session fallback state.

### Findings & Remediations

1. **`[Medium]` Queued cloud write dropped on `already-synced` transaction settlement (`src/lib/syncEngine.ts`, `src/hooks/useGuideProgress.ts`, `tests/syncEngine.test.ts`) — RESOLVED**
   - **Root Cause:** In `useGuideProgress.ts`, when `writeCloudConditional` returned `{ status: 'already-synced', remoteHash }`, the write loop updated `lastSyncedHashRef.current`, set `syncStatus` to `'synced'`, and immediately exited via `break` without checking whether a second local edit arrived while the transaction was in flight (`hashState(stateRef.current) !== remoteHash || writePendingRef.current`).
   - **Fix:** Exported `shouldDrainCloudWrite(currentHash, syncedHash, writePending)` and `drainSingleFlightWrites(...)` in `src/lib/syncEngine.ts`, refactored `flushCloudWrite` in `src/hooks/useGuideProgress.ts` to delegate directly to `drainSingleFlightWrites`, and checked `shouldDrainCloudWrite` before settling on `already-synced`, `saved`, and same-hash `conflict` branches.
   - **Regression Test:** Added deterministic deferred-transaction concurrency tests in `tests/syncEngine.test.ts` verifying that a second edit queued while an `already-synced` transaction is in flight triggers a follow-up write with updated `expectedRemoteHash` and never prematurely flips to `'synced'`, plus a revert-during-flight test verifying zero redundant writes.

2. **`[Medium]` Unpinned `focusedStepId` on hydrated `focusMode=true` & unguarded step-header `"Mark Stop Complete"` button (`src/components/views/WalkthroughView.tsx`) — RESOLVED**
   - **Root Cause:** Reloading with persisted `focusMode: true` left `focusedStepId` at `null`, so completing a step mutated `nextUncheckedIndex` and yanked the visible card; additionally, the step-header `"Mark Stop Complete"` button toggled `step.checkId` directly without evaluating `step.gate`.
   - **Fix:** Added a `useEffect` in `WalkthroughView.tsx` that pins `onChangeFocusedStepId(orderedSteps[nextUncheckedIndex].id)` whenever `focusMode && !focusedStepId && orderedSteps[nextUncheckedIndex]`. Extracted shared `checkStepGate(step)` and routed the step-header `"Mark Stop Complete"` button through `handleToggleStepComplete(step, stepDone)` so any unchecked gated stop runs `evaluateGate(step.gate, playstyle, checked)`, surfaces `gateBlockMessage` on the specific blocked step (`gateBlockedStepId`), and scrolls smoothly to `#gate-${step.gate.id}` instead of bypassing the PONR gate.

---

## Pass 2 — Principal UI/UX Designer

### Verified Baseline
- Floating Continent Sky-Crystal Prism theme (`Skyward Horizon` dark `#071420` + `#0d4b7a` cerulean headers; `Floating Continent` light `#f2f7fb` + `#0c1d2e` ink) passes WCAG AA across primary, emerald, cerulean, spoiler, and active rail buttons.
- All 3 bespoke SVGs (`SkyCrystalCrest.tsx`, `SkyRouteSchematic.tsx`, `CrystalJobWheelSchematic.tsx`) use sanitized `useId()` `<defs>` IDs, render all 7 permanent PONR markers without label collisions, and contain `0` inline `style=` attributes.

### Findings & Remediations

1. **`[High]` Sub-AA contrast (`3.70:1`) on `WalkthroughView` missable hidden-item header badge (`src/components/views/WalkthroughView.tsx`) — RESOLVED**
   - **Fix:** Replaced `bg-amber-600/90 px-1.5 py-0.5 text-[10px] font-bold text-white` with `bg-amber-300 px-1.5 py-0.5 text-[10px] font-bold text-slate-950` (`~13.8:1` contrast in both Dark and Light themes).

2. **`[Low]` Borderline contrast (`4.44:1` dark / `4.48:1` light) on `10px` `Act` and category pills inside checked `CheckBoxRow` cards (`src/components/views/AchievementsView.tsx`, `BestiaryView.tsx`, `ChestsAndItemsView.tsx`) — RESOLVED**
   - **Fix:** Updated `text-ink-muted` on those three `bg-sky-950/10 ... dark:bg-white/10` badges to `text-ink-secondary dark:text-sky-200`, matching `CheckBoxRow`'s `monoTag` contrast (`>7.0:1` across both themes).

---

## Pass 3 — Veteran FF III 100% Completionist & Fact-Checker

### Verified Baseline
- Exact `367` chests (`19` missable: `11` Castle Hein, `2` Wrecked Ship, `6` Doga's Grotto; `363/367` pre-8F Mirror + `4` Final Realm Ribbons) and `61` `Item Detector` hidden items (`3` missable: Castle Hein `Mini`, SW Saronia `Dragon Mail` & `Wind Spear`).
- Exact `225` sequential PR Bestiary entries (`#001 Goblin` → `#225`, `20` permanent-risk missables, separated elemental resistances vs. status immunities, `#185–#187` drop-only Onion gear, `#207 Odin` empty drops, zero 3D-only `#226 Iron Giant`).
- Exact `196` PR Encyclopedia items (`84` weapons, `64` armor, `36` consumables, `12` key items; `100%` bidirectional `droppedByNos` parity; zero 3D-only gear), `56` spells (`24` White, `24` Black, `8` Summons), `22` PR Jobs in 2D/Famicom unlock order, `31` PS4/Steam trophies (`30` Xbox), and default `spoilerSafe: true` with zero leaks.

### Findings & Remediations

1. **`[Medium]` Missing 9-item Moogle Item Shop inventory on `shop-dogas-manor` (`src/data/magicAndShops.ts`, `scripts/audit-data.mjs`) — RESOLVED**
   - **Fix:** Populated `items` on `shop-dogas-manor` with the 9 verified Pixel Remaster Moogle Item Shop entries: `Hi-Potion` (600), `Antidote` (80), `Eye Drops` (40), `Echo Herbs` (100), `Gold Needle` (100), `Maiden's Kiss` (100), `Mallet` (100), `Phoenix Down` (1000), and `Gysahl Greens` (150), aligning `magicAndShops.ts` with `walkthrough.ts` Step 14 and `itemsEncyclopedia.ts`. Added an explicit `9`-item assertion in `scripts/audit-data.mjs`.

---

## Pass 4 — Application Security Engineer

### Verified Baseline
- `firestore.rules` enforces strict `owns(userId)`, shared-project `guideSlug == 'ff3'` OR-guard warning, exact 7-field allowlist, server-authoritative `updatedAt == request.time`, bounded `clientUpdatedAt`, RE2 checked-key regex + comma-injection + prototype-key guards, and fail-closed catch-all.
- Production CSP emits strict `style-src 'self'; font-src 'self'; img-src 'self'; worker-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'` (`assetsInlineLimit: 0`, zero inline `<script>` or `style=`).
- `firebaseAuthDomain.ts`, prototype-pollution defenses (`Object.create(null)` maps, `hasForbiddenKeyDeep`), `MAX_VALID_TIMESTAMP_MS`, C0/C1/BiDi stripping, surrogate-safe slicing, and `.github/workflows/deploy.yml` (main-only build guard, pinned 40-char SHAs, least-privilege permissions) all passed verification.

### Findings & Remediations

1. **`[Low]` `parseBackupJson` checked UTF-8 byte length after `raw.trim()` (`src/lib/storage.ts`, `tests/storage.test.ts`) — RESOLVED**
   - **Fix:** Hoisted `const UTF8_ENCODER = new TextEncoder();` to module scope in `src/lib/storage.ts`, reused it across `exportBackupJson` and `parseBackupJson`, and moved the fast-path UTF-8 byte-length cap (`raw.length > MAX_BACKUP_BYTES || (raw.length * 3 > MAX_BACKUP_BYTES && UTF8_ENCODER.encode(raw).byteLength > MAX_BACKUP_BYTES)`) strictly **before** `if (raw.trim().length === 0)`.
   - **Regression Test:** Added a test in `tests/storage.test.ts` verifying `parseBackupJson('\u3000'.repeat(Math.ceil(MAX_BACKUP_BYTES / 3) + 10))` fails with `/1 MB/i` rather than empty-file error.

2. **`[Low]` `BackupModal` session-change guard left `importText` and armed `confirmReset` active across account switches (`src/components/ui/BackupModal.tsx`) — RESOLVED**
   - **Fix:** Tracked `importTextRef` and `confirmResetRef` alongside `activeReaderRef`; on `sessionUid` transition, `BackupModal` now aborts any active `FileReader`, clears `importText` (`setImportText('')`), disarms `confirmReset` (`setConfirmReset(false)`), and displays a session-changed cancellation alert whenever a read, pasted restore payload, or armed reset confirmation was active.

---

## Pass 5 — Performance Engineer

### Verified Baseline
- Firebase SDK (`437.21 kB` / `95.12 kB` gzip) loads strictly via dynamic `import()` behind `if (!firebaseEnabled) return null;` (`0 B` fetched on cold load when unconfigured).
- All 6 secondary views and all 4 modals are `React.lazy`-split; search inputs pair `useDeferredValue` with precomputed lowercase haystacks.

### Findings & Remediations

1. **`[High]` Un-ranged `@fontsource/*/latin-ext-*.css` imports caused a `156.4 KB` (6-file) 2-hop cold-load WOFF2 waterfall (`src/main.tsx`) — RESOLVED**
   - **Fix:** Removed the 6 `latin-ext-*.css` imports (`cinzel` 600/700, `inter` 400/500/600/700) from `src/main.tsx` so browsers fetch only the exact `latin-*.woff2` weights used by the application.

2. **`[Medium]` Static `BESTIARY` imports in `App.tsx`, `SkyHubView.tsx`, and `progressIds.ts` forced initial modulepreload of `'encyclopedia-bestiary'` (`src/data/bestiaryMeta.ts`, `src/App.tsx`, `src/components/views/SkyHubView.tsx`, `src/data/progressIds.ts`, `scripts/audit-data.mjs`) — RESOLVED**
   - **Fix:** Extracted lightweight `src/data/bestiaryMeta.ts` exporting `BESTIARY_COUNT` and compact `BESTIARY_SUMMARY_ROWS` tuples (`[no, id, name, isMissable, isRare]`) for `App.tsx`, `SkyHubView.tsx`, and `progressIds.ts`, leaving `src/data/bestiary.ts` (`117.54 kB` / `13.11 kB` gzip) strictly lazy-loaded by `BestiaryView`, `WalkthroughView`, `ChestsAndItemsView`, and `CommandPalette`. Added 1:1 row-by-row parity assertions between `bestiaryMeta.ts` and `BESTIARY` in `scripts/audit-data.mjs`. Confirmed `dist/index.html` emits zero modulepreload links for `encyclopedia-bestiary` or `encyclopedia-items`.

---

## Pass 6 — QA & Accessibility Engineer

### Verified Baseline
- All 5 modal dialogs wire `useModalDialog` focus trapping, refcounted scroll lock, `Escape` dismissal (except mandatory `SyncConflictModal`), and focus restoration.
- Roving `tabIndex` (Arrow/Home/End) works across `AuthSyncModal`, `ChestsAndItemsView`, `MagicAndShopsView`, and `PlaystyleSelect`; responsive `320px`/`390px` layouts wrap without overflow.

### Findings & Remediations

1. **`[High]` Nested interactive `<g role="button" tabIndex={0}>` controls inside `<svg role="img">` (`src/components/ui/SkyRouteSchematic.tsx`, `src/components/ui/CrystalJobWheelSchematic.tsx`) — RESOLVED**
   - **Fix:** Changed root `<svg>` role from `role="img"` to `role="group"` on both interactive schematics while retaining descriptive `aria-label` attributes so screen readers expose all 44 interactive stop and job buttons cleanly.

2. **`[High]` Window-level `Enter` handler in `CommandPalette` hijacked `"Close search"` button activation (`src/components/ui/CommandPalette.tsx`) — RESOLVED**
   - **Fix:** Removed the `window` `keydown` listener and bound `handleInputKeyDown` (`ArrowDown` / `ArrowUp` / `Enter`) strictly to `<input ref={inputRef} onKeyDown={handleInputKeyDown}>`, allowing `Enter` on `"Close search"` to close the dialog as expected.

3. **`[Medium]` Desktop resize (`>= 1024px`) while mobile drawer is open stranded scroll lock and trapped focus in a `display: none` ancestor (`src/App.tsx`, `src/hooks/useModalDialog.ts`) — RESOLVED**
   - **Fix:** Added a `window.matchMedia('(min-width: 1024px)')` listener in `App.tsx` that automatically calls `setMobileMenuOpen(false)` when entering desktop layout, and updated `isElementVisibleForFocus` in `src/hooks/useModalDialog.ts` to walk `parentElement` checking `getComputedStyle(node).display === 'none'` (plus `visibility: hidden`/`collapse`).

4. **`[Low]` Empty-state `CommandPalette` rendered non-option children inside `role="listbox"` (`src/components/ui/CommandPalette.tsx`) — RESOLVED**
   - **Fix:** Kept `<ul id={listboxId} role="listbox" className={results.length === 0 ? 'hidden' : 'space-y-1'}>` exclusively for `<li role="option">` items, bound `aria-expanded={results.length > 0}` on the combobox `<input>`, and moved empty-search copy into a sibling `<p role="status">`.

5. **`[Low]` `"Jump to town shop"` `aria-pressed` pills could not be deselected inside their group (`src/components/views/MagicAndShopsView.tsx`) — RESOLVED**
   - **Fix:** Prepended an `"All Towns"` pill (`aria-pressed={selectedTownId === 'all'}`) to the `"Jump to town shop"` group and updated town pills to toggle back to `'all'` on second click (`setSelectedTownId((prev) => (prev === shop.id ? 'all' : shop.id))`).

---

## T3-03 Multi-Pass Review & Remediation Log (Fenced 3D Remake Bonus Guide + PR Refinements)

Independent reviews conducted by `reviewer` (`Passes 1–3, 5–6`) and `security-reviewer` (`Pass 4`) after implementing `T3-03`. All Critical, High, Medium, and Low findings were resolved and re-verified.

| Severity | Pass | Location | Finding & Remediation | Status |
|---|---|---|---|---|
| **Medium** | Pass 2 (Factual Accuracy) | `src/data/remake3DBonus.ts:178` | `r3d-quest-sara-pendant.prerequisite` mistakenly included Takka's Act 4 5th letter (`"Orichalcum"`), contradicting Takka's entry and blocking Act 3 Saronia players. Removed the 5th letter from Sara's Pendant prerequisites (retaining it solely on `r3d-quest-cid-aeon-ultima`). | **RESOLVED** |
| **Medium** | Pass 1 & 6 (Deep-Link Scroll) | `src/components/views/Remake3DBonusView.tsx:160` | Tall `#r3d-boss-iron-giant` section scrolled with `block: 'center'`, clipping its top beneath the sticky header. Added `highlightId === IRON_GIANT_BOSS.id` to `isSectionContainer` so it scrolls with `block: 'start'` and lands at exact `top: 96px` (`scroll-mt-24`). | **RESOLVED** |
| **Medium** | Pass 6 (Accessibility) | `src/components/views/Remake3DBonusView.tsx:296` | Three mutually exclusive sub-tabs used `role="group"` + `aria-pressed` instead of the codebase WAI-ARIA `tablist`/`tab`/`tabpanel` contract. Upgraded to `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, roving `tabIndex`, `ArrowLeft`/`ArrowRight`/`Home`/`End` focus management, and `role="tabpanel"` + `aria-labelledby` panels. | **RESOLVED** |
| **Low** | Pass 1 (Search Precision) | `src/lib/search.ts:620` | All 4 `MOGNET_QUESTS` search entries appended `'ultima weapon onion knight orichalcum'`, polluting `"Ultima Weapon"` queries with unrelated quests. Removed the cross-polluting suffix; wrapped all Section 7 `keywords` in `redactSpoilerTerms(..., spoilerSafe)`. | **RESOLVED** |
| **Low** | Pass 1 (Display Expansion Search) | `src/lib/search.ts:710` | Searching literal expanded labels (`"Pixel Remaster"`, `"Job Level"`, `"Job EXP"`) could miss items whose raw strings used abbreviations. Appended expanded lowercase display `title`/`subtitle` to `haystack` when expansion changes them. | **RESOLVED** |
| **Low** | Pass 4 (Security / A11y) | `src/components/ui/SpoilerText.tsx:43` | Inline spoiler reveal button toggled both `aria-pressed` and visible text (`"Spoiler"`/`"Hide"`) without a stable accessible name. Added `aria-label={`Reveal story spoiler for ${safeText}`}`. | **RESOLVED** |
| **Low** | Pass 4 (Spoiler Audit Coverage) | `scripts/audit-search.mjs:109` | Safe-prose spoiler audit omitted `step.editionNote`, `pickup.note`, `boss.killMoveWarning`, `boss.recommendedJobs`, `inlineShops`, and death-spoiler terms (`doga dies`/`unei dies`/`aria dies`). Expanded the audit to cover all rendered fields and death-spoiler terms. | **RESOLVED** |
| **Low** | Pass 2 & 6 (Polish) | `src/data/magicAndShops.ts:540`, `src/components/views/Remake3DBonusView.tsx:212` | Restored official Evoker summon label `Chocobo Kick?` matching `SUMMON_EFFECT_TABLE`; removed unused `.ff3-window-hero` class and replaced aria-label word `"dossier"` with `"guide"`. | **RESOLVED** |
