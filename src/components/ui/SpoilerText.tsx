import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { hasRedactedSpoiler, resolveSpoilerText } from '../../lib/spoiler';

interface SpoilerTextProps {
  safeText: string;
  spoilerText?: string;
  spoilerSafe: boolean;
  className?: string;
}

export function SpoilerText({
  safeText,
  spoilerText,
  spoilerSafe,
  className,
}: SpoilerTextProps) {
  const spoilerKey = `${safeText}\0${spoilerText ?? ''}`;
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!spoilerSafe) {
      setRevealedKey(null);
    }
  }, [spoilerSafe]);

  const revealed = spoilerSafe && revealedKey === spoilerKey;
  const redacted = hasRedactedSpoiler(safeText, spoilerText, spoilerSafe);
  const display = resolveSpoilerText(safeText, spoilerText, spoilerSafe, revealed);

  return (
    <span className={className}>
      <span>{display}</span>
      {redacted && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setRevealedKey((prev) => (prev === spoilerKey ? null : spoilerKey));
          }}
          className="ff3-spoiler-btn ml-2 inline-flex min-h-6 items-center gap-1 rounded px-2 py-0.5 align-middle font-sans text-[11px] font-semibold"
          aria-label={`Reveal story spoiler for ${safeText}`}
          aria-pressed={revealed}
          title={revealed ? 'Hide story spoiler' : 'Reveal story spoiler for this entry'}
        >
          {revealed ? (
            <EyeOff className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Eye className="h-3 w-3" aria-hidden="true" />
          )}
          <span>{revealed ? 'Hide' : 'Spoiler'}</span>
        </button>
      )}
    </span>
  );
}
