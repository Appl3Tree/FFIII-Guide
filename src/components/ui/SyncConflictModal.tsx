import { useRef, useState } from 'react';
import { CloudDownload, GitMerge, HardDrive, ShieldAlert } from 'lucide-react';
import { PROGRESS_LABELS } from '../../data/progressIds';
import { useModalDialog } from '../../hooks/useModalDialog';
import type { SyncConflict } from '../../types/guide';

interface SyncConflictModalProps {
  conflict: SyncConflict | null;
  onResolve: (choice: 'local' | 'cloud' | 'merge') => Promise<void>;
}

function formatStamp(ts: number): string {
  if (!ts) return 'Save time not available';
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return 'Unknown time';
  }
}

export function SyncConflictModal({ conflict, onResolve }: SyncConflictModalProps) {
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useModalDialog({
    open: Boolean(conflict),
    containerRef: dialogRef,
  });

  if (!conflict) return null;

  const localCount = Object.values(conflict.localState.checked).filter(Boolean).length;
  const cloudCount = Object.values(conflict.cloudState.checked).filter(Boolean).length;

  async function choose(choice: 'local' | 'cloud' | 'merge') {
    setBusy(true);
    try {
      await onResolve(choice);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="ff3-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Choose Which Progress to Keep"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="ff3-window flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden"
      >
        <div className="ff3-window-header flex items-center gap-2 px-4 py-3">
          <ShieldAlert className="h-5 w-5 text-sky-200" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-white">Choose Which Progress to Keep</h2>
        </div>

        <div className="space-y-4 overflow-y-auto p-5 text-sm">
          <p className="text-ink-secondary">
            The checklist on this device differs from the one in your cloud account. Keep one copy, or keep every item checked in either copy.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="ff3-panel space-y-1.5 p-3">
              <p className="font-display text-xs font-bold uppercase tracking-wide text-crystal">
                This Device
              </p>
              <p className="font-mono text-sm font-bold text-ink">{localCount} checked</p>
              <p className="text-xs text-ink-muted">{formatStamp(conflict.localState.updatedAt)}</p>
              {conflict.onlyLocalIds.length > 0 && (
                <div className="pt-1">
                  <p className="text-[11px] font-semibold text-ink-secondary">
                    Only on this device ({conflict.onlyLocalIds.length}):
                  </p>
                  <ul className="mt-1 max-h-28 list-disc space-y-0.5 overflow-y-auto pl-4 text-xs text-ink-muted">
                    {conflict.onlyLocalIds.slice(0, 12).map((id) => (
                      <li key={id}>{PROGRESS_LABELS[id] ?? 'Other checklist item'}</li>
                    ))}
                    {conflict.onlyLocalIds.length > 12 && (
                      <li>+{conflict.onlyLocalIds.length - 12} more</li>
                    )}
                  </ul>
                </div>
              )}
            </div>

            <div className="ff3-panel space-y-1.5 p-3">
              <p className="font-display text-xs font-bold uppercase tracking-wide text-crystal">
                Cloud Save
              </p>
              <p className="font-mono text-sm font-bold text-ink">{cloudCount} checked</p>
              <p className="text-xs text-ink-muted">{formatStamp(conflict.cloudState.updatedAt)}</p>
              {conflict.onlyCloudIds.length > 0 && (
                <div className="pt-1">
                  <p className="text-[11px] font-semibold text-ink-secondary">
                    Only in cloud ({conflict.onlyCloudIds.length}):
                  </p>
                  <ul className="mt-1 max-h-28 list-disc space-y-0.5 overflow-y-auto pl-4 text-xs text-ink-muted">
                    {conflict.onlyCloudIds.slice(0, 12).map((id) => (
                      <li key={id}>{PROGRESS_LABELS[id] ?? 'Other checklist item'}</li>
                    ))}
                    {conflict.onlyCloudIds.length > 12 && (
                      <li>+{conflict.onlyCloudIds.length - 12} more</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1 sm:flex-row">
            <button
              type="button"
              disabled={busy}
              onClick={() => choose('merge')}
              className="ff3-btn ff3-btn-primary flex-1"
            >
              <GitMerge className="h-4 w-4" aria-hidden="true" />
              <span>Combine Checklists</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => choose('local')}
              className="ff3-btn flex-1"
            >
              <HardDrive className="h-4 w-4" aria-hidden="true" />
              <span>Keep This Device&apos;s Save</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => choose('cloud')}
              className="ff3-btn flex-1"
            >
              <CloudDownload className="h-4 w-4" aria-hidden="true" />
              <span>Keep Cloud Save</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
