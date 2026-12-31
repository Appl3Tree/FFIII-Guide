import { useId } from 'react';
import type { WalkthroughStep } from '../../types/guide';

interface SkyRouteSchematicProps {
  steps: readonly WalkthroughStep[];
  checked: Record<string, boolean>;
  activeStepId?: string;
  spoilerSafe: boolean;
  onSelectStep: (stepId: string) => void;
}

const NODE_W = 166;
const NODE_H = 74;
const COL_XS = [28, 217, 406, 595, 784] as const;
const ROW_YS = [90, 192, 294, 396, 498] as const;

function crystalOrbClass(tag: WalkthroughStep['crystalTag']): string {
  switch (tag) {
    case 'fire':
      return 'svg-crystal-fire';
    case 'water':
      return 'svg-crystal-water';
    case 'earth':
      return 'svg-crystal-earth';
    case 'darkness':
      return 'svg-crystal-darkness';
    default:
      return 'svg-crystal-wind';
  }
}

function crystalShortLabel(tag: WalkthroughStep['crystalTag'], spoilerSafe: boolean): string {
  switch (tag) {
    case 'fire':
      return 'Fire Crystal';
    case 'water':
      return 'Water Crystal';
    case 'earth':
      return 'Earth Crystal';
    case 'darkness':
      return spoilerSafe ? 'Final Realm' : 'Darkness';
    default:
      return 'Wind Crystal';
  }
}

const CURATED_NODE_LABELS: Readonly<Record<string, { safe: string; spoiler: string }>> = {
  'step-01-altar-cave-ur': { safe: 'Altar Cave & Ur', spoiler: 'Altar Cave & Ur' },
  'step-02-kazus-sasune-sealed-cave': { safe: 'Sasune & Sealed', spoiler: 'Sasune & Sealed' },
  'step-03-canaan-dragons-peak-tozus': { safe: 'Canaan & Tozus', spoiler: 'Canaan & Tozus' },
  'step-04-vikings-cove-nepto-temple': { safe: 'Nepto Temple', spoiler: 'Nepto Temple' },
  'step-05-tokkul-living-woods-ancients-gulgan': { safe: 'Gulgan & Woods', spoiler: 'Gulgan & Woods' },
  'step-06-tower-of-owen': { safe: 'Tower of Owen', spoiler: 'Tower of Owen' },
  'step-07-gysahl-dwarven-subterranean-molten': { safe: 'Dwarves & Fire', spoiler: 'Dwarves & Fire' },
  'step-08-castle-hein': { safe: 'Castle Hein', spoiler: 'Castle Hein' },
  'step-09-tokkul-argus-enterprise-airship': { safe: 'Tokkul & Argus', spoiler: 'Tokkul & Argus' },
  'step-10-wrecked-ship-water-crystal': { safe: 'Wrecked Ship', spoiler: 'Wrecked Ship' },
  'step-11-amur-sewers-goldor-manor': { safe: 'Amur & Goldor', spoiler: 'Amur & Goldor' },
  'step-12-duster-replito-surface-sea': { safe: 'Duster & Replito', spoiler: 'Duster & Replito' },
  'step-13-saronia-dragon-spire-garuda': { safe: 'Saronia & Garuda', spoiler: 'Saronia & Garuda' },
  'step-14-doga-manor-circle-village': { safe: "Doga's Manor", spoiler: "Doga's Manor" },
  'step-15-temple-of-time-unei-sunken-cave': { safe: 'Time & Sunken', spoiler: 'Time & Sunken' },
  'step-16-ancient-ruins-invincible-falgabard': { safe: 'Ruins & Falgab.', spoiler: 'Ruins & Falgab.' },
  'step-17-optional-summons-and-woods': { safe: 'Optional Summons', spoiler: 'Optional Summons' },
  'step-18-cave-of-shadows-earth-crystal-dogas-grotto': {
    safe: 'Shadows & Grotto',
    spoiler: 'Shadows & Grotto',
  },
  'step-19-ancients-maze': { safe: "Ancients' Maze", spoiler: "Ancients' Maze" },
  'step-20-eureka-forbidden-land': { safe: 'Eureka Seal', spoiler: 'Eureka Seal' },
  'step-21-crystal-tower-mirror-gate': { safe: 'Crystal Tower', spoiler: 'Crystal Tower' },
  'step-22-final-realm': { safe: 'Final Realm', spoiler: 'Dark World' },
};

