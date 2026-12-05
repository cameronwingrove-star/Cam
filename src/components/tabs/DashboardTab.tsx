import React, { useState } from 'react';
import {
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  Car,
  Heart,
  Dumbbell,
  CreditCard,
  Sparkles,
  Bell,
  CheckCircle2,
  Zap,
  Clock,
  Layers,
  Calendar,
  Lock,
  Unlock,
  LayoutGrid,
  Home,
  RotateCcw,
  AlarmClock,
  Apple,
  Plus,
  Award,
  Bot,
  X,
  Play,
  ChevronDown,
  ChevronUp,
  Droplets,
  PoundSterling,
} from 'lucide-react';
import {
  AppStateHook,
  getTodayDateKey,
  getShiftWeekDays,
} from '../../state/useAppState';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import { mobileNotifications } from '../../services/mobileNotifications';
import { useToast } from '../toast/ToastContext';
import { StageUpdateFinancialsHub } from '../dashboard/StageUpdateFinancialsHub';
import { DailyGoalProgressLogger } from '../dashboard/DailyGoalProgressLogger';
import { ScheduledTasksAndAlarmsHub } from '../dashboard/ScheduledTasksAndAlarmsHub';
import { DriftIndicatorWidget } from '../dashboard/DriftIndicatorWidget';
import { LifecycleStageId, TabId } from '../../types';
import { WORKOUT_PROTOCOLS, WorkoutProtocol } from '../../data/workoutProtocols';
import { WorkoutRunnerModal } from '../health/WorkoutRunnerModal';

interface StageDef {
  id: LifecycleStageId;
  stepNum: number;
  label: string;
  shortTitle: string;
  desc: string;
  unlockedFeatureTitle: string;
  unlockedFeatureDesc: string;
  unlockedFeatureTab: TabId;
  autoSyncSummary: string;
  completeButtonLabel: string;
}

const STAGE_DEFINITIONS: StageDef[] = [
  {
    id: 'stage1_pre_house_pre_car',
    stepNum: 1,
    label: 'Stage 1: Pre-House & Pre-Car',
    shortTitle: 'Stage 1 · Pre-House & Car',
    desc: 'Build £10k–£15k deposit baseline, pass Bedford theory & log 20–30 practical hrs, complete £3,000 Car Vault, clear £200 Monzo Flex.',
    unlockedFeatureTitle: 'Car Vault Simulator & DVSA Readiness System',
    unlockedFeatureDesc: 'Automated £3,000 cash vehicle accumulator & Monzo Flex burndown tracker.',
    unlockedFeatureTab: 'driving',
    autoSyncSummary: 'Completing Stage 1 auto-logs Theory & Practical Passed, 30 Driving Hrs, Car Vault 100% Cash Car Acquired, and evolves Travel Pot ➔ Car Running Costs.',
    completeButtonLabel: 'Complete Stage 1 (Car Sorted) → Unlock Stage 2',
  },
  {
    id: 'stage2_pre_house_with_car',
    stepNum: 2,
    label: 'Stage 2: Pre-House with Car Secured',
    shortTitle: 'Stage 2 · Car Secured',
    desc: 'Car secured: Travel Pot becomes Car Running Costs. Final deposit sprint to £25k + secure £3,000 Emergency Fund while looking for houses.',
    unlockedFeatureTitle: 'Car Running Costs Pot, £3k Emergency Shield & AIP Stress-Tester',
    unlockedFeatureDesc: 'Travel Pot auto-converts to Car Running Costs + £3,000 Pre-Move Emergency Fund tracker & Mortgage AIP readiness.',
    unlockedFeatureTab: 'property',
    autoSyncSummary: 'Auto-completes Mobility (V02) & Car Vault (V03), converts Travel Pot ➔ Car Running Costs, and builds £25k Deposit + £3k Emergency Fund.',
    completeButtonLabel: 'Complete Stage 2 (House & £3k EF Secured) → Unlock Stage 3',
  },
  {
    id: 'stage3_house_with_car',
    stepNum: 3,
    label: 'Stage 3: House & Car Secured',
    shortTitle: 'Stage 3 · House Secured',
    desc: '£25k deposit & £3k Emergency Fund secured! Rent becomes Mortgage, Entertainment expands, Holiday Fund & Date Nights unlock + Pension Supercharge (10%+5%) starts!',
    unlockedFeatureTitle: 'Holiday & Date Night Pots + Mortgage Mode + 10%+5% Pension Supercharge',
    unlockedFeatureDesc: 'Rent ➔ Mortgage, Entertainment expands (£85/wk), Holiday Fund (£60/wk) & Date Nights (£40/wk) unlock + instant Pension Supercharge.',
    unlockedFeatureTab: 'finance',
    autoSyncSummary: 'Auto-completes £25k Deposit & £3k Emergency Fund, converts Rent ➔ Mortgage, unlocks Holiday Fund & Date Nights, and activates Pension Supercharging.',
    completeButtonLabel: 'Complete Stage 3 (Move-In Done) → Unlock Stage 4',
  },
  {
    id: 'stage4_long_term_wealth',
    stepNum: 4,
    label: 'Stage 4: Long-Term Wealth & Lifestyle',
    shortTitle: 'Stage 4 · Wealth & Lifestyle',
    desc: 'Homeowner settled with £3k emergency fund & £3k furniture deployed. Full compound velocity (10%+5% pension + £100/wk ISA) + Holiday & Date Night funds active.',
    unlockedFeatureTitle: 'Age 63 FIRE, 25% Tax-Free Lump Sum & Expanded Lifestyle Engine',
    unlockedFeatureDesc: 'Full compound wealth engine with 25% tax-free lump sum calculator, Holiday Fund, Date Nights & Expanded Entertainment.',
    unlockedFeatureTab: 'finance',
    autoSyncSummary: 'All Property, £3k Emergency Fund, £3k Furniture, Mobility, and Lifestyle Pots marked 100% active across all tabs.',
    completeButtonLabel: 'Stage 4 Active (Maximum Wealth & Lifestyle Velocity)',
  },
];

const STAGE_ORDER: LifecycleStageId[] = [
  'stage1_pre_house_pre_car',
  'stage2_pre_house_with_car',
  'stage3_house_with_car',
  'stage4_long_term_wealth',
];

interface Props {
  hook: AppStateHook;
}

