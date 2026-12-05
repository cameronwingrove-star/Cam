import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, Loader2, LogIn, AlertTriangle } from 'lucide-react';
import { AppStateHook } from '../state/useAppState';
import { getOwnerEmailLock } from '../services/firebase';

interface Props {
  hook: AppStateHook;
  onAuthorized: () => void;
}

export const BootScreen: React.FC<Props> = ({ hook, onAuthorized }) => {
  const { currentUser, authReady, cloudHydrated, authError, handleGoogleLogin } = hook;
  const [signingIn, setSigningIn] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const hasOwnerLock = Boolean(getOwnerEmailLock());

  useEffect(() => {
    if (authReady && currentUser && cloudHydrated) {
      onAuthorized();
    }
  }, [authReady, currentUser, cloudHydrated, onAuthorized]);

  const handleSignInClick = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setLocalError(null);
    try {
      await handleGoogleLogin();
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') {
        setLocalError('Sign-in popup was closed before completing authentication.');
      } else {
        setLocalError(err?.message || 'Unable to sign in with Google. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const displayError = localError || authError;
  const isCheckingSession = !authReady || (Boolean(currentUser) && !cloudHydrated);

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-2xl bg-slate-950/90 border border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-mono font-black text-xl">
            AX
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold tracking-tight text-white">Synergy</h1>
            <p className="text-xs text-slate-400">
              Private personal workspace · Encrypted cloud sync
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/70 border border-slate-800/90 p-4 space-y-2 text-xs text-slate-300">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Authentication Required</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            Sign in with Google to load your private Firestore records. No personal or financial
            data is stored in this app bundle or mounted before authentication.
          </p>
          {hasOwnerLock && (
            <div className="flex items-center gap-1.5 text-[11px] text-amber-300/90 pt-1">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Owner-restricted workspace lock is active.</span>
            </div>
          )}
        </div>

        {displayError && (
          <div className="rounded-xl bg-rose-950/50 border border-rose-500/40 p-3.5 text-xs text-rose-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{displayError}</span>
          </div>
        )}

        {isCheckingSession ? (
          <div className="py-4 flex flex-col items-center justify-center gap-2.5 text-xs text-slate-400">
            <Loader2 className="w-5 h-5 text-emerald-400 animate-spin" />
            <span>
              {currentUser ? 'Loading private workspace from Firestore...' : 'Checking session...'}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleSignInClick}
            disabled={signingIn}
            className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {signingIn ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in with Google...</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Sign in with Google</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
