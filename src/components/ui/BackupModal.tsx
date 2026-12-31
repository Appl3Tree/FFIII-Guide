import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Copy, Download, FileUp, RotateCcw, StickyNote, X } from 'lucide-react';
import { useModalDialog } from '../../hooks/useModalDialog';
import {
  MAX_BACKUP_BYTES,
  MAX_NOTES_LENGTH,
  exportBackupJson,
  parseBackupJson,
} from '../../lib/storage';
import type { PersistedGuideState } from '../../types/guide';

const UTF8_ENCODER = new TextEncoder();

interface BackupModalProps {
  open: boolean;
  sessionUid: string | null;
  state: PersistedGuideState;
  onClose: () => void;
  onReplaceState: (next: PersistedGuideState) => void;
  onUpdateNotes: (notes: string) => void;
  onResetProgress: () => void;
}

export function BackupModal({
  open,
  sessionUid,
  state,
  onClose,
  onReplaceState,
  onUpdateNotes,
  onResetProgress,
}: BackupModalProps) {
  const [importText, setImportText] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const activeReaderRef = useRef<FileReader | null>(null);
  const readTokenRef = useRef(0);
  const sessionUidRef = useRef<string | null>(sessionUid);
  sessionUidRef.current = sessionUid;
  const openRef = useRef(open);
  openRef.current = open;
  const importTextRef = useRef(importText);
  importTextRef.current = importText;
  const confirmResetRef = useRef(confirmReset);
  confirmResetRef.current = confirmReset;
  const prevSessionUidRef = useRef<string | null>(sessionUid);

  function cancelActiveRead() {
    readTokenRef.current += 1;
    const reader = activeReaderRef.current;
    activeReaderRef.current = null;
    if (reader && reader.readyState === FileReader.LOADING) {
      try {
        reader.abort();
      } catch {
        // Ignore abort errors on readers that already settled.
      }
    }
  }

  useModalDialog({
    open,
    containerRef: dialogRef,
    onClose,
  });

  useEffect(() => {
    if (!open) {
      cancelActiveRead();
      return;
    }
    setFeedback(null);
    setConfirmReset(false);
  }, [open]);

  useEffect(() => {
    if (prevSessionUidRef.current !== sessionUid) {
      prevSessionUidRef.current = sessionUid;
      const hadActiveRead = activeReaderRef.current !== null;
      const hadPendingAction =
        confirmResetRef.current || /\S/.test(importTextRef.current);
      cancelActiveRead();
      setImportText('');
      setConfirmReset(false);
      if ((hadActiveRead || hadPendingAction) && openRef.current) {
        setFeedback({
          kind: 'err',
          text: 'Your account changed before the backup was ready. Please try again.',
        });
      }
    }
  }, [sessionUid]);

  useEffect(() => {
    return () => {
      cancelActiveRead();
    };
  }, []);

  if (!open) return null;

  const checkedCount = Object.values(state.checked).filter(Boolean).length;
  const hasImportText = /\S/.test(importText);

  function handleDownload() {
    try {
      const json = exportBackupJson(state);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ff3-sky-crystal-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback({ kind: 'ok', text: 'Backup file downloaded.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error && err.message.startsWith('This save exceeds the 1 MB backup limit.')
          ? 'Your backup is too large. Shorten your notes and try again.'
          : 'Could not save the backup file. Try copying your backup instead.',
      });
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(exportBackupJson(state));
      setFeedback({ kind: 'ok', text: 'Backup copied. Paste it somewhere safe.' });
    } catch {
      setFeedback({
        kind: 'err',
        text: 'Could not copy the backup. Use Save Backup File instead.',
      });
    }
  }

  function applyBackup(raw: string) {
    const parsed = parseBackupJson(raw);
    if (!parsed.ok) {
      const text = parsed.error === 'This backup file contains disallowed properties and cannot be imported.'
        ? 'This backup file is invalid. Try an unmodified copy.'
        : parsed.error === 'This backup file uses an unsupported save version.'
          ? 'This guide cannot load that backup. Try a newer backup from this guide.'
          : parsed.error;
      setFeedback({ kind: 'err', text });
      return;
    }
    onReplaceState(parsed.state);
    setImportText('');
    setFeedback({
      kind: 'ok',
      text: `Backup loaded. ${Object.values(parsed.state.checked).filter(Boolean).length} items checked.`,
    });
  }

  function handleImportTextChange(e: ChangeEvent<HTMLTextAreaElement>) {
    const nextValue = e.target.value;
    if (
      nextValue.length > MAX_BACKUP_BYTES ||
      (nextValue.length * 3 > MAX_BACKUP_BYTES &&
        UTF8_ENCODER.encode(nextValue).byteLength > MAX_BACKUP_BYTES)
    ) {
      setFeedback({ kind: 'err', text: 'This backup file exceeds the 1 MB maximum size.' });
      return;
    }
    setImportText(nextValue);
  }

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    cancelActiveRead();
    if (file.size > MAX_BACKUP_BYTES) {
      setFeedback({ kind: 'err', text: 'This backup file exceeds the 1 MB maximum size.' });
      e.target.value = '';
      return;
    }
    const token = readTokenRef.current;
    const startedUid = sessionUidRef.current;
    const reader = new FileReader();
    activeReaderRef.current = reader;

    reader.onload = () => {
      if (activeReaderRef.current === reader) {
        activeReaderRef.current = null;
      }
      if (!openRef.current || readTokenRef.current !== token) {
        return;
      }
      if (sessionUidRef.current !== startedUid) {
        setFeedback({
          kind: 'err',
          text: 'Your account changed before the backup could load. Please try again.',
        });
        return;
      }
      if (typeof reader.result === 'string') {
        applyBackup(reader.result);
      }
    };
    reader.onerror = () => {
      if (activeReaderRef.current === reader) {
        activeReaderRef.current = null;
      }
      if (!openRef.current || readTokenRef.current !== token) {
        return;
      }
      setFeedback({ kind: 'err', text: 'Could not read the selected backup file.' });
    };
    reader.onabort = () => {
      if (activeReaderRef.current === reader) {
        activeReaderRef.current = null;
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div
      className="ff3-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Backups and Notes"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="ff3-window flex max-h-[86vh] w-full max-w-xl flex-col overflow-hidden"
      >
        <div className="ff3-window-header flex items-center justify-between px-4 py-3">
          <h2 className="font-display text-base font-bold text-white">
            Backups &amp; Notes
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="ff3-rail-btn px-2 py-1"
            aria-label="Close backups and notes"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-5 text-sm">
          {/* Export */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-ink">Save Your Progress</h3>
              <span className="font-mono text-xs text-ink-muted">{checkedCount} items checked</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleDownload} className="ff3-btn ff3-btn-primary">
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Save Backup File</span>
              </button>
              <button type="button" onClick={handleCopy} className="ff3-btn">
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy Backup Text</span>
              </button>
            </div>
          </section>

          {/* Import */}
          <section className="space-y-2 border-t ff3-divider pt-4">
            <h3 className="font-display text-sm font-bold text-ink">Restore Backup</h3>
            <div className="flex flex-wrap items-center gap-2">
              <label className="ff3-btn cursor-pointer">
                <FileUp className="h-4 w-4" aria-hidden="true" />
                <span>Load Backup File</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>
            <textarea
              rows={3}
              value={importText}
              onChange={handleImportTextChange}
              placeholder="Or paste your backup text here…"
              className="ff3-input font-mono text-xs"
              aria-label="Paste backup text"
            />
            <button
              type="button"
              disabled={!hasImportText}
              onClick={() => applyBackup(importText)}
              className="ff3-btn ff3-btn-cerulean"
            >
              Load Backup Text
            </button>
          </section>

          {/* Party & Job Notes */}
          <section className="space-y-2 border-t ff3-divider pt-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="ff3-notes"
                className="flex items-center gap-1.5 font-display text-sm font-bold text-ink"
              >
                <StickyNote className="h-4 w-4 text-crystal" aria-hidden="true" />
                <span>Your Notes</span>
              </label>
              <span className="font-mono text-xs text-ink-muted">
                {state.notes.length} / {MAX_NOTES_LENGTH}
              </span>
            </div>
            <textarea
              id="ff3-notes"
              rows={4}
              maxLength={MAX_NOTES_LENGTH}
              value={state.notes}
              onChange={(e) => onUpdateNotes(e.target.value)}
              placeholder="Write down where you left off or what you want to do next…"
              className="ff3-input text-xs"
            />
          </section>

          {/* Reset */}
          <section className="space-y-2 border-t ff3-divider pt-4">
            <h3 className="font-display text-sm font-bold text-red-700 dark:text-red-300">
              Reset Checklist
            </h3>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="ff3-btn text-red-700 dark:text-red-300"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Clear Checklist…</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 rounded-md border border-red-600/50 bg-red-600/10 p-3">
                <p className="w-full text-xs font-medium text-ink">
                  This unchecks everything in the guide. It does not change your game save, guide settings, or notes.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    setFeedback({ kind: 'ok', text: 'Checklist progress cleared.' });
                  }}
                  className="ff3-btn ff3-btn-danger text-xs"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="ff3-btn text-xs"
                >
                  Cancel
                </button>
              </div>
            )}
          </section>

          {feedback && (
            <p
              role={feedback.kind === 'err' ? 'alert' : 'status'}
              className={`rounded-md border px-3 py-2 text-xs font-medium ${
                feedback.kind === 'err'
                  ? 'border-red-600/50 bg-red-600/15 text-red-900 dark:text-red-200'
                  : 'border-emerald-600/50 bg-emerald-600/15 text-emerald-900 dark:text-emerald-200'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
