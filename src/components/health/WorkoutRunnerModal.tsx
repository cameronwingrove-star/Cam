import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  X,
  ChevronRight,
  ChevronLeft,
  Flame,
  Clock,
  Sparkles,
  ShieldCheck,
  Zap,
  Info,
} from 'lucide-react';
import { WorkoutProtocol } from '../../data/workoutProtocols';
import { AppStateHook } from '../../state/useAppState';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  protocol: WorkoutProtocol | null;
  hook: AppStateHook;
  isOpen: boolean;
  onClose: () => void;
}

export const WorkoutRunnerModal: React.FC<Props> = ({
  protocol,
  hook,
  isOpen,
  onClose,
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  // Reset state when opening a new protocol
  useEffect(() => {
    if (protocol && isOpen) {
      setCurrentStepIndex(0);
      const initialDuration = protocol.steps[0]?.durationSeconds || 60;
      setTimerSeconds(initialDuration);
      setIsTimerRunning(false);
      setIsCompleted(false);
    }
  }, [protocol, isOpen]);

  // Countdown timer
  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsTimerRunning(false);
          mobileAudio.success();
          mobileHaptics.success();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isTimerRunning]);

  if (!isOpen || !protocol) return null;

  const currentStep = protocol.steps[currentStepIndex];
  const isLastStep = currentStepIndex === protocol.steps.length - 1;

  const handleNextStep = () => {
    mobileAudio.click();
    mobileHaptics.tap();
    if (!isLastStep) {
      const nextIdx = currentStepIndex + 1;
      setCurrentStepIndex(nextIdx);
      const nextDuration = protocol.steps[nextIdx]?.durationSeconds || 60;
      setTimerSeconds(nextDuration);
      setIsTimerRunning(false);
    }
  };

  const handlePrevStep = () => {
    mobileAudio.click();
    mobileHaptics.tap();
    if (currentStepIndex > 0) {
      const prevIdx = currentStepIndex - 1;
      setCurrentStepIndex(prevIdx);
      const prevDuration = protocol.steps[prevIdx]?.durationSeconds || 60;
      setTimerSeconds(prevDuration);
      setIsTimerRunning(false);
    }
  };

  const handleToggleTimer = () => {
    mobileAudio.click();
    mobileHaptics.tap();
    setIsTimerRunning(!isTimerRunning);
  };

  const handleResetTimer = () => {
    mobileAudio.click();
    mobileHaptics.tap();
    setIsTimerRunning(false);
    setTimerSeconds(currentStep?.durationSeconds || 60);
  };

  const handleCompleteWorkout = () => {
    mobileAudio.success();
    mobileHaptics.success();
    hook.triggerCelebration();

    // 1. Log to microWorkouts
    hook.logMicroWorkout({
      name: protocol.name,
      category: protocol.category,
      durationMinutes: protocol.durationMinutes,
      sets: protocol.steps.length,
      reps: 1,
      calories: protocol.calories,
      notes: `Guided Session Completed: ${protocol.summary}`,
    });

    // 2. If tied to a specific Vector 05 Gate, seal it in dailyShiftVectors
    if (protocol.gateKey) {
      const todayKey = new Date().toISOString().split('T')[0];
      hook.toggleDailyShiftVector(todayKey, protocol.gateKey, undefined, true);
    }

    // 3. If VILPA stairs, also credit stair flights
    if (protocol.category === 'vilpa' || protocol.gateKey === 'v5_vilpa') {
      hook.incrementVilpa();
      hook.incrementVilpa();
    }

    // 4. Award XP
    hook.addXP(100, `Completed Guided ${protocol.name}`);

    setIsCompleted(true);
    setTimeout(() => {
      onClose();
    }, 1400);
  };

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-fade-in font-mono select-none">
      <div className="relative w-full max-w-xl bg-slate-950 border-2 border-emerald-500/50 rounded-3xl shadow-[0_0_60px_rgba(16,185,129,0.25)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400">
              <Zap className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  {protocol.difficulty}
                </span>
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {protocol.durationMinutes} mins
                </span>
                <span className="text-[10px] text-amber-400 flex items-center gap-1">
                  <Flame className="w-3 h-3 text-amber-400" />
                  +{protocol.calories} kcal
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-tight mt-0.5">
                {protocol.name}
              </h2>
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

        {/* Progress Tracker */}
        <div className="px-5 py-2.5 bg-slate-900/40 border-b border-slate-800/80 flex items-center justify-between text-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
            Step {currentStepIndex + 1} of {protocol.steps.length}: {currentStep.title}
          </span>
          <div className="flex gap-1.5">
            {protocol.steps.map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === currentStepIndex
                    ? 'w-6 bg-emerald-400'
                    : idx < currentStepIndex
                    ? 'w-3 bg-emerald-600'
                    : 'w-3 bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Main Instruction Card */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                {currentStep.title}
              </h3>
              {currentStep.reps && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold shrink-0">
                  {currentStep.reps}
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans">
              {currentStep.instruction}
            </p>

            {/* Beginner / Accessible Modification */}
            <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/30 text-cyan-200 space-y-1">
              <div className="flex items-center gap-1.5 text-cyan-300 font-bold text-[10px] uppercase tracking-wider">
                <Info className="w-3.5 h-3.5 text-cyan-400" />
                <span>Beginner &amp; Zero-Strain Modification:</span>
              </div>
              <p className="text-xs text-cyan-100 font-sans">
                {currentStep.beginnerTip}
              </p>
            </div>

            {/* Focus & Breathing */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-[9px] uppercase tracking-wider text-slate-400 block mb-0.5">
                  Target Focus:
                </span>
                <span className="text-slate-200 font-medium">{currentStep.targetFocus}</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-[9px] uppercase tracking-wider text-slate-400 block mb-0.5">
                  Breathing Rhythm:
                </span>
                <span className="text-slate-200 font-medium">{currentStep.breathingCue}</span>
              </div>
            </div>
          </div>

          {/* Interactive Countdown Timer / Cadence Companion */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <div>
              <span className="text-[9px] uppercase tracking-wider text-slate-400 block mb-0.5">
                Suggested Interval Duration
              </span>
              <span className="text-3xl font-black font-mono text-emerald-300 tracking-tight digital-text-neon">
                {formatTimer(timerSeconds)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleTimer}
                className={`px-4 py-2 rounded-xl font-bold flex items-center gap-1.5 text-xs transition-all cursor-pointer ${
                  isTimerRunning
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                }`}
              >
                {isTimerRunning ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{isTimerRunning ? 'Pause Timer' : 'Start Timer'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetTimer}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                title="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrevStep}
            disabled={currentStepIndex === 0}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          {!isLastStep ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-[0_0_20px_rgba(16,185,129,0.35)] cursor-pointer"
            >
              <span>Next Step</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCompleteWorkout}
              disabled={isCompleted}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-400 hover:from-emerald-400 hover:to-cyan-300 text-slate-950 text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all shadow-[0_0_25px_rgba(16,185,129,0.5)] cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isCompleted ? '✓ Sealed & Completed!' : 'Complete Workout & Seal Gate'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