function shortNodeLabel(step: WalkthroughStep, spoilerSafe: boolean): string {
  const curated = CURATED_NODE_LABELS[step.id];
  if (curated) {
    return spoilerSafe ? curated.safe : curated.spoiler;
  }

  const hay = `${step.id} ${step.title} ${step.location}`.toLowerCase();
  if (hay.includes('world of darkness') || hay.includes('final realm')) {
    return spoilerSafe ? 'Final Realm' : 'Dark World';
  }
  if (hay.includes('crystal tower')) return 'Crystal Tower';
  if (hay.includes('eureka')) return 'Eureka Seal';
  if (hay.includes('castle hein')) return 'Castle Hein';
  if (hay.includes('castle argus')) return 'Tokkul & Argus';
  if (hay.includes('optional summons') || hay.includes('lake dohr')) return 'Optional Summons';
  if (hay.includes('grotto')) return 'Shadows & Grotto';

  const raw = spoilerSafe ? step.location : step.spoilerTitle ?? step.location;
  const cleaned = raw.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 16) return cleaned;
  return `${cleaned.slice(0, 15).replace(/[\s/→—–-]+$/g, '')}…`;
}

function nodeFooterLeft(step: WalkthroughStep, spoilerSafe: boolean): string {
  if (step.missableChestCount > 0 && step.missableHiddenCount > 0) {
    return `${step.missableChestCount + step.missableHiddenCount} missables`;
  }
  if (step.missableChestCount > 0) {
    return `${step.missableChestCount} missable chests`;
  }
  if (step.missableHiddenCount > 0) {
    return `${step.missableHiddenCount} missable hidden`;
  }
  return crystalShortLabel(step.crystalTag, spoilerSafe);
}

