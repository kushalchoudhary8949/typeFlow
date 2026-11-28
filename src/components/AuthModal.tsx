import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, signInWithGoogle, authLoading } = useApp();
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
  }, [isAuthModalOpen]);

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const isUnapprovedIp =
    typeof window !== 'undefined' &&
    (window.location.hostname === '0.0.0.0' || window.location.hostname === '127.0.0.1');

  function handleSwitchToLocalhost() {
    const port = window.location.port ? `:${window.location.port}` : '';
    window.location.href = `http://localhost${port}${window.location.pathname}${window.location.search}${window.location.hash}`;
  }

  async function handleGoogleSignIn() {
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const errStr = err instanceof Error ? err.message : String(err);
      if (errStr.includes('auth/unauthorized-domain')) {
        setError(
          `Domain "${window.location.hostname}" is not authorized for Firebase Google Sign-In. Please switch to http://localhost:${window.location.port || '3000'} or add "${window.location.hostname}" in Firebase Console > Authentication > Settings > Authorized domains.`
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not complete Google sign-in. Please ensure popups are allowed and try again.'
        );
      }
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6 text-[#d1d0c5]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="auth-modal-title" className="text-lg font-semibold">
              Sign in to HorseTyping
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#9ea0a6]">
              Accounts are optional. Sign in with Google to save your typing history in Cloud Firestore, track streaks, and manage personal goals across devices.
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in dialog"
            className="rounded-md p-1.5 text-[#9ea0a6] hover:bg-[#323437] hover:text-[#d1d0c5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          {isUnapprovedIp && (
            <div className="rounded-md border border-[#e2b714]/40 bg-[#e2b714]/10 p-3 text-xs text-[#e2b714]">
              <p className="font-semibold">Notice: Accessing via {window.location.hostname}</p>
              <p className="mt-1 text-[#d1d0c5]">
                Firebase Google Sign-In requires an authorized domain. Switching to <strong>localhost</strong> is recommended.
              </p>
              <button
                type="button"
                onClick={handleSwitchToLocalhost}
                className="mt-2.5 inline-flex items-center rounded bg-[#e2b714] px-2.5 py-1 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
              >
                Switch to localhost:{window.location.port || '3000'}
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-md border border-[#ca4754]/50 bg-[#ca4754]/10 px-3 py-2 text-xs text-[#f28b95]"
            >
              <p>{error}</p>
              {(isUnapprovedIp || error.includes('unauthorized')) && (
                <button
                  type="button"
                  onClick={handleSwitchToLocalhost}
                  className="mt-2 inline-flex items-center rounded border border-[#ca4754] px-2.5 py-1 text-xs font-medium text-[#d1d0c5] hover:bg-[#ca4754]/20"
                >
                  Open in http://localhost:{window.location.port || '3000'}
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={authLoading}
            onClick={() => void handleGoogleSignIn()}
            className="btn-yellow-pulse flex w-full items-center justify-center gap-2.5 rounded-md bg-[#e2b714] px-4 py-2.5 text-sm font-semibold text-[#1e2022] hover:bg-[#f0c729] disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{authLoading ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          <p className="text-center text-[11px] text-[#9ea0a6]">
            By signing in, you agree to our Privacy Policy and Terms and Conditions. You can delete your account and all saved test data anytime from your Dashboard.
          </p>
        </div>
      </div>
    </div>
  );
}
