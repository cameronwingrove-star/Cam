import React, { useEffect, useState } from 'react';
import { Footprints, Flame, Navigation, Activity, Smartphone, ChevronDown, ChevronUp, Zap, PauseCircle, PlayCircle, Layers, RefreshCw } from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { alwaysOnStepTracker, MotionSensorTelemetry } from '../../services/alwaysOnStepTracker';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  hook: AppStateHook;
}

export const AlwaysOnStepWidget: React.FC<Props> = ({ hook }) => {
  const { state, syncStepData, incrementVilpa, syncGoogleFitSteps, reauthorizeGoogleFit } = hook;
  const targetStepGoal = 10000;
  const targetVilpaGoal = 12;
  const [steps, setSteps] = useState(alwaysOnStepTracker.getSteps());
  const [telemetry, setTelemetry] = useState<MotionSensorTelemetry>(alwaysOnStepTracker.getTelemetry());
  const [isPaused, setIsPaused] = useState(alwaysOnStepTracker.isPausedState());
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSyncingFit, setIsSyncingFit] = useState(false);
  const [exactStepInput, setExactStepInput] = useState('');

  useEffect(() => {
    const currentTrackerTotal = alwaysOnStepTracker.getSteps().total;
    if (state.dailySteps > currentTrackerTotal) {
      alwaysOnStepTracker.setSteps(state.dailySteps);
    }

    const unsubscribe = alwaysOnStepTracker.subscribe((total, walking, brisk, running, tele) => {
      const effectiveTotal = Math.max(total, state.dailySteps || 0);
      const effectiveWalking = effectiveTotal > total ? Math.round(effectiveTotal * 0.7) : walking;
      const effectiveBrisk = effectiveTotal > total ? Math.round(effectiveTotal * 0.25) : brisk;
      const effectiveRunning = effectiveTotal > total ? Math.round(effectiveTotal * 0.05) : running;

      setSteps({
        total: effectiveTotal,
        walking: effectiveWalking,
        brisk: effectiveBrisk,
        running: effectiveRunning,
        calories: Math.round(effectiveTotal * 0.045),
        distanceKm: Number((effectiveTotal * 0.00075).toFixed(2)),
      });
      setTelemetry(tele);
      setIsPaused(tele.isPaused);
      if (effectiveTotal > 0) {
        syncStepData(effectiveTotal, effectiveWalking, effectiveBrisk, effectiveRunning);
      }
    });

    return () => unsubscribe();
  }, [state.dailySteps, syncStepData]);

  const pct = Math.min(100, Math.round((steps.total / targetStepGoal) * 100));
  const vilpaPct = Math.min(100, Math.round((state.vilpaCount / targetVilpaGoal) * 100));

  const handleAddQuickSteps = (delta: number) => {
    mobileHaptics.tap();
    mobileAudio.click();
    alwaysOnStepTracker.addSteps(delta, delta >= 1000 ? 'brisk' : 'walking');
  };

  const handleSetExactSteps = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(exactStepInput, 10);
    if (!isNaN(parsed) && parsed >= 0) {
      mobileHaptics.tap();
      mobileAudio.success();
      alwaysOnStepTracker.setSteps(parsed);
      syncStepData(
        parsed,
        Math.round(parsed * 0.7),
        Math.round(parsed * 0.25),
        Math.round(parsed * 0.05)
      );
      setExactStepInput('');
    }
  };

  const handleTogglePause = () => {
    mobileHaptics.tap();
    mobileAudio.click();
    const paused = alwaysOnStepTracker.togglePause();
    setIsPaused(paused);
  };

  const handleSyncGoogleFit = async () => {
    try {
      setIsSyncingFit(true);
      const res = await syncGoogleFitSteps();
      if (res > 0) {
        setSteps((prev) => ({
          ...prev,
          total: res,
          calories: Math.round(res * 0.045),
          distanceKm: Number((res * 0.00075).toFixed(2)),
        }));
      }
    } catch {
      // toast shown in hook
    } finally {
      setIsSyncingFit(false);
    }
  };

  const handleConnectSensors = async () => {
    mobileHaptics.tap();
    mobileAudio.click();
    const granted = await alwaysOnStepTracker.requestSensorPermission();
    if (granted) {
      mobileAudio.success();
    }
  };

  return (
    <div className={`w-full border-b px-3 py-2 font-mono text-xs text-white flex flex-col gap-2 z-20 select-none transition-all shadow-[0_2px_12px_rgba(0,0,0,0.5)] ${
      isPaused ? 'bg-amber-950/40 border-amber-500/40' : 'bg-slate-950/95 border-emerald-500/30'
    }`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        {/* Left: Step Count & Stairs Climbed (VILPA) Unified Section */}
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          {/* Steps Indicator */}
          <div className="flex items-center gap-2 min-w-0">
            <div className={`p-1.5 rounded-lg border shrink-0 ${
              isPaused ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
            }`}>
              <Footprints className={`w-4 h-4 ${isPaused ? '' : 'animate-bounce'}`} />
            </div>
            <div className="flex items-baseline gap-1.5 truncate">
              <span className={`font-black text-sm sm:text-base tracking-tight ${
                isPaused ? 'text-amber-300' : 'text-emerald-300 digital-text-neon'
              }`}>
                {steps.total.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-400">/ {targetStepGoal.toLocaleString()} Steps</span>
              <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                isPaused ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}>
                {isPaused ? 'PAUSED' : `${pct}%`}
              </span>
            </div>
          </div>

          <span className="text-slate-700 hidden sm:inline">|</span>

          {/* Stairs Climbed (VILPA) Indicator in Same Section */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg border bg-rose-500/15 border-rose-500/40 text-rose-400 shrink-0">
              <Layers className="w-4 h-4 animate-pulse" />
            </div>
            <div className="flex items-baseline gap-1.5 truncate">
              <span className="font-black text-sm sm:text-base tracking-tight text-rose-300 digital-text-neon">
                {state.vilpaCount}
              </span>
              <span className="text-[10px] text-slate-400">/ {targetVilpaGoal} Flights Stairs</span>
              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded border bg-rose-500/20 text-rose-300 border border-rose-500/30">
                {vilpaPct}%
              </span>
            </div>
          </div>
        </div>

        {/* Center: Live Stats (Distance & Calories) */}
        <div className="hidden md:flex items-center gap-3 text-[11px] text-slate-300">
          <span className="flex items-center gap-1 text-cyan-300">
            <Navigation className="w-3 h-3 text-cyan-400" />
            {steps.distanceKm} km
          </span>
          <span className="flex items-center gap-1 text-amber-300">
            <Flame className="w-3 h-3 text-amber-400" />
            {steps.calories} kcal
          </span>
        </div>

        {/* Right: Quick Increment Controls & Expand Toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleSyncGoogleFit}
            disabled={isSyncingFit}
            className="px-2 py-0.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50"
            title="Sync live step count from Google Fit"
          >
            <RefreshCw className={`w-3 h-3 ${isSyncingFit ? 'animate-spin text-cyan-400' : ''}`} />
            <span>{isSyncingFit ? 'Syncing...' : 'Google Fit'}</span>
          </button>

          <button
            type="button"
            onClick={(e) => incrementVilpa(e)}
            className="px-2 py-0.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-[10px] font-bold transition-all cursor-pointer"
            title="Log +1 VILPA Stair Flight"
          >
            +1 Flight ↗
          </button>

          <button
            type="button"
            onClick={() => handleAddQuickSteps(500)}
            className="px-2 py-0.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold transition-all cursor-pointer"
            title="Add +500 steps"
          >
            +500 Steps
          </button>

          <button
            type="button"
            onClick={handleTogglePause}
            className={`p-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              isPaused
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
            title={isPaused ? 'Resume step counter' : 'Pause step counter'}
          >
            {isPaused ? <PlayCircle className="w-3 h-3 text-amber-400" /> : <PauseCircle className="w-3 h-3 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Expand Sensor Telemetry & Gait Breakdown"
          >
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Dual Progress Bars (Steps & Stairs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800" title={`Steps Progress: ${pct}%`}>
          <div
            className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-emerald-500 to-cyan-400"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800" title={`Stairs Progress: ${vilpaPct}%`}>
          <div
            className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-rose-500 to-amber-400"
            style={{ width: `${vilpaPct}%` }}
          />
        </div>
      </div>

      {/* Expanded Gait & Motion Sensor Telemetry Breakdown */}
      {isExpanded && (
        <div className="pt-2 pb-1 border-t border-slate-800/80 space-y-2 text-[10px] animate-fade-in">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">Walking Gait:</span>
              <strong className="text-emerald-300">{steps.walking.toLocaleString()}</strong>
            </div>
            <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">Brisk Gait:</span>
              <strong className="text-cyan-300">{steps.brisk.toLocaleString()}</strong>
            </div>
            <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">Running / Sprint:</span>
              <strong className="text-amber-300">{steps.running.toLocaleString()}</strong>
            </div>
            <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">Stairs Elevation:</span>
              <strong className="text-rose-300">{(state.vilpaCount * 3.2).toFixed(1)}m</strong>
            </div>
          </div>

          <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>
                Phone Accelerometer Dynamic Force:{' '}
                <strong className="text-white">{telemetry.dynamicForce} m/s²</strong> (Steps & Stairs VILPA Active)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAddQuickSteps(100)}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-emerald-500/20 border border-slate-700 hover:border-emerald-500/40 text-emerald-300 font-bold text-[9px] cursor-pointer"
              >
                +100 Steps
              </button>
              <form onSubmit={handleSetExactSteps} className="flex items-center gap-1">
                <input
                  type="number"
                  min="0"
                  max="100000"
                  value={exactStepInput}
                  onChange={(e) => setExactStepInput(e.target.value)}
                  placeholder="Exact Fit steps..."
                  className="w-28 px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-700 text-emerald-300 text-[10px] font-bold focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-[9px] uppercase cursor-pointer"
                >
                  Match Phone
                </button>
              </form>
              {!telemetry.isListening && (
                <button
                  type="button"
                  onClick={handleConnectSensors}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold uppercase text-[9px] cursor-pointer"
                >
                  Connect Motion Sensors ✓
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
