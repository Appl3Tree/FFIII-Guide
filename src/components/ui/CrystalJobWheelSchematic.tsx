import { useId } from 'react';
import type { JobClassEntry } from '../../types/guide';

interface CrystalJobWheelSchematicProps {
  jobs: readonly JobClassEntry[];
  checked: Record<string, boolean>;
  selectedJobId?: string | null;
  onSelectJob: (jobId: string) => void;
}

const CRYSTAL_TIERS: readonly {
  key: JobClassEntry['crystal'];
  label: string;
  sublabel: string;
  orbClass: string;
  tag: string;
}[] = [
  {
    key: 'Starter',
    label: 'Starter',
    sublabel: 'Altar Cave Start',
    orbClass: 'svg-crystal-starter',
    tag: 'STARTER',
  },
  {
    key: 'Wind Crystal',
    label: 'Wind Crystal',
    sublabel: 'Altar Cave · 5 Jobs',
    orbClass: 'svg-crystal-wind',
    tag: 'WIND',
  },
  {
    key: 'Fire Crystal',
    label: 'Fire Crystal',
    sublabel: 'Molten Cave · 4 Jobs',
    orbClass: 'svg-crystal-fire',
    tag: 'FIRE',
  },
  {
    key: 'Water Crystal',
    label: 'Water Crystal',
    sublabel: 'Cave of Tides · 7 Jobs',
    orbClass: 'svg-crystal-water',
    tag: 'WATER',
  },
  {
    key: 'Earth Crystal',
    label: 'Earth + Eureka',
    sublabel: 'Maze & Eureka · 5 Jobs',
    orbClass: 'svg-crystal-earth',
    tag: 'EARTH',
  },
];

const ROW_START_Y = 80;
const BAND_H = 68;
const BAND_GAP = 12;
const CARDS_START_X = 186;
const CARDS_AREA_W = 758;

