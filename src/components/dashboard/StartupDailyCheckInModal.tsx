import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Circle,
  Sparkles,
  Calendar,
  Flame,
  Droplets,
  Utensils,
  FileText,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  X,
  Clock,
  TrendingUp,
  Award,
  Zap,
  Volume2,
  Loader2,
  Wallet,
  Car,
  Home,
  CheckSquare,
  Plus,
  Footprints,
  Dumbbell,
  PiggyBank,
} from 'lucide-react';
import { AppStateHook, getTodayDateKey } from '../../state/useAppState';
import { useToast } from '../toast/ToastContext';
import { mobileSpeech } from '../../services/mobileSpeech';
import { MealCategory } from '../../types';

interface Props {
  hook: AppStateHook;
  isOpen: boolean;
  onClose: () => void;
}

export const StartupDailyCheckInModal: React.FC<Props> = ({ hook, isOpen, onClose }) => {
  const {
    state,
    setState,
    startupCompletion,
    completeStartupStep,
    isWorkingToday,
    toggleDietGate,
    toggleDailyShiftVector,
    logWater,
    incrementVilpa,
    logDailyGoalProgress,
    toggleScheduledTask,
    setWorkDayOverride,
    setActiveTab,
    finances,
    updateEmergencyFund,
    markMonzoFlexCleared,
    updateHouseDepositBreakdown,
    updateTheoryTest,
    addTheoryMockTest,
    deleteTheoryMockTest,
    addTheoryStudyBlock,
    updateTheoryStudyBlockMockResult,
    toggleTheoryStudyBlockCompleted,
    deleteTheoryStudyBlock,
    updateDrivingHours,
    toggleHouseBuyingStep,
    syncStepData,
    syncGoogleFitSteps,
    logMealEntry,
    logWorkout,
    saveReflectionReport,
    lockAudit,
  } = hook;
  const toast = useToast();

  const todayFormatted = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const nowDayOfWeek = new Date().getDay();
  const isEndOfWeek = nowDayOfWeek === 0 || nowDayOfWeek === 5 || nowDayOfWeek === 6;
  const startupStatus = {
    ...startupCompletion,
    shiftDay: isWorkingToday,
    todayFormatted,
    isEndOfWeek,
  };

  // Determine the first incomplete step so the wizard opens directly where the user left off
  const getInitialWizardStep = (): 1 | 2 | 3 | 4 => {
    if (!startupStatus.step1Done) return 1;
    if (!startupStatus.step2Done) return 2;
    if (!startupStatus.step3Done) return 3;
    if (!startupStatus.step4Done) return 4;
    return 1;
  };

  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(getInitialWizardStep);

  // Step 1: Schedule, Hydration, Nutrition Gates & Quick Meal Logger
  const [energy, setEnergy] = useState<number>(8);
  const [quickMealText, setQuickMealText] = useState<string>('');
  const [quickMealCategory, setQuickMealCategory] = useState<MealCategory>('pre-shift');

  // Step 3: Mobility, Theory Test, Mock Theory Test Logger, Steps & Daily Win
  const [winText, setWinText] = useState<string>('');
  const [notesText, setNotesText] = useState<string>('');
  const [selectedPillars, setSelectedPillars] = useState<string[]>([
    'Vector 01: Property (£25k Deposit & ISA Breakdown)',
    'Vector 02: Mobility (Theory & Mock Tests)',
    'Vector 04: Shift Nutrition & Hydration',
    'Vector 05: Conditioning & Daily Steps',
  ]);

  // Theory & Mock Theory Test inputs inside Startup Step 3
  const [startupTheoryDate, setStartupTheoryDate] = useState<string>(
    state.driving.theoryTestDate || new Date().toISOString().slice(0, 10)
  );
  const [startupTheoryStatus, setStartupTheoryStatus] = useState<'not_booked' | 'booked' | 'passed'>(
    state.driving.theoryPassed || state.driving.theoryTestResult === 'pass'
      ? 'passed'
      : state.driving.theoryBooked || state.driving.theoryTestDate
      ? 'booked'
      : 'not_booked'
  );
  const [studyBlockTitle, setStudyBlockTitle] = useState<string>(
    'Highway Code Signs & Hazard Perception Study Block'
  );
  const [studyBlockDuration, setStudyBlockDuration] = useState<number>(45);
  const [includeMockOnStartupCreate, setIncludeMockOnStartupCreate] = useState<boolean>(true);
  const [startupEditingBlockId, setStartupEditingBlockId] = useState<string | null>(null);
  const [mockDate, setMockDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [mockMcScore, setMockMcScore] = useState<number>(45);
  const [mockHpScore, setMockHpScore] = useState<number>(52);
  const [mockPassOverride, setMockPassOverride] = useState<'auto' | 'pass' | 'fail'>('auto');
  const [mockNotes, setMockNotes] = useState<string>('');
  const [manualStepsInput, setManualStepsInput] = useState<number>(state.dailySteps || 0);

  // Step 4: Full 6-Vector Weekly Audit & 5-Pillar Weekly Reflection Report state
  const [auditChecks, setAuditChecks] = useState<Record<string, boolean>>({
    v1: true,
    v2: true,
    v3: true,
    v4: true,
    v5: true,
    v6: true,
  });
  const [auditSummaryNote, setAuditSummaryNote] = useState<string>(
    'All 6 life vectors, ISA deposit pots, theory/mock test logs, and shift nutrition gates verified for this weekly cycle.'
  );
  const [refWealth, setRefWealth] = useState<string>(
    `House deposit at £${state.depositCapital.toLocaleString()} / £${(state.depositTarget || 25000).toLocaleString()} across My LISA, Husband's LISA & Cash ISA (On Target).`
  );
  const [refHealth, setRefHealth] = useState<string>(
    `Hydration at ${(state.waterGlasses * 0.25).toFixed(2)}L, ${state.dailySteps.toLocaleString()} daily steps, and ${state.vilpaCount} VILPA flights logged.`
  );
  const [refDriving, setRefDriving] = useState<string>(
    `Theory test ${state.driving.theoryPassed ? 'PASSED' : state.driving.theoryTestDate ? `booked for ${state.driving.theoryTestDate}` : 'in prep'} · ${state.driving.hoursLogged} practical hrs · ${(state.driving.mockTheoryTests || []).length} mock tests logged.`
  );
  const [refEmotions, setRefEmotions] = useState<string>(
    'Emotional battery balanced across shift rotation; sleep window and decompression maintained.'
  );
  const [refUpkeep, setRefUpkeep] = useState<string>(
    'Weekly household bills, Monzo Flex tracking, and startup audit completed on schedule.'
  );
  const [refStress, setRefStress] = useState<number>(3);

  const [isSpeakingBriefing, setIsSpeakingBriefing] = useState<boolean>(false);

  useEffect(() => {
    setManualStepsInput(state.dailySteps || 0);
  }, [state.dailySteps]);

  useEffect(() => {
    if (state.driving.theoryTestDate) setStartupTheoryDate(state.driving.theoryTestDate);
    setStartupTheoryStatus(
      state.driving.theoryPassed || state.driving.theoryTestResult === 'pass'
        ? 'passed'
        : state.driving.theoryBooked || state.driving.theoryTestDate
        ? 'booked'
        : 'not_booked'
    );
  }, [
    state.driving.theoryTestDate,
    state.driving.theoryPassed,
    state.driving.theoryTestResult,
    state.driving.theoryBooked,
  ]);

  if (!isOpen) return null;

  const isShiftDay = startupStatus.shiftDay;

  const handlePlayMorningBriefing = async () => {
    if (isSpeakingBriefing) {
      mobileSpeech.stop();
      setIsSpeakingBriefing(false);
      return;
    }

    setIsSpeakingBriefing(true);
    try {
      const pendingTasksCount = (state.scheduledTasks || []).filter((t) => !t.completed).length;
      const briefingText = `Good day Cameron. Welcome to your comprehensive Synergy System Startup Check-In. Today is configured as a ${
        isShiftDay ? 'Four-Day Work Shift Cycle' : 'Recovery Day Off'
      }. Your House Deposit stands at ${state.depositCapital.toLocaleString()} pounds across your Lifetime ISA, your husband's Lifetime ISA, and your Cash ISA, which is one hundred percent on your planned target. You have ${pendingTasksCount} scheduled tasks queued for today. Let's step through all six vectors so nothing is missed.`;

      mobileSpeech.speak(briefingText);
    } catch {
      toast.error('Voice Briefing Unavailable', 'Could not synthesize audio briefing.');
    } finally {
      setTimeout(() => setIsSpeakingBriefing(false), 4000);
    }
  };

  const pillarOptions = [
    'Vector 01: Property (£25k Deposit & ISA Breakdown)',
    'Vector 02: Mobility (Theory & Mock Tests)',
    'Vector 03: Finance & Pots Pacing',
    'Vector 04: Shift Nutrition & Hydration',
    'Vector 05: Conditioning & Daily Steps',
    'Vector 06: Debt & Age 63 Pension Velocity',
  ];

  const togglePillar = (p: string) => {
    setSelectedPillars((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  // Step 1 Handler: Confirm Schedule, Hydration & Nutrition Gates
  const handleCompleteStep1 = () => {
    if (quickMealText.trim()) {
      logMealEntry(
        quickMealText.trim(),
        quickMealCategory,
        isShiftDay ? 'shift-day' : 'day-off',
        ['High Protein']
      );
      setQuickMealText('');
    }
    completeStartupStep(1);
    toast.success(
      'Step 1 Sealed: Schedule, Hydration & Nutrition Verified',
      `Locked in ${isShiftDay ? 'Work Shift' : 'Day Off'} schedule, ${(state.waterGlasses * 0.25).toFixed(2)}L water & nutrition gates.`
    );
    setWizardStep(2);
  };

  // Step 2 Handler: Verify Capital, 3-Account ISA Deposit Breakdown, Shield, Vault, Debts & Pension
  const handleCompleteStep2 = () => {
    completeStartupStep(2);
    toast.success(
      'Step 2 Sealed: All Financial & ISA Vectors Synced',
      `House Deposit (£${state.depositCapital.toLocaleString()} across 3 ISAs), £${(state.emergencyFund || 0).toLocaleString()} Shield, Car Vault & Pension verified.`
    );
    setWizardStep(3);
  };

  // Step 3 Handler: Save Mobility, Theory/Mocks, Property Milestones, Steps & Daily Win
  const handleCompleteStep3 = () => {
    const finalWin =
      winText.trim() ||
      (isShiftDay
        ? 'Completed full startup check-in across Property ISAs, Driving/Theory & Shift Conditioning'
        : 'Executed off-shift recovery, mobility/theory review & financial pacing check-in');

    logDailyGoalProgress({
      date: todayFormatted,
      goalsAdvanced:
        selectedPillars.length > 0 ? selectedPillars : ['Vector 01: Property (£25k Deposit & ISA Breakdown)'],
      wins: finalWin,
      energy,
      notes:
        notesText.trim() ||
        `Comprehensive startup check-in sealed. Steps: ${state.dailySteps.toLocaleString()}, Water: ${(state.waterGlasses * 0.25).toFixed(2)}L, Deposit: £${state.depositCapital.toLocaleString()}.`,
      dayType: isShiftDay ? 'shift-day' : 'day-off',
    });

    const dailyWinTask = (state.scheduledTasks || []).find(
      (t) => t.id === 'task-daily-wins' && !t.completed
    );
    if (dailyWinTask) {
      toggleScheduledTask('task-daily-wins');
    }

    completeStartupStep(3);
    toast.success(
      'Step 3 Sealed: Mobility, Steps & Daily Win Logged!',
      'Driving/Theory, Mock Tests, Property Checklist, Steps & Daily Win recorded.'
    );

    setWinText('');
    setNotesText('');
    setWizardStep(4);
  };

  // Step 4 Handler: Seal Weekly Audit & 5-Pillar Weekly Reflection Report + Complete Startup (Strictly Once Per Week)
  const handleCompleteStep4AndSeal = () => {
    const alreadyBothLocked =
      startupStatus.hasReflectionReportThisWeek && startupStatus.hasAuditLockedThisWeek;

    if (alreadyBothLocked) {
      completeStartupStep(4);
      toast.info(
        'Weekly Audit & Reflection Locked for This Week',
        `Your weekly audit and 5-pillar reflection report for week ${startupStatus.currentWeekKey} are already sealed and locked. Entering Command System.`
      );
      onClose();
      return;
    }

    // If Weekly Reflection Report hasn't been logged yet this week, save it now from the Step 4 form (strictly once per week)
    if (!startupStatus.hasReflectionReportThisWeek) {
      saveReflectionReport(
        `Weekly Report // ${new Date().toLocaleDateString('en-GB')}`,
        refWealth,
        refHealth,
        refDriving,
        refEmotions,
        refUpkeep,
        refStress,
        energy,
        true
      );
    }

    // If Weekly Master Audit hasn't been locked yet this week, lock it now from the Step 4 checklist (strictly once per week)
    if (!startupStatus.hasAuditLockedThisWeek) {
      const verifiedCount = Object.values(auditChecks).filter(Boolean).length * 4;
      lockAudit(auditSummaryNote, verifiedCount, true);
    }

    completeStartupStep(4);
    toast.success(
      'Weekly Audit & Report Sealed & Locked for This Week!',
      `All 4 startup stages, 6-vector audit, and 5-pillar reflection report are now locked for week ${startupStatus.currentWeekKey} (1x/week limit enforced).`
    );
    onClose();
  };

  const stepsMeta = [
    {
      num: 1 as const,
      title: '1. Schedule, Hydration & Diet',
      subtitle: 'Shift Mode, Water & Meals',
      done: startupStatus.step1Done,
    },
    {
      num: 2 as const,
      title: '2. ISAs, Capital & Pension',
      subtitle: '3-Pot Deposit, Shield & Debt',
      done: startupStatus.step2Done,
    },
    {
      num: 3 as const,
      title: '3. Driving, Mocks, Steps & Win',
      subtitle: 'Theory, Mock Log & Activity',
      done: startupStatus.step3Done,
    },
    {
      num: 4 as const,
      title: '4. Full Audit & Weekly Report',
      subtitle: startupStatus.isEndOfWeek ? 'REQUIRED End-of-Week Lock' : 'Weekly Audit & 5-Pillar Report',
      done: startupStatus.step4Done,
    },
  ];

  const depositBreakdown = state.houseDepositBreakdown || {
    myLifetimeIsa: Math.round(state.depositCapital * 0.42),
    husbandLifetimeIsa: Math.round(state.depositCapital * 0.37),
    myCashIsa: Math.max(
      0,
      state.depositCapital -
        Math.round(state.depositCapital * 0.42) -
        Math.round(state.depositCapital * 0.37)
    ),
  };

  return (
    <div className="fixed inset-0 z-[95] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-fade-in font-mono">
      <div className="hud-panel max-w-4xl w-full rounded-3xl border-2 border-cyan-500/50 bg-slate-900/95 shadow-[0_0_60px_rgba(6,182,212,0.25)] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Top Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-cyan-950/80 via-slate-900 to-purple-950/70 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)] shrink-0">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  ALL-VECTOR STARTUP COMMAND WIZARD
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {startupStatus.todayFormatted}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    startupStatus.allStartupStepsDone
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {startupStatus.completedSteps}/{startupStatus.totalSteps} Stages Verified
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-wider mt-1">
                Step-by-Step Full System Synchronization & End-of-Week Audit
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePlayMorningBriefing}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isSpeakingBriefing
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300 animate-pulse'
                  : 'bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 border-cyan-500/40'
              }`}
              title="Listen to AI Morning Briefing"
            >
              {isSpeakingBriefing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="hidden sm:inline">Stop Audio</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Audio Briefing</span>
                </>
              )}
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Minimize to Dashboard"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4-Step Interactive Progress Stepper Bar */}
        <div className="px-4 sm:px-5 py-3 bg-slate-950/90 border-b border-slate-800 shrink-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {stepsMeta.map((st) => {
              const isCurrent = wizardStep === st.num;
              return (
                <button
                  key={st.num}
                  type="button"
                  onClick={() => setWizardStep(st.num)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    isCurrent
                      ? 'bg-cyan-950/50 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                      : st.done
                      ? 'bg-emerald-950/25 border-emerald-500/40 hover:border-emerald-400'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                      st.done
                        ? 'bg-emerald-500 text-slate-950'
                        : isCurrent
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {st.done ? '✓' : st.num}
                  </div>
                  <div className="min-w-0">
                    <span
                      className={`text-[11px] font-black block truncate ${
                        isCurrent ? 'text-cyan-300' : st.done ? 'text-emerald-300' : 'text-slate-300'
                      }`}
                    >
                      {st.title}
                    </span>
                    <span className="text-[9px] text-slate-400 block truncate">{st.subtitle}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Step Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* ===================================================================
              STEP 1: SCHEDULE, HYDRATION, NUTRITION GATES & MEAL LOGGER (VECTOR 04)
             =================================================================== */}
          {wizardStep === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400 block">
                    STEP 1 OF 4 · VECTOR 04 (PHYSIOLOGY, SCHEDULE & NUTRITION)
                  </span>
                  <h3 className="text-base font-black text-white mt-0.5">
                    Confirm Shift Schedule, Hydration, Nutrition Gates & Log Meals
                  </h3>
                </div>
                {startupStatus.step1Done && (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    ✓ STEP 1 CONFIRMED
                  </span>
                )}
              </div>

              {/* 1A. Work Shift vs Day Off Mode Selector */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Clock className="w-4 h-4 text-cyan-400" />
                    1A. Today&apos;s Operational Mode
                  </span>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded border ${
                      isShiftDay
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    }`}
                  >
                    {isShiftDay ? '🌙 WORK SHIFT DAY (01:00–12:30)' : '☀️ RECOVERY DAY OFF'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'auto' as const, label: 'Auto Calendar' },
                    { id: 'work-day' as const, label: '🌙 Work Shift Day' },
                    { id: 'day-off' as const, label: '☀️ Recovery Day Off' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setWorkDayOverride(mode.id)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        state.workDayOverride === mode.id
                          ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-black'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 1B. Wake-Up Hydration & Energy Baseline */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-cyan-300 uppercase flex items-center gap-1.5">
                      <Droplets className="w-4 h-4 text-cyan-400" />
                      1B. Hydration Intake (Target: 2.5L)
                    </span>
                    <span className="text-sm font-black text-white">
                      {(state.waterGlasses * 0.25).toFixed(2)}L ({state.waterGlasses}/10)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => logWater(-1)}
                      className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
                    >
                      -250ml
                    </button>
                    <button
                      type="button"
                      onClick={() => logWater(1)}
                      className="flex-1 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 font-black text-xs cursor-pointer"
                    >
                      +1 Glass (+250ml)
                    </button>
                    <button
                      type="button"
                      onClick={() => logWater(2)}
                      className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-black text-xs cursor-pointer"
                    >
                      +500ml
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-300 uppercase flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-amber-400" />
                      1C. Starting Energy Level
                    </span>
                    <span className="text-sm font-black text-amber-300">{energy} / 10</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={energy}
                    onChange={(e) => setEnergy(parseInt(e.target.value, 10))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>1 (Fatigued)</span>
                    <span>5 (Balanced)</span>
                    <span>10 (Peak Focus)</span>
                  </div>
                </div>
              </div>

              {/* 1D. Daily Nutrition & Theory Study Block Gate Adherence (M1, M2, M3 + V02 Study/Mock Gate) */}
              {(() => {
                const todayKey = getTodayDateKey();
                const studyGateDone = Boolean(state.dailyShiftVectors?.[todayKey]?.v2_study_mock);
                const sealedCount = [
                  state.dietGates.m1,
                  state.dietGates.m2,
                  state.dietGates.m3,
                  studyGateDone,
                ].filter(Boolean).length;

                return (
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-300 uppercase flex items-center gap-1.5">
                        <Utensils className="w-4 h-4 text-emerald-400" />
                        1D. Daily Gate Adherence: Nutrition (M1-M3) & Theory Study / Mock Gate (Tap to Seal)
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {sealedCount}/4 Gates Sealed
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                      {[
                        {
                          key: 'm1' as const,
                          title: isShiftDay
                            ? 'Gate 1: Pre-Shift Protein (21:00/00:15)'
                            : 'Gate 1: High-Protein Breakfast',
                          done: state.dietGates.m1,
                        },
                        {
                          key: 'm2' as const,
                          title: isShiftDay
                            ? 'Gate 2: Clean Shift Fuel & 2.5L Water'
                            : 'Gate 2: Clean Whole-Food Lunch',
                          done: state.dietGates.m2,
                        },
                        {
                          key: 'm3' as const,
                          title: isShiftDay
                            ? 'Gate 3: Post-Shift Recovery (Zero Takeaway)'
                            : 'Gate 3: Balanced Evening Meal',
                          done: state.dietGates.m3,
                        },
                      ].map((g) => (
                        <button
                          key={g.key}
                          type="button"
                          onClick={(e) => toggleDietGate(g.key, e)}
                          className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                            g.done
                              ? 'bg-emerald-950/35 border-emerald-500/50 text-emerald-200'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span className="text-[11px] font-bold">{g.title}</span>
                          {g.done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-600 shrink-0" />
                          )}
                        </button>
                      ))}

                      {/* Gate 4: Theory Study Block & Mock Test Gate Adherence */}
                      <button
                        type="button"
                        onClick={(e) => toggleDailyShiftVector(todayKey, 'v2_study_mock', e)}
                        className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                          studyGateDone
                            ? 'bg-cyan-950/40 border-cyan-500/50 text-cyan-200'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span className="text-[11px] font-bold">
                          Gate 4 (V02): Theory Study Block & Mock Result Logged
                        </span>
                        {studyGateDone ? (
                          <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-600 shrink-0" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* 1E. Direct Meal / Snack Logger */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
                <label className="text-xs font-bold text-white uppercase block">
                  1E. Log Today&apos;s Meal or Snack (Optional Quick Input)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={quickMealCategory}
                    onChange={(e) => setQuickMealCategory(e.target.value as MealCategory)}
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-bold focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="pre-shift">Pre-Shift / Breakfast</option>
                    <option value="on-shift-snack">On-Shift / Midday Fuel</option>
                    <option value="recovery">Post-Shift / Recovery Meal</option>
                    <option value="general">General Clean Meal</option>
                  </select>
                  <input
                    type="text"
                    value={quickMealText}
                    onChange={(e) => setQuickMealText(e.target.value)}
                    placeholder="e.g., High-protein oats & whey isolate, or chicken & rice..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!quickMealText.trim()) return;
                      logMealEntry(
                        quickMealText.trim(),
                        quickMealCategory,
                        isShiftDay ? 'shift-day' : 'day-off',
                        ['High Protein']
                      );
                      setQuickMealText('');
                      toast.success('Meal Logged', 'Added directly to your Nutrition History.');
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-black text-xs uppercase cursor-pointer shrink-0"
                  >
                    + Log Meal
                  </button>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleCompleteStep1}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all cursor-pointer"
                >
                  <span>Confirm Step 1 & Continue to Financials</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ===================================================================
              STEP 2: 3-POT HOUSE DEPOSIT ISA BREAKDOWN, SHIELD, VAULT, DEBTS & PENSION
             =================================================================== */}
          {wizardStep === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-purple-400 block">
                    STEP 2 OF 4 · VECTORS 01, 03 & 06 (ISA BREAKDOWN, POTS, DEBTS & PENSION)
                  </span>
                  <h3 className="text-base font-black text-white mt-0.5">
                    Update House Deposit ISAs (My LISA, Husband&apos;s LISA, Cash ISA) & Financial Pots
                  </h3>
                </div>
                {startupStatus.step2Done && (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    ✓ STEP 2 VERIFIED
                  </span>
                )}
              </div>

              {/* 2A. 3-Account House Deposit ISA Breakdown */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-950/30 via-slate-950 to-slate-950 border border-purple-500/40 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black text-purple-300 uppercase">
                        2A. House Deposit Saved Breakdown (3 ISA Accounts)
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        ✓ {((state.depositCapital / (state.depositTarget || 25000)) * 100).toFixed(0)}% — ON PLANNED TARGET
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Update any ISA pot below — automatically sums into your Total House Deposit (£{state.depositCapital.toLocaleString()} / £{(state.depositTarget || 25000).toLocaleString()}).
                    </p>
                  </div>
                  <span className="text-lg font-black text-white">
                    £{state.depositCapital.toLocaleString()}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-slate-900 border border-purple-500/40 space-y-1.5">
                    <label className="text-[10px] font-black text-purple-300 uppercase block">
                      1. My Lifetime ISA (£)
                    </label>
                    <input
                      type="number"
                      step="50"
                      min="0"
                      value={depositBreakdown.myLifetimeIsa}
                      onChange={(e) =>
                        updateHouseDepositBreakdown(
                          Math.max(0, parseFloat(e.target.value) || 0),
                          depositBreakdown.husbandLifetimeIsa,
                          depositBreakdown.myCashIsa
                        )
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-black text-sm focus:border-purple-400 focus:outline-none"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-cyan-500/40 space-y-1.5">
                    <label className="text-[10px] font-black text-cyan-300 uppercase block">
                      2. Husband&apos;s Lifetime ISA (£)
                    </label>
                    <input
                      type="number"
                      step="50"
                      min="0"
                      value={depositBreakdown.husbandLifetimeIsa}
                      onChange={(e) =>
                        updateHouseDepositBreakdown(
                          depositBreakdown.myLifetimeIsa,
                          Math.max(0, parseFloat(e.target.value) || 0),
                          depositBreakdown.myCashIsa
                        )
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-black text-sm focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-emerald-500/40 space-y-1.5">
                    <label className="text-[10px] font-black text-emerald-300 uppercase block">
                      3. My Cash ISA (£)
                    </label>
                    <input
                      type="number"
                      step="50"
                      min="0"
                      value={depositBreakdown.myCashIsa}
                      onChange={(e) =>
                        updateHouseDepositBreakdown(
                          depositBreakdown.myLifetimeIsa,
                          depositBreakdown.husbandLifetimeIsa,
                          Math.max(0, parseFloat(e.target.value) || 0)
                        )
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-black text-sm focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* 2B. Emergency Fund (£3k), Furniture Stash (£3k) & 1p/4p Car Vault */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-emerald-400 font-bold uppercase">
                      £3k Emergency Shield (£)
                    </span>
                    <button
                      type="button"
                      onClick={() => hook.toggleJointEmergencyFund()}
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border transition-all cursor-pointer ${
                        finances.emergencyFundExcluded
                          ? 'bg-slate-900 text-slate-400 border-slate-700'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      }`}
                    >
                      {finances.emergencyFundExcluded ? 'Paused (House #1)' : `Joint: £${finances.emergencyFundJointWeekly}/wk`}
                    </button>
                  </div>
                  <input
                    type="number"
                    step="25"
                    value={state.emergencyFund || 0}
                    onChange={(e) => updateEmergencyFund(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-black text-sm focus:border-emerald-400 focus:outline-none"
                  />
                  <div className="flex justify-between text-[9px] text-slate-500">
                    <span>Target: £{(state.emergencyFundTarget || 3000).toLocaleString()}</span>
                    <span>{finances.emergencyFundExcluded ? '100% to House Sprint' : `You: £${finances.emergencyFundUserWeekly.toFixed(0)} · H: £${finances.emergencyFundHusbandWeekly.toFixed(0)}`}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-amber-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-amber-400 font-bold uppercase">
                      £3k Furniture Vault (£)
                    </span>
                    <button
                      type="button"
                      onClick={() => hook.togglePersonalFurnitureVault()}
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border transition-all cursor-pointer ${
                        finances.furnitureVaultExcluded
                          ? 'bg-slate-900 text-slate-400 border-slate-700'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      {finances.furnitureVaultExcluded ? 'Paused (Personal)' : `Personal: £${finances.furnitureVaultPersonalWeekly}/wk`}
                    </button>
                  </div>
                  <input
                    type="number"
                    step="25"
                    value={state.furnitureStash || 0}
                    onChange={(e) =>
                      hook.updateFurnitureStash
                        ? hook.updateFurnitureStash(Math.max(0, parseFloat(e.target.value) || 0))
                        : setState((prev) => ({
                            ...prev,
                            furnitureStash: Math.max(0, parseFloat(e.target.value) || 0),
                          }))
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-black text-sm focus:border-amber-400 focus:outline-none"
                  />
                  <div className="flex justify-between text-[9px] text-slate-500">
                    <span>Target: £{(state.furnitureTarget || 3000).toLocaleString()}</span>
                    <span>{finances.furnitureVaultExcluded ? 'Paused from Outgoings' : 'Personal Account Pot'}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-cyan-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-cyan-400 font-bold uppercase">
                      £3k Car Vault (£)
                    </span>
                    <button
                      type="button"
                      onClick={() => hook.togglePersonalCarVault()}
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border transition-all cursor-pointer ${
                        finances.carVaultExcluded
                          ? 'bg-slate-900 text-slate-400 border-slate-700'
                          : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      }`}
                    >
                      {finances.carVaultExcluded ? 'Paused (Personal)' : `Personal: £${finances.carVaultPersonalWeekly}/wk`}
                    </button>
                  </div>
                  <input
                    type="number"
                    step="25"
                    value={finances.carVaultBalance || 0}
                    onChange={(e) =>
                      hook.updateCarVaultBalance(Math.max(0, parseFloat(e.target.value) || 0))
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-black text-sm focus:border-cyan-400 focus:outline-none"
                  />
                  <div className="flex justify-between text-[9px] text-slate-500">
                    <span>Target: £{(finances.carVaultTarget || 3000).toLocaleString()}</span>
                    <span>{finances.carVaultExcluded ? 'Paused from Outgoings' : 'Personal Account Pot'}</span>
                  </div>
                </div>
              </div>

              {/* 2C. Debt Burndown (Monzo Flex & 0% Credit Card) + Pension / S&S ISA */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-rose-300 font-bold uppercase">
                      Monzo Flex Monthly Status
                    </span>
                    <span className="text-[10px] text-slate-400">
                      £{state.personalBills['Monzo Flex'] ?? 0}/mo (£138.47/wk)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => markMonzoFlexCleared(!state.monzoFlexClearedThisMonth)}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                      state.monzoFlexClearedThisMonth
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    }`}
                  >
                    {state.monzoFlexClearedThisMonth
                      ? '✓ Cleared This Month (-£138.47/wk off Bills Pot)'
                      : 'Mark Monthly Payment Cleared'}
                  </button>
                  <span className="text-[9px] text-slate-500 block leading-tight">
                    {state.monzoFlexClearedThisMonth
                      ? `Paid off. Worked out as £138.47/wk taken from Personal Bills Pot (reduced to £${state.pots['Personal Bills Pot']}/wk), boosting Joint Surplus.`
                      : `When cleared, £138.47/wk (£600/mo) is taken off Personal Bills Pot to fuel House Deposit.`}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-blue-300 font-bold uppercase">
                      Stocks & Shares ISA (£)
                    </span>
                    <span className="text-[10px] text-slate-400">
                      £{state.pension?.stocksIsaWeekly ?? 25}/wk
                    </span>
                  </div>
                  <input
                    type="number"
                    step="25"
                    value={state.pension?.stocksIsaBalance ?? 908}
                    onChange={(e) => {
                      const val = Math.max(0, parseFloat(e.target.value) || 0);
                      setState((prev) => ({
                        ...prev,
                        pension: { ...prev.pension, stocksIsaBalance: val },
                      }));
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-black text-sm focus:border-blue-400 focus:outline-none"
                  />
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-indigo-300 font-bold uppercase">
                      Workplace Pension (£)
                    </span>
                    <span className="text-[10px] text-slate-400">
                      £{state.pension?.workplacePensionWeekly ?? 82}/wk
                    </span>
                  </div>
                  <input
                    type="number"
                    step="50"
                    value={state.pension?.workplacePensionBalance ?? 8642}
                    onChange={(e) => {
                      const val = Math.max(0, parseFloat(e.target.value) || 0);
                      setState((prev) => ({
                        ...prev,
                        pension: { ...prev.pension, workplacePensionBalance: val },
                      }));
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-black text-sm focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(1)}
                  className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleCompleteStep2}
                  className="flex-1 sm:flex-initial px-6 py-3 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(168,85,247,0.3)] transition-all cursor-pointer"
                >
                  <span>Confirm Step 2 & Continue to Driving / Mocks / Steps</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ===================================================================
              STEP 3: MOBILITY, THEORY TEST, MOCK THEORY TEST LOGGER, STEPS & WIN
             =================================================================== */}
          {wizardStep === 3 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 block">
                    STEP 3 OF 4 · VECTORS 01, 02 & 05 (THEORY, MOCK TESTS, STEPS & DAILY WIN)
                  </span>
                  <h3 className="text-base font-black text-white mt-0.5">
                    Update Theory Test, Log Mock Theory Results, Steps, VILPA & Daily Win
                  </h3>
                </div>
                {startupStatus.step3Done && (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    ✓ STEP 3 LOGGED
                  </span>
                )}
              </div>

              {/* 3A. Official DVSA Theory Test Status, Date & Practical Hours */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-cyan-500/40 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-cyan-300 uppercase flex items-center gap-1.5">
                    <Car className="w-4 h-4 text-cyan-400" />
                    3A. DVSA Theory Test Status & Practical Lesson Hours
                  </span>
                  <span className="text-[11px] font-bold text-emerald-300">
                    {state.driving.theoryPassed
                      ? `✓ Theory PASSED (${state.driving.theoryTestDate || 'Confirmed'})`
                      : state.driving.theoryBooked || state.driving.theoryTestDate
                      ? `📅 Theory Booked: ${state.driving.theoryTestDate || 'Confirmed'}`
                      : 'Theory Test In Prep'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                      Theory Test Status
                    </label>
                    <select
                      value={startupTheoryStatus}
                      onChange={(e) => {
                        const val = e.target.value as 'not_booked' | 'booked' | 'passed';
                        setStartupTheoryStatus(val);
                        updateTheoryTest({
                          booked: val === 'booked' || val === 'passed',
                          passed: val === 'passed',
                          testDate: val === 'not_booked' ? undefined : startupTheoryDate,
                          testCentre: state.driving.theoryTestCentre || 'Bedford DVSA Centre',
                          result: val === 'passed' ? 'pass' : null,
                          reflection: state.driving.theoryTestReflection,
                        });
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold focus:border-cyan-400 focus:outline-none"
                    >
                      <option value="not_booked">Not Booked Yet</option>
                      <option value="booked">📅 Booked (Date Set)</option>
                      <option value="passed">✓ PASSED (95%+)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                      Theory Test Date
                    </label>
                    <input
                      type="date"
                      value={startupTheoryDate}
                      onChange={(e) => {
                        const d = e.target.value;
                        setStartupTheoryDate(d);
                        if (d) {
                          setStartupTheoryStatus((prev) => (prev === 'passed' ? 'passed' : 'booked'));
                          updateTheoryTest({
                            booked: true,
                            passed: state.driving.theoryPassed,
                            testDate: d,
                            testCentre: state.driving.theoryTestCentre || 'Bedford DVSA Centre',
                            result: state.driving.theoryPassed ? 'pass' : null,
                            reflection: state.driving.theoryTestReflection,
                          });
                        }
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-bold focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                      Practical Hours Logged ({state.driving.hoursLogged}/30 hrs)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={state.driving.hoursLogged}
                        onChange={(e) =>
                          updateDrivingHours(Math.max(0, parseFloat(e.target.value) || 0))
                        }
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white font-black focus:border-cyan-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => updateDrivingHours(state.driving.hoursLogged + 2)}
                        className="px-2.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 font-black text-[11px] shrink-0 cursor-pointer"
                      >
                        +2h
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3B. Combined Theory Study Blocks & DVSA Mock Test Results Hub inside Startup */}
              {(() => {
                const studyBlocks = state.driving.theoryStudyBlocks || [];
                const todayKey = getTodayDateKey();
                const studyGateDone = Boolean(state.dailyShiftVectors?.[todayKey]?.v2_study_mock);

                return (
                  <div className="p-4 rounded-2xl bg-slate-950/80 border border-purple-500/40 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-black text-purple-300 uppercase block">
                          3B. Theory Study Blocks & DVSA Mock Theory Test Results (MC /50 + HP /75)
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Create a Study Block or update any Study Block with Mock Results · Study Blocks:{' '}
                          <strong className="text-white">{studyBlocks.length}</strong> · Mocks Logged:{' '}
                          <strong className="text-cyan-300">
                            {studyBlocks.filter((b) => b.mockCompleted).length}
                          </strong>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => toggleDailyShiftVector(todayKey, 'v2_study_mock', e)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border cursor-pointer ${
                          studyGateDone
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                            : 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                        }`}
                      >
                        {studyGateDone ? '✓ Today’s Study Gate Sealed' : 'Seal Today’s Study Gate'}
                      </button>
                    </div>

                    {/* Study Block Topic + Duration + Toggle for Mock Scores */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                          Study Block Topic / Title
                        </label>
                        <input
                          type="text"
                          value={studyBlockTitle}
                          onChange={(e) => setStudyBlockTitle(e.target.value)}
                          placeholder="e.g., Road Signs, Stopping Distances & Hazard Clip Practice"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                          Study Duration (Mins)
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={240}
                          step={5}
                          value={studyBlockDuration}
                          onChange={(e) =>
                            setStudyBlockDuration(
                              Math.max(10, Math.min(240, parseInt(e.target.value, 10) || 30))
                            )
                          }
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-cyan-300 font-black text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <label className="flex items-center gap-2 text-[11px] font-bold text-purple-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeMockOnStartupCreate}
                          onChange={(e) => setIncludeMockOnStartupCreate(e.target.checked)}
                          className="accent-purple-500 cursor-pointer"
                        />
                        <span>Include DVSA Mock Test Result with this Study Block</span>
                      </label>
                    </div>

                    {includeMockOnStartupCreate && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                        <div>
                          <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                            Date
                          </label>
                          <input
                            type="date"
                            value={mockDate}
                            onChange={(e) => setMockDate(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-bold text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                            Multiple Choice (/50)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={50}
                            value={mockMcScore}
                            onChange={(e) =>
                              setMockMcScore(
                                Math.max(0, Math.min(50, parseInt(e.target.value, 10) || 0))
                              )
                            }
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-black text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                            Hazard Perception (/75)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={75}
                            value={mockHpScore}
                            onChange={(e) =>
                              setMockHpScore(
                                Math.max(0, Math.min(75, parseInt(e.target.value, 10) || 0))
                              )
                            }
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-black text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                            Pass / Failed
                          </label>
                          <select
                            value={mockPassOverride}
                            onChange={(e) =>
                              setMockPassOverride(e.target.value as 'auto' | 'pass' | 'fail')
                            }
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-bold text-xs"
                          >
                            <option value="auto">
                              Auto ({mockMcScore >= 43 && mockHpScore >= 44 ? 'PASS ✓' : 'FAIL ✗'})
                            </option>
                            <option value="pass">PASSED ✓</option>
                            <option value="fail">FAILED ✗</option>
                          </select>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={mockNotes}
                        onChange={(e) => setMockNotes(e.target.value)}
                        placeholder="Optional study block or mock test notes..."
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const isPass =
                            mockPassOverride === 'auto'
                              ? mockMcScore >= 43 && mockHpScore >= 44
                              : mockPassOverride === 'pass';
                          addTheoryStudyBlock({
                            title: studyBlockTitle.trim() || 'DVSA Theory Study & Mock Block',
                            date: mockDate,
                            durationMins: studyBlockDuration,
                            studyCompleted: true,
                            includeMockNow: includeMockOnStartupCreate,
                            multipleChoiceScore: includeMockOnStartupCreate ? mockMcScore : undefined,
                            hazardPerceptionScore: includeMockOnStartupCreate
                              ? mockHpScore
                              : undefined,
                            passed: includeMockOnStartupCreate ? isPass : undefined,
                            notes: mockNotes,
                          });
                          setMockNotes('');
                        }}
                        className="px-4 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-white font-black text-xs uppercase cursor-pointer shrink-0"
                      >
                        {includeMockOnStartupCreate
                          ? '+ Log Study Block & Mock'
                          : '+ Create Study Block'}
                      </button>
                    </div>

                    {/* Existing Study Blocks & Inline Update with Mock Result */}
                    {studyBlocks.length > 0 && (
                      <div className="space-y-1.5 max-h-44 overflow-y-auto pt-2 border-t border-slate-800">
                        {studyBlocks.slice(0, 6).map((b) => {
                          const isUpdatingThis = startupEditingBlockId === b.id;
                          return (
                            <div
                              key={b.id}
                              className="p-2 rounded-lg bg-slate-900 border border-slate-800 space-y-2 text-[10px]"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span>
                                  <strong
                                    className={
                                      b.mockCompleted
                                        ? b.passed
                                          ? 'text-emerald-400'
                                          : 'text-rose-400'
                                        : 'text-amber-300'
                                    }
                                  >
                                    {b.mockCompleted
                                      ? b.passed
                                        ? '✓ MOCK PASS'
                                        : '✗ MOCK FAIL'
                                      : '📚 STUDY BLOCK'}
                                  </strong>{' '}
                                  · <strong className="text-white">{b.title}</strong> ({b.date} ·{' '}
                                  {b.durationMins}m)
                                  {b.mockCompleted && (
                                    <>
                                      {' '}
                                      · MC: <strong>{b.multipleChoiceScore}/50</strong> · HP:{' '}
                                      <strong>{b.hazardPerceptionScore}/75</strong>
                                    </>
                                  )}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isUpdatingThis) {
                                        setStartupEditingBlockId(null);
                                      } else {
                                        setStartupEditingBlockId(b.id);
                                        setMockMcScore(b.multipleChoiceScore ?? 45);
                                        setMockHpScore(b.hazardPerceptionScore ?? 52);
                                      }
                                    }}
                                    className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 font-bold cursor-pointer"
                                  >
                                    {isUpdatingThis
                                      ? 'Cancel'
                                      : b.mockCompleted
                                      ? 'Edit Mock'
                                      : '+ Update Mock Result'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteTheoryStudyBlock(b.id)}
                                    className="text-slate-500 hover:text-rose-400 cursor-pointer"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>

                              {isUpdatingThis && (
                                <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-800">
                                  <label className="flex items-center gap-1 text-slate-300">
                                    <span>MC (/50):</span>
                                    <input
                                      type="number"
                                      min={0}
                                      max={50}
                                      value={mockMcScore}
                                      onChange={(e) =>
                                        setMockMcScore(
                                          Math.max(0, Math.min(50, parseInt(e.target.value, 10) || 0))
                                        )
                                      }
                                      className="w-14 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-white font-bold"
                                    />
                                  </label>
                                  <label className="flex items-center gap-1 text-slate-300">
                                    <span>HP (/75):</span>
                                    <input
                                      type="number"
                                      min={0}
                                      max={75}
                                      value={mockHpScore}
                                      onChange={(e) =>
                                        setMockHpScore(
                                          Math.max(0, Math.min(75, parseInt(e.target.value, 10) || 0))
                                        )
                                      }
                                      className="w-14 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-white font-bold"
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const passed = mockMcScore >= 43 && mockHpScore >= 44;
                                      updateTheoryStudyBlockMockResult(b.id, {
                                        multipleChoiceScore: mockMcScore,
                                        hazardPerceptionScore: mockHpScore,
                                        passed,
                                        notes: b.notes,
                                      });
                                      setStartupEditingBlockId(null);
                                    }}
                                    className="px-2.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-black uppercase cursor-pointer"
                                  >
                                    Save Mock Result
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 3C. Daily Steps, VILPA Stair Flights, Workouts & Property Milestones */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-300 uppercase flex items-center gap-1.5">
                      <Footprints className="w-4 h-4 text-emerald-400" />
                      3C. Daily Steps & Google Fit Sync
                    </span>
                    <button
                      type="button"
                      onClick={() => syncGoogleFitSteps()}
                      className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold cursor-pointer"
                    >
                      Sync Fit Now
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={manualStepsInput}
                      onChange={(e) => setManualStepsInput(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-white font-black text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        syncStepData(
                          manualStepsInput,
                          Math.round(manualStepsInput * 0.7),
                          Math.round(manualStepsInput * 0.25),
                          Math.round(manualStepsInput * 0.05)
                        );
                        toast.success('Steps Updated', `Logged ${manualStepsInput.toLocaleString()} steps.`);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer"
                    >
                      Save Steps
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-300 uppercase flex items-center gap-1.5">
                      <Dumbbell className="w-4 h-4 text-rose-400" />
                      3D. VILPA Flights & Decompression
                    </span>
                    <span className="text-xs font-black text-white">{state.vilpaCount}/12 Flights</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => incrementVilpa(e)}
                      className="flex-1 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-black text-xs cursor-pointer"
                    >
                      +1 VILPA Flight
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        logWorkout(true, false);
                        toast.success('Decompression Logged', '5-Min Spinal Decompression recorded.');
                      }}
                      className="flex-1 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-200 font-black text-xs cursor-pointer"
                    >
                      +5m Decomp Stretch
                    </button>
                  </div>
                </div>
              </div>

              {/* 3E. Today's Primary Daily Win & Focus Statement */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <label className="text-xs font-bold text-white uppercase tracking-wider block">
                  3E. Today&apos;s Primary Daily Win / Focus Target
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {pillarOptions.map((p) => {
                    const active = selectedPillars.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => togglePillar(p)}
                        className={`p-2 rounded-xl border text-left text-[11px] font-bold flex items-center gap-2 transition-all cursor-pointer ${
                          active
                            ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        {active ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                        )}
                        <span className="truncate">{p}</span>
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={winText}
                  onChange={(e) => setWinText(e.target.value)}
                  placeholder="e.g., Updated LISA/Cash ISA breakdown, logged mock theory test & completed shift gates..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleCompleteStep3}
                  className="flex-1 sm:flex-initial px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all cursor-pointer"
                >
                  <span>Save Step 3 & Continue to Full Audit & Weekly Report</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ===================================================================
              STEP 4: END-OF-WEEK FULL 6-VECTOR AUDIT & 5-PILLAR WEEKLY REPORT
             =================================================================== */}
          {wizardStep === 4 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 block">
                    STEP 4 OF 4 · FULL 6-VECTOR MASTER AUDIT & 5-PILLAR WEEKLY REPORT (STRICT 1X/WEEK LOCK)
                  </span>
                  <h3 className="text-base font-black text-white mt-0.5">
                    {startupStatus.hasAuditLockedThisWeek && startupStatus.hasReflectionReportThisWeek
                      ? `Weekly Governance Sealed & Locked for Week Starting ${startupStatus.currentWeekKey}`
                      : 'Complete & Seal Full Weekly Audit and 5-Pillar Reflection Report'}
                  </h3>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[10px] font-black border ${
                    startupStatus.hasAuditLockedThisWeek && startupStatus.hasReflectionReportThisWeek
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {startupStatus.hasAuditLockedThisWeek && startupStatus.hasReflectionReportThisWeek
                    ? '🔒 LOCKED FOR THIS WEEK (1/1 SEALED — NEXT UNLOCK: MONDAY)'
                    : 'ACTION REQUIRED BY END OF WEEK — SEAL ONCE BELOW'}
                </span>
              </div>

              {/* Weekly Lock Governance Explanation Banner */}
              {startupStatus.hasAuditLockedThisWeek && startupStatus.hasReflectionReportThisWeek ? (
                <div className="p-3.5 rounded-2xl bg-emerald-950/35 border border-emerald-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-black text-emerald-300 uppercase flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>
                        🔒 Weekly Audit & 5-Pillar Reflection Report Locked for Week {startupStatus.currentWeekKey}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Weekly governance can only be sealed <strong>once per week</strong> from the Startup screen. Both your Master Audit (
                      <span className="text-emerald-300 font-bold">
                        {startupStatus.thisWeekAuditEntry?.date || 'Sealed This Week'}
                      </span>
                      ) and 5-Pillar Report (
                      <span className="text-cyan-300 font-bold">
                        {startupStatus.thisWeekReflectionEntry?.date || 'Sealed This Week'}
                      </span>
                      ) are locked in read-only mode until Monday of next week.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold shrink-0">
                    READ-ONLY · 1X/WK LIMIT
                  </span>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
                  <strong>Once-Per-Week Sealing Rule:</strong> Once you seal the Weekly Master Audit and 5-Pillar Reflection Report below, they are <strong>permanently locked for the current week ({startupStatus.currentWeekKey})</strong> and cannot be logged again from the Startup screen until next Monday.
                </div>
              )}

              {/* 4A. Step-by-Step 6-Vector Master Audit Verification Checklist */}
              <div
                className={`p-4 rounded-2xl border space-y-3 ${
                  startupStatus.hasAuditLockedThisWeek
                    ? 'bg-slate-950/75 border-emerald-500/40'
                    : 'bg-slate-950/90 border-purple-500/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <div>
                    <span className="text-xs font-black text-purple-300 uppercase flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-purple-400" />
                      4A. Full 6-Vector Weekly Master Audit Verification
                    </span>
                    <p className="text-[11px] text-slate-400">
                      {startupStatus.hasAuditLockedThisWeek
                        ? `Sealed on ${startupStatus.thisWeekAuditEntry?.date || 'this week'} — Locked until next Monday.`
                        : 'Verify that every vector has accurate inputs for this week before locking the Master Audit (1x per week).'}
                    </p>
                  </div>
                  {startupStatus.hasAuditLockedThisWeek ? (
                    <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-black">
                      🔒 MASTER AUDIT LOCKED FOR THIS WEEK
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const verifiedCount = Object.values(auditChecks).filter(Boolean).length * 4;
                        lockAudit(auditSummaryNote, verifiedCount, true);
                        toast.success(
                          'Master Audit Sealed & Locked for This Week!',
                          'Weekly 6-Vector Master Audit verified, archived, and locked for the rest of the week.'
                        );
                      }}
                      className="px-3 py-1.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-black text-xs uppercase cursor-pointer"
                    >
                      🔒 Lock Master Audit Now (1x/Week)
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {[
                    {
                      key: 'v1',
                      label: `Vector 01 (Property): £${state.depositCapital.toLocaleString()} across My LISA (£${depositBreakdown.myLifetimeIsa.toLocaleString()}), Husband LISA (£${depositBreakdown.husbandLifetimeIsa.toLocaleString()}) & Cash ISA (£${depositBreakdown.myCashIsa.toLocaleString()})`,
                    },
                    {
                      key: 'v2',
                      label: `Vector 02 (Mobility): Theory ${state.driving.theoryPassed ? 'Passed' : state.driving.theoryTestDate || 'Prep'} · ${(state.driving.theoryStudyBlocks || []).length} Study Blocks · ${(state.driving.mockTheoryTests || []).length} Mocks · ${state.driving.hoursLogged} Practical Hrs`,
                    },
                    {
                      key: 'v3',
                      label: `Vector 03 (Finance): £${(state.emergencyFund || 0).toLocaleString()} Shield · £${(state.furnitureStash || 0).toLocaleString()} Furniture · £${finances.weeklyJointSurplus.toFixed(2)}/wk Surplus`,
                    },
                    {
                      key: 'v4',
                      label: `Vector 04 (Nutrition): ${(state.waterGlasses * 0.25).toFixed(2)}L Water · Gates M1/M2/M3 & Meals Verified`,
                    },
                    {
                      key: 'v5',
                      label: `Vector 05 (Conditioning): ${state.dailySteps.toLocaleString()} Steps · ${state.vilpaCount} VILPA Flights · Decompression`,
                    },
                    {
                      key: 'v6',
                      label: `Vector 06 (Debt & Pension): Monzo Flex ${state.monzoFlexClearedThisMonth ? 'Cleared' : 'Tracked'} · £${(state.pension?.workplacePensionBalance || 0).toLocaleString()} Pension`,
                    },
                  ].map((item) => {
                    const isChecked = startupStatus.hasAuditLockedThisWeek ? true : auditChecks[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        disabled={startupStatus.hasAuditLockedThisWeek}
                        onClick={() => {
                          if (startupStatus.hasAuditLockedThisWeek) return;
                          setAuditChecks((prev) => ({ ...prev, [item.key]: !prev[item.key] }));
                        }}
                        className={`p-2.5 rounded-xl border text-left flex items-start gap-2 transition-all ${
                          startupStatus.hasAuditLockedThisWeek
                            ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-100 cursor-not-allowed opacity-90'
                            : isChecked
                            ? 'bg-purple-950/30 border-purple-500/40 text-purple-100 cursor-pointer'
                            : 'bg-slate-900 border-slate-800 text-slate-400 cursor-pointer'
                        }`}
                      >
                        {isChecked ? (
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              startupStatus.hasAuditLockedThisWeek ? 'text-emerald-400' : 'text-purple-400'
                            }`}
                          />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                        )}
                        <span className="text-[11px] leading-snug">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {startupStatus.hasAuditLockedThisWeek && startupStatus.thisWeekAuditEntry?.reflection && (
                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-slate-300">
                    <span className="text-emerald-400 font-bold uppercase text-[10px] block mb-0.5">
                      Sealed Audit Summary ({startupStatus.thisWeekAuditEntry.date}):
                    </span>
                    {startupStatus.thisWeekAuditEntry.reflection}
                  </div>
                )}
              </div>

              {/* 4B. 5-Pillar Weekly Reflection Report Builder */}
              <div
                className={`p-4 rounded-2xl border space-y-3 ${
                  startupStatus.hasReflectionReportThisWeek
                    ? 'bg-slate-950/75 border-emerald-500/40'
                    : 'bg-slate-950/90 border-cyan-500/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <div>
                    <span className="text-xs font-black text-cyan-300 uppercase flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-cyan-400" />
                      4B. 5-Pillar Weekly Reflection Report (Strictly 1x Per Week)
                    </span>
                    <p className="text-[11px] text-slate-400">
                      {startupStatus.hasReflectionReportThisWeek
                        ? `Archived on ${startupStatus.thisWeekReflectionEntry?.date || 'this week'} — Locked in read-only mode for the rest of the week.`
                        : 'Review or customize your 5-pillar reflection notes for this week. Once saved, it is locked for the week.'}
                    </p>
                  </div>
                  {startupStatus.hasReflectionReportThisWeek ? (
                    <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-black">
                      🔒 WEEKLY REPORT LOCKED FOR THIS WEEK
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        saveReflectionReport(
                          `Weekly Report // ${new Date().toLocaleDateString('en-GB')}`,
                          refWealth,
                          refHealth,
                          refDriving,
                          refEmotions,
                          refUpkeep,
                          refStress,
                          energy,
                          true
                        );
                        toast.success(
                          'Weekly Reflection Sealed & Locked!',
                          '5-pillar weekly report archived and locked for the rest of this week.'
                        );
                      }}
                      className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase cursor-pointer"
                    >
                      🔒 Save & Lock Weekly Report (1x/Week)
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="text-[10px] text-purple-300 font-bold uppercase block mb-1">
                      1. Wealth, Deposit ISAs & Surplus
                    </label>
                    <input
                      type="text"
                      disabled={startupStatus.hasReflectionReportThisWeek}
                      value={
                        startupStatus.hasReflectionReportThisWeek && startupStatus.thisWeekReflectionEntry
                          ? startupStatus.thisWeekReflectionEntry.wealth
                          : refWealth
                      }
                      onChange={(e) => setRefWealth(e.target.value)}
                      className={`w-full bg-slate-900 border rounded-lg px-2.5 py-1.5 text-xs ${
                        startupStatus.hasReflectionReportThisWeek
                          ? 'border-emerald-500/30 text-slate-300 cursor-not-allowed opacity-85'
                          : 'border-slate-700 text-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-emerald-300 font-bold uppercase block mb-1">
                      2. Health, Steps, VILPA & Shift Nutrition
                    </label>
                    <input
                      type="text"
                      disabled={startupStatus.hasReflectionReportThisWeek}
                      value={
                        startupStatus.hasReflectionReportThisWeek && startupStatus.thisWeekReflectionEntry
                          ? startupStatus.thisWeekReflectionEntry.health
                          : refHealth
                      }
                      onChange={(e) => setRefHealth(e.target.value)}
                      className={`w-full bg-slate-900 border rounded-lg px-2.5 py-1.5 text-xs ${
                        startupStatus.hasReflectionReportThisWeek
                          ? 'border-emerald-500/30 text-slate-300 cursor-not-allowed opacity-85'
                          : 'border-slate-700 text-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-cyan-300 font-bold uppercase block mb-1">
                      3. Driving, Theory Study Blocks & Mock Test Progress
                    </label>
                    <input
                      type="text"
                      disabled={startupStatus.hasReflectionReportThisWeek}
                      value={
                        startupStatus.hasReflectionReportThisWeek && startupStatus.thisWeekReflectionEntry
                          ? startupStatus.thisWeekReflectionEntry.driving
                          : refDriving
                      }
                      onChange={(e) => setRefDriving(e.target.value)}
                      className={`w-full bg-slate-900 border rounded-lg px-2.5 py-1.5 text-xs ${
                        startupStatus.hasReflectionReportThisWeek
                          ? 'border-emerald-500/30 text-slate-300 cursor-not-allowed opacity-85'
                          : 'border-slate-700 text-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-amber-300 font-bold uppercase block mb-1">
                      4. Mindset, Sleep & Emotional Battery
                    </label>
                    <input
                      type="text"
                      disabled={startupStatus.hasReflectionReportThisWeek}
                      value={
                        startupStatus.hasReflectionReportThisWeek && startupStatus.thisWeekReflectionEntry
                          ? startupStatus.thisWeekReflectionEntry.emotions
                          : refEmotions
                      }
                      onChange={(e) => setRefEmotions(e.target.value)}
                      className={`w-full bg-slate-900 border rounded-lg px-2.5 py-1.5 text-xs ${
                        startupStatus.hasReflectionReportThisWeek
                          ? 'border-emerald-500/30 text-slate-300 cursor-not-allowed opacity-85'
                          : 'border-slate-700 text-white'
                      }`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[10px] text-slate-300 font-bold uppercase block mb-1">
                      5. Household Upkeep, Bills & System Governance
                    </label>
                    <input
                      type="text"
                      disabled={startupStatus.hasReflectionReportThisWeek}
                      value={
                        startupStatus.hasReflectionReportThisWeek && startupStatus.thisWeekReflectionEntry
                          ? startupStatus.thisWeekReflectionEntry.upkeep
                          : refUpkeep
                      }
                      onChange={(e) => setRefUpkeep(e.target.value)}
                      className={`w-full bg-slate-900 border rounded-lg px-2.5 py-1.5 text-xs ${
                        startupStatus.hasReflectionReportThisWeek
                          ? 'border-emerald-500/30 text-slate-300 cursor-not-allowed opacity-85'
                          : 'border-slate-700 text-white'
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(3)}
                  className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleCompleteStep4AndSeal}
                  className="flex-1 sm:flex-initial px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(16,185,129,0.4)] transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {startupStatus.hasAuditLockedThisWeek && startupStatus.hasReflectionReportThisWeek
                      ? '🔒 Weekly Audit & Report Locked for This Week — Enter Command System'
                      : 'Seal Audit, Weekly Report (1x/Week Lock) & Enter Command System'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
