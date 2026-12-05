import React, { useState } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Vibrate,
  Mic,
  Bell,
  Clock,
  CloudUpload,
  RotateCcw,
  Upload,
  Lock,
  Unlock,
  CheckCircle2,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import { mobileNotifications } from '../../services/mobileNotifications';
import { useToast } from '../toast/ToastContext';

interface Props {
  hook: AppStateHook;
  isOpen: boolean;
  onClose: () => void;
  onOpenGoogleExportHub: () => void;
  onOpenStartupCheckIn: () => void;
  onOpenBlankTemplateSetup: () => void;
}

export const SettingsSheet: React.FC<Props> = ({
  hook,
  isOpen,
  onClose,
  onOpenGoogleExportHub,
  onOpenStartupCheckIn,
  onOpenBlankTemplateSetup,
}) => {
  const {
    state,
    setState,
    toggleTestingUnlockMode,
    isWorkingToday,
    setWorkDayOverride,
    signOutAndClearBrowser,
  } = hook;
  const toast = useToast();
  const [signingOut, setSigningOut] = useState(false);

  if (!isOpen) return null;

  const isTestingUnlocked = Boolean(state.testingUnlockMode);

  const handleTogglePush = async () => {
    mobileAudio.click();
    mobileHaptics.tap();
    if (state.pushRemindersEnabled) {
      setState((prev) => ({ ...prev, pushRemindersEnabled: false }));
      toast.info('Reminders Paused', 'Push reminders disabled.');
      return;
    }
    const granted = await mobileNotifications.requestPermission();
    if (granted) {
      setState((prev) => ({ ...prev, pushRemindersEnabled: true }));
      toast.success('Reminders Enabled', 'Push reminders are active.');
    } else {
      toast.warning('Permission Denied', 'Enable notifications in your browser settings.');
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOutAndClearBrowser();
      onClose();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto custom-scrollbar bg-slate-950 border border-slate-800 rounded-t-3xl sm:rounded-2xl p-5 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-white">Settings</h2>
            <p className="text-xs text-slate-400">Account, sync & preferences</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Account & Cloud Sync */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {hook.currentUser?.photoURL ? (
                <img
                  src={hook.currentUser.photoURL}
                  alt={hook.currentUser.displayName || 'User'}
                  className="w-9 h-9 rounded-full border border-emerald-500/40 shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
                  {(hook.currentUser?.displayName || hook.currentUser?.email || 'U')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {hook.currentUser?.displayName || 'Signed-in Operator'}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {hook.currentUser?.email}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                const ok = await hook.syncToCloudNow();
                if (ok) toast.success('Synced', 'Saved to private Firestore.');
              }}
              disabled={hook.isCloudSyncing}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${hook.isCloudSyncing ? 'animate-spin' : ''}`} />
              <span>{hook.isCloudSyncing ? 'Syncing' : 'Sync'}</span>
            </button>
          </div>
          {hook.lastCloudSync && (
            <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-800 pt-2">
              <span>Firestore Cloud Sync</span>
              <span className="text-emerald-400">Last synced {hook.lastCloudSync}</span>
            </div>
          )}
        </div>

        {/* Shift Cycle Mode */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              Shift Cycle
            </span>
            <span className="text-[11px] text-slate-400">
              {isWorkingToday ? 'Shift Day' : 'Rest Day'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs font-medium">
            {(['auto', 'work-day', 'day-off'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  mobileAudio.click();
                  mobileHaptics.tap();
                  setWorkDayOverride(mode);
                }}
                className={`py-2 rounded-lg border transition-colors cursor-pointer ${
                  state.workDayOverride === mode
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-semibold'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {mode === 'auto' ? 'Auto' : mode === 'work-day' ? 'Shift' : 'Rest'}
              </button>
            ))}
          </div>
        </div>

        {/* Audio / Haptics / TTS / Push */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => setState((prev) => ({ ...prev, audioEnabled: !prev.audioEnabled }))}
            className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer transition-colors ${
              state.audioEnabled
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            {state.audioEnabled ? <Volume2 className="w-4 h-4 shrink-0" /> : <VolumeX className="w-4 h-4 shrink-0" />}
            <span>Sound Effects</span>
          </button>

          <button
            type="button"
            onClick={() => setState((prev) => ({ ...prev, hapticsEnabled: !prev.hapticsEnabled }))}
            className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer transition-colors ${
              state.hapticsEnabled
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            <Vibrate className="w-4 h-4 shrink-0" />
            <span>Haptics</span>
          </button>

          <button
            type="button"
            onClick={() => setState((prev) => ({ ...prev, ttsEnabled: !prev.ttsEnabled }))}
            className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer transition-colors ${
              state.ttsEnabled
                ? 'bg-purple-500/15 border-purple-500/40 text-purple-300'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            <Mic className="w-4 h-4 shrink-0" />
            <span>Coach Voice</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePush}
            className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer transition-colors ${
              state.pushRemindersEnabled
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            <Bell className="w-4 h-4 shrink-0" />
            <span>Reminders</span>
          </button>
        </div>

        {/* Workspace & Data Tools */}
        <div className="space-y-2 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenGoogleExportHub();
              }}
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
            >
              <CloudUpload className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="truncate">Google Exports</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenStartupCheckIn();
              }}
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">Daily Check-In</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                hook.forceHardSync();
              }}
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="truncate">Pull from Cloud</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const json = prompt('Paste your backup JSON:');
                if (json) {
                  onClose();
                  hook.importStateFromJson(json);
                }
              }}
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-purple-400 shrink-0" />
              <span className="truncate">Import JSON</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              toggleTestingUnlockMode();
              toast.info(
                !isTestingUnlocked ? 'Preview Unlock ON' : 'Preview Unlock OFF',
                !isTestingUnlocked
                  ? 'All house/car hubs unlocked for preview.'
                  : 'Restored normal milestone pacing.'
              );
            }}
            className={`w-full p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
              isTestingUnlocked
                ? 'bg-amber-500/15 border-amber-400/60 text-amber-200'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <span className="flex items-center gap-2">
              {isTestingUnlocked ? <Unlock className="w-4 h-4 text-amber-400 shrink-0" /> : <Lock className="w-4 h-4 text-slate-400 shrink-0" />}
              <span>Preview Unlock Mode</span>
            </span>
            <span className="font-mono text-[11px] font-semibold">
              {isTestingUnlocked ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBlankTemplateSetup();
            }}
            className="w-full py-2 px-3 rounded-xl bg-slate-900/60 hover:bg-slate-800 border border-slate-800/80 text-slate-400 hover:text-slate-200 text-xs cursor-pointer text-left"
          >
            Reset / Blank Template Setup
          </button>
        </div>

        {/* Sign Out & Clear Browser */}
        <div className="pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="w-full py-2.5 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{signingOut ? 'Signing out...' : 'Sign out & clear this browser'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