export const DashboardTab: React.FC<Props> = ({ hook }) => {
  const {
    state,
    setActiveTab,
    toggleGoalSubstep,
    setLifecycleStage,
    resetToSystemPhase,
    property,
    vault,
    sla,
    runNotificationEvaluation,
    incrementVilpa,
    logWater,
    updateHouseDepositBreakdown,
    updateDrivingHours,
    pensionCalculations,
  } = hook;
  const toast = useToast();

  const [selectedStageId, setSelectedStageId] = useState<LifecycleStageId>(
    state.currentLifecycleStage || 'stage1_pre_house_pre_car'
  );

  // Sync selectedStageId when global stage changes
  React.useEffect(() => {
    setSelectedStageId(state.currentLifecycleStage || 'stage1_pre_house_pre_car');
  }, [state.currentLifecycleStage]);

  const [onlyStageRelevant, setOnlyStageRelevant] = useState<boolean>(true);
  const [showStageUpdateHub, setShowStageUpdateHub] = useState<boolean>(false);
  const [showDailyLogger, setShowDailyLogger] = useState<boolean>(false);
  const [showTasksAndAlarms, setShowTasksAndAlarms] = useState<boolean>(false);
  const [showDailySync, setShowDailySync] = useState<boolean>(false);
  const [showLifecycleRoadmap, setShowLifecycleRoadmap] = useState<boolean>(false);
  const [activeWorkoutProtocol, setActiveWorkoutProtocol] = useState<WorkoutProtocol | null>(null);

  // Automatically expand relevant dashboard panels when a system tray notification deep-links here
  React.useEffect(() => {
    if (hook.focusedTarget?.tab === 'dashboard') {
      if (hook.focusedTarget.openDashboardPanel === 'tasks-alarms') {
        setShowTasksAndAlarms(true);
      } else if (hook.focusedTarget.openDashboardPanel === 'daily-logger') {
        setShowDailyLogger(true);
      } else if (hook.focusedTarget.openDashboardPanel === 'stage-hub') {
        setShowStageUpdateHub(true);
      }
    }
  }, [hook.focusedTarget]);

  const currentStageIndex = STAGE_ORDER.indexOf(state.currentLifecycleStage || 'stage1_pre_house_pre_car');
  const selectedStageDef =
    STAGE_DEFINITIONS.find((s) => s.id === selectedStageId) || STAGE_DEFINITIONS[0];

  const handleSubstepToggle = (
    goalKey: keyof typeof state.goalsChecklists,
    stepKey: string,
    label: string,
    e: React.MouseEvent
  ) => {
    const current = (state.goalsChecklists[goalKey] as Record<string, boolean>)[stepKey];
    toggleGoalSubstep(goalKey, stepKey, e);
    if (!current) {
      toast.success('Micro-Step Completed', `Recorded "${label}" into life System.`);
    } else {
      toast.info('Micro-Step Reverted', `Marked "${label}" as pending.`);
    }
  };

  const handlePromoteAndSyncStage = (targetStageId: LifecycleStageId) => {
    const targetDef = STAGE_DEFINITIONS.find((s) => s.id === targetStageId);
    setLifecycleStage(targetStageId, true);
    setSelectedStageId(targetStageId);
    toast.success(
      `System Phase Set: ${targetDef?.shortTitle || targetStageId}`,
      targetDef?.autoSyncSummary || 'All pillars, tabs, telemetry & pension synchronized to phase.'
    );
  };

  const handleFullResetToMainPhase = () => {
    resetToSystemPhase('stage1_pre_house_pre_car', true);
    setSelectedStageId('stage1_pre_house_pre_car');
    toast.info(
      'Reset to Main System Phase (Stage 1)',
      'All 6 pillars reset & unticked, every tab restored to Stage 1, and Telemetry & Pension reset to Phase 1 baseline (£25 ISA + £82 Workplace).'
    );
  };

  const handleEvaluateAlerts = () => {
    const result = runNotificationEvaluation((notif) => {
      if (notif.type === 'alert') {
        toast.alert(notif.title, notif.body);
      } else if (notif.type === 'warning') {
        toast.warning(notif.title, notif.body);
      } else {
        toast.info(notif.title, notif.body);
      }
    });

    if (result.triggeredAlerts.length > 0) {
      toast.alert(
        'Automated Triggers Evaluated',
        `Dispatched ${result.triggeredAlerts.length} push alert(s) for overdue milestones, meal reminders, or workouts.`
      );
    } else {
      toast.success('All Systems Optimal', 'No overdue goals or pending meal/workout audits right now.');
    }
  };

  // Micro-step progress helpers
  const todayKey = getTodayDateKey();
  const isWorkingToday = mobileNotifications.isTodayWorkDay(state);
  const allWeekDays = getShiftWeekDays(0, state.workDayOverride, state.dayOverrides);
  const shiftWeekDays = allWeekDays;
  const todayShiftCheck = state.dailyShiftVectors?.[todayKey] || {
    dateKey: todayKey,
    dayLabel: 'Today',
    isShiftDay: isWorkingToday,
    v4_m1: state.dietGates.m1,
    v4_m2: state.dietGates.m2,
    v4_m3: state.dietGates.m3,
    v5_decomp: false,
    v5_vilpa: false,
    v5_micro: false,
  };

  const countChecked = (obj: Record<string, boolean>) => Object.values(obj).filter(Boolean).length;
  const g1Completed = countChecked(state.goalsChecklists.g1);
  const g2Completed = countChecked(state.goalsChecklists.g2);
  const g3Completed = countChecked(state.goalsChecklists.g3);
  const g4Completed = [todayShiftCheck.v4_m1, todayShiftCheck.v4_m2, todayShiftCheck.v4_m3].filter(Boolean).length;
  const g5Completed = [todayShiftCheck.v5_decomp, todayShiftCheck.v5_vilpa, todayShiftCheck.v5_micro].filter(Boolean).length;
  const g6Completed = countChecked(state.goalsChecklists.g6);

  const handleQuickDeposit50 = () => {
    const bd = state.houseDepositBreakdown || {
      myLifetimeIsa: 0,
      husbandLifetimeIsa: 0,
      myCashIsa: state.depositCapital || 0,
    };
    updateHouseDepositBreakdown(
      bd.myLifetimeIsa || 0,
      bd.husbandLifetimeIsa || 0,
      (bd.myCashIsa || 0) + 50
    );
    toast.success('+£50 Deposit Logged', `House deposit updated to £${(state.depositCapital + 50).toLocaleString()}.`);
  };

  return (
    <div className="flex-1 space-y-5 pb-8 animate-fade-in">
      {/* 5-Second Quick-Log Bar */}
      <div className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            5-Second Quick-Log
          </span>
          <span className="text-[11px] text-slate-400 font-mono">
            £{state.depositCapital.toLocaleString()} · {state.driving.hoursLogged}h · {state.waterGlasses} water · {state.vilpaCount} VILPA
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <button
            type="button"
            onClick={handleQuickDeposit50}
            className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <PoundSterling className="w-3.5 h-3.5 shrink-0" />
            <span>+£50 Deposit</span>
          </button>

          <button
            type="button"
            onClick={() => {
              updateDrivingHours(1);
              toast.success('+1 Driving Hr', `Logged ${state.driving.hoursLogged + 1} / 30 hrs.`);
            }}
            className="px-3 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-300 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Car className="w-3.5 h-3.5 shrink-0" />
            <span>+1 Driving Hr</span>
          </button>

          <button
            type="button"
            onClick={() => {
              logWater(1);
              toast.info('+1 Water', `${((state.waterGlasses + 1) * 0.25).toFixed(2)}L logged today.`);
            }}
            className="px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Droplets className="w-3.5 h-3.5 shrink-0" />
            <span>+1 Water</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              incrementVilpa(e);
              toast.success('+1 VILPA', `${state.vilpaCount + 1} stair flights logged today.`);
            }}
            className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
            <span>+1 VILPA</span>
          </button>

          <button
            type="button"
            onClick={() => {
              mobileAudio.click();
              mobileHaptics.tap();
              setActiveTab('health');
            }}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Apple className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Log Meal →</span>
          </button>
        </div>
      </div>

      {/* ADDED: Neural Priority Hub */}
      <div className="p-4 bg-slate-900 border-2 border-amber-500/30 rounded-2xl space-y-3">
        <h3 className="font-bold text-amber-400 uppercase text-xs tracking-wider flex items-center gap-2">
           <Zap className="w-4 h-4" />
           Neural Priority (Proactive AI Tasks)
        </h3>
        {state.pinnedDashboardTasks && state.pinnedDashboardTasks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {state.pinnedDashboardTasks.map((task, idx) => (
               <div key={`${task.id}-${idx}`} className="flex flex-col gap-2 bg-slate-800 p-3 rounded-xl border border-slate-700 hover:border-amber-500/50 transition-all group">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col min-w-0">
                      <span className="text-[10px] font-black text-amber-500 uppercase tracking-tighter mb-0.5">{task.priority || 'HIGH'} PRIORITY</span>
                      <span className="text-xs text-white font-bold truncate pr-2">{task.title}</span>
                    </div>
                    <button 
                      onClick={() => {
                        hook.unpinTask(task.id);
                        toast.info('Neural Task Unpinned', 'Action removed from dashboard priority.');
                      }} 
                      className="text-slate-500 hover:text-rose-400 p-1 rounded-lg hover:bg-slate-700 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400 line-clamp-2 leading-tight mb-1">
                    {task.description}
                  </p>
                  <button 
                    onClick={() => {
                      hook.promoteNeuralTask(task);
                      toast.success('Action Scheduled', `"${task.title}" added to your active schedule.`);
                    }}
                    className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-black uppercase rounded-lg transition-all shadow-[0_0_10px_rgba(245,158,11,0.2)] hover:shadow-[0_0_15px_rgba(245,158,11,0.4)] flex items-center justify-center gap-1.5"
                  >
                    <Calendar className="w-3 h-3" />
                    Schedule Action
                  </button>
               </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 italic">No neural priorities for current shift.</p>
        )}
      </div>

      {/* Streamlined Top Command Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 sm:p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 font-mono">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight uppercase">
                Autonomous Execution System
              </h2>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-400 text-slate-950 border-2 border-emerald-300 text-[10px] font-black uppercase tracking-widest shadow-[0_0_18px_rgba(16,185,129,0.45)]">
                   MAIN STAGE 0{currentStageIndex + 1} OF 4: {STAGE_DEFINITIONS[currentStageIndex]?.label.toUpperCase()}
                </span>
                <span className="text-[11px] font-bold text-slate-300 bg-slate-800/70 px-2 py-1 rounded-lg border border-slate-700/60">
                  Deposit £{state.depositCapital.toLocaleString()}/£{(property.depositTarget / 1000).toFixed(0)}k
                </span>
              </div>
              <p className="text-[10px] text-emerald-300/90 mt-1 font-bold">
                {STAGE_DEFINITIONS[currentStageIndex]?.desc}
              </p>
            </div>
            
            {/* XP & NEURAL SYNC BARS */}
            <div className="mt-2 flex flex-col sm:flex-row sm:items-center gap-3 max-w-2xl">
              <div className="flex-1 flex items-center gap-2">
                <div className="px-2 py-0.5 rounded bg-amber-500 text-black font-black text-[9px] uppercase tracking-tighter shrink-0">
                  LVL {state.userLevel || 1}
                </div>
                <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-600 to-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.4)] transition-all duration-1000"
                    style={{ width: `${(state.userXP % 1000) / 10}%` }}
                  />
                </div>
                <span className="text-[9px] font-black text-amber-500/80 w-12 text-right">
                  {state.userXP % 1000}/1k XP
                </span>
              </div>

              <div className="flex-1 flex items-center gap-2 border-l border-slate-800 pl-3">
                 <div className="text-[9px] font-black text-emerald-500 uppercase tracking-tighter shrink-0">
                   NEURAL SYNC
                 </div>
                 <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.3)] transition-all duration-1000"
                    style={{ width: `${Math.min(100, (g4Completed + g5Completed + (state.waterGlasses >= 10 ? 1 : 0)) / 7 * 100)}%` }}
                  />
                </div>
                <span className="text-[9px] font-black text-emerald-500/80 w-8 text-right">
                  {Math.round((g4Completed + g5Completed + (state.waterGlasses >= 10 ? 1 : 0)) / 7 * 100)}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Streamlined Quick Action Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs w-full lg:w-auto">
          <button
            onClick={() => {
              mobileAudio.click();
              mobileHaptics.tap();
              setShowStageUpdateHub((prev) => !prev);
            }}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border transition-all ${
              showStageUpdateHub
                ? 'bg-emerald-500 text-black border-emerald-400'
                : 'bg-slate-950 text-emerald-300 border-emerald-500/40 hover:border-emerald-400'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Stage & Finance Hub</span>
          </button>

          <button
            onClick={() => {
              mobileAudio.click();
              mobileHaptics.tap();
              setShowDailyLogger((prev) => !prev);
            }}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border transition-all ${
              showDailyLogger
                ? 'bg-cyan-500 text-black border-cyan-400'
                : 'bg-slate-950 text-cyan-300 border-cyan-500/40 hover:border-cyan-400'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Daily Log</span>
          </button>

          <button
            onClick={(e) => {
              incrementVilpa(e);
              toast.success('Micro-Step: +1 VILPA Flight', 'Stair climb logged directly to conditioning.');
            }}
            className="px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-cyan-300 font-bold flex items-center gap-1 transition-all"
            title="Log +1 VILPA Warehouse Stair Flight"
          >
            <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
            <span>+1 VILPA ({state.vilpaCount})</span>
          </button>

          <button
            onClick={() => {
              logWater(1);
              toast.info('Micro-Step: +250ml Water', `Total hydration: ${(state.waterGlasses + 1) * 0.25}L.`);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-emerald-300 font-bold flex items-center gap-1 transition-all"
            title="Log +250ml Water"
          >
            <Heart className="w-3.5 h-3.5 text-emerald-400" />
            <span>{(state.waterGlasses * 0.25).toFixed(2)}L</span>
          </button>

          <button
            onClick={() => {
              mobileAudio.click();
              mobileHaptics.tap();
              setShowTasksAndAlarms((prev) => !prev);
            }}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border transition-all ${
              showTasksAndAlarms
                ? 'bg-rose-500 text-black border-rose-400'
                : 'bg-slate-950 text-rose-300 border-rose-500/40 hover:border-rose-400'
            }`}
          >
            <AlarmClock className="w-3.5 h-3.5" />
            <span>Tasks & Alarms</span>
          </button>

          <button
            onClick={handleFullResetToMainPhase}
            className="px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold flex items-center gap-1 transition-all"
            title="Reset to Main System Phase (Untick All Goals & Reset All Tabs/Telemetry/Pension to Stage 1)"
          >
            <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
            <span>Reset Phase 1</span>
          </button>

          <button
            onClick={handleEvaluateAlerts}
            className="px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold flex items-center gap-1 transition-all"
            title="Run Push Alerts Check"
          >
            <Bell className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="hidden sm:inline">Alerts</span>
          </button>
        </div>
      </div>

      {/* Proactive Drift Indicator */}
      <DriftIndicatorWidget appState={state} />

      {/* SLA Alert Banner if any task breached */}
      {(sla.isAipOverdue || sla.isMonzoOverdue) && (
        <div
          onClick={() =>
            toast.alert('Critical SLA Breach Warning', 'Review your Mortgage AIP and Monzo Flex payments.', {
              label: 'RESOLVE',
              onClick: () => setActiveTab('finance'),
            })
          }
          className="p-3.5 bg-rose-500/15 border border-rose-500/60 rounded-2xl flex items-start gap-3 overdue-pulse cursor-pointer hover:bg-rose-500/25 transition-colors"
        >
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs font-mono">
            <strong className="text-rose-400 uppercase font-bold block mb-0.5">
              CRITICAL OVERDUE GOAL ALERT
            </strong>
            <p className="text-slate-300">
              {sla.isAipOverdue && '• Mortgage AIP requires immediate broker review for May 2027 milestone. '}
              {sla.isMonzoOverdue && '• Monzo Flex £200 installment requires settlement before month end.'}
            </p>
          </div>
        </div>
      )}

      {/* Collapsible Daily System Synchronisation Hub (collapsed by default) */}
      <div
        id="dashboard-System-sync-hub"
        className="bg-slate-900/90 border border-emerald-500/35 rounded-2xl font-mono overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setShowDailySync((prev) => !prev)}
          className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-800/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-white uppercase tracking-tight">Daily System Sync</h3>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                  {Math.round(((g4Completed + g5Completed + (state.waterGlasses >= 10 ? 1 : 0)) / 7) * 100)}% synced
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {isWorkingToday ? 'Night Shift Cycle' : 'Day-Off Cycle'} · Nutrition, hydration & conditioning checks
              </p>
            </div>
          </div>
          {showDailySync ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {showDailySync && (
          <div className="px-4 pb-4 space-y-4 border-t border-slate-800 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                  isWorkingToday
                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}
              >
                {state.workDayOverride === 'day-off'
                  ? '☀️ Manual Override: Day Off'
                  : state.workDayOverride === 'work-day'
                  ? '🌙 Manual Override: Night Shift'
                  : isWorkingToday
                  ? '🌙 Auto: Night Shift Day'
                  : '☀️ Auto: Day Off'}
              </span>
              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[10px]">
                <button
                  type="button"
                  onClick={() => {
                    hook.setWorkDayOverride('work-day', todayKey);
                    toast.success('Today Set to Night Shift Cycle', `Updated ${todayKey} checks.`);
                  }}
                  className={`px-2 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    (state.dayOverrides?.[todayKey] || state.workDayOverride) === 'work-day'
                      ? 'bg-purple-500/25 text-purple-300 border border-purple-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Shift Day
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hook.setWorkDayOverride('day-off', todayKey);
                    toast.success('Today Set to Day-Off Cycle', `Updated ${todayKey} checks.`);
                  }}
                  className={`px-2 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    (state.dayOverrides?.[todayKey] || state.workDayOverride) === 'day-off'
                      ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Day Off
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hook.setWorkDayOverride('auto', todayKey);
                    toast.info('Today Set to Auto Calendar', 'Following automatic schedule.');
                  }}
                  className={`px-2 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    !state.dayOverrides?.[todayKey] && (!state.workDayOverride || state.workDayOverride === 'auto')
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Auto
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Nutrition Prompt */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase flex items-center gap-1.5">
                    <Apple className="w-3.5 h-3.5 shrink-0" />
                    Nutrition Capture
                  </span>
                  <span className="text-[9px] text-slate-500">{state.mealLogs?.filter(m => m.dateKey === todayKey).length} LOGS</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="What have you eaten?"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-white focus:border-emerald-400 focus:outline-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const val = (e.currentTarget as HTMLInputElement).value;
                        if (val.trim()) {
                          hook.logMealEntry(val, 'general', mobileNotifications.isTodayWorkDay(state) ? 'shift-day' : 'day-off');
                          (e.currentTarget as HTMLInputElement).value = '';
                          toast.success('Meal Logged', `Recorded "${val}" into daily telemetry.`);
                        }
                      }
                    }}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {state.mealLogs?.filter(m => m.dateKey === todayKey).slice(0, 2).map((m, i) => (
                    <span key={i} className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 truncate max-w-full">
                      {m.entry}
                    </span>
                  ))}
                </div>
              </div>

              {/* Physiology Prompt */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2.5">
                <span className="text-[10px] font-bold text-cyan-400 uppercase flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 shrink-0" />
                  Physiology Vectors
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => hook.logWater(1)}
                    className="p-2 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-lg text-left transition-all group cursor-pointer"
                  >
                    <span className="text-[9px] text-slate-400 uppercase block mb-0.5">Hydration</span>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{(state.waterGlasses * 0.25).toFixed(2)}L</span>
                      <Plus className="w-3 h-3 text-cyan-400" />
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => hook.incrementVilpa(e)}
                    className="p-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-lg text-left transition-all group cursor-pointer"
                  >
                    <span className="text-[9px] text-slate-400 uppercase block mb-0.5">Stair Flights</span>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{state.vilpaCount}</span>
                      <TrendingUp className="w-3 h-3 text-rose-400" />
                    </div>
                  </button>
                </div>
              </div>

              {/* Quick Check Hub */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2.5">
                <span className="text-[10px] font-bold text-purple-400 uppercase flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  Status Sync
                </span>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-slate-900 transition-colors">
                    <input
                      type="checkbox"
                      checked={g4Completed === 3}
                      onChange={() => setActiveTab('health')}
                      className="digital-check text-emerald-400 scale-90"
                    />
                    <span className="text-[10px] text-slate-300">V04: All Nutrition Gates</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-slate-900 transition-colors">
                    <input
                      type="checkbox"
                      checked={g5Completed === 3}
                      onChange={() => setActiveTab('health')}
                      className="digital-check text-rose-400 scale-90"
                    />
                    <span className="text-[10px] text-slate-300">V05: All Conditioning</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Stage Update & Financial Sync Hub */}
      {showStageUpdateHub && (
        <StageUpdateFinancialsHub hook={hook} onClose={() => setShowStageUpdateHub(false)} />
      )}

      {/* Collapsible Daily Goal Progress & Win Logger */}
      {showDailyLogger && (
        <div id="dashboard-daily-logger-hub">
          <DailyGoalProgressLogger hook={hook} />
        </div>
      )}

      {/* Collapsible Tasks & Alarms Accordion (collapsed by default) */}
      <div
        id="dashboard-tasks-alarms-hub"
        className="bg-slate-900/90 border border-slate-800 rounded-2xl font-mono overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setShowTasksAndAlarms((prev) => !prev)}
          className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-800/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400 shrink-0">
              <AlarmClock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white uppercase tracking-tight">Tasks & Alarms</h3>
              <p className="text-[11px] text-slate-400 truncate">
                {(state.scheduledTasks || []).filter((t) => !t.completed).length} pending scheduled tasks & alarms
              </p>
            </div>
          </div>
          {showTasksAndAlarms ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>
        {showTasksAndAlarms && (
          <div className="p-3 sm:p-4 border-t border-slate-800">
            <ScheduledTasksAndAlarmsHub
              hook={hook}
              onClose={() => setShowTasksAndAlarms(false)}
            />
          </div>
        )}
      </div>

      {/* System Clearance & Achievements Hub */}
      <div
        id="dashboard-achievements-hub"
        className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar no-scrollbar scroll-smooth font-mono"
      >
        <div className="flex-none w-64 p-3 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-col justify-between group hover:border-amber-500/30 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <Award className="w-4 h-4 text-amber-400" />
            <span className="text-[10px] font-black text-white uppercase tracking-widest">Active Rank</span>
          </div>
          <div className="text-xl font-black text-white group-hover:text-amber-300 transition-colors">LEVEL {state.userLevel || 1}</div>
          <span className="text-[9px] text-slate-500 uppercase mt-1">System Clearance Tier</span>
        </div>

        {/* Dynamic Achievement Pills */}
        {(state.achievements || []).length > 0 ? (
          state.achievements.map((ach) => {
             const labels: Record<string, { t: string; d: string; c: string }> = {
               'lvl-5': { t: 'System Elite', d: 'Tier 5 Clearance', c: 'border-purple-500/40 text-purple-400 bg-purple-500/10' },
               'hydro-master': { t: 'Hydro Sovereign', d: '10+ Daily Glasses', c: 'border-cyan-500/40 text-cyan-400 bg-cyan-500/10' },
               'vilpa-ace': { t: 'Altitude Ace', d: '12+ Daily Flights', c: 'border-rose-500/40 text-rose-400 bg-rose-500/10' },
               'capital-shield': { t: 'Deposit Guard', d: '£15k+ Secured', c: 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10' }
             };
             const l = labels[ach] || { t: ach, d: 'Protocol Unlocked', c: 'border-slate-800 text-slate-400 bg-slate-900/40' };
             return (
               <div key={ach} className={`flex-none w-52 p-3 border rounded-2xl flex flex-col justify-between transition-all hover:scale-105 ${l.c}`}>
                 <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black uppercase tracking-tighter">{l.t}</span>
                    <Sparkles className="w-3 h-3 opacity-50" />
                 </div>
                 <div className="text-xs font-bold truncate mt-1">{l.d}</div>
                 <span className="text-[8px] opacity-60 uppercase mt-2 font-black tracking-widest">VERIFIED</span>
               </div>
             );
          })
        ) : (
          <div className="flex-none w-64 p-3 bg-slate-950/40 border border-dashed border-slate-800 rounded-2xl flex items-center justify-center text-center">
            <span className="text-[9px] text-slate-600 font-black uppercase tracking-widest px-4">
              Awaiting Achievement Telemetry...
            </span>
          </div>
        )}
      </div>

      {/* Neural System Event Log (Advanced Telemetry) */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 font-mono space-y-3 shadow-inner">
        <div className="flex items-center justify-between border-b border-slate-900 pb-2">
           <div className="flex items-center gap-2">
             <Bot className="w-4 h-4 text-slate-500" />
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Neural System Event Log // Scannable History</span>
           </div>
           <span className="text-[9px] text-emerald-500/60 animate-pulse">● SYSTEM ONLINE</span>
        </div>
        <div className="space-y-1.5 max-h-32 overflow-y-auto custom-scrollbar text-[10px]">
          {(state.matrixLogs || []).length > 0 ? (
            state.matrixLogs.map((log, idx) => (
              <div key={`${log.id || 'log'}-${idx}`} className="flex gap-3 hover:bg-slate-900/40 p-1 rounded transition-colors group">
                <span className="text-slate-600 shrink-0">[{log.time}]</span>
                <span className={`font-bold ${log.type === 'success' ? 'text-emerald-400' : log.type === 'warn' ? 'text-amber-400' : 'text-slate-300'}`}>
                  {log.msg}
                </span>
                <span className="ml-auto text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity uppercase tracking-tighter">Verified</span>
              </div>
            ))
          ) : (
            <div className="text-slate-700 italic">No historical telemetry recorded for current session...</div>
          )}
        </div>
      </div>

      {/* Collapsible Lifecycle Stage Roadmap (collapsed by default) */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl font-mono overflow-hidden">
        <button
          type="button"
          onClick={() => setShowLifecycleRoadmap((prev) => !prev)}
          className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-800/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Layers className="w-5 h-5 text-purple-400 shrink-0" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Lifecycle Stage Roadmap
                </h3>
                <span className="text-[10px] text-emerald-400 font-bold">
                  · {STAGE_DEFINITIONS[currentStageIndex]?.shortTitle}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                4-stage roadmap, phase unlocks & stage reset controls
              </p>
            </div>
          </div>
          {showLifecycleRoadmap ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {showLifecycleRoadmap && (
        <div className="p-4 sm:p-5 pt-3 border-t border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleFullResetToMainPhase}
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset to Stage 1</span>
            </button>

            <button
              type="button"
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                setOnlyStageRelevant(!onlyStageRelevant);
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                onlyStageRelevant
                  ? 'bg-purple-500/20 border-purple-400 text-purple-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {onlyStageRelevant ? '✓ Focused: Current Stage Goals' : 'Showing All Future Steps'}
            </button>
          </div>

        {/* 4-Stage Interactive Progression, Tab Transitions & Reset Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {STAGE_DEFINITIONS.map((stage, idx) => {
            const isSelected = selectedStageId === stage.id;
            const isCurrentActive = state.currentLifecycleStage === stage.id;
            const isCompletedStage = idx < currentStageIndex;
            const isUnlockedStage = idx <= currentStageIndex;

            const tabTransformationMap: Record<LifecycleStageId, string> = {
              stage1_pre_house_pre_car:
                'Property: £25k Deposit Sprint · Mobility: DVSA & 1p/4p Vault · Finance: Rent (£578) & Travel Pot (£58/wk)',
              stage2_pre_house_with_car:
                'Mobility ➔ Car Maintenance & Upkeep Hub · Property ➔ £25k + £3k Shield & AIP · Finance ➔ Car Running Costs (£65/wk)',
              stage3_house_with_car:
                'Property ➔ Homeowner Mortgage Hub · Finance ➔ Mortgage (£895), Holiday/Date Pots & 10%+5% Pension Supercharge (£223/wk)',
              stage4_long_term_wealth:
                'Property & Mobility: Settled Asset Mode · Finance & Analytics: Age 63 FIRE, £3k Furniture & 25% Tax-Free Lump Sum',
            };

            return (
              <div
                key={stage.id}
                onClick={() => {
                  mobileAudio.click();
                  mobileHaptics.tap();
                  setSelectedStageId(stage.id);
                }}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  isCurrentActive
                    ? 'bg-purple-500/15 border-purple-400 text-white shadow-[0_0_15px_rgba(168,85,247,0.25)]'
                    : isSelected
                    ? 'bg-slate-900 border-cyan-400/70 text-white'
                    : isCompletedStage
                    ? 'bg-emerald-950/20 border-emerald-500/40 text-slate-200'
                    : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-[10px] mb-1.5">
                    <span
                      className={`font-bold uppercase ${
                        isCurrentActive
                          ? 'text-purple-300'
                          : isCompletedStage
                          ? 'text-emerald-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {isCurrentActive
                        ? '● CURRENT ACTIVE STAGE'
                        : isCompletedStage
                        ? '✓ STAGE COMPLETED'
                        : `STAGE 0${stage.stepNum}`}
                    </span>
                    {isUnlockedStage ? (
                      <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                    )}
                  </div>

                  <strong className="text-xs text-white block mb-1">{stage.label}</strong>
                  <p className="text-[10px] text-slate-400 leading-relaxed mb-2">
                    {stage.desc}
                  </p>
                  <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800/80 text-[9px] text-cyan-300/90 mb-2">
                    <strong className="text-white block mb-0.5">What Each Tab Becomes:</strong>
                    {tabTransformationMap[stage.id]}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <div className="text-[10px]">
                    <span className="text-amber-400 font-bold block">
                      ★ Stage Unlock:
                    </span>
                    <span className="text-slate-300 block truncate">
                      {stage.unlockedFeatureTitle}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (stage.id === 'stage1_pre_house_pre_car') {
                        handleFullResetToMainPhase();
                      } else {
                        handlePromoteAndSyncStage(stage.id);
                      }
                    }}
                    className={`w-full py-1.5 px-2 rounded-lg font-black text-[10px] uppercase transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                      stage.id === 'stage1_pre_house_pre_car'
                        ? 'bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300'
                        : isCurrentActive
                        ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                        : 'bg-purple-500 hover:bg-purple-400 text-black'
                    }`}
                  >
                    {stage.id === 'stage1_pre_house_pre_car' ? (
                      <>
                        <RotateCcw className="w-3 h-3" />
                        <span>{isCurrentActive ? 'Active Stage 1 (Reset)' : 'Reset to Stage 1'}</span>
                      </>
                    ) : isCurrentActive ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Active Stage {stage.stepNum} (Re-Sync)</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-3 h-3" />
                        <span>Transition to Stage {stage.stepNum}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Active / Selected Stage Special Feature & Auto-Sync Detail Bar */}
        <div className="p-3.5 bg-slate-950/90 rounded-xl border border-purple-500/30 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-purple-300 font-bold uppercase">
                {selectedStageDef.label} // Special Unlocked Feature:
              </span>
              <strong className="text-emerald-400">{selectedStageDef.unlockedFeatureTitle}</strong>
            </div>
            <p className="text-[11px] text-slate-400">
              {selectedStageDef.unlockedFeatureDesc} —{' '}
              <span className="text-slate-300">{selectedStageDef.autoSyncSummary}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab(selectedStageDef.unlockedFeatureTab)}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-bold text-[11px] flex items-center gap-1.5"
            >
              <span>Open Unlocked Feature</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {currentStageIndex < STAGE_ORDER.length - 1 && (
              <button
                type="button"
                onClick={() => handlePromoteAndSyncStage(STAGE_ORDER[currentStageIndex + 1])}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[11px] flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>{STAGE_DEFINITIONS[currentStageIndex].completeButtonLabel}</span>
              </button>
            )}
          </div>
        </div>
        </div>
        )}
      </div>

      {/* 6 Core Vectors Grid - Broke down into smaller steps */}
      <div id="dashboard-core-vectors-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* VECTOR 01: PROPERTY */}
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-purple-500 flex flex-col group relative">
          <div className="flex justify-between items-start mb-3">
            <div
              className="cursor-pointer"
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                setActiveTab('property');
              }}
            >
              <span className="text-[9px] font-mono text-purple-400 font-bold uppercase tracking-widest block mb-0.5">
                VECTOR 01: PROPERTY
              </span>
              <h3 className="text-white font-bold text-base group-hover:text-purple-300 transition-colors flex items-center gap-1.5">
                Deposit & ISA Growth <ArrowRight className="w-4 h-4 opacity-70" />
              </h3>
            </div>
            <span className="text-[10px] font-mono font-black text-purple-300">
              {g1Completed}/5 STEPS
            </span>
          </div>

          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-4">
            <div
              className="bg-purple-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${(g1Completed / 5) * 100}%` }}
            />
          </div>

          <div className="space-y-2 mb-4 text-xs font-mono">
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={state.goalsChecklists.g1.s1}
                onChange={(e) => handleSubstepToggle('g1', 's1', '£10k Baseline Secured', e as unknown as React.MouseEvent)}
                className="digital-check text-purple-400"
              />
              <span>1. £10k Baseline Secured</span>
            </label>
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={state.goalsChecklists.g1.s2}
                onChange={(e) => handleSubstepToggle('g1', 's2', `Joint Surplus Engine (£${hook.finances.weeklyJointSurplus.toFixed(0)}/wk)`, e as unknown as React.MouseEvent)}
                className="digital-check text-purple-400"
              />
              <span>2. Joint Surplus Engine (£{hook.finances.weeklyJointSurplus.toFixed(0)}/wk)</span>
            </label>

            <label
              className={`flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 rounded-lg transition-colors ${
                sla.isAipOverdue ? 'border border-rose-500 overdue-pulse bg-rose-500/20' : 'hover:bg-slate-800/60'
              }`}
            >
              <input
                type="checkbox"
                checked={state.goalsChecklists.g1.s3}
                onChange={(e) => handleSubstepToggle('g1', 's3', 'Mortgage AIP Secured', e as unknown as React.MouseEvent)}
                className="digital-check text-purple-400"
              />
              <span className="flex items-center justify-between w-full">
                <span>3. Mortgage AIP Secured</span>
                {sla.isAipOverdue && <span className="text-[9px] text-rose-400 font-bold uppercase">OVERDUE</span>}
              </span>
            </label>
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={state.goalsChecklists.g1.s4}
                onChange={(e) => handleSubstepToggle('g1', 's4', 'Conveyancing & Surveys', e as unknown as React.MouseEvent)}
                className="digital-check text-purple-400"
              />
              <span>4. Conveyancing & Surveys</span>
            </label>
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={state.goalsChecklists.g1.s5}
                onChange={(e) => handleSubstepToggle('g1', 's5', 'Dec 2027 Move Complete', e as unknown as React.MouseEvent)}
                className="digital-check text-purple-400"
              />
              <span>5. Dec 2027 Move Complete</span>
            </label>
          </div>

          <div
            onClick={() => setActiveTab('property')}
            className="mt-auto pt-3 border-t border-slate-700/50 flex justify-between items-center text-xs font-mono cursor-pointer"
          >
            <div>
              <span className="text-purple-400 font-bold digital-text-purple block">
                Deposit: £{state.depositCapital.toLocaleString()} / £{(property.depositTarget / 1000).toFixed(0)}k
              </span>
              <span className="text-[10px] text-emerald-400 font-bold block">
                Emergency Fund: £{(state.emergencyFund || 0).toLocaleString()} / £3k Pre-Move
              </span>
            </div>
            <span className="text-slate-300 font-bold">
              {property.depositPct.toFixed(0)}%
            </span>
          </div>
        </div>

        {/* VECTOR 02: MOBILITY */}
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-cyan-500 flex flex-col group relative">
          <div className="flex justify-between items-start mb-3">
            <div
              className="cursor-pointer"
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                setActiveTab('driving');
              }}
            >
              <span className="text-[9px] font-mono text-cyan-400 font-bold uppercase tracking-widest block mb-0.5">
                VECTOR 02: MOBILITY
              </span>
              <h3 className="text-white font-bold text-base group-hover:text-cyan-300 transition-colors flex items-center gap-1.5">
                Bedford Driving License <ArrowRight className="w-4 h-4 opacity-70" />
              </h3>
            </div>
            <span className="text-[10px] font-mono font-black text-cyan-300">
              {g2Completed}/4 STEPS
            </span>
          </div>

          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-4">
            <div
              className="bg-cyan-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${(g2Completed / 4) * 100}%` }}
            />
          </div>

          <div className="space-y-2 mb-4 text-xs font-mono">
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={Boolean(
                  state.goalsChecklists.g2.s1 ||
                    state.driving.theoryBooked ||
                    state.driving.theoryTestDate ||
                    state.driving.theoryPassed
                )}
                onChange={(e) => handleSubstepToggle('g2', 's1', 'Theory Test Booked', e as unknown as React.MouseEvent)}
                className="digital-check text-cyan-400"
              />
              <span>
                1. Theory Test Booked
                {state.driving.theoryTestDate ? ` (${state.driving.theoryTestDate})` : ''}
              </span>
            </label>
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={Boolean(
                  state.goalsChecklists.g2.s2 ||
                    state.driving.theoryPassed ||
                    state.driving.theoryTestResult === 'pass'
                )}
                onChange={(e) => handleSubstepToggle('g2', 's2', 'Theory Passed (95%+)', e as unknown as React.MouseEvent)}
                className="digital-check text-cyan-400"
              />
              <span>2. Theory Passed (95%+)</span>
            </label>
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={state.goalsChecklists.g2.s3}
                onChange={(e) => handleSubstepToggle('g2', 's3', '20+ Practical Hrs Logged', e as unknown as React.MouseEvent)}
                className="digital-check text-cyan-400"
              />
              <span>3. 20+ Practical Hrs Logged</span>
            </label>
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={state.goalsChecklists.g2.s4}
                onChange={(e) => handleSubstepToggle('g2', 's4', 'DVSA Test Passed & Full License', e as unknown as React.MouseEvent)}
                className="digital-check text-cyan-400"
              />
              <span>4. DVSA Test Passed & Full License</span>
            </label>
            <label className="flex items-center gap-3 text-cyan-200 cursor-pointer p-1.5 bg-cyan-950/25 border border-cyan-500/30 hover:bg-cyan-950/40 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={Boolean(todayShiftCheck.v2_study_mock)}
                onChange={(e) => {
                  hook.toggleDailyShiftVector(todayKey, 'v2_study_mock', e as unknown as React.MouseEvent);
                  toast.info(
                    'Daily Theory Study & Mock Gate Updated',
                    'Toggled today’s Theory Study Block & Mock Result gate adherence.'
                  );
                }}
                className="digital-check text-cyan-400"
              />
              <span>
                Daily Gate: Study Block & Mock ({(state.driving.theoryStudyBlocks || []).filter((b) => b.mockCompleted).length} Mocks)
              </span>
            </label>
          </div>

          <div
            onClick={() => setActiveTab('driving')}
            className="mt-auto pt-3 border-t border-slate-700/50 flex justify-between items-center text-xs font-mono cursor-pointer"
          >
            <span className="text-cyan-400">
              {(state.driving.theoryStudyBlocks || []).length} Study Blocks ·{' '}
              {(state.driving.theoryStudyBlocks || []).filter((b) => b.mockCompleted && b.passed).length} Passed
            </span>
            <span className="text-white font-bold">{state.driving.hoursLogged} Practical Hrs</span>
          </div>
        </div>

        {/* VECTOR 03: ASSETS */}
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-cyan-400 flex flex-col group relative">
          <div className="flex justify-between items-start mb-3">
            <div
              className="cursor-pointer"
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                setActiveTab('driving');
              }}
            >
              <span className="text-[9px] font-mono text-cyan-400 font-bold uppercase tracking-widest block mb-0.5">
                VECTOR 03: ASSETS
              </span>
              <h3 className="text-white font-bold text-base group-hover:text-cyan-300 transition-colors flex items-center gap-1.5">
                Automated Car Vault <ArrowRight className="w-4 h-4 opacity-70" />
              </h3>
            </div>
            <span className="text-[10px] font-mono font-black text-amber-300">
              {g3Completed}/3 STEPS
            </span>
          </div>

          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-4">
            <div
              className="bg-cyan-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${(g3Completed / 3) * 100}%` }}
            />
          </div>

          <div className="space-y-2 mb-4 text-xs font-mono">
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={state.goalsChecklists.g3.s1}
                onChange={(e) => handleSubstepToggle('g3', 's1', '1p & 4p Challenge Active', e as unknown as React.MouseEvent)}
                className="digital-check text-cyan-400"
              />
              <span>1. 1p & 4p Challenge Active</span>
            </label>
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={state.goalsChecklists.g3.s2}
                onChange={(e) => handleSubstepToggle('g3', 's2', `£${(state.carVaultTarget || 3000).toLocaleString()} Target Reached`, e as unknown as React.MouseEvent)}
                className="digital-check text-cyan-400"
              />
              <span>2. £{(state.carVaultTarget || 3000).toLocaleString()} Target Reached</span>
            </label>
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={state.goalsChecklists.g3.s3}
                onChange={(e) => handleSubstepToggle('g3', 's3', 'Cash Purchase (0% Finance)', e as unknown as React.MouseEvent)}
                className="digital-check text-cyan-400"
              />
              <span>3. Cash Purchase (0% Finance)</span>
            </label>
          </div>

          <div
            onClick={() => setActiveTab('driving')}
            className="mt-auto pt-3 border-t border-slate-700/50 flex justify-between items-center text-xs font-mono cursor-pointer"
          >
            <span className="text-[10px] text-amber-400 font-bold">DAY {state.vaultDay}/365</span>
            <span className="text-cyan-300 font-bold text-sm digital-text-cyan">
              £{vault.vaultBuyingPower.toFixed(2)}
            </span>
          </div>
        </div>

        {/* VECTOR 04: PHYSIOLOGY (DYNAMIC SHIFT VS DAY-OFF DAILY CHECKS!) */}
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-emerald-500 flex flex-col group relative">
          <div className="flex justify-between items-start mb-2">
            <div
              className="cursor-pointer"
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                setActiveTab('health');
              }}
            >
              <span className="text-[9px] font-mono text-emerald-400 font-bold uppercase tracking-widest block mb-0.5">
                {isWorkingToday
                  ? 'VECTOR 04: DAILY SHIFT NUTRITION CHECK'
                  : 'VECTOR 04: DAILY DAY-OFF NUTRITION CHECK'}
              </span>
              <h3 className="text-white font-bold text-base group-hover:text-emerald-300 transition-colors flex items-center gap-1.5">
                {isWorkingToday ? 'Shift Adherence Gates' : 'Day-Off Balanced Nutrition'}{' '}
                <ArrowRight className="w-4 h-4 opacity-70" />
              </h3>
            </div>
            <span
              className={`text-[9px] font-mono font-black px-2 py-0.5 rounded border ${
                isWorkingToday
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}
            >
              {isWorkingToday ? 'SHIFT' : 'DAY OFF'} · {g4Completed}/3
            </span>
          </div>

          {/* Active Cycle Days Status Strip */}
          <div className="flex flex-wrap items-center justify-between gap-1 bg-slate-950/80 px-2.5 py-1.5 rounded-xl border border-slate-800 mb-3 font-mono text-[10px]">
            <span className="text-slate-400">
              {state.workDayOverride === 'day-off'
                ? 'Day-Off Cycle (Override):'
                : state.workDayOverride === 'work-day'
                ? 'Shift Cycle (Override):'
                : isWorkingToday
                ? 'Shift Week (Mon-Thu):'
                : 'Days Off (Fri-Sun):'}
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {shiftWeekDays.map((d) => {
                const dv = state.dailyShiftVectors?.[d.dateKey];
                const doneCount = dv
                  ? [dv.v4_m1, dv.v4_m2, dv.v4_m3].filter(Boolean).length
                  : d.isToday
                  ? g4Completed
                  : 0;
                return (
                  <span
                    key={d.dateKey}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                      doneCount === 3
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : doneCount > 0
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : d.isShiftDay
                        ? 'bg-slate-900 border-slate-800 text-slate-400'
                        : 'bg-amber-950/30 border-amber-500/30 text-amber-300/80'
                    }`}
                    title={`${d.dayShort}: ${d.isShiftDay ? 'Shift Day' : 'Day Off'}`}
                  >
                    {d.dayShort}({d.isShiftDay ? 'S' : 'OFF'}):{doneCount}/3
                  </span>
                );
              })}
            </div>
          </div>

          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-3">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${(g4Completed / 3) * 100}%` }}
            />
          </div>

          <div className="space-y-2 mb-4 text-xs font-mono">
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={todayShiftCheck.v4_m1}
                onChange={(e) => {
                  hook.toggleDailyShiftVector(todayKey, 'v4_m1', e as unknown as React.MouseEvent);
                  toast.info(
                    'Daily Gate 1 Updated',
                    isWorkingToday
                      ? 'Logged today’s Pre-Shift High-Protein Meal [21:00] check.'
                      : 'Logged today’s Day-Off Morning Circadian Breakfast & Hydration [08:30] check.'
                  );
                }}
                className="digital-check text-emerald-400"
              />
              <span>
                {isWorkingToday
                  ? '1. Today: Pre-Shift High-Protein Meal [21:00]'
                  : '1. Today: Day-Off Circadian Breakfast & Water [08:30]'}
              </span>
            </label>
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={todayShiftCheck.v4_m2}
                onChange={(e) => {
                  hook.toggleDailyShiftVector(todayKey, 'v4_m2', e as unknown as React.MouseEvent);
                  toast.info(
                    'Daily Gate 2 Updated',
                    isWorkingToday
                      ? 'Logged today’s On-Shift Fuel Snack & 2.5L Water check.'
                      : 'Logged today’s Day-Off Balanced Daytime Brunch & Salad [12:00] check.'
                  );
                }}
                className="digital-check text-emerald-400"
              />
              <span>
                {isWorkingToday
                  ? '2. Today: On-Shift Snack [04:30] & 2.5L Water'
                  : '2. Today: Balanced Daytime Brunch & Salad [12:00]'}
              </span>
            </label>
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={todayShiftCheck.v4_m3}
                onChange={(e) => {
                  hook.toggleDailyShiftVector(todayKey, 'v4_m3', e as unknown as React.MouseEvent);
                  toast.info(
                    'Daily Gate 3 Updated',
                    isWorkingToday
                      ? 'Logged today’s Post-Shift Recovery Meal [13:00] (Zero Takeaway).'
                      : 'Logged today’s Day-Off Clean Recovery Dinner [18:30] (Zero Takeaway).'
                  );
                }}
                className="digital-check text-emerald-400"
              />
              <span>
                {isWorkingToday
                  ? '3. Today: Post-Shift Recovery Meal [13:00]'
                  : '3. Today: Clean Recovery Dinner [18:30]'}
              </span>
            </label>
          </div>

          <div
            onClick={() => setActiveTab('health')}
            className="mt-auto pt-3 border-t border-slate-700/50 flex justify-between items-center text-xs font-mono cursor-pointer"
          >
            <span className="text-slate-400">Logged Daily ({state.dailyNutritionLogs?.length || 1}d)</span>
            <span className="text-emerald-400 font-bold">
              {isWorkingToday ? 'Shift Nutrition Hub ➔' : 'Day-Off Nutrition Hub ➔'}
            </span>
          </div>
        </div>

        {/* VECTOR 05: CONDITIONING (DYNAMIC SHIFT VS DAY-OFF DAILY CHECKS!) */}
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-emerald-400 flex flex-col group relative">
          <div className="flex justify-between items-start mb-2">
            <div
              className="cursor-pointer"
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                setActiveTab('health');
              }}
            >
              <span className="text-[9px] font-mono text-emerald-400 font-bold uppercase tracking-widest block mb-0.5">
                {isWorkingToday
                  ? 'VECTOR 05: DAILY SHIFT CONDITIONING'
                  : 'VECTOR 05: DAILY DAY-OFF CONDITIONING'}
              </span>
              <h3 className="text-white font-bold text-base group-hover:text-emerald-300 transition-colors flex items-center gap-1.5">
                {isWorkingToday ? 'Daily Decomp & VILPA' : 'Day-Off Recovery & Mobility'}{' '}
                <ArrowRight className="w-4 h-4 opacity-70" />
              </h3>
            </div>
            <span
              className={`text-[9px] font-mono font-black px-2 py-0.5 rounded border ${
                isWorkingToday
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}
            >
              {isWorkingToday ? 'SHIFT' : 'DAY OFF'} · {g5Completed}/3
            </span>
          </div>

          {/* Active Cycle Days Status Strip */}
          <div className="flex flex-wrap items-center justify-between gap-1 bg-slate-950/80 px-2.5 py-1.5 rounded-xl border border-slate-800 mb-3 font-mono text-[10px]">
            <span className="text-slate-400">
              {state.workDayOverride === 'day-off'
                ? 'Day-Off Cycle (Override):'
                : state.workDayOverride === 'work-day'
                ? 'Shift Cycle (Override):'
                : isWorkingToday
                ? 'Shift Week (Mon-Thu):'
                : 'Days Off (Fri-Sun):'}
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {shiftWeekDays.map((d) => {
                const dv = state.dailyShiftVectors?.[d.dateKey];
                const doneCount = dv
                  ? [dv.v5_decomp, dv.v5_vilpa, dv.v5_micro].filter(Boolean).length
                  : d.isToday
                  ? g5Completed
                  : 0;
                return (
                  <span
                    key={d.dateKey}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                      doneCount === 3
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : doneCount > 0
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : d.isShiftDay
                        ? 'bg-slate-900 border-slate-800 text-slate-400'
                        : 'bg-amber-950/30 border-amber-500/30 text-amber-300/80'
                    }`}
                    title={`${d.dayShort}: ${d.isShiftDay ? 'Shift Day' : 'Day Off'}`}
                  >
                    {d.dayShort}({d.isShiftDay ? 'S' : 'OFF'}):{doneCount}/3
                  </span>
                );
              })}
            </div>
          </div>

          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-3">
            <div
              className="bg-emerald-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${(g5Completed / 3) * 100}%` }}
            />
          </div>

          <div className="space-y-2 mb-4 text-xs font-mono">
            {/* Gate 1: Decompression */}
            <div className="flex items-center justify-between p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors gap-2">
              <label className="flex items-center gap-2 text-slate-200 cursor-pointer min-w-0">
                <input
                  type="checkbox"
                  checked={todayShiftCheck.v5_decomp}
                  onChange={(e) => {
                    hook.toggleDailyShiftVector(todayKey, 'v5_decomp', e as unknown as React.MouseEvent);
                    toast.info(
                      'Daily Decompression / Mobility Logged',
                      isWorkingToday
                        ? 'Updated today’s 5-min post-shift spinal decompression check.'
                        : 'Updated today’s Day-Off Mobility & Spinal Stretch (5-Min) check.'
                    );
                  }}
                  className="digital-check text-emerald-400"
                />
                <span className="truncate">
                  {isWorkingToday
                    ? '1. 5-Min Post-Shift Decompression'
                    : '1. Day-Off Mobility & Spinal Stretch'}
                </span>
              </label>
              <button
                type="button"
                onClick={() => setActiveWorkoutProtocol(WORKOUT_PROTOCOLS['v5-decomp'])}
                className="px-2 py-0.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                title="Start step-by-step guided decompression workout"
              >
                <Play className="w-2.5 h-2.5 fill-current" />
                <span>Start</span>
              </button>
            </div>

            {/* Gate 2: VILPA Stairs */}
            <div className="flex items-center justify-between p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors gap-2">
              <label className="flex items-center gap-2 text-slate-200 cursor-pointer min-w-0">
                <input
                  type="checkbox"
                  checked={todayShiftCheck.v5_vilpa}
                  onChange={(e) => {
                    hook.toggleDailyShiftVector(todayKey, 'v5_vilpa', e as unknown as React.MouseEvent);
                    toast.info(
                      'Daily Activity Check Logged',
                      isWorkingToday
                        ? 'Updated today’s AMXL warehouse VILPA stair intervals check.'
                        : 'Updated today’s Daytime Outdoor Walk / Drive Practice Mobility check.'
                    );
                  }}
                  className="digital-check text-emerald-400"
                />
                <span className="truncate">
                  {isWorkingToday
                    ? '2. VILPA Stair Flights Logged'
                    : '2. Daytime Outdoor Walk / Mobility'}
                </span>
              </label>
              <button
                type="button"
                onClick={() => setActiveWorkoutProtocol(WORKOUT_PROTOCOLS['v5-vilpa'])}
                className="px-2 py-0.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                title="Start step-by-step guided VILPA stair workout"
              >
                <Play className="w-2.5 h-2.5 fill-current" />
                <span>Start</span>
              </button>
            </div>

            {/* Gate 3: Micro-Workout */}
            <div className="flex items-center justify-between p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors gap-2">
              <label className="flex items-center gap-2 text-slate-200 cursor-pointer min-w-0">
                <input
                  type="checkbox"
                  checked={todayShiftCheck.v5_micro}
                  onChange={(e) => {
                    hook.toggleDailyShiftVector(todayKey, 'v5_micro', e as unknown as React.MouseEvent);
                    toast.info(
                      'Daily Micro-Workout Check',
                      isWorkingToday
                        ? 'Updated today’s shift micro-strength/mobility check.'
                        : 'Updated today’s Day-Off Home Core / Strength Micro-Workout check.'
                    );
                  }}
                  className="digital-check text-emerald-400"
                />
                <span className="truncate">
                  {isWorkingToday
                    ? '3. Micro-Strength Executed'
                    : '3. Home Core / Strength Session'}
                </span>
              </label>
              <button
                type="button"
                onClick={() => setActiveWorkoutProtocol(WORKOUT_PROTOCOLS['v5-micro'])}
                className="px-2 py-0.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                title="Start step-by-step guided micro-workout"
              >
                <Play className="w-2.5 h-2.5 fill-current" />
                <span>Start</span>
              </button>
            </div>
          </div>

          <div
            onClick={() => setActiveTab('health')}
            className="mt-auto pt-3 border-t border-slate-700/50 flex justify-between items-center text-xs font-mono cursor-pointer"
          >
            <span className="text-slate-400">VILPA: {state.vilpaCount} Flights</span>
            <span className="text-emerald-400 font-bold">
              {isWorkingToday ? 'Daily Shift System ➔' : 'Day-Off Recovery System ➔'}
            </span>
          </div>
        </div>

        {/* VECTOR 06: FINANCIALS */}
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-amber-500 flex flex-col group relative">
          <div className="flex justify-between items-start mb-3">
            <div
              className="cursor-pointer"
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                setActiveTab('finance');
              }}
            >
              <span className="text-[9px] font-mono text-amber-500 font-bold uppercase tracking-widest block mb-0.5">
                VECTOR 06: FINANCIALS
              </span>
              <h3 className="text-white font-bold text-base group-hover:text-amber-300 transition-colors flex items-center gap-1.5">
                Master Budget Routing <ArrowRight className="w-4 h-4 opacity-70" />
              </h3>
            </div>
            <span className="text-[10px] font-mono font-black text-amber-400">
              {g6Completed}/3 STEPS
            </span>
          </div>

          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-4">
            <div
              className="bg-amber-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${(g6Completed / 3) * 100}%` }}
            />
          </div>

          <div className="space-y-2 mb-4 text-xs font-mono">
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={state.goalsChecklists.g6.s1}
                onChange={(e) => handleSubstepToggle('g6', 's1', 'Proportional Joint Engine', e as unknown as React.MouseEvent)}
                className="digital-check text-amber-400"
              />
              <span>1. Proportional Joint Engine</span>
            </label>
            <label
              className={`flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 rounded-lg transition-colors ${
                sla.isMonzoOverdue
                  ? 'border border-rose-500 overdue-pulse bg-rose-500/20'
                  : 'hover:bg-slate-800/60'
              }`}
            >
              <input
                type="checkbox"
                checked={state.goalsChecklists.g6.s2}
                onChange={(e) => handleSubstepToggle('g6', 's2', 'Monzo Flex Cleared (£200)', e as unknown as React.MouseEvent)}
                className="digital-check text-amber-400"
              />
              <span className="flex items-center justify-between w-full">
                <span>2. Monzo Flex Cleared (£200)</span>
                {sla.isMonzoOverdue && <span className="text-[9px] text-rose-400 font-bold uppercase">DUE 25TH</span>}
              </span>
            </label>
            <label className="flex items-center gap-3 text-slate-200 cursor-pointer p-1.5 hover:bg-slate-800/60 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={state.goalsChecklists.g6.s3}
                onChange={(e) => handleSubstepToggle('g6', 's3', 'Consumables Capped (£441)', e as unknown as React.MouseEvent)}
                className="digital-check text-amber-400"
              />
              <span>3. Consumables Capped (£441)</span>
            </label>
          </div>

          <div
            onClick={() => setActiveTab('finance')}
            className="mt-auto pt-3 border-t border-slate-700/50 flex flex-col gap-1 text-xs font-mono cursor-pointer"
          >
            <div className="flex justify-between items-center">
              <span className="text-amber-400 font-bold truncate">
                {hook.debtReallocation.isHouseAndCarSecured
                  ? '🌴 Discretionary Focus Active'
                  : '🏡 House Savings Maximiser'}
              </span>
              <span className="text-emerald-400 font-bold shrink-0">
                {hook.debtReallocation.freedDebtsWeekly > 0
                  ? `+£${hook.debtReallocation.freedDebtsWeekly.toFixed(0)}/wk Freed`
                  : 'Active Pacing ✓'}
              </span>
            </div>
            <div className="flex justify-between items-center text-[10px] text-slate-400">
              <span className="truncate">
                {hook.debtReallocation.isHouseAndCarSecured
                  ? 'Min £100/wk ISA Protected'
                  : `Surplus: £${hook.finances.weeklyJointSurplus.toFixed(0)}/wk to £25k Target`}
              </span>
              <span className="text-amber-300 font-bold shrink-0">Finances ➔</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Step-by-Step Guided Workout Runner Modal */}
      <WorkoutRunnerModal
        protocol={activeWorkoutProtocol}
        hook={hook}
        isOpen={Boolean(activeWorkoutProtocol)}
        onClose={() => setActiveWorkoutProtocol(null)}
      />
    </div>
  );
};