export function SkyRouteSchematic({
  steps,
  checked,
  activeStepId,
  spoilerSafe,
  onSelectStep,
}: SkyRouteSchematicProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const arrowId = `${uid}-ff3-route-arrow`;
  const ordered = [...steps].sort((a, b) => a.order - b.order).slice(0, 25);

  const positions = ordered.map((step, idx) => {
    const row = Math.floor(idx / 5);
    const colInRow = idx % 5;
    const col = row % 2 === 1 ? 4 - colInRow : colInRow;
    const x = COL_XS[col] ?? 28;
    const y = ROW_YS[row] ?? 90;
    return { step, idx, row, col, x, y };
  });

  const showMissableSummaryBox = positions.length <= 22;

  return (
    <div className="w-full max-w-full overflow-x-auto">
      <svg
        viewBox="0 0 980 652"
        className="block h-auto w-full min-w-[560px] select-none md:min-w-0"
        role="group"
        aria-label="Final Fantasy III route overview showing all 22 walkthrough stops and permanent cutoff markers"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <marker
            id={arrowId}
            viewBox="0 0 8 8"
            refX="6"
            refY="4"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 7 4 L 0 7 z" className="svg-title" />
          </marker>
        </defs>

        {/* Outer Sky-Crystal schematic plate */}
        <rect
          x="6"
          y="6"
          width="968"
          height="640"
          rx="12"
          strokeWidth="2.2"
          className="svg-bg-plate"
        />
        <rect
          x="12"
          y="12"
          width="956"
          height="628"
          rx="9"
          strokeWidth="1.2"
          className="svg-bg-inner"
        />

        {/* Header */}
        <text x="28" y="38" fontSize="14.5" className="svg-title">
          FINAL FANTASY III ROUTE &amp; POINT-OF-NO-RETURN OVERVIEW
        </text>
        <text x="952" y="38" fontSize="10.5" textAnchor="end" className="svg-mono">
          STEP ORDER · NOT A WORLD MAP
        </text>
        <text x="28" y="58" fontSize="11" className="svg-subtitle">
          22 Chronological Stops · 367 Chests (19 Missable) · 61 Hidden Items (3 Missable) · Select any stop to jump
        </text>
        <line
          x1="28"
          y1="72"
          x2="952"
          y2="72"
          strokeWidth="1"
          className="svg-accent-stroke"
          opacity="0.7"
        />

        {/* Connectors between consecutive stops */}
        {positions.slice(0, -1).map((curr, idx) => {
          const next = positions[idx + 1];
          if (!next) return null;

          if (curr.row === next.row) {
            const goingRight = next.x > curr.x;
            const x1 = goingRight ? curr.x + NODE_W : curr.x;
            const x2 = goingRight ? next.x : next.x + NODE_W;
            const y = curr.y + NODE_H / 2;
            return (
              <line
                key={`edge-${curr.step.id}-${next.step.id}`}
                x1={x1}
                y1={y}
                x2={x2}
                y2={y}
                strokeWidth="2.1"
                markerEnd={`url(#${arrowId})`}
                className="svg-route-line"
              />
            );
          }

          const cx = curr.x + NODE_W / 2;
          return (
            <line
              key={`edge-${curr.step.id}-${next.step.id}`}
              x1={cx}
              y1={curr.y + NODE_H}
              x2={cx}
              y2={next.y}
              strokeWidth="2.3"
              strokeDasharray="5 3"
              markerEnd={`url(#${arrowId})`}
              className="svg-route-branch"
            />
          );
        })}

        {/* 22 Stop Nodes */}
        {positions.map(({ step, x, y }) => {
          const isDone = Boolean(checked[step.checkId]);
          const isActive = activeStepId === step.id;
          const isCutoff = Boolean(step.gate?.isPermanentPonr || step.isOneTimeDungeon);

          const boxClass = isActive
            ? 'svg-node-box svg-node-active'
            : isDone
              ? 'svg-node-box svg-node-done'
              : isCutoff
                ? 'svg-node-box svg-node-cutoff'
                : 'svg-node-box';

          const orderTag = `#${String(step.order).padStart(2, '0')}`;
          const displayTitle = spoilerSafe ? step.title : step.spoilerTitle ?? step.title;
          const footerLeft = nodeFooterLeft(step, spoilerSafe);
          const footerRight = isDone ? 'DONE' : `${step.cumulativeChests}/367`;

          return (
            <g
              key={step.id}
              role="button"
              tabIndex={0}
              aria-label={`Jump to step ${step.order}: ${displayTitle}${isCutoff ? ' (Point of No Return)' : ''} (${step.cumulativeChests} of 367 chests)`}
              className="svg-node-btn"
              onClick={() => onSelectStep(step.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectStep(step.id);
                }
              }}
            >
              <title>
                {`Step ${step.order}: ${displayTitle} (${step.location}) — ${step.cumulativeChests}/367 chests, ${step.cumulativeHiddenItems}/61 hidden${isCutoff ? ' · Point of No Return' : ''}`}
              </title>

              <rect
                x={x}
                y={y}
                width={NODE_W}
                height={NODE_H}
                rx="7"
                strokeWidth={isActive ? '2.4' : isCutoff ? '1.9' : '1.4'}
                className={boxClass}
              />

              {/* Top Row: Crystal Orb + Order Tag + Optional Crimson PONR Badge */}
              <circle cx={x + 13} cy={y + 15} r="4.5" className={crystalOrbClass(step.crystalTag)} />
              <text x={x + 23} y={y + 19} fontSize="10" className="svg-mono">
                {orderTag}
              </text>

              {isCutoff && (
                <g aria-hidden="true">
                  <rect
                    x={x + NODE_W - 52}
                    y={y + 7}
                    width="44"
                    height="15"
                    rx="4"
                    className="svg-cutoff-badge"
                  />
                  <text
                    x={x + NODE_W - 30}
                    y={y + 17.5}
                    fontSize="8.5"
                    textAnchor="middle"
                    className="svg-cutoff-text"
                  >
                    CUTOFF
                  </text>
                </g>
              )}

              {/* Middle Row: Curated <=16-char Node Title */}
              <text x={x + 10} y={y + 43} fontSize="11.5" className="svg-label">
                {shortNodeLabel(step, spoilerSafe)}
              </text>

              {/* Bottom Row: Crystal/Missables (left) + Chests/Done (right) */}
              <text x={x + 10} y={y + 62} fontSize="9.5" className="svg-subtitle">
                {footerLeft}
              </text>
              <text
                x={x + NODE_W - 10}
                y={y + 62}
                fontSize="9.5"
                textAnchor="end"
                className="svg-mono"
              >
                {footerRight}
              </text>
            </g>
          );
        })}

        {/* Row 5 Right-Side Permanent Cutoff Summary Card */}
        {showMissableSummaryBox && (
          <g aria-hidden="true">
            <rect
              x="406"
              y="498"
              width="544"
              height="74"
              rx="8"
              strokeWidth="1.4"
              className="svg-tier-band"
            />
            <text x="422" y="518" fontSize="10.5" className="svg-mono">
              HARD MISSABLE DEADLINES · PIXEL REMASTER
            </text>
            <text x="422" y="538" fontSize="10.5" className="svg-label">
              19 Chests: Castle Hein (11) · Wrecked Ship (2) · Doga&apos;s Grotto (6)
            </text>
            <text x="422" y="558" fontSize="10" className="svg-subtitle">
              3 Hidden: Hein Mini, Saronia Gifts · 20 Bestiary: Seas/Hein/Doga/Nepto
            </text>
          </g>
        )}

        {/* Legend Strip */}
        <line
          x1="28"
          y1="594"
          x2="952"
          y2="594"
          strokeWidth="1"
          className="svg-accent-stroke"
          opacity="0.55"
        />

        <rect x="28" y="608" width="44" height="16" rx="4" className="svg-cutoff-badge" />
        <text x="50" y="619" fontSize="8.5" textAnchor="middle" className="svg-cutoff-text">
          CUTOFF
        </text>
        <text x="78" y="620" fontSize="10.5" className="svg-subtitle">
          Point of No Return
        </text>

        <rect x="192" y="609" width="14" height="14" rx="3" strokeWidth="1.4" className="svg-node-done" />
        <text x="212" y="620" fontSize="10.5" className="svg-subtitle">
          Cleared
        </text>

        <rect x="272" y="609" width="14" height="14" rx="3" strokeWidth="1.6" className="svg-node-active" />
        <text x="292" y="620" fontSize="10.5" className="svg-subtitle">
          Current Stop
        </text>

        <circle cx="394" cy="616" r="4.5" className="svg-crystal-wind" />
        <text x="404" y="620" fontSize="10.5" className="svg-subtitle">
          Wind
        </text>

        <circle cx="456" cy="616" r="4.5" className="svg-crystal-fire" />
        <text x="466" y="620" fontSize="10.5" className="svg-subtitle">
          Fire
        </text>

        <circle cx="512" cy="616" r="4.5" className="svg-crystal-water" />
        <text x="522" y="620" fontSize="10.5" className="svg-subtitle">
          Water
        </text>

        <circle cx="580" cy="616" r="4.5" className="svg-crystal-earth" />
        <text x="590" y="620" fontSize="10.5" className="svg-subtitle">
          Earth
        </text>

        <circle cx="648" cy="616" r="4.5" className="svg-crystal-darkness" />
        <text x="658" y="620" fontSize="10.5" className="svg-subtitle">
          {spoilerSafe ? 'Final Realm' : 'World of Darkness'}
        </text>
      </svg>
    </div>
  );
}
