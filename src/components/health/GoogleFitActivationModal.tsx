import React, { useState } from 'react';
import { ExternalLink, RefreshCw, CheckCircle, AlertTriangle, X, Footprints, Smartphone, ArrowRight } from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { alwaysOnStepTracker } from '../../services/alwaysOnStepTracker';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  hook: AppStateHook;
  isOpen: boolean;
  enableUrl: string;
  projectId: string;
  onClose: () => void;
}

export const GoogleFitActivationModal: React.FC<Props> = ({
  hook,
  isOpen,
  enableUrl,
  projectId,
  onClose,
}) => {
  const { syncStepData, syncGoogleFitSteps } = hook;
  const [isRetrying, setIsRetrying] = useState(false);
  const [manualStepsInput, setManualStepsInput] = useState('8500');
  const [manualLoggedSuccess, setManualLoggedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleRetrySync = async () => {
    setIsRetrying(true);
    mobileAudio.click();
    mobileHaptics.tap();
    try {
      await syncGoogleFitSteps();
      onClose();
    } catch {
      // The error handler in syncGoogleFitSteps updates the state
    } finally {
      setIsRetrying(false);
    }
  };

  const handleApplyManualSteps = () => {
    const val = parseInt(manualStepsInput, 10);
    if (!isNaN(val) && val >= 0) {
      mobileAudio.success();
      mobileHaptics.success();
      alwaysOnStepTracker.setSteps(val);
      syncStepData(val, Math.round(val * 0.7), Math.round(val * 0.25), Math.round(val * 0.05));
      setManualLoggedSuccess(true);
      setTimeout(() => {
        setManualLoggedSuccess(false);
        onClose();
      }, 1200);
    }
  };

  const handleEnablePhoneSensors = async () => {
    mobileAudio.click();
    mobileHaptics.tap();
    const granted = await alwaysOnStepTracker.requestSensorPermission();
    if (granted) {
      mobileAudio.success();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in font-mono select-none">
      <div className="relative w-full max-w-lg bg-slate-950 border-2 border-cyan-500/50 rounded-2xl shadow-[0_0_50px_rgba(6,182,212,0.25)] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-400">
              <Footprints className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                Google Fitness API Activation
              </h2>
              <p className="text-[10px] text-slate-400">One-time setup for project: <span className="text-cyan-300 font-bold">{projectId}</span></p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-300">
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-white text-[11px]">Fitness API Not Yet Enabled on Google Cloud</p>
              <p className="text-[10px] text-amber-300/90 leading-relaxed">
                Google requires the Fitness API to be enabled on your Cloud Project once. You can activate it with 1 click in Google Cloud Console.
              </p>
            </div>
          </div>

          {/* Quick Steps */}
          <div className="space-y-2 bg-slate-900/40 p-3.5 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Quick 3-Step Setup:
            </span>
            <ol className="space-y-2 text-[11px] text-slate-300 list-decimal list-inside">
              <li>
                Click the button below to open Google Cloud Console.
              </li>
              <li>
                Click the blue <span className="text-cyan-300 font-bold">&quot;ENABLE&quot;</span> button on Google&apos;s page.
              </li>
              <li>
                Return here and click <span className="text-emerald-300 font-bold">&quot;Retry Google Fit Sync&quot;</span>.
              </li>
            </ol>

            <div className="pt-2">
              <a
                href={enableUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  mobileAudio.click();
                  mobileHaptics.tap();
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black uppercase text-xs tracking-wider transition-all shadow-[0_0_20px_rgba(6,182,212,0.4)] cursor-pointer"
              >
                <span>Enable Fitness API in Cloud Console</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Retry Button */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleRetrySync}
              disabled={isRetrying}
              className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isRetrying ? 'animate-spin text-emerald-400' : ''}`} />
              <span>{isRetrying ? 'Checking Activation...' : 'I’ve Enabled It — Retry Sync'}</span>
            </button>
          </div>

          {/* Fallback Section */}
          <div className="pt-3 border-t border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Instant Offline Options
              </span>
              <span className="text-[9px] text-slate-500">No Cloud setup required</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Option A: Phone Sensor */}
              <button
                type="button"
                onClick={handleEnablePhoneSensors}
                className="p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/50 text-left transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-[11px] mb-1">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Use Device Pedometer</span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Track steps using your phone’s accelerometer sensors in real-time.
                </p>
              </button>

              {/* Option B: Manual Steps */}
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
                <div>
                  <span className="text-[11px] font-bold text-cyan-300 block mb-1">
                    Manual Step Entry
                  </span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <input
                      type="number"
                      value={manualStepsInput}
                      onChange={(e) => setManualStepsInput(e.target.value)}
                      className="w-20 px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-cyan-400"
                      placeholder="Steps"
                    />
                    <button
                      type="button"
                      onClick={handleApplyManualSteps}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-[10px] font-bold transition-all cursor-pointer shrink-0"
                    >
                      {manualLoggedSuccess ? '✓ Set!' : 'Set Today'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-900/40 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold transition-colors cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
