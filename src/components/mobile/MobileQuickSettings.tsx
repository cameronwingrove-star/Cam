import React, { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Vibrate,
  Mic,
  Smartphone,
  Tablet,
  Maximize2,
  Bell,
  Download,
  X,
  ShieldCheck,
  Zap,
  Clock,
  Sparkles,
  Sliders,
  Package,
  Lock,
  Unlock,
  CloudUpload,
  CheckCircle2,
  Fingerprint,
  RotateCcw,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import {
  mobileNotifications,
  resolveNotificationTarget,
} from '../../services/mobileNotifications';
import { useToast } from '../toast/ToastContext';

interface Props {
  hook: AppStateHook;
  isOpen: boolean;
  onClose: () => void;
  onOpenApkStudio?: () => void;
  onOpenGoogleExportHub?: () => void;
  onOpenTabletInstall?: () => void;
  onOpenStartupCheckIn?: () => void;
  onLockApp?: () => void;
}

export const MobileQuickSettings: React.FC<Props> = ({
  hook,
  isOpen,
  onClose,
  onOpenApkStudio,
  onOpenGoogleExportHub,
  onOpenTabletInstall,
  onOpenStartupCheckIn,
  onLockApp,
}) => {
  const { state, setState, setActiveTab, navigateToNotificationTarget, sla, toggleTestingUnlockMode, isWorkingToday, setWorkDayOverride } = hook;
  const [pushStatus, setPushStatus] = useState<string>('idle');
  const toast = useToast();

  if (!isOpen) return null;

  const handlePushPermission = async () => {
    mobileAudio.click();
    mobileHaptics.tap();
    const granted = await mobileNotifications.requestPermission();
    if (granted) {
      setPushStatus('granted');
      setState((prev) => ({ ...prev, pushRemindersEnabled: true }));
      mobileNotifications.send('⚡ Synergy System Notification Link Active', 'Shift and audit alerts will sync directly to your Mobile device.');
      mobileAudio.success();
      toast.success('Push Alerts Connected', 'Shift nutrition and audit reminders are now active on your Mobile device.');
      hook.triggerManualNotificationCheck();
    } else {
      setPushStatus('denied');
      toast.warning('Notifications Blocked', 'Permission was dismissed or blocked in browser settings.');
    }
  };

  const handleDownloadAppBundle = () => {
    mobileAudio.success();
    mobileHaptics.success();
    toast.info('Exporting App Bundle', 'Generating standalone Mobile web application package...');
    const html = document.documentElement.outerHTML;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'synergy-system-android.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Download Complete', 'synergy-system-android.html saved.');
  };

  const presetNotifications = mobileNotifications.getPresetReminders();
  const recentHistoryNotifications = toast.history.slice(0, 5).map((h) => ({
    id: h.id,
    title: h.title,
    body: h.message || '',
    time: h.timestamp,
    category: undefined,
  }));
  const notifications = [
    ...recentHistoryNotifications,
    ...presetNotifications.filter(
      (p) => !recentHistoryNotifications.some((r) => r.title === p.title)
    ),
  ];

  const isTestingUnlocked = Boolean(state.testingUnlockMode);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex flex-col justify-start p-4 animate-fade-in custom-scrollbar overflow-y-auto">
      <div className="max-w-md w-full mx-auto bg-slate-950/95 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 border border-emerald-400 flex items-center justify-center text-emerald-400 font-bold font-mono">
              AX
            </div>
            <div>
              <h3 className="font-extrabold text-white text-base">Synergy Quick Settings</h3>
              <span className="text-[10px] text-emerald-400 font-mono tracking-wider">
                SYSTEM MENU & CONTROLS
              </span>
            </div>
          </div>
          <button
            onClick={() => {
              mobileHaptics.tap();
              onClose();
            }}
            className="p-2 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dedicated Testing Mode Switch (Inside System Menu) */}
        <div className={`p-4 rounded-2xl border transition-all ${
          isTestingUnlocked
            ? 'bg-amber-500/15 border-amber-400/80 shadow-[0_0_25px_rgba(251,191,36,0.25)]'
            : 'bg-slate-900/90 border-slate-800'
        }`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className={`p-2 rounded-xl border ${
                isTestingUnlocked
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-950 text-slate-400 border-slate-800'
              }`}>
                {isTestingUnlocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
              </div>
              <div>
                <span className="text-xs font-mono font-bold text-white block">
                  Testing Unlock Mode
                </span>
                <span className="text-[10px] font-mono text-slate-400 block">
                  {isTestingUnlocked
                    ? 'Everything Unlocked for Full Preview'
                    : 'Normal Stage Pacing & Focus Active'}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                toggleTestingUnlockMode();
                if (!isTestingUnlocked) {
                  toast.success('Testing Unlock ON', 'All house searches, car searches & stages unlocked for preview.');
                } else {
                  toast.info('Testing Unlock OFF', 'Restored normal stage progression state.');
                }
              }}
              className={`px-3 py-1.5 rounded-xl font-mono text-[10px] font-black uppercase transition-all cursor-pointer ${
                isTestingUnlocked
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                  : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40'
              }`}
            >
              {isTestingUnlocked ? 'ACTIVE (ON)' : 'TURN ON'}
            </button>
          </div>
          <p className="text-[10px] text-slate-400 font-mono mt-2 leading-relaxed">
            Toggle ON to preview house searches, car listings, and all milestones regardless of stage. Toggle OFF anytime to return directly to your normal state.
          </p>
        </div>

        {/* Dedicated Shift Cycle Mode Switcher */}
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3 font-mono">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold text-white uppercase">Shift Cycle Mode</span>
            </div>
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded border ${
                isWorkingToday
                  ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              }`}
            >
              {isWorkingToday ? '🌙 SHIFT NIGHT ACTIVE' : '☀️ REST / DAY OFF'}
            </span>
          </div>
          <p className="text-[10px] text-slate-400">
            Quickly switch operational cycle between 01:00 AMXL night shift gates (00:15 / 04:30 / 11:30) and daytime rest recovery.
          </p>
          <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                setWorkDayOverride('auto');
                toast.info('Shift Cycle: Auto', 'Restored automatic schedule (Sun–Wed shifts, Thu–Sat off).');
              }}
              className={`py-2 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                state.workDayOverride === 'auto'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-black shadow-sm'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              AUTO
            </button>
            <button
              type="button"
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                setWorkDayOverride('work-day');
                toast.success('Shift Cycle: Force Shift', 'Night shift gates and alarm schedule activated.');
              }}
              className={`py-2 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                state.workDayOverride === 'work-day'
                  ? 'bg-purple-500 text-white border-purple-400 font-black shadow-sm'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              🌙 SHIFT
            </button>
            <button
              type="button"
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                setWorkDayOverride('day-off');
                toast.success('Shift Cycle: Force Rest', 'Day-off circadian routine and recovery mode activated.');
              }}
              className={`py-2 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                state.workDayOverride === 'day-off'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-black shadow-sm'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              ☀️ REST
            </button>
          </div>
        </div>

        {/* Quick System Tools Row */}
        <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
          {onOpenGoogleExportHub && (
            <button
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                onClose();
                onOpenGoogleExportHub();
              }}
              className="p-2.5 rounded-xl bg-blue-950/40 hover:bg-blue-950/60 border border-blue-500/40 text-blue-300 flex items-center gap-2 cursor-pointer transition-all"
            >
              <CloudUpload className="w-4 h-4 text-blue-400 shrink-0" />
              <div className="text-left truncate">
                <span className="font-bold text-white block truncate">Google Workspace</span>
                <span className="text-[9px] text-slate-400 block truncate">Drive, Docs, Sheets & Exports</span>
              </div>
            </button>
          )}

          {/* Force Restore Button */}
          <button
            onClick={() => {
              mobileAudio.click();
              mobileHaptics.tap();
              onClose();
              hook.forceHardSync();
            }}
            className="p-2.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 flex items-center gap-2 cursor-pointer transition-all"
          >
            <RotateCcw className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="text-left truncate">
              <span className="font-bold text-white block truncate">Force Cloud Sync</span>
              <span className="text-[9px] text-slate-400 block truncate">Wipe local & pull from Cloud</span>
            </div>
          </button>

          {/* Import State Button */}
          <button
            onClick={() => {
              mobileAudio.click();
              mobileHaptics.tap();
              const json = prompt("Paste your backup JSON here:");
              if (json) {
                onClose();
                hook.importStateFromJson(json);
              }
            }}
            className="p-2.5 rounded-xl bg-purple-950/40 hover:bg-purple-950/60 border border-purple-500/40 text-purple-300 flex items-center gap-2 cursor-pointer transition-all"
          >
            <Package className="w-4 h-4 text-purple-400 shrink-0" />
            <div className="text-left truncate">
              <span className="font-bold text-white block truncate">Import Backup JSON</span>
              <span className="text-[9px] text-slate-400 block truncate">Paste your state backup</span>
            </div>
          </button>


          {onOpenTabletInstall && (
            <button
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                onClose();
                onOpenTabletInstall();
              }}
              className="p-2.5 rounded-xl bg-amber-950/40 hover:bg-amber-950/60 border border-amber-500/40 text-amber-300 flex items-center gap-2 cursor-pointer transition-all"
            >
              <Tablet className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="text-left truncate">
                <span className="font-bold text-white block truncate">Install Tablet App</span>
                <span className="text-[9px] text-slate-400 block truncate">PWA / Standalone TabletOS</span>
              </div>
            </button>
          )}

          {onOpenStartupCheckIn && (
            <button
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                onClose();
                onOpenStartupCheckIn();
              }}
              className="p-2.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 flex items-center gap-2 cursor-pointer transition-all"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="text-left truncate">
                <span className="font-bold text-white block truncate">Startup Checklist</span>
                <span className="text-[9px] text-slate-400 block truncate">Daily Gate (4 Steps)</span>
              </div>
            </button>
          )}

          {onLockApp && (
            <button
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                onClose();
                onLockApp();
              }}
              className="p-2.5 rounded-xl bg-purple-950/40 hover:bg-purple-950/60 border border-purple-500/40 text-purple-300 flex items-center gap-2 cursor-pointer transition-all"
            >
              <Fingerprint className="w-4 h-4 text-purple-400 shrink-0" />
              <div className="text-left truncate">
                <span className="font-bold text-white block truncate">Biometric Lock</span>
                <span className="text-[9px] text-slate-400 block truncate">Lock Session Now</span>
              </div>
            </button>
          )}
        </div>

        {/* Google Cloud Account & Sync Card */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {hook.currentUser?.photoURL ? (
                <img
                  src={hook.currentUser.photoURL}
                  alt={hook.currentUser.displayName || 'Google'}
                  className="w-8 h-8 rounded-full border border-emerald-400"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-mono font-bold border border-emerald-500/40">
                  {hook.currentUser ? (hook.currentUser.displayName || hook.currentUser.email || 'G')[0].toUpperCase() : 'G'}
                </div>
              )}
              <div>
                <span className="text-xs font-mono font-bold text-white block">
                  {hook.currentUser ? hook.currentUser.displayName || 'Google Account' : 'Google Account Sync'}
                </span>
                <span className="text-[10px] font-mono text-slate-400 block truncate max-w-[200px]">
                  {hook.currentUser ? hook.currentUser.email : 'Back up progress & workouts'}
                </span>
              </div>
            </div>

            {hook.currentUser ? (
              <button
                onClick={async () => {
                  const ok = await hook.syncToCloudNow();
                  if (ok) toast.success('Synced to Google', 'All progress updated in Firestore.');
                }}
                disabled={hook.isCloudSyncing}
                className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold rounded-xl transition-all"
              >
                {hook.isCloudSyncing ? 'SYNCING...' : 'SYNC NOW'}
              </button>
            ) : (
              <button
                onClick={async () => {
                  try {
                    await hook.handleGoogleLogin();
                    toast.success('Signed in with Google', 'Progress synced!');
                  } catch {
                    toast.alert('Sign-In Canceled', 'Could not sign in with Google.');
                  }
                }}
                className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-mono text-[10px] font-bold rounded-xl transition-all shadow-[0_0_12px_rgba(57,255,20,0.3)]"
              >
                SIGN IN
              </button>
            )}
          </div>
          {hook.currentUser && hook.lastCloudSync && (
            <div className="text-[9px] font-mono text-emerald-400/90 pt-1 border-t border-slate-800 flex items-center justify-between">
              <span>Cloud Status: Connected & Persistent</span>
              <span>Last Synced: {hook.lastCloudSync}</span>
            </div>
          )}
        </div>

        {/* Quick Settings Grid (Mobile Tiles) */}
        <div className="grid grid-cols-3 gap-3">
          {/* Audio */}
          <button
            onClick={() => {
              mobileHaptics.tap();
              const next = !state.audioEnabled;
              setState((prev) => ({ ...prev, audioEnabled: next }));
              toast.info('Audio Setting', next ? 'Digital Sound Effects Activated' : 'Digital Sound Effects Muted');
            }}
            className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all border ${
              state.audioEnabled
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(57,255,20,0.2)]'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            {state.audioEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            <span className="text-[10px] font-mono font-bold">Digital Audio</span>
          </button>

          {/* Haptics */}
          <button
            onClick={() => {
              mobileHaptics.tap();
              const next = !state.hapticsEnabled;
              setState((prev) => ({ ...prev, hapticsEnabled: next }));
              toast.info('Haptics Setting', next ? 'Hardware Haptics Activated' : 'Haptic Feedback Disabled');
            }}
            className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all border ${
              state.hapticsEnabled
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            <Vibrate className="w-5 h-5" />
            <span className="text-[10px] font-mono font-bold">Haptics</span>
          </button>

          {/* Voice Readout (TTS) */}
          <button
            onClick={() => {
              mobileHaptics.tap();
              const next = !state.ttsEnabled;
              setState((prev) => ({ ...prev, ttsEnabled: next }));
              toast.info('AI Voice Readout', next ? 'Voice Synthesis (TTS) Enabled' : 'Voice Synthesis Muted');
            }}
            className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all border ${
              state.ttsEnabled
                ? 'bg-purple-500/20 border-purple-400 text-purple-300 shadow-[0_0_12px_rgba(139,92,246,0.2)]'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            <Mic className="w-5 h-5" />
            <span className="text-[10px] font-mono font-bold">AI Voice TTS</span>
          </button>

          {/* Viewport: Phone */}
          <button
            onClick={() => {
              mobileHaptics.tap();
              setState((prev) => ({ ...prev, deviceFrame: 'phone' }));
              toast.info('Display Mode', 'Switched to Pixel 9 Pro Frame');
            }}
            className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all border ${
              state.deviceFrame === 'phone'
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            <Smartphone className="w-5 h-5" />
            <span className="text-[10px] font-mono font-bold">Pixel 9 Frame</span>
          </button>

          {/* Viewport: Tablet */}
          <button
            onClick={() => {
              mobileHaptics.tap();
              setState((prev) => ({ ...prev, deviceFrame: 'tablet' }));
              toast.info('Display Mode', 'Switched to Galaxy Tab View');
            }}
            className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all border ${
              state.deviceFrame === 'tablet'
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            <Tablet className="w-5 h-5" />
            <span className="text-[10px] font-mono font-bold">Galaxy Tab</span>
          </button>

          {/* Viewport: Fullscreen */}
          <button
            onClick={() => {
              mobileHaptics.tap();
              setState((prev) => ({ ...prev, deviceFrame: 'fullscreen' }));
              toast.info('Display Mode', 'Switched to Edge-to-Edge Fullscreen');
            }}
            className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all border ${
              state.deviceFrame === 'fullscreen'
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            <Maximize2 className="w-5 h-5" />
            <span className="text-[10px] font-mono font-bold">Edge-to-Edge</span>
          </button>
        </div>

        {/* Material 3 Toast Alerts System Tester & Studio Launcher */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              Material 3 Toast Alerts System
            </span>
            <span className="text-[9px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/30">
              M3 ENGINE
            </span>
          </div>

          <p className="text-[11px] text-slate-400 font-mono">
            Global Mobile Material 3 alert snackbars with gestures, priority queues, and sound/haptics:
          </p>

          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
            <button
              onClick={() => {
                toast.success('Goal Achieved', '£10k Baseline Deposit secured in Property core.');
                onClose();
              }}
              className="p-2 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-400 rounded-xl font-bold transition-all text-center"
            >
              🟢 Test Success
            </button>

            <button
              onClick={() => {
                toast.alert(
                  'Critical SLA Warning',
                  'Mortgage AIP review overdue for May milestone.',
                  {
                    label: 'REVIEW',
                    onClick: () => setActiveTab('property'),
                  }
                );
                onClose();
              }}
              className="p-2 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-400 rounded-xl font-bold transition-all text-center"
            >
              🔴 Test Alert
            </button>

            <button
              onClick={() => {
                toast.warning('Shift Window', 'Pre-shift meal window starts at 00:15.');
                onClose();
              }}
              className="p-2 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 rounded-xl font-bold transition-all text-center"
            >
              🟡 Test Warning
            </button>

            <button
              onClick={() => {
                toast.info('Telemetry Synced', 'All 6 life vectors verified with zero deviations.');
                onClose();
              }}
              className="p-2 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 rounded-xl font-bold transition-all text-center"
            >
              🔵 Test Info
            </button>
          </div>

          {/* Studio & History Action Buttons */}
          <div className="pt-2 border-t border-slate-800/80 flex items-center gap-2">
            <button
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                onClose();
                toast.openStudio();
              }}
              className="flex-1 py-2 bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40 font-mono font-bold text-[10px] rounded-xl transition-all flex items-center justify-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" />
              OPEN ALERT STUDIO
            </button>

            <button
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                onClose();
                toast.openHistory();
              }}
              className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 font-mono font-bold text-[10px] rounded-xl transition-all flex items-center justify-center gap-1"
            >
              <Clock className="w-3.5 h-3.5" />
              HISTORY ({toast.history.length})
            </button>
          </div>
        </div>

        {/* Push Notification Enabler */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-mono font-bold text-white">Shift & SLA Push Alerts</span>
            </div>
            <button
              onClick={handlePushPermission}
              className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500 hover:text-black border border-amber-500/40 text-amber-400 text-[10px] font-mono font-bold rounded-lg transition-all"
            >
              {pushStatus === 'granted' || state.pushRemindersEnabled ? 'ENABLED' : 'ENABLE'}
            </button>
          </div>
          <p className="text-[11px] text-slate-400 font-mono">
            Receive automated triggers for your Mon-Thu 01:00 AM shift nutrition gates and monthly Monzo Flex verification.
          </p>
        </div>

        {/* Mobile APK Packaging & Export Studio Launcher */}
        <div className="space-y-2">
          {onOpenApkStudio && (
            <button
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                onClose();
                onOpenApkStudio();
              }}
              className="w-full py-3.5 bg-gradient-to-r from-emerald-500/20 via-cyan-500/20 to-emerald-500/20 hover:from-emerald-500/30 hover:to-cyan-500/30 border border-emerald-400/50 text-emerald-300 font-mono font-bold text-xs rounded-2xl transition-all flex items-center justify-center gap-2.5 shadow-[0_0_20px_rgba(57,255,20,0.2)]"
            >
              <Package className="w-4 h-4 text-emerald-400" />
              <span>ANDROID APK PACKAGING STUDIO</span>
              <span className="text-[9px] bg-emerald-500/20 px-1.5 py-0.5 rounded text-emerald-300 border border-emerald-500/40">
                APK / AAB
              </span>
            </button>
          )}

          {/* Download Standalone App / APK helper */}
          <button
            onClick={handleDownloadAppBundle}
            className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 font-mono text-[11px] rounded-xl transition-all flex items-center justify-center gap-2"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Standalone HTML Bundle</span>
          </button>
        </div>

        {/* Live System Notifications List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 uppercase tracking-wider">
            <span>Mobile Notification Shade (Tap to Focus)</span>
            <span>{notifications.length} Active</span>
          </div>

          <div className="space-y-2.5">
            {notifications.map((item) => {
              const target = resolveNotificationTarget(
                item.id,
                item.title,
                item.category,
                'target' in item ? item.target : undefined,
                item.body
              );
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    navigateToNotificationTarget(target);
                    onClose();
                  }}
                  className="p-3.5 bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-cyan-500/50 rounded-xl cursor-pointer transition-all space-y-1.5 group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-slate-950 border border-emerald-400/70 flex items-center justify-center text-emerald-400 font-mono font-black text-[10px] shrink-0 shadow-[0_0_8px_rgba(57,255,20,0.25)]">
                        AX
                      </span>
                      <span className="text-xs font-bold text-white font-mono truncate group-hover:text-cyan-300 transition-colors">
                        {item.title}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono shrink-0">{item.time}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{item.body}</p>
                  {target.label && (
                    <div className="pt-1 flex items-center justify-between text-[10px] font-mono text-cyan-400">
                      <span>➔ Direct to: {target.label}</span>
                      <span className="text-emerald-400 font-bold group-hover:translate-x-0.5 transition-transform">
                        OPEN →
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* System info footer */}
        <div className="text-center text-[10px] font-mono text-slate-500 pt-2 border-t border-slate-800">
          Synergy System v12 // KERNEL ID: OMEGA-BUILD-2026
        </div>
      </div>
    </div>
  );
};
