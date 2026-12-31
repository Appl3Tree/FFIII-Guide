import { useId } from 'react';

interface SkyCrystalCrestProps {
  className?: string;
  decorative?: boolean;
}

export function SkyCrystalCrest({
  className = 'h-9 w-9 shrink-0',
  decorative = true,
}: SkyCrystalCrestProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const skyDiskId = `${uid}-sky-disk`;
  const rimGradId = `${uid}-sky-rim`;
  const prismLightId = `${uid}-prism-light`;
  const prismDeepId = `${uid}-prism-deep`;
  const auraGlowId = `${uid}-sky-aura`;

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? 'true' : undefined}
      aria-label={
        decorative ? undefined : 'Floating Continent Sky-Crystal Prism ringed by four elemental shards'
      }
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={skyDiskId} cx="45%" cy="35%" r="68%">
          <stop offset="0%" stopColor="#0f5b93" />
          <stop offset="58%" stopColor="#072947" />
          <stop offset="100%" stopColor="#041320" />
        </radialGradient>
        <linearGradient id={rimGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="48%" stopColor="var(--accent-muted)" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id={prismLightId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f0f9ff" />
          <stop offset="50%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id={prismDeepId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent-muted)" />
          <stop offset="55%" stopColor="#0d4b7a" />
          <stop offset="100%" stopColor="#072947" />
        </linearGradient>
        <radialGradient id={auraGlowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer Skyward Celestial Seal */}
      <circle
        cx="32"
        cy="32"
        r="29"
        fill={`url(#${skyDiskId})`}
        stroke={`url(#${rimGradId})`}
        strokeWidth="2.3"
      />
      <circle
        cx="32"
        cy="32"
        r="23.5"
        fill="none"
        stroke="#bae6fd"
        strokeWidth="0.9"
        strokeOpacity="0.62"
        strokeDasharray="3 2.2"
      />

      {/* Luminous Prism Aura */}
      <circle cx="32" cy="32" r="18" fill={`url(#${auraGlowId})`} />

      {/* Floating Continent Cloud-Wing Arc */}
      <path
        d="M14 43 Q32 52 50 43"
        fill="none"
        stroke="#bae6fd"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />

      {/* 4 Elemental Crystal Shards Ringing the Prism */}
      {/* North — Wind Emerald */}
      <polygon points="32,3.5 36,9 32,12.5 28,9" fill="#10b981" stroke="#ecfdf5" strokeWidth="0.85" />
      {/* East — Fire Coral */}
      <polygon points="60.5,32 55,36 51.5,32 55,28" fill="#f97316" stroke="#fff7ed" strokeWidth="0.85" />
      {/* South — Water Sapphire */}
      <polygon points="32,60.5 28,55 32,51.5 36,55" fill="#3b82f6" stroke="#eff6ff" strokeWidth="0.85" />
      {/* West — Earth Amber */}
      <polygon points="3.5,32 9,28 12.5,32 9,36" fill="#f59e0b" stroke="#fffbeb" strokeWidth="0.85" />

      {/* Central Faceted Sky-Crystal Prism */}
      {/* Left upper facet */}
      <polygon
        points="32,13 21,31 32,27"
        fill={`url(#${prismLightId})`}
        stroke="#e0f2fe"
        strokeWidth="0.8"
      />
      {/* Right upper facet */}
      <polygon
        points="32,13 43,31 32,27"
        fill="var(--accent-muted)"
        stroke="#e0f2fe"
        strokeWidth="0.8"
      />
      {/* Left lower facet */}
      <polygon
        points="21,31 32,51 32,27"
        fill={`url(#${prismDeepId})`}
        stroke="#bae6fd"
        strokeWidth="0.8"
      />
      {/* Right lower facet */}
      <polygon
        points="43,31 32,51 32,27"
        fill="#073357"
        stroke="#bae6fd"
        strokeWidth="0.8"
      />

      {/* Specular Center Core & Ridge */}
      <polygon
        points="32,19 26.5,31 32,43 37.5,31"
        fill="#e0f2fe"
        fillOpacity="0.28"
        stroke="#f0f9ff"
        strokeWidth="0.9"
      />
      <circle cx="32" cy="27.5" r="2.2" fill="#fef08a" />
    </svg>
  );
}
