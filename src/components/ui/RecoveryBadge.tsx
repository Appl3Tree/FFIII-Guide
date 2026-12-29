import { AlertTriangle, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import type { RecoveryStatus } from '../../types/guide';

interface RecoveryBadgeProps {
  status: RecoveryStatus;
  compact?: boolean;
}

const RECOVERY_CONFIG: Record<
  RecoveryStatus,
  { label: string; shortLabel: string; hint: string; className: string }
> = {
  'permanent-missable': {
    label: 'Permanent Missable',
    shortLabel: 'Missable',
    hint: 'Locked out forever after its one-visit dungeon, guest window, or story cutoff closes.',
    className: 'recovery-missable',
  },
  'pre-saronia-sea': {
    label: 'Pre-Saronia Sea Cutoff',
    shortLabel: 'Pre-Saronia',
    hint: 'Complete while sailing the Enterprise before approaching Saronia.',
    className: 'recovery-saronia',
  },
  revisitable: {
    label: 'Revisitable',
    shortLabel: 'Revisitable',
    hint: 'Accessible later in the run, including from a cleared save outside Ancients\' Maze.',
    className: 'recovery-revisitable',
  },
  '3d-remake-only': {
    label: '3D Remake Only',
    shortLabel: '3D Remake',
    hint: 'Exclusive to the DS / PSP / Steam 3D Remake and not part of Pixel Remaster.',
    className: 'recovery-3d',
  },
};

export function RecoveryBadge({ status, compact = false }: RecoveryBadgeProps) {
  const cfg = RECOVERY_CONFIG[status];
  return (
    <span className={`ff3-pill ${cfg.className}`} title={cfg.hint}>
      {status === 'permanent-missable' && (
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === 'pre-saronia-sea' && (
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === 'revisitable' && (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === '3d-remake-only' && (
        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{compact ? cfg.shortLabel : cfg.label}</span>
    </span>
  );
}
