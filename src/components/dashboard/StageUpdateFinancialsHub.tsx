import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  CreditCard,
  TrendingUp,
  PieChart,
  Plus,
  Minus,
  ArrowRight,
  Sparkles,
  Calendar,
  Layers,
  ChevronDown,
  ChevronUp,
  Check,
  AlertCircle,
  Shield,
  Zap,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { useToast } from '../toast/ToastContext';

interface Props {
  hook: AppStateHook;
  onClose?: () => void;
}

export const StageUpdateFinancialsHub: React.FC<Props> = ({ hook, onClose }) => {
  const {
    state,
    setState,
    toggleGoalSubstep,
    markMonzoFlexCleared,
    updatePotAmount,
    adjustPotDelta,
    updateStocksIsaWeekly,
    triggerCelebration,
  } = hook;
  const toast = useToast();

  const [selectedGoal, setSelectedGoal] = useState<string>('all');
  const [showFinancialsPrompt, setShowFinancialsPrompt] = useState<boolean>(true);
  const [newIsaBalance, setNewIsaBalance] = useState<number>(state.pension?.stocksIsaBalance || 908);
  const [newIsaWeekly, setNewIsaWeekly] = useState<number>(state.pension?.stocksIsaWeekly || 25);
  const [isEditingIsa, setIsEditingIsa] = useState<boolean>(false);
  const [newPotName, setNewPotName] = useState<string>('');
  const [newPotAmount, setNewPotAmount] = useState<string>('');
  const [isAddingPot, setIsAddingPot] = useState<boolean>(false);

  // Goal Definitions with milestones
  const goalSections = [
    {
      id: 'g1',
      title: 'Vector 01: Property (£25k Deposit & Move)',
      color: 'purple',
      steps: [
        { key: 's1', label: '£10k Baseline Capital Secured', status: state.goalsChecklists.g1.s1 },
        { key: 's2', label: '£15k Capital Accumulation (Q3 2026)', status: state.goalsChecklists.g1.s2 },
        { key: 's3', label: 'Agreement in Principle (AIP) Broker Review (May 2027)', status: state.goalsChecklists.g1.s3 },
        { key: 's4', label: 'Complete House Purchase & Move (Dec 2027)', status: state.goalsChecklists.g1.s4 },
        { key: 's5', label: '£3,000 Furniture & Setup Stash Unlocked', status: state.goalsChecklists.g1.s5 },
      ],
    },
    {
      id: 'g2',
      title: 'Vector 02: Driving & Autonomous Mobility',
      color: 'blue',
      steps: [
        { key: 's1', label: 'Theory Test Booked & DVSA Practiced', status: state.goalsChecklists.g2.s1 },
        { key: 's2', label: 'Theory Test Passed (Certificate Stored)', status: state.goalsChecklists.g2.s2 },
        { key: 's3', label: 'Practical Driving Test Booked', status: state.goalsChecklists.g2.s3 },
        { key: 's4', label: 'Full UK Driving License Passed & Car Acquired', status: state.goalsChecklists.g2.s4 },
      ],
    },
    {
      id: 'g3',
      title: 'Vector 03: Car Vault Asset Accumulation (£3,000 Personal Pot)',
      color: 'amber',
      steps: [
        { key: 's1', label: 'Personal Car Vault Pot Initiated (£35/wk personal pot)', status: state.goalsChecklists.g3.s1 },
        { key: 's2', label: '£1,500 Halfway Milestone Reached in Personal Car Vault', status: state.goalsChecklists.g3.s2 },
        { key: 's3', label: '£3,000 Target Reached: Outright Vehicle Purchase Capital Secured', status: state.goalsChecklists.g3.s3 },
      ],
    },
    {
      id: 'g4',
      title: 'Vector 04: Shift Physiology & Nutrition Protocols',
      color: 'emerald',
      steps: [
        { key: 's1', label: 'Pre-Shift Protein Nutrition Gate (00:15 AM Window)', status: state.goalsChecklists.g4.s1 },
        { key: 's2', label: 'On-Shift Zero Sugar Sustained Energy Fuels', status: state.goalsChecklists.g4.s2 },
        { key: 's3', label: 'Post-Shift Hydration & Sleep Architecture Recovery', status: state.goalsChecklists.g4.s3 },
      ],
    },
    {
      id: 'g5',
      title: 'Vector 05: Conditioning & Micro-Workouts',
      color: 'rose',
      steps: [
        { key: 's1', label: 'Night Shift Decompression Protocol Logged', status: state.goalsChecklists.g5.s1 },
        { key: 's2', label: '2x Weekly Baseline Strength/Resistance Executed', status: state.goalsChecklists.g5.s2 },
        { key: 's3', label: 'VILPA Stair Interval Flights Maintained', status: state.goalsChecklists.g5.s3 },
      ],
    },
    {
      id: 'g6',
      title: 'Vector 06: Debt Burndown & Financial Velocity',
      color: 'cyan',
      steps: [
        { key: 's1', label: 'Weekly Zero-Based Budgeting Reconciliation', status: state.goalsChecklists.g6.s1 },
        { key: 's2', label: 'Monzo Flex Monthly Payment Settled', status: state.goalsChecklists.g6.s2 || state.monzoFlexClearedThisMonth },
        { key: 's3', label: '0% Credit Card Repayment Roadmap (Scheduled Feb 2027)', status: state.goalsChecklists.g6.s3 },
      ],
    },
  ];

  const handleStageClick = (
    goalKey: 'g1' | 'g2' | 'g3' | 'g4' | 'g5' | 'g6',
    stepKey: string,
    label: string,
    e: React.MouseEvent
  ) => {
    const isCompleted = (state.goalsChecklists[goalKey] as Record<string, boolean>)[stepKey];
    toggleGoalSubstep(goalKey, stepKey, e);

    if (!isCompleted) {
      toast.success('Stage Completed!', `Marked "${label}" as achieved. Check financial updates below.`);
      setShowFinancialsPrompt(true);
    } else {
      toast.info('Stage Reverted', `Marked "${label}" as pending.`);
    }
  };

  const handleMonzoToggle = () => {
    const next = !state.monzoFlexClearedThisMonth;
    markMonzoFlexCleared(next);
    if (next) {
      toast.success(
        'Monzo Flex Cleared!',
        'Monthly payment recorded as cleared. Financial burndown updated.'
      );
    } else {
      toast.info('Monzo Flex Marked Pending', 'Payment reverted to pending state for this month.');
    }
  };

  const handleSaveIsaUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    setState((prev) => ({
      ...prev,
      pension: {
        ...prev.pension,
        stocksIsaBalance: newIsaBalance,
        stocksIsaWeekly: newIsaWeekly,
      },
    }));
    setIsEditingIsa(false);
    triggerCelebration(0.5, 0.5, '#3b82f6');
    toast.success(
      'S&S ISA Balance Updated',
      `Recorded current balance: £${newIsaBalance.toLocaleString()} (@ £${newIsaWeekly}/wk)`
    );
  };

  const handleAddCustomPot = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPotName.trim();
    const amount = parseFloat(newPotAmount) || 0;
    if (!name) return;

    updatePotAmount(name, amount);
    setNewPotName('');
    setNewPotAmount('');
    setIsAddingPot(false);
    toast.success('New Pot Created', `Added "${name}" with £${amount.toFixed(2)}/wk.`);
  };

  const filteredGoals =
    selectedGoal === 'all'
      ? goalSections
      : goalSections.filter((g) => g.id === selectedGoal);

  return (
    <div className="bg-slate-900/95 border-2 border-emerald-500/40 rounded-2xl p-5 shadow-[0_0_30px_rgba(16,185,129,0.15)] space-y-6 animate-fade-in font-mono">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              Stage Update & Goal Completion Hub
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Check off milestone stages across each main goal, then sync and update your key financials below.
          </p>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg transition-colors"
          >
            Minimize Hub
          </button>
        )}
      </div>

      {/* Overall Lifecycle Stage Completion & Automatic Pillar Sync */}
      <div className="p-4 bg-slate-950/90 rounded-xl border border-purple-500/40 space-y-3 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <strong className="text-purple-300 uppercase block">
              Log Overall Stage Completion (Auto-Syncs Pillar Milestones)
            </strong>
            <p className="text-[11px] text-slate-400">
              Logging completion of an overall stage automatically checks off all corresponding goals across Property, Mobility, Car Vault, and Finance tabs.
            </p>
          </div>
          <span className="text-[10px] text-emerald-400 font-bold">
            Current: {state.currentLifecycleStage.replace(/_/g, ' ').toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => {
              hook.resetToSystemPhase('stage1_pre_house_pre_car', true);
              toast.info(
                'Reset to Main System Phase (Stage 1)',
                'All 6 pillars unticked, every tab restored to Stage 1, and Telemetry & Pension reset to Phase 1 (£25 ISA + £82 Workplace).'
              );
            }}
            className="p-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/50 text-left transition-all"
          >
            <strong className="text-rose-300 block text-[11px]">
              0. Reset to Main Phase (Stage 1) ↺
            </strong>
            <span className="text-[10px] text-slate-300 block mt-0.5">
              Unticks all goals, resets all pillars/tabs & resets Telemetry + Pension to Stage 1.
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              hook.setLifecycleStage('stage2_pre_house_with_car', true);
              toast.success(
                'Stage 1 Completed: Car & License Sorted!',
                'Automatically logged completion of Theory, Practical, 30 Hrs, and Car Vault goals across all pillars!'
              );
            }}
            className="p-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-left transition-all"
          >
            <strong className="text-cyan-300 block text-[11px]">
              1. Complete Stage 1 (Car Sorted) ➔
            </strong>
            <span className="text-[10px] text-slate-300 block mt-0.5">
              Auto-completes Driving License, 30 Hrs & £3,000 Cash Car Vault goals.
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              hook.setLifecycleStage('stage3_house_with_car', true);
              toast.success(
                'Stage 2 Completed: House Secured & Pension Supercharged!',
                `Auto-completed £25k Deposit & House Buying steps, unlocked AI Mortgage Assistant, and started 10%+5% Pension Supercharge (£${hook.pensionCalculations.weeklyPensionPostHouse}/wk)!`
              );
            }}
            className="p-2.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/50 text-left transition-all"
          >
            <strong className="text-purple-300 block text-[11px]">
              2. Complete Stage 2 (House Secured) ➔
            </strong>
            <span className="text-[10px] text-slate-300 block mt-0.5">
              Auto-completes £25k Deposit, unlocks AI Mortgage & starts Pension Supercharge!
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              hook.setLifecycleStage('stage4_long_term_wealth', true);
              toast.success(
                'Stage 3 Completed: Long-Term Wealth Supercharge!',
                'All Property, £3k Furniture, Mobility, and Debt pillars marked 100% complete across all tabs.'
              );
            }}
            className="p-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/50 text-left transition-all"
          >
            <strong className="text-emerald-300 block text-[11px]">
              3. Complete Stage 3 (Move-In Done) ➔
            </strong>
            <span className="text-[10px] text-slate-300 block mt-0.5">
              Deploys £3k Furniture Stash & locks full Age 63 Wealth Supercharge.
            </span>
          </button>
        </div>
      </div>

      {/* Goal Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <button
          onClick={() => setSelectedGoal('all')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all border ${
            selectedGoal === 'all'
              ? 'bg-emerald-500 text-black border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
              : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
          }`}
        >
          All 6 Goals
        </button>
        {goalSections.map((g) => (
          <button
            key={g.id}
            onClick={() => setSelectedGoal(g.id)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all border ${
              selectedGoal === g.id
                ? 'bg-slate-800 text-white border-slate-600'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
            }`}
          >
            {g.title.split(':')[0]}
          </button>
        ))}
      </div>

      {/* Stages Completion List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredGoals.map((g) => {
          const completedCount = g.steps.filter((s) => s.status).length;
          const totalCount = g.steps.length;
          const pct = Math.round((completedCount / totalCount) * 100);

          return (
            <div
              key={g.id}
              className="p-4 bg-slate-950/80 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase">{g.title}</span>
                <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                  {completedCount}/{totalCount} ({pct}%)
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* Step items */}
              <div className="space-y-1.5 text-xs">
                {g.steps.map((st) => (
                  <button
                    key={st.key}
                    onClick={(e) =>
                      handleStageClick(g.id as any, st.key, st.label, e)
                    }
                    className={`w-full text-left p-2 rounded-lg flex items-center justify-between gap-2.5 transition-all ${
                      st.status
                        ? 'bg-emerald-950/30 border border-emerald-500/40 text-emerald-200'
                        : 'bg-slate-900/60 border border-slate-800/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {st.status ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-600 shrink-0" />
                      )}
                      <span className={`text-[11px] ${st.status ? 'line-through text-slate-400' : ''}`}>
                        {st.label}
                      </span>
                    </div>
                    <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-slate-950 text-slate-400">
                      {st.status ? 'DONE' : 'TAP TO LOG'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* FINANCIAL UPDATES AND ADJUSTMENTS PANEL */}
      <div className="p-5 bg-gradient-to-br from-slate-950 to-slate-900 rounded-xl border border-amber-500/50 space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-amber-400" />
            <div>
              <h4 className="text-sm font-black text-white uppercase tracking-wider">
                Financial Updates & Adjustment Center
              </h4>
              <p className="text-[11px] text-slate-400">
                Log Monzo Flex payment clearance, update Stock & Shares ISA, and adjust weekly pots.
              </p>
            </div>
          </div>
          <span className="text-[10px] text-amber-300 font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
            AUTO-SYNCED
          </span>
        </div>

        {/* HOUSE DEPOSIT 3-ACCOUNT ISA BREAKDOWN (My LISA, Husband's LISA, My Cash ISA) */}
        {(() => {
          const bd = state.houseDepositBreakdown || {
            myLifetimeIsa: Math.round(state.depositCapital * 0.42),
            husbandLifetimeIsa: Math.round(state.depositCapital * 0.37),
            myCashIsa: Math.max(
              0,
              state.depositCapital -
                Math.round(state.depositCapital * 0.42) -
                Math.round(state.depositCapital * 0.37)
            ),
          };
          const totalDep = state.depositCapital;
          const targetDep = state.depositTarget || 25000;
          const depPct = targetDep > 0 ? ((totalDep / targetDep) * 100).toFixed(0) : '56';
          return (
            <div className="p-4 bg-slate-900/95 rounded-xl border border-purple-500/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-purple-300 uppercase tracking-wider">
                    🏦 House Deposit Saved Breakdown (£{totalDep.toLocaleString()} / £{targetDep.toLocaleString()})
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                    ✓ {depPct}% — ON PLANNED TARGET
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">
                  Auto-sums into Total Deposit Capital
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-950 border border-purple-500/30">
                  <label className="text-[10px] text-purple-300 font-bold uppercase block mb-1">
                    My Lifetime ISA (£)
                  </label>
                  <input
                    type="number"
                    step="50"
                    min="0"
                    value={bd.myLifetimeIsa}
                    onChange={(e) =>
                      hook.updateHouseDepositBreakdown(
                        Math.max(0, parseFloat(e.target.value) || 0),
                        bd.husbandLifetimeIsa,
                        bd.myCashIsa
                      )
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:border-purple-400 focus:outline-none"
                  />
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-cyan-500/30">
                  <label className="text-[10px] text-cyan-300 font-bold uppercase block mb-1">
                    Husband&apos;s Lifetime ISA (£)
                  </label>
                  <input
                    type="number"
                    step="50"
                    min="0"
                    value={bd.husbandLifetimeIsa}
                    onChange={(e) =>
                      hook.updateHouseDepositBreakdown(
                        bd.myLifetimeIsa,
                        Math.max(0, parseFloat(e.target.value) || 0),
                        bd.myCashIsa
                      )
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-emerald-500/30">
                  <label className="text-[10px] text-emerald-300 font-bold uppercase block mb-1">
                    My Cash ISA (£)
                  </label>
                  <input
                    type="number"
                    step="50"
                    min="0"
                    value={bd.myCashIsa}
                    onChange={(e) =>
                      hook.updateHouseDepositBreakdown(
                        bd.myLifetimeIsa,
                        bd.husbandLifetimeIsa,
                        Math.max(0, parseFloat(e.target.value) || 0)
                      )
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          );
        })()}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          {/* OPTION 1: LOG MONZO FLEX AS CLEARED */}
          <div className="p-4 bg-slate-900 rounded-xl border border-rose-500/40 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-rose-400 font-bold uppercase text-[11px] flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-rose-400" />
                  1. Monzo Flex Clearance
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    state.monzoFlexClearedThisMonth
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  }`}
                >
                  {state.monzoFlexClearedThisMonth ? 'CLEARED' : 'DUE £200'}
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Monthly Monzo Flex installment: <strong>£{(state.personalBills['Monzo Flex'] ?? 200).toFixed(2)}</strong>.
              </p>
              {state.monzoFlexLastClearedDate && (
                <p className="text-[10px] text-slate-400 mt-1">
                  Last marked cleared: <span className="text-emerald-400">{state.monzoFlexLastClearedDate}</span>
                </p>
              )}
            </div>

            <button
              onClick={handleMonzoToggle}
              className={`w-full py-2.5 px-3 rounded-xl font-bold font-mono text-xs transition-all flex items-center justify-center gap-2 ${
                state.monzoFlexClearedThisMonth
                  ? 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
                  : 'bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-400 hover:to-rose-500 text-white shadow-[0_0_15px_rgba(244,63,94,0.3)] active:scale-95'
              }`}
            >
              {state.monzoFlexClearedThisMonth ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>CLEARED FOR MONTH (TAP TO REVERT)</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-white" />
                  <span>MARK MONZO FLEX CLEARED</span>
                </>
              )}
            </button>
          </div>

          {/* OPTION 2: UPDATE PENSION & S&S ISA CONTRIBUTIONS */}
          <div className="p-4 bg-slate-900 rounded-xl border border-blue-500/40 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-blue-400 font-bold uppercase text-[11px] flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-blue-400" />
                  2. Pension & S&S ISA Contributions
                </span>
                <span className="text-[10px] font-bold text-blue-300">
                  Active: £{hook.pensionCalculations.activeWeeklyInflow}/wk
                </span>
              </div>
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-slate-400 text-[11px]">Combined Balance:</span>
                <span className="text-xl font-black text-white">
                  £{hook.pensionCalculations.totalPensionCurrent.toLocaleString()}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Pre-House: £{state.pension?.stocksIsaWeekly || 25} ISA + £{state.pension?.workplacePensionWeekly || 82} Work (5%+5%). Post-House: £{state.pension?.stocksIsaTargetPostHouse || 100} ISA + £{hook.pensionCalculations.workplacePostHouseWeekly} Work (10%+5% max match).
              </p>
            </div>

            {isEditingIsa ? (
              <form onSubmit={handleSaveIsaUpdate} className="space-y-2 pt-1 border-t border-slate-800">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">ISA Balance (£)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={newIsaBalance}
                      onChange={(e) => setNewIsaBalance(parseFloat(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-1.5 text-white font-bold text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">ISA Weekly (£/wk)</label>
                    <input
                      type="number"
                      value={newIsaWeekly}
                      onChange={(e) => setNewIsaWeekly(parseFloat(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-1.5 text-white font-bold text-xs"
                      required
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-1.5 bg-blue-500 hover:bg-blue-400 text-black font-bold text-[11px] rounded-lg transition-colors"
                  >
                    SAVE PENSION / ISA
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingIsa(false)}
                    className="px-2 py-1.5 bg-slate-800 text-slate-300 text-[11px] rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setIsEditingIsa(true)}
                className="w-full py-2.5 px-3 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/50 text-blue-300 rounded-xl font-bold font-mono text-xs transition-all flex items-center justify-center gap-1.5"
              >
                <span>EDIT PENSION / ISA CONTRIBUTION</span>
              </button>
            )}
          </div>

          {/* OPTION 3: POT UPDATES OR ADJUSTMENTS */}
          <div className="p-4 bg-slate-900 rounded-xl border border-cyan-500/40 space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-cyan-400 font-bold uppercase text-[11px] flex items-center gap-1.5">
                  <PieChart className="w-4 h-4 text-cyan-400" />
                  3. Pot Updates & Adjustments
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  {Object.keys(state.pots).length} POTS
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mb-1">
                Total weekly pot allocations: <strong>£{hook.finances.totalPots.toFixed(2)}/wk</strong>.
              </p>
              <p className="text-[10px] text-slate-400">
                Adjust any pot below using quick +/- delta chips or direct edits.
              </p>
            </div>

            <button
              onClick={() => setIsAddingPot(!isAddingPot)}
              className="w-full py-2.5 px-3 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 rounded-xl font-bold font-mono text-xs transition-all flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAddingPot ? 'CANCEL NEW POT' : 'CREATE NEW CUSTOM POT'}</span>
            </button>
          </div>
        </div>

        {/* New Pot Form */}
        {isAddingPot && (
          <form
            onSubmit={handleAddCustomPot}
            className="p-3 bg-slate-950 rounded-xl border border-cyan-500/30 flex flex-col sm:flex-row items-center gap-3 animate-fade-in text-xs font-mono"
          >
            <input
              type="text"
              placeholder="Pot Name (e.g. Technology Pot, Car Insurance)"
              value={newPotName}
              onChange={(e) => setNewPotName(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-2 text-white text-xs focus:border-cyan-400 focus:outline-none"
              required
            />
            <input
              type="number"
              placeholder="Weekly Amount (£)"
              value={newPotAmount}
              onChange={(e) => setNewPotAmount(e.target.value)}
              className="w-32 bg-slate-900 border border-slate-700 rounded-lg p-2 text-white text-xs focus:border-cyan-400 focus:outline-none"
              required
            />
            <button
              type="submit"
              className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-lg text-xs"
            >
              ADD POT
            </button>
          </form>
        )}

        {/* All Weekly Pots List with 1-Tap Adjustments */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold">
            Live Pots Maintenance & Quick Adjustments
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto custom-scrollbar pr-1">
            {Object.entries(state.pots).map(([potName, amount]) => (
              <div
                key={potName}
                className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex flex-col justify-between space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 font-bold truncate text-[11px]">{potName}</span>
                  <span className="text-cyan-300 font-bold font-mono">£{amount.toFixed(2)}</span>
                </div>

                {/* 1-Tap Quick Delta Buttons */}
                <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-800/80">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => adjustPotDelta(potName, -10)}
                      disabled={amount <= 0}
                      className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-rose-400 border border-slate-800 rounded text-[10px] font-bold"
                      title="-£10"
                    >
                      -£10
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustPotDelta(potName, -5)}
                      disabled={amount <= 0}
                      className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-rose-400 border border-slate-800 rounded text-[10px] font-bold"
                      title="-£5"
                    >
                      -£5
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => adjustPotDelta(potName, +5)}
                      className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 rounded text-[10px] font-bold"
                      title="+£5"
                    >
                      +£5
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustPotDelta(potName, +10)}
                      className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 rounded text-[10px] font-bold"
                      title="+£10"
                    >
                      +£10
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustPotDelta(potName, +25)}
                      className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-cyan-400 border border-slate-800 rounded text-[10px] font-bold"
                      title="+£25"
                    >
                      +£25
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