export function CrystalJobWheelSchematic({
  jobs,
  checked,
  selectedJobId,
  onSelectJob,
}: CrystalJobWheelSchematicProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const prismLineId = `${uid}-crystal-line`;

  return (
    <div className="w-full max-w-full overflow-x-auto">
      <svg
        viewBox="0 0 980 524"
        className="block h-auto w-full min-w-[560px] select-none md:min-w-0"
        role="group"
        aria-label="Interactive 22-Job Four-Crystal Unlock Matrix in Pixel Remaster unlock order from Starter through Wind, Fire, Water, and Earth plus Eureka"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={prismLineId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="35%" stopColor="#f97316" />
            <stop offset="68%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>

        {/* Outer Sky-Crystal Plate */}
        <rect
          x="6"
          y="6"
          width="968"
          height="512"
          rx="12"
          strokeWidth="2.2"
          className="svg-bg-plate"
        />
        <rect
          x="12"
          y="12"
          width="956"
          height="500"
          rx="9"
          strokeWidth="1.2"
          className="svg-bg-inner"
        />

        {/* Header */}
        <text x="28" y="38" fontSize="14.5" className="svg-title">
          22-JOB FOUR-CRYSTAL UNLOCK MATRIX
        </text>
        <text x="952" y="38" fontSize="10.5" textAnchor="end" className="svg-mono">
          PIXEL REMASTER · 2D CRYSTAL ORDER
        </text>
        <text x="28" y="56" fontSize="11" className="svg-subtitle">
          Free job switching with no stat penalty · Select any job to jump to its details below
        </text>
        <line
          x1="28"
          y1="68"
          x2="952"
          y2="68"
          stroke={`url(#${prismLineId})`}
          strokeWidth="2"
        />

        {/* 5 Crystal Tier Bands */}
        {CRYSTAL_TIERS.map((tier, tierIdx) => {
          const bandY = ROW_START_Y + tierIdx * (BAND_H + BAND_GAP);
          const tierJobs = jobs.filter((j) => j.crystal === tier.key);
          const gap = tierJobs.length > 5 ? 8 : 12;
          const cardW =
            tierJobs.length <= 5
              ? 142
              : Math.floor((CARDS_AREA_W - (tierJobs.length - 1) * gap) / Math.max(tierJobs.length, 1));
          const cardH = 52;
          const cardY = bandY + 8;

          return (
            <g key={tier.key}>
              {/* Tier Row Band */}
              <rect
                x="24"
                y={bandY}
                width="932"
                height={BAND_H}
                rx="8"
                strokeWidth="1.2"
                className="svg-tier-band"
              />

              {/* Left Tier Header */}
              <polygon
                points={`40,${bandY + 24} 47,${bandY + 34} 40,${bandY + 44} 33,${bandY + 34}`}
                className={tier.orbClass}
              />
              <text x="56" y={bandY + 31} fontSize="12" className="svg-title">
                {tier.label}
              </text>
              <text x="56" y={bandY + 48} fontSize="9.5" className="svg-subtitle">
                {tier.sublabel}
              </text>

              {/* Job Cards */}
              {tierJobs.map((job, jobIdx) => {
                const cardX = CARDS_START_X + jobIdx * (cardW + gap);
                const isDone = Boolean(checked[job.id]);
                const isSelected = selectedJobId === job.id;
                const lowerName = job.name.toLowerCase();
                const eureka = lowerName === 'sage' || lowerName === 'ninja';
                const displayName =
                  job.name.length <= 16 ? job.name : `${job.name.slice(0, 15).trimEnd()}…`;

                const cardClass = isSelected
                  ? 'svg-job-selected'
                  : isDone
                    ? 'svg-node-done'
                    : eureka
                      ? 'svg-job-eureka'
                      : 'svg-job-card';

                const topTag = isDone ? 'UNLOCKED' : eureka ? 'EUREKA' : tier.tag;

                return (
                  <g
                    key={job.id}
                    role="button"
                    tabIndex={0}
                    className="svg-node-btn"
                    aria-label={`Inspect ${job.name} (${eureka ? 'Eureka secret unlock' : tier.label})`}
                    onClick={() => onSelectJob(job.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectJob(job.id);
                      }
                    }}
                  >
                    <title>
                      {`${job.name} (${eureka ? 'Eureka Unlock' : tier.label}) — ${job.role}`}
                    </title>

                    <rect
                      x={cardX}
                      y={cardY}
                      width={cardW}
                      height={cardH}
                      rx="6"
                      strokeWidth={isSelected ? '2.4' : eureka ? '1.8' : '1.4'}
                      className={cardClass}
                    />

                    <text
                      x={cardX + cardW / 2}
                      y={cardY + 17}
                      fontSize="8.5"
                      textAnchor="middle"
                      className="svg-mono"
                    >
                      {topTag}
                    </text>

                    <text
                      x={cardX + cardW / 2}
                      y={cardY + 38}
                      fontSize={tierJobs.length > 5 ? '10.5' : '11.5'}
                      textAnchor="middle"
                      className="svg-label"
                    >
                      {displayName}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Footer Legend */}
        <line
          x1="28"
          y1="480"
          x2="952"
          y2="480"
          strokeWidth="1"
          className="svg-accent-stroke"
          opacity="0.55"
        />

        <rect x="28" y="492" width="14" height="14" rx="3" strokeWidth="1.4" className="svg-node-done" />
        <text x="48" y="503" fontSize="10.5" className="svg-subtitle">
          Checked / Unlocked
        </text>

        <rect x="184" y="492" width="14" height="14" rx="3" strokeWidth="1.8" className="svg-job-selected" />
        <text x="204" y="503" fontSize="10.5" className="svg-subtitle">
          Selected Job
        </text>

        <rect x="330" y="492" width="14" height="14" rx="3" strokeWidth="1.6" className="svg-job-eureka" />
        <text x="350" y="503" fontSize="10.5" className="svg-subtitle">
          Eureka Secret Jobs (Sage &amp; Ninja)
        </text>

        <text x="952" y="503" fontSize="10" textAnchor="end" className="svg-mono">
          5 ACTIONS = +1 JOB LV (MAX 1/BATTLE)
        </text>
      </svg>
    </div>
  );
}
