import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  CloudOff,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useModalDialog } from '../../hooks/useModalDialog';
import type { SyncStatus } from '../../types/guide';

const AUTH_MODES: readonly { id: 'signin' | 'signup' | 'reset'; label: string }[] = [
  { id: 'signin', label: 'Sign In' },
  { id: 'signup', label: 'Create' },
  { id: 'reset', label: 'Reset' },
];

interface AuthSyncModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  firebaseEnabled: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  onSignInGoogle: () => Promise<void>;
  onSignInEmail: (email: string, password: string) => Promise<void>;
  onCreateAccount: (email: string, password: string) => Promise<void>;
  onSendReset: (email: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const STATUS_LABELS: Record<SyncStatus, string> = {
  'local-only': 'Saved on this device',
  'signed-out': 'Signed out · Saved on this device',
  syncing: 'Saving to your account…',
  synced: 'Up to date on your devices',
  conflict: 'Choose which progress to keep',
  error: 'Could not sync progress',
};

export function AuthSyncModal({
  open,
  onClose,
  user,
  firebaseEnabled,
  syncStatus,
  syncError,
  onSignInGoogle,
  onSignInEmail,
  onCreateAccount,
  onSendReset,
  onSignOut,
}: AuthSyncModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useModalDialog({
    open,
    containerRef: dialogRef,
    onClose,
  });

  useEffect(() => {
    if (!open) return;
    setNotice(null);
    setLocalError(null);
  }, [open]);

  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % AUTH_MODES.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + AUTH_MODES.length) % AUTH_MODES.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = AUTH_MODES.length - 1;
    }
    if (nextIdx === null) return;
    e.preventDefault();
    const target = AUTH_MODES[nextIdx];
    if (target) {
      setMode(target.id);
      tabRefs.current[nextIdx]?.focus();
    }
  }

  if (!open) return null;

  const error = localError ?? syncError;
  const displayError = error?.startsWith('Cloud sync is not configured in this build.')
    ? 'Cloud accounts are unavailable. Your progress is saved on this device.'
    : error;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setLocalError('Enter your email address.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'reset') {
        await onSendReset(trimmedEmail);
        setNotice('Password reset link sent if an account matches that address.');
      } else if (mode === 'signup') {
        if (password.length < 6) {
          setLocalError('Password must be at least 6 characters.');
          return;
        }
        await onCreateAccount(trimmedEmail, password);
        setPassword('');
        setNotice('Your account is ready. Your checklist will sync across devices.');
      } else {
        if (!password) {
          setLocalError('Enter your password.');
          return;
        }
        await onSignInEmail(trimmedEmail, password);
        setPassword('');
        setNotice('Signed in and syncing your checklist.');
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to complete sign-in request.');
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setLocalError(null);
    setNotice(null);
    setBusy(true);
    try {
      await onSignInGoogle();
      setNotice('Connected with Google.');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Google sign-in did not complete.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setLocalError(null);
    setNotice(null);
    setBusy(true);
    try {
      await onSignOut();
      setNotice('Signed out. Your progress is still saved on this device.');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to sign out.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="ff3-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Cloud Account"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={dialogRef} tabIndex={-1} className="ff3-window w-full max-w-md overflow-hidden">
        <div className="ff3-window-header flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            {firebaseEnabled ? (
              <Cloud className="h-5 w-5 text-sky-200" aria-hidden="true" />
            ) : (
              <CloudOff className="h-5 w-5 text-sky-200" aria-hidden="true" />
            )}
            <h2 className="font-display text-base font-bold text-white">Cloud Account</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ff3-rail-btn px-2 py-1"
            aria-label="Close account window"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="ff3-panel flex items-center justify-between gap-2 px-3 py-2.5 text-xs">
            <span className="font-semibold text-ink-muted">Status</span>
            <span className="font-mono font-bold text-ink">{STATUS_LABELS[syncStatus]}</span>
          </div>

          {!firebaseEnabled ? (
            <div className="ff3-panel-muted space-y-2 p-4 text-sm text-ink-secondary">
              <p className="text-xs leading-relaxed">
                Your checklist, settings, and notes are saved on this device. To move them to another device, save a backup file and load it there.
              </p>
            </div>
          ) : user ? (
            <div className="space-y-4">
              <div className="ff3-panel space-y-1.5 p-3.5 text-sm">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="font-semibold">Connected Account</span>
                </div>
                <p className="font-mono text-xs text-ink">
                  {user.email ?? user.displayName ?? 'Signed in'}
                </p>
                <p className="text-xs text-ink-muted">
                  Your checklist, guide settings, and notes sync across devices. Your completion goal and Focus Mode stay on this device.
                </p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleSignOut}
                className="ff3-btn w-full"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="ff3-btn ff3-btn-primary w-full"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Continue with Google</span>
              </button>

              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <span className="h-px flex-1 bg-current opacity-25" />
                <span>or email</span>
                <span className="h-px flex-1 bg-current opacity-25" />
              </div>

              <div
                className="grid grid-cols-3 gap-1.5"
                role="tablist"
                aria-label="Sign-in options"
              >
                {AUTH_MODES.map((tab, idx) => {
                  const selected = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      id={`ff3-auth-tab-${tab.id}`}
                      ref={(el) => {
                        tabRefs.current[idx] = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls="ff3-auth-mode-panel"
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setMode(tab.id)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      className={`ff3-btn py-1.5 text-xs ${selected ? 'ff3-btn-cerulean' : ''}`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div
                id="ff3-auth-mode-panel"
                role="tabpanel"
                aria-labelledby={`ff3-auth-tab-${mode}`}
              >
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="ff3-auth-email"
                      className="text-xs font-semibold text-ink-secondary"
                    >
                      Email Address
                    </label>
                    <input
                      id="ff3-auth-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="ff3-input"
                      placeholder="warrior@ur.example"
                    />
                  </div>

                  {mode !== 'reset' && (
                    <div className="space-y-1">
                      <label
                        htmlFor="ff3-auth-password"
                        className="text-xs font-semibold text-ink-secondary"
                      >
                        Password
                      </label>
                      <input
                        id="ff3-auth-password"
                        type="password"
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        required
                        minLength={mode === 'signup' ? 6 : 1}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="ff3-input"
                        placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="ff3-btn ff3-btn-cerulean w-full"
                  >
                    {mode === 'signin' && <Mail className="h-4 w-4" aria-hidden="true" />}
                    {mode === 'signup' && <UserPlus className="h-4 w-4" aria-hidden="true" />}
                    {mode === 'reset' && <KeyRound className="h-4 w-4" aria-hidden="true" />}
                    <span>
                      {mode === 'signin'
                        ? 'Sign In with Email'
                        : mode === 'signup'
                          ? 'Create Account'
                          : 'Send Reset Link'}
                    </span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {displayError && (
            <p
              role="alert"
              className="rounded-md border border-red-600/50 bg-red-600/15 px-3 py-2 text-xs font-medium text-red-900 dark:text-red-200"
            >
              {displayError}
            </p>
          )}

          {notice && (
            <p
              role="status"
              className="rounded-md border border-emerald-600/50 bg-emerald-600/15 px-3 py-2 text-xs font-medium text-emerald-900 dark:text-emerald-200"
            >
              {notice}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
