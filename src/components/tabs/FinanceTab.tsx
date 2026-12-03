import React, { useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import {
  CreditCard,
  Layers,
  Shield,
  Plus,
  Calendar,
  Lock,
  Unlock,
  Sparkles,
  Check,
  Zap,
  Car,
  Home,
  Palmtree,
  Heart,
  PartyPopper,
  Bot,
  TrendingUp,
  Users,
  CheckCircle2,
  ArrowRight,
  ArrowUpRight,
  Flame,
  Wallet,
  Coins,
  RefreshCw,
  X,
  Trash2,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { useToast } from '../toast/ToastContext';
import { PensionForecastCard } from '../finance/PensionForecastCard';
import { TabTrajectoryAndGuideHub } from '../common/TabTrajectoryAndGuideHub';

interface Props {
  hook: AppStateHook;
}

export const FinanceTab: React.FC<Props> = ({ hook }) => {
  const {
    state,
    setState,
    finances,
    property,
    updateEmergencyFund,
    adjustEmergencyFundDelta,
    updatePensionMonthly,
    pensionCalculations,
    markMonzoFlexCleared,
    adjustPotDelta,
    updatePotAmount,
    // Joint Account Secondary Allocation (Emergency Fund)
    toggleJointEmergencyFund,
    updateJointEmergencyFundWeekly,
    bankJointEmergencyFundWeekly,
    // Personal Account Separate Pots (Furniture Vault & Car Vault)
    togglePersonalFurnitureVault,
    updatePersonalFurnitureVaultWeekly,
    bankPersonalFurnitureVaultWeekly,
    updateFurnitureStash,
    adjustFurnitureStashDelta,
    togglePersonalCarVault,
    updatePersonalCarVaultWeekly,
    bankPersonalCarVaultWeekly,
    updateCarVaultBalance,
    adjustCarVaultDelta,
    vault,
    debtReallocation,
    markDebtPaidOff,
    markCreditCardPaidOff,
    reallocateDebtSurplusToDeposit,
    distributeDebtSavingsToDiscretionary,
  } = hook;
  const toast = useToast();

  const pension = state.pension || {
    stocksIsaBalance: 908,
    stocksIsaWeekly: 25,
    stocksIsaTargetPostHouse: 100,
    workplacePensionBalance: 8642,
    workplacePensionWeekly: 82,
    workplaceContributionPct: 5,
    workplaceMatchPct: 5,
    workplaceTargetPctPostHouse: 10,
    history: [],
    lastUpdated: 'Oct 2026',
  };

  const [isUpdatePensionOpen, setIsUpdatePensionOpen] = useState<boolean>(false);
  const [newIsaBalance, setNewIsaBalance] = useState<number>(pension.stocksIsaBalance);
  const [newPensionBalance, setNewPensionBalance] = useState<number>(pension.workplacePensionBalance);
  const [pensionNotes, setPensionNotes] = useState<string>('');
  const [simulatedIncome, setSimulatedIncome] = useState<number>(3705);
  const [overtimeAmount, setOvertimeAmount] = useState<number>(150);

  const [newJointBillName, setNewJointBillName] = useState<string>('');
  const [newJointBillAmount, setNewJointBillAmount] = useState<number>(35);
  const [newPotName, setNewPotName] = useState<string>('');
  const [newPotAmount, setNewPotAmount] = useState<number>(25);
  const [newPersonalBillName, setNewPersonalBillName] = useState<string>('');
  const [newPersonalBillAmount, setNewPersonalBillAmount] = useState<number>(45);

  const handleAddJointBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJointBillName.trim()) return;
    setState((prev) => ({
      ...prev,
      jointBills: {
        ...prev.jointBills,
        [newJointBillName.trim()]: newJointBillAmount,
      },
    }));
    toast.success('Joint Bill Added', `Added "${newJointBillName.trim()}" (£${newJointBillAmount}/mo)`);
    setNewJointBillName('');
  };

  const handleRemoveJointBill = (billName: string) => {
    setState((prev) => {
      const next = { ...prev.jointBills };
      delete next[billName];
      return { ...prev, jointBills: next };
    });
    toast.success('Joint Bill Removed', `Removed "${billName}" from joint bills.`);
  };

  const handleAddPot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPotName.trim()) return;
    setState((prev) => ({
      ...prev,
      pots: {
        ...prev.pots,
        [newPotName.trim()]: newPotAmount,
      },
    }));
    toast.success('Personal Pot Added', `Added "${newPotName.trim()}" (£${newPotAmount}/wk)`);
    setNewPotName('');
  };

  const handleRemovePot = (potName: string) => {
    setState((prev) => {
      const next = { ...prev.pots };
      delete next[potName];
      return { ...prev, pots: next };
    });
    toast.success('Personal Pot Removed', `Removed "${potName}" from weekly personal pots.`);
  };

  const handleAddPersonalBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPersonalBillName.trim()) return;
    setState((prev) => ({
      ...prev,
      personalBills: {
        ...prev.personalBills,
        [newPersonalBillName.trim()]: newPersonalBillAmount,
      },
    }));
    toast.success('Personal Bill / Loan Added', `Added "${newPersonalBillName.trim()}" (£${newPersonalBillAmount}/mo)`);
    setNewPersonalBillName('');
  };

  const handleRemovePersonalBill = (billName: string) => {
    setState((prev) => {
      const next = { ...prev.personalBills };
      delete next[billName];
      return { ...prev, personalBills: next };
    });
    toast.success('Personal Bill / Loan Removed', `Removed "${billName}" from personal bills.`);
  };

  const { isCarSecured = false, isHouseSecured = false, isHouseAndCarSecured = false } = pensionCalculations || {};

  const handlePotChange = (key: string, val: number) => {
    updatePotAmount(key, Math.max(0, val));
  };

  const handleJointBillChange = (key: string, val: number) => {
    setState((prev) => ({
      ...prev,
      jointBills: {
        ...prev.jointBills,
        [key]: val,
      },
    }));
  };

  const handlePersonalBillChange = (key: string, val: number) => {
    setState((prev) => {
      const prevVal = prev.personalBills[key] ?? 0;
      const nextPersonalBills = {
        ...prev.personalBills,
        [key]: val,
      };
      const nextPots: Record<string, number> = { ...prev.pots };
      const isCleared =
        Boolean(prev.paidOffDebts?.[key]) ||
        (key.includes('Credit Card') && Boolean(prev.creditCardCleared));

      // When an active personal debt amount changes, sync the weekly delta into the Personal Bills Pot
      if (!isCleared && (key.includes('Credit Card') || key === 'Loan' || key === 'Monzo Flex')) {
        const deltaWeekly = (val - prevVal) / 4.333;
        const currentPBP = prev.pots['Personal Bills Pot'] ?? 174;
        nextPots['Personal Bills Pot'] = Math.max(15, Math.round((currentPBP + deltaWeekly) * 100) / 100);
      }

      return {
        ...prev,
        personalBills: nextPersonalBills,
        pots: nextPots,
      };
    });
  };

  const handlePensionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updatePensionMonthly(newIsaBalance, newPensionBalance, pensionNotes);
    setIsUpdatePensionOpen(false);
    setPensionNotes('');
    toast.success(
      'Pension Balances Updated',
      `Recorded combined total: £${(newIsaBalance + newPensionBalance).toLocaleString()}`
    );
  };

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-6 pb-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-amber-400" />
            Financial Engine, Staged Pots & Long-Term Wealth
          </h2>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Staged Bill & Pot Evolutions (Travel ➔ Car Running Costs, Rent ➔ Mortgage, Holiday & Date Night Unlocks), £3k Pre-Move Emergency Fund, and Age 63 Pension Engine.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 font-mono text-xs">
          <div className="px-3 py-1.5 bg-slate-900/90 rounded-xl border border-cyan-500/40 flex items-center gap-2 shadow-[0_0_10px_rgba(0,242,255,0.1)]">
            <span className="text-slate-400">Gross Household:</span>
            <span className="font-bold text-cyan-300 digital-text-neon text-xs sm:text-sm">
              £{(705 + state.transferHusband).toFixed(2)}/wk
            </span>
            <span className="text-[10px] text-slate-500">
              (£{Math.round(((705 + state.transferHusband) * 52) / 12).toLocaleString()}/mo)
            </span>
          </div>

          <div className="px-3 py-1.5 bg-slate-900/90 rounded-xl border border-emerald-500/40 flex items-center gap-2 shadow-[0_0_10px_rgba(16,185,129,0.1)]">
            <span className="text-slate-400">Joint Account Inflow:</span>
            <span className="font-bold text-emerald-400 digital-text-neon text-xs sm:text-sm">
              £{finances.totalWeeklyJoint.toFixed(2)}/wk
            </span>
            <span className="text-[10px] text-slate-500">
              (£{finances.totalMonthlyJoint.toFixed(0)}/mo)
            </span>
          </div>

          <div className="px-3 py-1.5 bg-slate-900/90 rounded-xl border border-purple-500/40 flex items-center gap-2 shadow-[0_0_10px_rgba(168,85,247,0.1)]">
            <span className="text-slate-400">House Deposit Surplus:</span>
            <span className="font-bold text-purple-300 digital-text-neon text-xs sm:text-sm">
              £{finances.weeklyJointSurplus.toFixed(2)}/wk
            </span>
            <span className="text-[10px] text-slate-500">
              (£{finances.monthlyJointSurplus.toFixed(0)}/mo)
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Trajectory & Detailed Logic Guide Hub */}
      <TabTrajectoryAndGuideHub tab="finance" hook={hook} />

      {/* Financial Lifecycle Stages Progression & Tab Transformation System */}
      <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-4 font-mono text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-amber-400" />
            Lifecycle Stages & Tab Transitions (Tap Any Stage to Transition & Auto-Sync All Tabs)
          </span>
          <span className="text-[10px] font-bold text-amber-300">
            {state.currentLifecycleStage === 'stage4_long_term_wealth'
              ? 'STAGE 4: WEALTH & LIFESTYLE SUPERCHARGE ACTIVE'
              : state.currentLifecycleStage === 'stage3_house_with_car'
              ? 'STAGE 3: HOUSE & CAR SECURED · HOLIDAY, DATE NIGHTS & PENSION UNLOCKED'
              : state.currentLifecycleStage === 'stage2_pre_house_with_car'
              ? 'STAGE 2: CAR SECURED · TRAVEL POT ➔ CAR RUNNING COSTS + £3K EMERGENCY FUND'
              : 'STAGE 1: DEBT BURNDOWN & BASELINE POTS'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            {
              id: 'stage1_pre_house_pre_car' as const,
              title: 'Stage 1: Pre-House & Car',
              sub: 'Debt Burndown & Baseline Pots',
              desc: `Clear £600 Monzo Flex, Travel Pot (£58/wk), Rent (£578/mo), £${pension.stocksIsaWeekly}/wk ISA + £${pension.workplacePensionWeekly}/wk pension.`,
              tabsTransform: 'Mobility: DVSA Pipeline & 1p/4p Car Vault | Property: £25k Deposit Sprint | Finance: Rent & Travel Pot',
              activeClass: 'bg-amber-500/20 border-amber-400 text-white shadow-[0_0_12px_rgba(245,158,11,0.2)]',
              badgeColor: 'text-amber-300',
            },
            {
              id: 'stage2_pre_house_with_car' as const,
              title: 'Stage 2: Car Secured',
              sub: 'Car Running Costs & £3k Shield',
              desc: 'Travel Pot evolves to Car Running Costs (£65/wk), Monzo Flex cleared (£0), £25k Deposit Sprint + £3,000 Emergency Fund.',
              tabsTransform: 'Mobility ➔ Car Maintenance & Upkeep Hub | Property ➔ £25k + £3k Shield & AIP | Finance ➔ Car Running Costs',
              activeClass: 'bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_12px_rgba(6,182,212,0.2)]',
              badgeColor: 'text-cyan-300',
            },
            {
              id: 'stage3_house_with_car' as const,
              title: 'Stage 3: House Secured',
              sub: 'Mortgage, Holidays & Pension ⚡',
              desc: 'Rent ➔ Mortgage (£895/mo), Holiday Fund (£60/wk) & Date Nights (£40/wk) unlock + 10%+5% Pension Supercharge (£223/wk)!',
              tabsTransform: 'Property ➔ Homeowner Mortgage & Equity Hub | Finance ➔ Mortgage, Holiday/Date Pots & Pension Supercharge',
              activeClass: 'bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_12px_rgba(16,185,129,0.2)]',
              badgeColor: 'text-emerald-300',
            },
            {
              id: 'stage4_long_term_wealth' as const,
              title: 'Stage 4: Long-Term Wealth',
              sub: 'Age 63 Compound & FIRE Engine',
              desc: `£3k Furniture Stash deployed, £${pensionCalculations.weeklyPensionPostHouse}/wk pension inflow + Holiday Fund, Date Nights & Expanded Entertainment.`,
              tabsTransform: 'Property & Mobility: Settled Asset Hubs | Finance & Analytics: Age 63 FIRE & 25% Tax-Free Lump Sum Engine',
              activeClass: 'bg-purple-500/20 border-purple-400 text-white shadow-[0_0_12px_rgba(168,85,247,0.25)]',
              badgeColor: 'text-purple-300',
            },
          ].map((stg, idx) => {
            const isCurrent = state.currentLifecycleStage === stg.id;
            const stageOrder = [
              'stage1_pre_house_pre_car',
              'stage2_pre_house_with_car',
              'stage3_house_with_car',
              'stage4_long_term_wealth',
            ];
            const currentIdx = stageOrder.indexOf(state.currentLifecycleStage);
            const isUnlockedOrCompleted = idx <= currentIdx;

            return (
              <button
                key={stg.id}
                type="button"
                onClick={() => {
                  hook.setLifecycleStage(stg.id, true);
                  toast.success(
                    `Transitioned to ${stg.title}`,
                    `All tabs evolved: ${stg.tabsTransform}`
                  );
                }}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                  isCurrent
                    ? stg.activeClass
                    : isUnlockedOrCompleted
                    ? 'bg-slate-950/90 border-emerald-500/40 text-slate-200 hover:border-emerald-400'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-[9px] font-bold uppercase ${stg.badgeColor}`}>
                      {isCurrent ? '★ ACTIVE STAGE' : isUnlockedOrCompleted ? '✓ COMPLETED' : `STAGE ${idx + 1}`}
                    </span>
                    {isUnlockedOrCompleted ? (
                      <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                    )}
                  </div>
                  <strong className="text-xs text-white block">{stg.title}</strong>
                  <span className="text-[10px] text-slate-300 font-bold block mt-0.5">{stg.sub}</span>
                  <span className="text-[10px] text-slate-400 block mt-1 leading-relaxed">{stg.desc}</span>
                </div>
                <div className="mt-2 pt-2 border-t border-slate-800/80 text-[9px] text-cyan-300/90">
                  <strong className="text-white block mb-0.5">What Each Tab Becomes:</strong>
                  {stg.tabsTransform}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* SIMPLIFIED INCOME SCENARIOS & ACCURATE LIVE BASELINE */}
      <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-amber-400 space-y-4 font-mono text-xs">
        {(() => {
          const liveGrossWeekly = finances.weeklyWage + state.transferHusband;
          const liveGrossMonthly = Math.round(liveGrossWeekly * 4.333);
          const liveMonthlyPots = Math.round(finances.totalPots * 4.333);
          const liveMonthlyJointBills = Math.round(finances.totalMonthlyJointBills);
          const liveMonthlyPersonalBills = Math.round(finances.totalMonthlyPersonalBills);
          const liveMonthlyDepositSurplus = Math.round(finances.monthlyJointSurplus);
          const liveMonthlyPension = Math.round(pensionCalculations.activeMonthlyInflow);

          // In 1-Income Safeguard (£705/wk wage, Husband £0/wk), non-essential pots (Entertainment, Holiday, Date Nights, Driving)
          // and savings are trimmed so your £705/wk covers £326.56/wk joint bills + £231/wk personal bills + £58/wk travel + £15/wk reduced Entertainment
          // leaving a positive +£74.44/wk (+£323/mo) surplus instead of negative money.
          const oneIncomeSafeguardPotsMap: Record<string, number> = {};
          Object.entries(state.pots).forEach(([k, v]) => {
            if (k === 'Entertainment') {
              oneIncomeSafeguardPotsMap[k] = Math.min(v, 15);
            } else if (
              k === 'Holiday Fund' ||
              k === 'Date Nights Pot' ||
              k === 'Driving Pot' ||
              k.includes('Car Vault')
            ) {
              oneIncomeSafeguardPotsMap[k] = 0;
            } else {
              oneIncomeSafeguardPotsMap[k] = v;
            }
          });
          const rawOneIncomePots = Object.values(oneIncomeSafeguardPotsMap).reduce((a, b) => a + b, 0);
          const maxPotsForBreakeven = Math.max(0, Math.floor(finances.weeklyWage - finances.weeklyJointBills));
          const oneIncomeWeeklyPots = Math.min(rawOneIncomePots, maxPotsForBreakeven);
          const oneIncomeJointSurplusMonthly = Math.max(
            0,
            Math.round(
              (Math.max(0, finances.weeklyWage - oneIncomeWeeklyPots) * 4.333) -
                finances.totalMonthlyJointBills
            )
          );

          const baselinePotsMap = state.preOneIncomePots || state.pots;
          const baselineWeeklyPots =
            state.transferHusband === 0 && state.preOneIncomePots
              ? Object.values(state.preOneIncomePots).reduce((a, b) => a + b, 0)
              : finances.totalPots;

          const scenarios = [
            {
              id: '1-income',
              label: '1-Income Safeguard',
              sub: `Husband £0/wk · £705/wk Gross · Entertainment Trimmed (£${oneIncomeSafeguardPotsMap['Entertainment'] ?? 15}/wk)`,
              husbandWeekly: 0,
              grossWeekly: finances.weeklyWage,
              grossMonthly: Math.round(finances.weeklyWage * 4.333),
              weeklyPotsUsed: oneIncomeWeeklyPots,
              jointSurplusMonthly: oneIncomeJointSurplusMonthly,
              note: `Savings & discretionary pots reduced (£${oneIncomeWeeklyPots}/wk pots vs £${baselineWeeklyPots}/wk baseline)`,
              badge: state.transferHusband === 0 ? 'ACTIVE' : 'SAFEGUARD',
            },
            {
              id: 'baseline',
              label: 'Current Live Baseline',
              sub: `You £${finances.weeklyWage}/wk + Husband £${state.transferHusband === 0 ? 150 : state.transferHusband}/wk`,
              husbandWeekly: state.transferHusband === 0 ? 150 : state.transferHusband,
              grossWeekly: finances.weeklyWage + (state.transferHusband === 0 ? 150 : state.transferHusband),
              grossMonthly: Math.round(
                (finances.weeklyWage + (state.transferHusband === 0 ? 150 : state.transferHusband)) * 4.333
              ),
              weeklyPotsUsed: baselineWeeklyPots,
              jointSurplusMonthly: Math.round(
                ((Math.max(0, finances.weeklyWage - baselineWeeklyPots) +
                  (state.transferHusband === 0 ? 150 : state.transferHusband)) *
                  4.333) -
                  finances.totalMonthlyJointBills
              ),
              note: `Full baseline pots (£${baselineWeeklyPots}/wk inc. £${baselinePotsMap['Entertainment'] ?? 45}/wk Entertainment)`,
              badge: state.transferHusband > 0 && state.transferHusband <= 200 ? 'LIVE BASELINE' : 'DEFAULT (£150/wk)',
            },
            {
              id: 'overtime-growth',
              label: 'Overtime / Growth',
              sub: 'Household £1,000/wk Gross',
              husbandWeekly: 295,
              grossWeekly: 1000,
              grossMonthly: Math.round(1000 * 4.333),
              weeklyPotsUsed: baselineWeeklyPots,
              jointSurplusMonthly: Math.round(
                ((Math.max(0, finances.weeklyWage - baselineWeeklyPots) + 295) * 4.333) -
                  finances.totalMonthlyJointBills
              ),
              note: 'Accelerated deposit & ISA surplus velocity',
              badge: state.transferHusband >= 250 ? 'ACTIVE' : 'FAST-TRACK',
            },
          ];

          return (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-amber-400" />
                  <div>
                    <h3 className="font-bold text-white text-sm uppercase tracking-wider">
                      Simplified Income Scenarios & Live Baseline Breakdown
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Accurate real-time baseline computed directly from your current spending, joint bills (£{liveMonthlyJointBills}/mo), personal loans/bills (£{liveMonthlyPersonalBills}/mo), and pot allocations (£{finances.totalPots}/wk). In 1-Income Safeguard (£705/wk), discretionary pots (Entertainment) & savings automatically scale down so you never go into minus money.
                    </p>
                  </div>
                </div>
                <div className="px-3 py-1.5 bg-slate-900 rounded-xl border border-amber-500/40 text-amber-300 font-bold">
                  Live Household: £{liveGrossWeekly.toFixed(0)}/wk (£{liveGrossMonthly.toLocaleString()}/mo)
                </div>
              </div>

              {/* Accurate Live Baseline Breakdown Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="p-2 rounded-lg bg-slate-900/90 border border-slate-800/80">
                  <span className="text-[9px] text-slate-400 uppercase block">1. Gross Inflow</span>
                  <strong className="text-xs text-cyan-300 block mt-0.5">
                    £{liveGrossWeekly}/wk
                  </strong>
                  <span className="text-[10px] text-slate-500">£{liveGrossMonthly}/mo</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-900/90 border border-slate-800/80">
                  <span className="text-[9px] text-slate-400 uppercase block">2. Weekly Pots</span>
                  <strong className="text-xs text-amber-300 block mt-0.5">
                    £{finances.totalPots.toFixed(0)}/wk
                  </strong>
                  <span className="text-[10px] text-slate-500">£{liveMonthlyPots}/mo (Entertainment £{state.pots['Entertainment'] ?? 0}/wk)</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-900/90 border border-slate-800/80">
                  <span className="text-[9px] text-slate-400 uppercase block">3. Joint Bills</span>
                  <strong className="text-xs text-purple-300 block mt-0.5">
                    £{finances.weeklyJointBills.toFixed(2)}/wk
                  </strong>
                  <span className="text-[10px] text-slate-500">£{liveMonthlyJointBills}/mo ({Object.keys(state.jointBills).length} bills)</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-900/90 border border-slate-800/80">
                  <span className="text-[9px] text-slate-400 uppercase block">4. Personal Outgoings</span>
                  <strong className="text-xs text-rose-300 block mt-0.5">
                    £{liveMonthlyPersonalBills}/mo{' '}
                    <span className="text-[10px] text-slate-400 font-normal">
                      (£{finances.totalWeeklyPersonalBills.toFixed(0)}/wk)
                    </span>
                  </strong>
                  <span className="text-[10px] text-slate-500">
                    Bills £{Math.round(finances.baseMonthlyPersonalBills)} · Vaults {finances.totalActivePersonalVaultsMonthly > 0 ? `+£${Math.round(finances.totalActivePersonalVaultsMonthly)}/mo` : 'Paused'}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/40 col-span-2 sm:col-span-1">
                  <span className="text-[9px] text-emerald-300 uppercase font-bold block">5. Net Deposit Surplus</span>
                  <strong className="text-xs text-emerald-400 block mt-0.5">
                    £{Math.max(0, finances.weeklyJointSurplus).toFixed(2)}/wk
                  </strong>
                  <span className="text-[10px] text-emerald-300/80">
                    £{Math.max(0, liveMonthlyDepositSurplus)}/mo + £{liveMonthlyPension}/mo Pension
                  </span>
                </div>
              </div>

              {/* 3 Simplified Income Scenario Cards + Compact Overtime Bar */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {scenarios.map((sc) => {
                  const isActive =
                    (sc.id === '1-income' && state.transferHusband === 0) ||
                    (sc.id === 'baseline' && state.transferHusband > 0 && state.transferHusband < 250) ||
                    (sc.id === 'overtime-growth' && state.transferHusband >= 250);

                  return (
                    <div
                      key={sc.id}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between space-y-2.5 transition-all ${
                        isActive
                          ? 'bg-amber-500/15 border-amber-400 text-white shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                          : 'bg-slate-950 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <strong className="text-xs text-white">{sc.label}</strong>
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-slate-900 text-amber-300 border border-amber-500/30">
                            {sc.badge}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 block mb-2">{sc.sub}</span>
                        <div className="space-y-1 text-[10px] border-t border-slate-800/80 pt-2">
                          <div className="flex justify-between">
                            <span className="text-slate-400">Gross Household:</span>
                            <strong className="text-cyan-300">£{sc.grossWeekly}/wk (£{sc.grossMonthly}/mo)</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Fixed Bills + Pots:</span>
                            <span>£{liveMonthlyJointBills}/mo + £{sc.weeklyPotsUsed}/wk</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-emerald-400 font-bold">Net Deposit Surplus:</span>
                            <strong className="text-emerald-300">
                              +£{(sc.jointSurplusMonthly / 4.333).toFixed(2)}/wk (+£{sc.jointSurplusMonthly}/mo)
                            </strong>
                          </div>
                          <div className="text-[9px] text-amber-300/90 pt-1">
                            {sc.note}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (sc.id === '1-income') {
                            setState((prev) => ({
                              ...prev,
                              oneIncomeMode: true,
                              transferHusband: 0,
                              preOneIncomePots: prev.preOneIncomePots || { ...prev.pots },
                              pots: oneIncomeSafeguardPotsMap,
                            }));
                            setSimulatedIncome(sc.grossMonthly);
                            toast.success(
                              'Activated 1-Income Safeguard (£705/wk)',
                              `Trimmed Entertainment (£${oneIncomeSafeguardPotsMap['Entertainment'] ?? 15}/wk) & non-essential pots so all bills are covered with +£${(sc.jointSurplusMonthly / 4.333).toFixed(2)}/wk (+£${sc.jointSurplusMonthly}/mo) positive surplus.`
                            );
                          } else {
                            setState((prev) => ({
                              ...prev,
                              oneIncomeMode: false,
                              transferHusband: sc.husbandWeekly,
                              pots: prev.preOneIncomePots ? { ...prev.preOneIncomePots } : prev.pots,
                              preOneIncomePots: null,
                            }));
                            setSimulatedIncome(sc.grossMonthly);
                            toast.success(
                              `Activated ${sc.label}`,
                              `Household set to £${sc.grossWeekly}/wk (£${sc.grossMonthly}/mo) with full baseline pots restored. Net Deposit Surplus: +£${sc.jointSurplusMonthly}/mo.`
                            );
                          }
                        }}
                        className={`w-full py-1.5 px-3 rounded-lg font-bold text-[10px] uppercase transition-all cursor-pointer ${
                          isActive
                            ? 'bg-amber-400 text-slate-950 font-black'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                        }`}
                      >
                        {isActive ? '✓ Active Scenario' : `Apply ${sc.label}`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Compact Overtime & Husband Contribution Controls */}
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-400" />
                  <span className="text-slate-300 font-bold">Husband Weekly Transfer (£/wk):</span>
                  <input
                    type="number"
                    value={state.transferHusband}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0;
                      setState((prev) => ({
                        ...prev,
                        oneIncomeMode: val === 0,
                        transferHusband: val,
                        pots:
                          val > 0 && prev.preOneIncomePots
                            ? { ...prev.preOneIncomePots }
                            : prev.pots,
                        preOneIncomePots: val > 0 ? null : prev.preOneIncomePots,
                      }));
                    }}
                    className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white font-bold text-xs text-right"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        oneIncomeMode: false,
                        transferHusband: 150,
                        pots: prev.preOneIncomePots ? { ...prev.preOneIncomePots } : prev.pots,
                        preOneIncomePots: null,
                      }))
                    }
                    className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-300 rounded-lg text-[10px] font-bold cursor-pointer"
                  >
                    Reset £150/wk
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-300 font-bold">Quick Overtime Split (£):</span>
                  <input
                    type="number"
                    value={overtimeAmount}
                    onChange={(e) => setOvertimeAmount(parseFloat(e.target.value) || 0)}
                    className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white font-bold text-xs text-right"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const savingsShare = Math.round(overtimeAmount * 0.5);
                      const pensionShare = Math.round(overtimeAmount * 0.3);
                      const treatShare = overtimeAmount - savingsShare - pensionShare;
                      setState((prev) => ({
                        ...prev,
                        depositCapital: prev.depositCapital + savingsShare,
                      }));
                      toast.success(
                        'Overtime Allocated!',
                        `£${overtimeAmount} split: +£${savingsShare} to House Deposit, £${pensionShare} to Pension/ISA, £${treatShare} to Pots.`
                      );
                    }}
                    className="py-1.5 px-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-lg text-[10px] uppercase cursor-pointer"
                  >
                    Allocate Overtime (50% Deposit / 30% ISA / 20% Pots)
                  </button>
                </div>
              </div>
            </>
          );
        })()}
      </div>

      {/* HOUSE DEPOSIT 3-ACCOUNT ISA BREAKDOWN (MY LIFETIME ISA, HUSBAND'S LIFETIME ISA, MY CASH ISA) */}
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
        const totalDeposit = state.depositCapital;
        const targetDeposit = state.depositTarget || 25000;
        const pct = targetDeposit > 0 ? (totalDeposit / targetDeposit) * 100 : 0;

        return (
          <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-purple-500 space-y-3.5 font-mono text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-white text-xs uppercase tracking-wider">
                    House Deposit Saved Breakdown (3 ISA Accounts)
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    ✓ {pct.toFixed(0)}% SAVED (ON PLANNED TARGET)
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Break down your total house deposit across your Lifetime ISA, your husband&apos;s Lifetime ISA, and your Cash ISA.
                </p>
              </div>
              <div className="text-left sm:text-right">
                <span className="text-[10px] text-slate-400 uppercase block">Total House Deposit</span>
                <span className="text-lg font-black text-purple-300">
                  £{totalDeposit.toLocaleString()} / £{targetDeposit.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-950 border border-purple-500/40 space-y-1.5">
                <label className="text-[10px] font-black text-purple-300 uppercase block">
                  1. My Lifetime ISA (£)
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
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-black text-sm focus:border-purple-400 focus:outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-cyan-500/40 space-y-1.5">
                <label className="text-[10px] font-black text-cyan-300 uppercase block">
                  2. Husband&apos;s Lifetime ISA (£)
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
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-black text-sm focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-1.5">
                <label className="text-[10px] font-black text-emerald-300 uppercase block">
                  3. My Cash ISA (£)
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
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-black text-sm focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* £3,000 PRE-MOVE EMERGENCY FUND SHIELD & STAGE TRANSFORMATION STATUS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 font-mono text-xs">
        {/* £3,000 Emergency Fund Tracker (Secured Before Moving Into House) */}
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-emerald-500 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              <div>
                <h3 className="font-bold text-white text-xs uppercase tracking-wider">
                  £3,000 Pre-Move Emergency Fund Shield
                </h3>
                <p className="text-[10px] text-slate-400">
                  Secured once deposit is ready / while house hunting prior to moving into property.
                </p>
              </div>
            </div>
            <span
              className={`text-[10px] font-black px-2.5 py-1 rounded-lg border ${
                (state.emergencyFund || 0) >= property.emergencyFundTarget
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              }`}
            >
              {(state.emergencyFund || 0) >= property.emergencyFundTarget
                ? '✓ £3,000 SECURED'
                : `${property.emergencyFundPct.toFixed(0)}% OF £3K`}
            </span>
          </div>

          <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800 p-0.5">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 rounded-full transition-all duration-500"
              style={{ width: `${property.emergencyFundPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Current Stash: £</span>
              <input
                type="number"
                value={state.emergencyFund || 0}
                onChange={(e) => updateEmergencyFund(parseFloat(e.target.value) || 0)}
                className="w-24 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-white font-bold focus:border-emerald-400 focus:outline-none"
              />
              <span className="text-slate-500">/ £{property.emergencyFundTarget.toLocaleString()}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustEmergencyFundDelta(100)}
                className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-400 rounded-lg font-bold text-[10px]"
              >
                +£100
              </button>
              <button
                type="button"
                onClick={() => adjustEmergencyFundDelta(250)}
                className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-400 rounded-lg font-bold text-[10px]"
              >
                +£250
              </button>
              <button
                type="button"
                onClick={() => {
                  updateEmergencyFund(3000);
                  toast.success('£3,000 Emergency Fund Secured!', 'Pre-move safety buffer locked in.');
                }}
                className="px-2.5 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 rounded-lg font-bold text-[10px]"
              >
                Lock £3k Full
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Pot & Bill Evolution System */}
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-purple-500 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              <div>
                <h3 className="font-bold text-white text-xs uppercase tracking-wider">
                  Smart Stage Budget & Lifestyle Evolutions
                </h3>
                <p className="text-[10px] text-slate-400">
                  Automatic transformations triggered as Car & House milestones are secured.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div
              className={`p-2.5 rounded-xl border flex items-center justify-between ${
                isCarSecured
                  ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <Car className="w-4 h-4 text-cyan-400 shrink-0" />
                <div>
                  <strong className="block text-white text-[11px]">Travel ➔ Car Running Costs</strong>
                  <span className="text-[9px]">
                    {isCarSecured ? 'Active: Car Running Costs Pot' : 'Unlocks when Car is secured'}
                  </span>
                </div>
              </div>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-900">
                {isCarSecured ? 'ACTIVE' : 'STAGE 2'}
              </span>
            </div>

            <div
              className={`p-2.5 rounded-xl border flex items-center justify-between ${
                isHouseSecured
                  ? 'bg-purple-500/10 border-purple-500/40 text-purple-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <Home className="w-4 h-4 text-purple-400 shrink-0" />
                <div>
                  <strong className="block text-white text-[11px]">Rent ➔ Mortgage Bill</strong>
                  <span className="text-[9px]">
                    {isHouseSecured ? 'Active: Homeowner Mortgage' : 'Unlocks when House is secured'}
                  </span>
                </div>
              </div>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-900">
                {isHouseSecured ? 'ACTIVE' : 'STAGE 3'}
              </span>
            </div>

            <div
              className={`p-2.5 rounded-xl border flex items-center justify-between ${
                isHouseAndCarSecured
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <Palmtree className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <strong className="block text-white text-[11px]">Holiday & Date Night Funds</strong>
                  <span className="text-[9px]">
                    {isHouseAndCarSecured
                      ? 'Unlocked: £60 Holiday + £40 Date Nights'
                      : 'Locked until House & Car secured'}
                  </span>
                </div>
              </div>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-900">
                {isHouseAndCarSecured ? 'UNLOCKED' : 'LOCKED'}
              </span>
            </div>

            <div
              className={`p-2.5 rounded-xl border flex items-center justify-between ${
                isHouseAndCarSecured
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <div className="flex items-center gap-2">
                <PartyPopper className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <strong className="block text-white text-[11px]">Expanded Entertainment</strong>
                  <span className="text-[9px]">
                    {isHouseAndCarSecured
                      ? `Expanded to £${state.pots['Entertainment'] || 85}/wk`
                      : `Baseline £${state.pots['Entertainment'] || 45}/wk`}
                  </span>
                </div>
              </div>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-900">
                {isHouseAndCarSecured ? 'EXPANDED' : 'STAGE 3'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* UNIVERSAL DEBTS, LOANS & CREDIT CARD REALLOCATION ENGINE */}
      <div className="p-4 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl flex flex-col gap-3 font-mono text-xs shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border shrink-0 ${
              debtReallocation.isHouseAndCarSecured
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-purple-500/10 border-purple-500/30 text-purple-400'
            }`}>
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-white text-xs uppercase tracking-wide">
                  Debts & Credit Card Reallocation Engine
                </span>
                <span className={`text-[9px] font-black px-2 py-0.5 rounded border uppercase ${
                  debtReallocation.isHouseAndCarSecured
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                }`}>
                  {debtReallocation.isHouseAndCarSecured
                    ? 'PHASE 2: DISCRETIONARY EXPANSION ACTIVE'
                    : 'PHASE 1: MAXIMISE HOUSE SAVINGS ACTIVE'}
                </span>
                {debtReallocation.freedDebtsWeekly > 0 && (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    +£{debtReallocation.freedDebtsWeekly.toFixed(2)}/wk FREED CASH
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                {debtReallocation.isHouseAndCarSecured ? (
                  <>
                    <strong className="text-emerald-300">House & Car Secured:</strong> Freed money from paid-off debts focuses on expanding discretionary pots (Holiday Fund, Date Nights & Entertainment) whilst strictly maintaining a <strong className="text-white">minimum of £100/week towards Stocks & Shares ISA for pension</strong>.
                  </>
                ) : (
                  <>
                    <strong className="text-purple-300">House Not Yet Secured:</strong> Every loan, credit card, and Monzo Flex cleared is automatically reallocated to reduce your personal bills pot and <strong className="text-white">maximise weekly house deposit savings</strong> (+£{finances.weeklyJointSurplus.toFixed(2)}/wk into Rushden £25k deposit).
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!debtReallocation.isHouseAndCarSecured && debtReallocation.freedDebtsWeekly > 0 && (
              <button
                type="button"
                onClick={() => {
                  reallocateDebtSurplusToDeposit(1);
                  toast.success(
                    'Debt Surplus Banked to Deposit! ✓',
                    `Banked +£${Math.round(debtReallocation.freedDebtsWeekly)} directly into your £25,000 House Deposit Capital.`
                  );
                }}
                className="px-3.5 py-2 bg-gradient-to-r from-purple-500 to-emerald-400 hover:from-purple-400 hover:to-emerald-300 text-slate-950 font-black rounded-xl text-[10px] uppercase cursor-pointer flex items-center gap-1.5 shadow-[0_0_15px_rgba(168,85,247,0.3)] active:scale-95 transition-all"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Bank Week's Debt Savings (+£{debtReallocation.freedDebtsWeekly.toFixed(0)})</span>
              </button>
            )}

            {debtReallocation.isHouseAndCarSecured && (
              <button
                type="button"
                onClick={() => {
                  distributeDebtSavingsToDiscretionary();
                  toast.success(
                    'Discretionary Pots Supercharged! 🎉',
                    `Distributed +£${debtReallocation.freedDebtsWeekly.toFixed(2)}/wk: 40% Holiday, 30% Date Nights, 30% Entertainment. Maintained minimum £100/wk S&S ISA!`
                  );
                }}
                className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-[10px] uppercase cursor-pointer flex items-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.3)] active:scale-95 transition-all"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Auto-Distribute to Discretionary Pots</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Debt Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px]">
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-slate-400 text-[10px] block">Active Monthly Debts:</span>
            <strong className="text-white text-xs block mt-0.5">
              £{debtReallocation.activeDebtsMonthly.toLocaleString()}/mo
            </strong>
            <span className="text-[9px] text-slate-500">
              {debtReallocation.activeDebtsMonthly === 0 ? 'All Debts Cleared! ✓' : `${debtReallocation.paidOffDebtsList.length} debt(s) paid off`}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950 border border-emerald-500/30">
            <span className="text-emerald-400 text-[10px] font-bold block">Freed Debt Cashflow:</span>
            <strong className="text-emerald-300 text-xs block mt-0.5">
              +£{debtReallocation.freedDebtsWeekly.toFixed(2)}/wk
            </strong>
            <span className="text-[9px] text-emerald-400/80">
              (+£{debtReallocation.freedDebtsMonthly.toLocaleString()}/mo extra)
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950 border border-purple-500/30">
            <span className="text-purple-300 text-[10px] font-bold block">
              {debtReallocation.isHouseAndCarSecured ? 'Discretionary Pots Weekly:' : 'House Deposit Surplus:'}
            </span>
            <strong className="text-purple-300 text-xs block mt-0.5">
              {debtReallocation.isHouseAndCarSecured
                ? `£${((state.pots['Holiday Fund'] || 60) + (state.pots['Date Nights Pot'] || 40) + (state.pots['Entertainment'] || 85)).toFixed(2)}/wk`
                : `£${finances.weeklyJointSurplus.toFixed(2)}/wk`}
            </strong>
            <span className="text-[9px] text-slate-400">
              {debtReallocation.isHouseAndCarSecured
                ? 'Holiday + Date + Ent'
                : `£${finances.monthlyJointSurplus.toFixed(0)}/mo surplus`}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950 border border-blue-500/30">
            <span className="text-blue-300 text-[10px] font-bold block flex items-center gap-1">
              <Shield className="w-3 h-3 text-blue-400" />
              S&S ISA Pension Gate:
            </span>
            <strong className="text-blue-300 text-xs block mt-0.5">
              £{debtReallocation.isaWeeklyRate}/wk
            </strong>
            <span className="text-[9px] text-blue-400/80">
              {debtReallocation.isHouseAndCarSecured
                ? '✓ Min £100/wk ISA Protected'
                : 'Target £100/wk Post-House'}
            </span>
          </div>
        </div>
      </div>

      {/* 3 Columns: Joint Account, Joint Bills (Rent -> Mortgage), Personal Pots (Travel -> Car Running Costs + Holiday & Date Nights) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Joint Account Engine */}
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-emerald-500 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
                Joint Account Engine
              </h3>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                BILLS & DEPOSIT SURPLUS
              </span>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Your Transfer to Joint (£/wk) [Auto]</label>
                <input
                  type="number"
                  disabled
                  value={finances.youTransfer.toFixed(2)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-bold opacity-80 cursor-not-allowed"
                />
                <span className="text-[9px] text-slate-500 block mt-0.5">£705 wage minus £{Object.values(state.pots).reduce((a, b) => a + b, 0)} personal pots</span>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Husband Transfer to Joint (£/wk)</label>
                <input
                  type="number"
                  value={state.transferHusband}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      transferHusband: parseFloat(e.target.value) || 0,
                    }))
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-bold focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div className="p-3 bg-slate-950/90 rounded-xl border border-emerald-500/30 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-300 text-[11px]">Total Joint Account Transfer:</span>
                  <span className="text-emerald-400 font-bold text-sm">
                    £{finances.totalWeeklyJoint.toFixed(2)}/wk (£{finances.totalMonthlyJoint.toFixed(2)}/mo)
                  </span>
                </div>
                <div className="flex justify-between items-center text-[10px] text-slate-400">
                  <span>- Joint Fixed Bills Paid:</span>
                  <span className="text-purple-300 font-bold">-£{finances.weeklyJointBills.toFixed(2)}/wk (-£{finances.totalMonthlyJointBills.toFixed(2)}/mo)</span>
                </div>
                <div className="flex justify-between items-center text-[10px] text-slate-400">
                  <span>= Joint Surplus Available:</span>
                  <span className="text-slate-200 font-bold">£{finances.grossWeeklyJointSurplus.toFixed(2)}/wk</span>
                </div>

                {/* Secondary Joint Allocations (Emergency & Furniture) */}
                <div className="pt-1 border-t border-slate-800/80 space-y-1 text-[10px]">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Shield className="w-3 h-3 text-emerald-400" />
                      £3k Emergency Shield:
                    </span>
                    <span className={finances.emergencyFundExcluded ? 'text-slate-500' : 'text-emerald-300 font-bold'}>
                      {finances.emergencyFundExcluded ? 'Paused (Priority #1)' : `-£${finances.activeJointEmergencyFundWeekly.toFixed(2)}/wk`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Home className="w-3 h-3 text-amber-400" />
                      £3k Furniture Vault:
                    </span>
                    <span className={finances.furnitureVaultExcluded ? 'text-slate-500' : 'text-amber-300 font-bold'}>
                      {finances.furnitureVaultExcluded ? 'Paused (Priority #1)' : `-£${finances.activeJointFurnitureVaultWeekly.toFixed(2)}/wk`}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center text-[11px] pt-1.5 border-t border-slate-800 font-bold">
                  <span className="text-cyan-300">Net Flow ➔ £25k House Deposit:</span>
                  <span className="text-cyan-300 digital-text-neon text-sm">
                    £{finances.netHouseDepositWeeklySurplus.toFixed(2)}/wk (£{finances.netHouseDepositMonthlySurplus.toFixed(2)}/mo)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-[10px] font-mono text-slate-400">
            Split Ratio: {(finances.yourContributionRatio * 100).toFixed(1)}% You /{' '}
            {((1 - finances.yourContributionRatio) * 100).toFixed(1)}% Husband
          </div>
        </div>

        {/* Joint Fixed Bills (Rent automatically becomes Mortgage after House is secured) */}
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-purple-500 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
                Joint Fixed Bills (£/mo)
              </h3>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                {isHouseSecured ? '🏠 MORTGAGE MODE' : '🏢 RENT MODE'}
              </span>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-1 font-mono text-xs">
              {Object.entries(state.jointBills).map(([billName, amount]) => {
                const isHousingKey = billName === 'Rent' || billName === 'Mortgage';
                return (
                  <div
                    key={billName}
                    className={`flex items-center justify-between gap-2 p-1.5 rounded-lg ${
                      isHousingKey ? 'bg-purple-500/10 border border-purple-500/30' : ''
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="text-slate-200 font-bold truncate">{billName}</span>
                      {isHousingKey && (
                        <span className="text-[8px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">
                          {billName === 'Mortgage' ? 'POST-HOUSE' : 'BECOMES MORTGAGE'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-slate-500 text-[11px]">£</span>
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) =>
                          handleJointBillChange(billName, parseFloat(e.target.value) || 0)
                        }
                        className="w-16 bg-slate-950 border border-slate-800 rounded p-1 text-right text-white font-bold focus:border-purple-400 focus:outline-none text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveJointBill(billName)}
                        title="Remove Joint Bill"
                        className="px-1.5 py-1 text-slate-500 hover:text-rose-400 font-bold text-xs"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleAddJointBill} className="mt-3 pt-2 border-t border-slate-800 flex items-center gap-1.5 font-mono">
              <input
                type="text"
                placeholder="New joint bill..."
                value={newJointBillName}
                onChange={(e) => setNewJointBillName(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded p-1 text-white text-xs focus:border-purple-400 focus:outline-none"
              />
              <span className="text-slate-500 text-xs">£</span>
              <input
                type="number"
                value={newJointBillAmount}
                onChange={(e) => setNewJointBillAmount(parseFloat(e.target.value) || 0)}
                className="w-16 bg-slate-950 border border-slate-800 rounded p-1 text-right text-white font-bold text-xs"
              />
              <button
                type="submit"
                className="px-2 py-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 rounded text-[10px] font-bold uppercase"
              >
                + Add
              </button>
            </form>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex justify-between items-center text-xs font-mono font-bold">
            <span className="text-slate-300">Total Monthly Joint Bills:</span>
            <span className="text-purple-400 text-sm">
              £{finances.totalMonthlyJointBills.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Weekly Personal Pots (Includes Travel -> Car Running Costs, Expanded Entertainment, and Stage 3+ Holiday & Date Night Pots) */}
        <div
          id="finance-pots-engine"
          className="hud-panel rounded-2xl p-5 border-t-4 border-t-cyan-500 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
                Weekly Personal Pots (£/wk)
              </h3>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                {isHouseAndCarSecured ? 'LIFESTYLE UNLOCKED' : isCarSecured ? 'CAR COSTS ACTIVE' : 'STAGE 1 POTS'}
              </span>
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto custom-scrollbar pr-1 font-mono text-xs">
              {Object.entries(state.pots)
                .filter(([potName]) => {
                  if (potName === 'Car Running Costs' && !isCarSecured) return false;
                  if (
                    (potName === 'Holiday Fund' || potName === 'Date Nights Pot') &&
                    !isHouseAndCarSecured
                  ) {
                    return false;
                  }
                  return true;
                })
                .map(([potName, amount]) => {
                  const isFurnitureVault = potName === 'Furniture Vault';
                  const isCarVault = potName === 'Car Vault';

                  if (isFurnitureVault || isCarVault) {
                    const isFv = isFurnitureVault;
                    const stash = isFv ? (state.furnitureStash || 0) : finances.carVaultBalance;
                    const target = isFv ? (state.furnitureTarget || 3000) : finances.carVaultTarget;
                    const pct = Math.min(100, (stash / target) * 100);
                    const isPaused = amount <= 0 || (isFv ? finances.furnitureVaultExcluded : finances.carVaultExcluded);
                    const weeklyDefault = isFv
                      ? (finances.furnitureVaultPersonalWeekly || 35)
                      : (finances.carVaultPersonalWeekly || 35);

                    return (
                      <div
                        key={potName}
                        className={`p-2.5 rounded-xl border space-y-2 transition-all ${
                          isPaused
                            ? 'bg-slate-950/70 border-slate-800/80 text-slate-400'
                            : isFv
                            ? 'bg-amber-950/25 border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.1)]'
                            : 'bg-cyan-950/25 border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.1)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isFv ? (
                                <Home className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              ) : (
                                <Car className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              )}
                              <span className="text-white font-bold text-xs">{potName}</span>
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                                  isPaused
                                    ? 'bg-slate-900 text-slate-400 border-slate-700'
                                    : isFv
                                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                    : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                                }`}
                              >
                                {isPaused ? 'PAUSED (£0/wk)' : `ACTIVE (£${amount}/wk)`}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-2">
                              <span>Target: £{target.toLocaleString()}</span>
                              <span>•</span>
                              <span className={isFv ? 'text-amber-300 font-bold' : 'text-cyan-300 font-bold'}>
                                Stash: £{stash.toLocaleString()} ({pct.toFixed(0)}%)
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (isFv) {
                                  togglePersonalFurnitureVault(!isPaused);
                                  toast.info(
                                    !isPaused ? 'Furniture Vault Paused' : 'Furniture Vault Included in Weekly Pots',
                                    !isPaused
                                      ? 'Weekly pot set to £0/wk (paused). Freed £35/wk in personal cashflow.'
                                      : `Weekly pot set to £${weeklyDefault}/wk towards £3k target.`
                                  );
                                } else {
                                  togglePersonalCarVault(!isPaused);
                                  toast.info(
                                    !isPaused ? 'Car Vault Paused' : 'Car Vault Included in Weekly Pots',
                                    !isPaused
                                      ? 'Weekly pot set to £0/wk (paused). Freed £35/wk in personal cashflow.'
                                      : `Weekly pot set to £${weeklyDefault}/wk towards £3k target.`
                                  );
                                }
                              }}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer border ${
                                isPaused
                                  ? isFv
                                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                                    : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/30'
                                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700'
                              }`}
                            >
                              {isPaused ? '▶ Unpause' : '⏸ Pause'}
                            </button>
                            <div className="flex items-center gap-1">
                              <span className="text-slate-500 text-[11px]">£</span>
                              <input
                                type="number"
                                value={amount}
                                onChange={(e) =>
                                  handlePotChange(potName, Math.max(0, parseFloat(e.target.value) || 0))
                                }
                                className="w-14 bg-slate-900 border border-slate-700 rounded p-1 text-right text-white font-bold text-xs"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Progress Bar towards £3k Target */}
                        <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isFv ? 'bg-amber-400' : 'bg-cyan-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        {/* Increment / Decrement adjusters */}
                        <div className="flex items-center justify-between text-[9px] pt-0.5">
                          <span className="text-slate-500">
                            {isPaused ? 'Pot excluded (£0/wk)' : `Diverts £${amount}/wk from personal wage`}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => adjustPotDelta(potName, -10)}
                              disabled={amount <= 0}
                              className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-rose-400 border border-slate-800 rounded font-bold"
                            >
                              -£10
                            </button>
                            <button
                              type="button"
                              onClick={() => adjustPotDelta(potName, +10)}
                              className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 rounded font-bold"
                            >
                              +£10
                            </button>
                            <button
                              type="button"
                              onClick={() => adjustPotDelta(potName, +25)}
                              className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-cyan-400 border border-slate-800 rounded font-bold"
                            >
                              +£25
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const isEvolvedCarPot = potName === 'Car Running Costs' || potName === 'Travel Pot';
                  const isLifestylePot =
                    potName === 'Holiday Fund' ||
                    potName === 'Date Nights Pot' ||
                    potName === 'Entertainment';
                  const isPersonalBillsPot = potName === 'Personal Bills Pot';

                  return (
                    <div
                      key={potName}
                      className={`p-2 rounded-xl border space-y-1.5 ${
                        isLifestylePot && isHouseAndCarSecured
                          ? 'bg-emerald-950/30 border-emerald-500/40'
                          : isEvolvedCarPot && isCarSecured
                          ? 'bg-cyan-950/30 border-cyan-500/40'
                          : isPersonalBillsPot && debtReallocation.freedDebtsWeekly > 0 && !debtReallocation.isHouseAndCarSecured
                          ? 'bg-purple-950/30 border-purple-400/50'
                          : 'bg-slate-950/70 border-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleRemovePot(potName)}
                            title="Remove Pot"
                            className="text-slate-500 hover:text-rose-400 font-bold text-xs shrink-0"
                          >
                            ✕
                          </button>
                          <div>
                            <span className="text-slate-200 font-bold truncate text-[11px] block">
                              {potName}
                            </span>
                            {isPersonalBillsPot && (
                              <span className="text-[9px] text-slate-400 block font-mono">
                                Loan (£{((state.personalBills['Loan'] || 0) / 4.333).toFixed(0)}/wk) • Flex (£{((state.personalBills['Monzo Flex'] || 0) / 4.333).toFixed(0)}/wk) • CC (£{((state.personalBills["0% Credit Card (Feb '27)"] || 0) / 4.333).toFixed(0)}/wk)
                              </span>
                            )}
                            {isPersonalBillsPot && debtReallocation.freedDebtsWeekly > 0 && !debtReallocation.isHouseAndCarSecured && (
                              <span className="text-[9px] text-purple-300 font-bold block">
                                Reduced: +£{debtReallocation.freedDebtsWeekly.toFixed(2)}/wk ➔ House Deposit
                              </span>
                            )}
                            {isLifestylePot && isHouseAndCarSecured && (
                              <span className="text-[9px] text-emerald-300 font-bold block">
                                ★ Discretionary Expansion Focus
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-slate-500 text-[11px]">£</span>
                          <input
                            type="number"
                            value={amount}
                            onChange={(e) =>
                              handlePotChange(potName, parseFloat(e.target.value) || 0)
                            }
                            className="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-right text-white font-bold text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => adjustPotDelta(potName, -10)}
                          disabled={amount <= 0}
                          className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-rose-400 border border-slate-800 rounded text-[9px] font-bold"
                        >
                          -£10
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustPotDelta(potName, +10)}
                          className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 rounded text-[9px] font-bold"
                        >
                          +£10
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustPotDelta(potName, +25)}
                          className="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-cyan-400 border border-slate-800 rounded text-[9px] font-bold"
                        >
                          +£25
                        </button>
                      </div>
                    </div>
                  );
                })}

            </div>

            <form onSubmit={handleAddPot} className="mt-3 pt-2 border-t border-slate-800 flex items-center gap-1.5 font-mono">
              <input
                type="text"
                placeholder="New pot name..."
                value={newPotName}
                onChange={(e) => setNewPotName(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded p-1.5 text-white text-xs focus:border-cyan-400 focus:outline-none"
              />
              <span className="text-slate-500 text-xs">£</span>
              <input
                type="number"
                value={newPotAmount}
                onChange={(e) => setNewPotAmount(parseFloat(e.target.value) || 0)}
                className="w-14 bg-slate-950 border border-slate-800 rounded p-1.5 text-right text-white font-bold text-xs"
              />
              <button
                type="submit"
                className="px-2 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded text-[10px] font-bold uppercase"
              >
                + Add
              </button>
            </form>
            {/* Minimum £100/wk ISA Pension Gate */}
            <div className="mt-3 p-2.5 rounded-xl bg-blue-950/30 border border-blue-500/30 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-400 shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-300 font-bold block">
                    S&S ISA Pension Foundation
                  </span>
                  <span className="text-[9px] text-blue-300">
                    {isHouseAndCarSecured
                      ? '✓ Min £100/wk Maintained (Post-House Supercharge)'
                      : `£${pension.stocksIsaWeekly}/wk (Pre-House Baseline · Target £100/wk)`}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-blue-300 font-black text-sm block">
                  £{isHouseAndCarSecured ? Math.max(100, pension.stocksIsaWeekly) : pension.stocksIsaWeekly}/wk
                </span>
                <span className="text-[9px] text-slate-400">
                  (£{Math.round((isHouseAndCarSecured ? Math.max(100, pension.stocksIsaWeekly) : pension.stocksIsaWeekly) * 52).toLocaleString()}/yr)
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex justify-between items-center text-xs font-mono font-bold">
            <span className="text-slate-300">Total Weekly Pots:</span>
            <span className="text-cyan-400 text-sm">
              £{finances.totalPots.toFixed(2)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              const prompt = `Gemini, please conduct an in-depth Personal Pots & Monzo Budget Audit for Cameron Wingrove in Synergy System:
• Weekly Pots Total: £${finances.totalPots.toFixed(2)}/wk
• Current Pots: ${Object.entries(state.pots).map(([k, v]) => `${k}: £${v}/wk`).join(', ')}
• Joint Account Weekly Transfer: £${finances.youTransfer.toFixed(2)}/wk
• Monzo Flex Cleared: ${state.monzoFlexClearedThisMonth ? 'YES' : 'PENDING'}
• Emergency Fund Shield: £${state.emergencyFund || 0} / £3,000

**Audit Focus**:
1. Optimization recommendations for food, fuel/travel and date pots.
2. Surplus flow into the £25,000 Rushden house deposit fund.
3. Zero-based cashflow friction check for night shift cycles and Monzo Flex burndown.`;
              hook.sendToCoach(prompt);
              toast.success('Initiating Gemini Budget Audit', 'Navigating to chatbot with full budget pots telemetry...');
            }}
            className="w-full mt-3 py-2 px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer text-xs font-mono"
          >
            <Bot className="w-3.5 h-3.5 text-cyan-300" />
            <span>Analyse with Gemini Chatbot</span>
          </button>
        </div>
      </div>

      {/* JOINT ACCOUNT SAVINGS ALLOCATIONS: EMERGENCY FUND & FURNITURE VAULT */}
      {/* ========================================================================= */}
      {/* 1. JOINT ACCOUNT ALLOCATION: £3,000 PRE-MOVE EMERGENCY SHIELD (YOU + HUSBAND) */}
      {/* ========================================================================= */}
      <div
        id="finance-joint-savings-allocations"
        className="p-5 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl flex flex-col gap-4 font-mono text-xs shadow-xl"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/40 text-emerald-300">
              <Shield className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-white text-sm uppercase tracking-wide">
                  Joint Account Allocation: £3,000 Pre-Move Emergency Shield
                </span>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-slate-800 text-emerald-300 border border-emerald-500/40 uppercase">
                  JOINT FUNDED (YOU + HUSBAND)
                </span>
                {finances.totalActiveJointSecondaryWeekly > 0 ? (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    £{finances.totalActiveJointSecondaryWeekly.toFixed(2)}/wk ACTIVE JOINT ALLOCATION
                  </span>
                ) : (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40">
                    PAUSED — 100% JOINT SURPLUS TO £25K HOUSE DEPOSIT
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                Tied directly to your <strong className="text-white">Joint Account</strong> (funded jointly between You and your Husband). When paused, 100% of joint surplus flows unhindered into the £25,000 House Deposit sprint.
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-right shrink-0">
            <span className="text-[10px] text-slate-400 block uppercase">Net Flow to £25k Deposit</span>
            <span className="text-base font-black text-cyan-300">
              £{finances.netHouseDepositWeeklySurplus.toFixed(2)}/wk
            </span>
            <span className="text-[10px] text-slate-500 block">
              (£{finances.netHouseDepositMonthlySurplus.toFixed(0)}/mo)
            </span>
          </div>
        </div>

        {/* Dedicated Joint Emergency Shield Card */}
        <div
          className={`p-4 rounded-xl border flex flex-col justify-between space-y-3.5 transition-all ${
            finances.emergencyFundExcluded
              ? 'bg-slate-950/70 border-slate-800 text-slate-400'
              : 'bg-emerald-950/20 border-emerald-500/40 text-slate-200 shadow-[0_0_15px_rgba(16,185,129,0.1)]'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                <strong className="text-white text-xs uppercase">
                  £3,000 Pre-Move Emergency Shield Buffer
                </strong>
              </div>
              <span
                className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase ${
                  finances.emergencyFundExcluded
                    ? 'bg-slate-900 text-slate-400 border-slate-700'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                }`}
              >
                {finances.emergencyFundExcluded ? 'PAUSED / EXCLUDED' : 'ACTIVE IN JOINT ACCOUNT'}
              </span>
            </div>

            {/* Progress Bar & Balances */}
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-400">Shield Balance:</span>
                <span className="text-emerald-300 font-bold">
                  £{(state.emergencyFund || 0).toLocaleString()} / £{(state.emergencyFundTarget || 3000).toLocaleString()}{' '}
                  ({property.emergencyFundPct.toFixed(1)}%)
                </span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${property.emergencyFundPct}%` }}
                />
              </div>
              <div className="flex items-center justify-end gap-1 pt-1">
                <button
                  type="button"
                  onClick={() => adjustEmergencyFundDelta(-50)}
                  className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800 text-[9px]"
                >
                  -£50
                </button>
                <button
                  type="button"
                  onClick={() => adjustEmergencyFundDelta(50)}
                  className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 text-[9px] font-bold"
                >
                  +£50
                </button>
                <button
                  type="button"
                  onClick={() => adjustEmergencyFundDelta(100)}
                  className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-slate-800 text-[9px] font-bold"
                >
                  +£100
                </button>
              </div>
            </div>

            {/* Toggle: Include in Joint vs Exclude (Priority #1 House Deposit) */}
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400 uppercase">Joint Account Status:</span>
              <button
                type="button"
                onClick={() => {
                  const next = !finances.emergencyFundExcluded;
                  toggleJointEmergencyFund(next);
                  if (next) {
                    toast.info(
                      'Emergency Fund Paused from Joint',
                      '100% of joint surplus now flows directly to the £25k House Deposit sprint (Priority #1).'
                    );
                  } else {
                    toast.success(
                      'Emergency Fund Included in Joint',
                      `Allocating £${finances.emergencyFundJointWeekly}/wk from joint transfers to build the £3k buffer.`
                    );
                  }
                }}
                className={`px-3 py-1.5 rounded-lg font-bold text-[10px] uppercase transition-all cursor-pointer border ${
                  finances.emergencyFundExcluded
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                    : 'bg-emerald-500 text-slate-950 border-emerald-400 hover:bg-emerald-400 font-black'
                }`}
              >
                {finances.emergencyFundExcluded
                  ? '⏸ Paused (Not Priority #1) · Tap to Include'
                  : '✓ Included in Joint Account (£' + finances.emergencyFundJointWeekly + '/wk)'}
              </button>
            </div>

            {/* Weekly Contribution & Joint Breakdown when Included */}
            {!finances.emergencyFundExcluded ? (
              <div className="mt-3 space-y-2 p-3 bg-slate-950/80 rounded-xl border border-emerald-500/30">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[10px] text-emerald-300 font-bold uppercase">
                    Joint Weekly Allocation:
                  </label>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-500 text-xs">£</span>
                    <input
                      type="number"
                      min="0"
                      step="5"
                      value={finances.emergencyFundJointWeekly}
                      onChange={(e) =>
                        updateJointEmergencyFundWeekly(Math.max(0, parseFloat(e.target.value) || 0))
                      }
                      className="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-right text-white font-bold text-xs focus:border-emerald-400 focus:outline-none"
                    />
                    <span className="text-slate-500 text-[10px]">/wk</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1 text-[9px]">
                  <button
                    type="button"
                    onClick={() =>
                      updateJointEmergencyFundWeekly(
                        Math.max(0, finances.emergencyFundJointWeekly - 5)
                      )
                    }
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
                  >
                    -£5
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateJointEmergencyFundWeekly(finances.emergencyFundJointWeekly + 5)
                    }
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
                  >
                    +£5
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateJointEmergencyFundWeekly(finances.emergencyFundJointWeekly + 10)
                    }
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
                  >
                    +£10
                  </button>
                </div>

                {/* Joint Contributor Share Breakdown */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[10px]">
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 block text-[9px]">Your Joint Input:</span>
                    <strong className="text-cyan-300 block text-xs">
                      £{finances.emergencyFundUserWeekly.toFixed(2)}/wk
                    </strong>
                    <span className="text-[9px] text-slate-500">
                      ({(finances.yourContributionRatio * 100).toFixed(0)}% joint share)
                    </span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 block text-[9px]">Husband Joint Input:</span>
                    <strong className="text-emerald-300 block text-xs">
                      £{finances.emergencyFundHusbandWeekly.toFixed(2)}/wk
                    </strong>
                    <span className="text-[9px] text-slate-500">
                      ({((1 - finances.yourContributionRatio) * 100).toFixed(0)}% joint share)
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1">
                  <span>Target Velocity:</span>
                  <span className="text-emerald-300 font-bold">
                    ~
                    {Math.ceil(
                      Math.max(
                        0,
                        (state.emergencyFundTarget || 3000) - (state.emergencyFund || 0)
                      ) / Math.max(1, finances.emergencyFundJointWeekly)
                    )}{' '}
                    weeks to complete shield
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                <span className="text-amber-300 font-bold block mb-1">
                  ⏸ Paused — Zero Joint Deductions
                </span>
                Emergency fund contributions are currently excluded so 100% of your joint surplus accelerates the £25,000 Rushden house deposit.
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                bankJointEmergencyFundWeekly();
                toast.success(
                  'Banked Weekly Joint Emergency Fund! ✓',
                  `Logged +£${finances.emergencyFundJointWeekly} to Emergency Fund (You: £${finances.emergencyFundUserWeekly.toFixed(2)} | Husband: £${finances.emergencyFundHusbandWeekly.toFixed(2)}).`
                );
              }}
              className="w-full py-2 px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold uppercase transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400" />
              <span>Bank Week's Joint Allocation (+£{finances.emergencyFundJointWeekly.toFixed(0)})</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. PERSONAL ACCOUNT POTS: £3,000 FURNITURE VAULT & £3,000 CAR VAULT       */}
      {/* (100% PERSONAL MONEY — INDEPENDENT OF JOINT ACCOUNT)                      */}
      {/* ========================================================================= */}
      <div
        id="finance-personal-vaults-allocations"
        className="p-5 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-amber-500/30 rounded-2xl flex flex-col gap-4 font-mono text-xs shadow-xl"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500/20 to-purple-500/20 border border-amber-500/40 text-amber-300">
              <Wallet className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-white text-sm uppercase tracking-wide">
                  Personal Account Pots: £3,000 Furniture Vault & £3,000 Car Vault
                </span>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase">
                  100% PERSONAL FUNDED (0% FROM JOINT)
                </span>
                {finances.totalActivePersonalVaultsWeekly > 0 ? (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                    £{finances.totalActivePersonalVaultsWeekly.toFixed(2)}/wk ACTIVE PERSONAL ALLOCATION
                  </span>
                ) : (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                    PAUSED FROM PERSONAL OUTGOINGS
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                Both pots come <strong className="text-white">strictly out of your Personal Account money</strong> (never from the Joint Account). Each is a dedicated pot with a <strong className="text-amber-300">£3,000 target</strong> that you can choose to include in or exclude from your personal bills & outgoings as and when needed.
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-right shrink-0">
            <span className="text-[10px] text-slate-400 block uppercase">Active Personal Outgoings</span>
            <span className="text-base font-black text-amber-300">
              £{finances.totalActivePersonalVaultsWeekly.toFixed(2)}/wk
            </span>
            <span className="text-[10px] text-slate-500 block">
              (£{finances.totalActivePersonalVaultsMonthly.toFixed(0)}/mo)
            </span>
          </div>
        </div>

        {/* 2 Interactive Side-by-Side Cards: Furniture Vault (£3k) & Car Vault (£3k) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card A: £3,000 Furniture Vault (Personal Pot) */}
          <div
            className={`p-4 rounded-xl border flex flex-col justify-between space-y-3.5 transition-all ${
              finances.furnitureVaultExcluded
                ? 'bg-slate-950/70 border-slate-800 text-slate-400'
                : 'bg-amber-950/20 border-amber-500/40 text-slate-200 shadow-[0_0_15px_rgba(245,158,11,0.1)]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Home className="w-4 h-4 text-amber-400" />
                  <strong className="text-white text-xs uppercase">
                    1. £3,000 Furniture Vault (Personal Pot)
                  </strong>
                </div>
                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase ${
                    finances.furnitureVaultExcluded
                      ? 'bg-slate-900 text-slate-400 border-slate-700'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {finances.furnitureVaultExcluded ? 'PAUSED / EXCLUDED' : 'ACTIVE IN PERSONAL'}
                </span>
              </div>

              {/* Progress Bar & Balances */}
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-400">Furniture Stash:</span>
                  <span className="text-amber-300 font-bold">
                    £{(state.furnitureStash || 0).toLocaleString()} / £{(state.furnitureTarget || 3000).toLocaleString()}{' '}
                    ({property.furniturePct.toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${property.furniturePct}%` }}
                  />
                </div>
                <div className="flex items-center justify-end gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => adjustFurnitureStashDelta(-50)}
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800 text-[9px]"
                  >
                    -£50
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustFurnitureStashDelta(50)}
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-amber-400 border border-slate-800 text-[9px] font-bold"
                  >
                    +£50
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustFurnitureStashDelta(100)}
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-800 text-[9px] font-bold"
                  >
                    +£100
                  </button>
                </div>
              </div>

              {/* Toggle: Include in Personal Outgoings vs Exclude */}
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-400 uppercase">Personal Pot Status:</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = !finances.furnitureVaultExcluded;
                    togglePersonalFurnitureVault(next);
                    if (next) {
                      toast.info(
                        'Furniture Vault Paused from Personal Outgoings',
                        'Excluded from personal spending. Zero impact on Joint Account.'
                      );
                    } else {
                      toast.success(
                        'Furniture Vault Included in Personal Outgoings',
                        `Allocating £${finances.furnitureVaultPersonalWeekly}/wk from personal account towards the £3k target.`
                      );
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold text-[10px] uppercase transition-all cursor-pointer border ${
                    finances.furnitureVaultExcluded
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                      : 'bg-amber-400 text-slate-950 border-amber-300 hover:bg-amber-300 font-black'
                  }`}
                >
                  {finances.furnitureVaultExcluded
                    ? '⏸ Paused · Tap to Include in Weekly Pots'
                    : '✓ Included in Weekly Pots (£' + finances.furnitureVaultPersonalWeekly + '/wk)'}
                </button>
              </div>

              {/* Weekly Contribution when Included */}
              {!finances.furnitureVaultExcluded ? (
                <div className="mt-3 space-y-2 p-3 bg-slate-950/80 rounded-xl border border-amber-500/30">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[10px] text-amber-300 font-bold uppercase">
                      Personal Weekly Contribution:
                    </label>
                    <div className="flex items-center gap-1">
                      <span className="text-slate-500 text-xs">£</span>
                      <input
                        type="number"
                        min="0"
                        step="5"
                        value={finances.furnitureVaultPersonalWeekly}
                        onChange={(e) =>
                          updatePersonalFurnitureVaultWeekly(Math.max(0, parseFloat(e.target.value) || 0))
                        }
                        className="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-right text-white font-bold text-xs focus:border-amber-400 focus:outline-none"
                      />
                      <span className="text-slate-500 text-[10px]">/wk</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1 text-[9px]">
                    <button
                      type="button"
                      onClick={() =>
                        updatePersonalFurnitureVaultWeekly(
                          Math.max(0, finances.furnitureVaultPersonalWeekly - 5)
                        )
                      }
                      className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
                    >
                      -£5
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updatePersonalFurnitureVaultWeekly(finances.furnitureVaultPersonalWeekly + 5)
                      }
                      className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
                    >
                      +£5
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updatePersonalFurnitureVaultWeekly(finances.furnitureVaultPersonalWeekly + 10)
                      }
                      className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
                    >
                      +£10
                    </button>
                  </div>

                  <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                    <span>Target Velocity:</span>
                    <span className="text-amber-300 font-bold">
                      ~
                      {Math.ceil(
                        Math.max(
                          0,
                          (state.furnitureTarget || 3000) - (state.furnitureStash || 0)
                        ) / Math.max(1, finances.furnitureVaultPersonalWeekly)
                      )}{' '}
                      weeks to complete £3,000 stash
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                  <span className="text-amber-300 font-bold block mb-1">
                    ⏸ Paused — £0/wk Personal Deduction
                  </span>
                  Furniture vault is excluded from your personal outgoings. Zero impact on Joint Surplus or bills.
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  bankPersonalFurnitureVaultWeekly();
                  toast.success(
                    'Banked Personal Furniture Vault! ✓',
                    `Logged +£${finances.furnitureVaultPersonalWeekly} from Personal Account into Furniture Stash.`
                  );
                }}
                className="w-full py-2 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[10px] font-bold uppercase transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-amber-400" />
                <span>Bank Week's Personal Allocation (+£{finances.furnitureVaultPersonalWeekly.toFixed(0)})</span>
              </button>
            </div>
          </div>

          {/* Card B: £3,000 Car Vault (Personal Pot) */}
          <div
            className={`p-4 rounded-xl border flex flex-col justify-between space-y-3.5 transition-all ${
              finances.carVaultExcluded
                ? 'bg-slate-950/70 border-slate-800 text-slate-400'
                : 'bg-cyan-950/20 border-cyan-500/40 text-slate-200 shadow-[0_0_15px_rgba(6,182,212,0.1)]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Car className="w-4 h-4 text-cyan-400" />
                  <strong className="text-white text-xs uppercase">
                    2. £3,000 Car Vault (Personal Pot)
                  </strong>
                </div>
                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase ${
                    finances.carVaultExcluded
                      ? 'bg-slate-900 text-slate-400 border-slate-700'
                      : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  }`}
                >
                  {finances.carVaultExcluded ? 'PAUSED / EXCLUDED' : 'ACTIVE IN PERSONAL'}
                </span>
              </div>

              {/* Progress Bar & Balances */}
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-400">Car Vault Balance:</span>
                  <span className="text-cyan-300 font-bold">
                    £{finances.carVaultBalance.toLocaleString()} / £{finances.carVaultTarget.toLocaleString()}{' '}
                    ({finances.carVaultPct.toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-cyan-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${finances.carVaultPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-end gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => adjustCarVaultDelta(-50)}
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800 text-[9px]"
                  >
                    -£50
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustCarVaultDelta(50)}
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-cyan-400 border border-slate-800 text-[9px] font-bold"
                  >
                    +£50
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustCarVaultDelta(100)}
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-800 text-[9px] font-bold"
                  >
                    +£100
                  </button>
                </div>
              </div>

              {/* Toggle: Include in Personal Outgoings vs Exclude */}
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-400 uppercase">Personal Pot Status:</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = !finances.carVaultExcluded;
                    togglePersonalCarVault(next);
                    if (next) {
                      toast.info(
                        'Car Vault Paused from Personal Outgoings',
                        'Excluded from personal spending. Zero impact on Joint Account.'
                      );
                    } else {
                      toast.success(
                        'Car Vault Included in Personal Outgoings',
                        `Allocating £${finances.carVaultPersonalWeekly}/wk from personal account towards the £3k target.`
                      );
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold text-[10px] uppercase transition-all cursor-pointer border ${
                    finances.carVaultExcluded
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/30'
                      : 'bg-cyan-400 text-slate-950 border-cyan-300 hover:bg-cyan-300 font-black'
                  }`}
                >
                  {finances.carVaultExcluded
                    ? '⏸ Paused · Tap to Include in Weekly Pots'
                    : '✓ Included in Weekly Pots (£' + finances.carVaultPersonalWeekly + '/wk)'}
                </button>
              </div>

              {/* Weekly Contribution when Included */}
              {!finances.carVaultExcluded ? (
                <div className="mt-3 space-y-2 p-3 bg-slate-950/80 rounded-xl border border-cyan-500/30">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[10px] text-cyan-300 font-bold uppercase">
                      Personal Weekly Contribution:
                    </label>
                    <div className="flex items-center gap-1">
                      <span className="text-slate-500 text-xs">£</span>
                      <input
                        type="number"
                        min="0"
                        step="5"
                        value={finances.carVaultPersonalWeekly}
                        onChange={(e) =>
                          updatePersonalCarVaultWeekly(Math.max(0, parseFloat(e.target.value) || 0))
                        }
                        className="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-right text-white font-bold text-xs focus:border-cyan-400 focus:outline-none"
                      />
                      <span className="text-slate-500 text-[10px]">/wk</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1 text-[9px]">
                    <button
                      type="button"
                      onClick={() =>
                        updatePersonalCarVaultWeekly(
                          Math.max(0, finances.carVaultPersonalWeekly - 5)
                        )
                      }
                      className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
                    >
                      -£5
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updatePersonalCarVaultWeekly(finances.carVaultPersonalWeekly + 5)
                      }
                      className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
                    >
                      +£5
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updatePersonalCarVaultWeekly(finances.carVaultPersonalWeekly + 10)
                      }
                      className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
                    >
                      +£10
                    </button>
                  </div>

                  <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                    <span>Target Velocity:</span>
                    <span className="text-cyan-300 font-bold">
                      ~
                      {Math.ceil(
                        Math.max(
                          0,
                          finances.carVaultTarget - finances.carVaultBalance
                        ) / Math.max(1, finances.carVaultPersonalWeekly)
                      )}{' '}
                      weeks to complete £3,000 target
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                  <span className="text-cyan-300 font-bold block mb-1">
                    ⏸ Paused — £0/wk Personal Deduction
                  </span>
                  Car vault is excluded from your personal outgoings. Zero impact on Joint Surplus or bills.
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  bankPersonalCarVaultWeekly();
                  toast.success(
                    'Banked Personal Car Vault! ✓',
                    `Logged +£${finances.carVaultPersonalWeekly} from Personal Account into Car Vault.`
                  );
                }}
                className="w-full py-2 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold uppercase transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-cyan-400" />
                <span>Bank Week's Personal Allocation (+£{finances.carVaultPersonalWeekly.toFixed(0)})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Priority Rule Callout */}
        <div className="p-3 bg-slate-950/90 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] text-slate-400">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong className="text-white">Strict Funding Separation Rule:</strong> Emergency Shield is Joint (You + Husband). Furniture Vault & Car Vault are 100% Personal (funded by you). Pausing either personal pot frees cash in your personal account with zero conflict on joint bills or the house deposit.
            </span>
          </div>
          <span className="text-cyan-300 font-bold whitespace-nowrap">
            Personal Outgoings: £{finances.totalActivePersonalVaultsWeekly.toFixed(2)}/wk
          </span>
        </div>
      </div>
      <div id="finance-pension-forecast">
        <PensionForecastCard hook={hook} />
      </div>

      {/* MONTHLY PENSION STATEMENT LOGGING & CHECK-IN HISTORY */}
      <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-blue-500 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-400" />
              <h3 className="font-bold text-white text-sm uppercase tracking-wider font-mono">
                Monthly Pension Statement Check-in Log
              </h3>
            </div>
            <p className="text-[11px] text-slate-400 font-mono mt-0.5">
              Log monthly balance statements from your S&S ISA and Workplace Pension provider.
            </p>
          </div>

          <button
            onClick={() => setIsUpdatePensionOpen(!isUpdatePensionOpen)}
            className="px-3.5 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/50 text-blue-300 font-mono text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
          >
            <Plus className="w-3.5 h-3.5 text-blue-400" />
            <span>{isUpdatePensionOpen ? 'Close Update' : 'Log Monthly Pension Update'}</span>
          </button>
        </div>

        {isUpdatePensionOpen && (
          <form
            onSubmit={handlePensionSubmit}
            className="p-4 bg-slate-900 rounded-xl border border-blue-500/40 space-y-4 animate-fade-in font-mono text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-bold text-white text-xs uppercase flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-400" />
                Log Monthly Pension Statement Balances
              </span>
              <span className="text-[10px] text-slate-400">Monthly Update Mode</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">
                  Stocks & Shares ISA Latest Balance (£)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={newIsaBalance}
                  onChange={(e) => setNewIsaBalance(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-bold focus:border-blue-400 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">
                  Workplace Pension Latest Balance (£)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={newPensionBalance}
                  onChange={(e) => setNewPensionBalance(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-bold focus:border-blue-400 focus:outline-none"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-slate-400 block mb-1">Monthly Notes (Optional)</label>
                <input
                  type="text"
                  value={pensionNotes}
                  onChange={(e) => setPensionNotes(e.target.value)}
                  placeholder="e.g. October monthly check-in: ISA dividend reinvested, workplace contribution regular."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white focus:border-blue-400 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-blue-500 hover:bg-blue-400 text-black font-bold font-mono text-xs rounded-xl transition-all uppercase tracking-wider shadow-[0_0_15px_rgba(59,130,246,0.3)]"
            >
              SAVE MONTHLY PENSION UPDATE
            </button>
          </form>
        )}

        <div className="space-y-2 pt-2 border-t border-slate-800 font-mono text-xs">
          <span className="text-[10px] text-slate-400 uppercase tracking-widest block">
            Monthly Check-in Log History
          </span>
          <div className="space-y-2 max-h-36 overflow-y-auto custom-scrollbar pr-1">
            {pension.history && pension.history.length > 0 ? (
              pension.history.map((entry) => (
                <div
                  key={entry.id}
                  className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="text-white font-bold block">{entry.date}</span>
                    <span className="text-[10px] text-slate-500">{entry.notes || 'Monthly log'}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-blue-300 font-bold block">
                      £{entry.totalCombined.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      ISA: £{entry.stocksIsaBalance} • Work: £{entry.workplacePensionBalance}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-3 text-slate-500 text-center text-xs">No monthly updates logged yet.</div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section: Personal Bills/Debt & Proportional Split */}
      <div id="finance-monzo-flex" className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-rose-500 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-slate-800 pb-2">
              <div>
                <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-rose-400" />
                  Debts, Loans & Monthly Personal Bills
                </h3>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                  Your active monthly personal commitments: fixed loans, 0% credit card and recurring subscriptions.
                </p>
              </div>
              <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                debtReallocation.isHouseAndCarSecured
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-purple-500/20 text-purple-300 border-purple-500/30'
              }`}>
                {debtReallocation.isHouseAndCarSecured ? '➔ Discretionary Routing' : '➔ House Savings Maximiser'}
              </span>
            </div>

            {/* Core Debts (Loan, Monzo Flex, 0% Credit Card) */}
            <div className="space-y-2 font-mono text-xs">
              {/* 1. Loan (£282/mo) */}
              {(() => {
                const isPaidOff = Boolean(state.paidOffDebts?.['Loan']) || (state.personalBills['Loan'] === 0);
                const originalMonthly = state.paidOffDebts?.['Loan']?.originalMonthly || 282;
                const weeklyEquivalent = (originalMonthly / 4.333).toFixed(2);
                return (
                  <div className={`p-2.5 rounded-xl border transition-all ${
                    isPaidOff
                      ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <strong className="text-white text-xs">Personal Loan</strong>
                          {isPaidOff ? (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                              PAID OFF ✓ (+£{weeklyEquivalent}/wk)
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                              ACTIVE (£{state.personalBills['Loan'] ?? 282}/mo)
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {isPaidOff
                            ? debtReallocation.isHouseAndCarSecured
                              ? `£${originalMonthly}/mo freed (+£${weeklyEquivalent}/wk) focused on Discretionary Pots.`
                              : `£${originalMonthly}/mo freed (+£${weeklyEquivalent}/wk) reallocated directly into £25k House Deposit!`
                            : `£282/mo fixed burndown installment (£65.08/wk in Personal Bills pot).`}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isPaidOff && (
                          <div className="flex items-center gap-1 mr-1">
                            <span className="text-slate-500 text-[10px]">£</span>
                            <input
                              type="number"
                              value={state.personalBills['Loan'] ?? 282}
                              onChange={(e) => handlePersonalBillChange('Loan', parseFloat(e.target.value) || 0)}
                              className="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-right text-white font-bold text-xs"
                            />
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const next = !isPaidOff;
                            markDebtPaidOff('Loan', next, originalMonthly);
                            if (next) {
                              toast.success(
                                'Personal Loan Paid Off! ✓',
                                debtReallocation.isHouseAndCarSecured
                                  ? `Freed +£${weeklyEquivalent}/wk for Holiday & Date Nights while locking £100/wk S&S ISA.`
                                  : `Freed +£${weeklyEquivalent}/wk automatically reallocated to maximise your House Deposit!`
                              );
                            } else {
                              toast.info('Personal Loan Reopened', 'Restored to active personal bills.');
                            }
                          }}
                          className={`px-2.5 py-1.5 rounded-lg font-bold text-[10px] uppercase transition-all cursor-pointer ${
                            isPaidOff
                              ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                          }`}
                        >
                          {isPaidOff ? 'Revert to Active' : 'Mark Paid Off ✓'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 2. Monzo Flex (£200/mo) */}
              {(() => {
                const isPaidOff = Boolean(state.paidOffDebts?.['Monzo Flex']) || (state.personalBills['Monzo Flex'] === 0);
                const originalMonthly = state.paidOffDebts?.['Monzo Flex']?.originalMonthly || (state.personalBills['Monzo Flex'] > 0 ? state.personalBills['Monzo Flex'] : 200);
                const weeklyEquivalent = (originalMonthly / 4.333).toFixed(2);
                return (
                  <div className={`p-2.5 rounded-xl border transition-all ${
                    isPaidOff
                      ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <strong className="text-white text-xs">Monzo Flex</strong>
                          {isPaidOff ? (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                              PAID OFF ✓ (+£{weeklyEquivalent}/wk)
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                              ACTIVE (£{state.personalBills['Monzo Flex'] ?? 200}/mo)
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {isPaidOff
                            ? debtReallocation.isHouseAndCarSecured
                              ? `£${originalMonthly}/mo freed (+£${weeklyEquivalent}/wk). Deducted from Personal Bills Pot (now £${state.pots['Personal Bills Pot']}/wk) to expand Discretionary Pots.`
                              : `£${originalMonthly}/mo worked out as £${weeklyEquivalent}/wk taken off Personal Bills Pot (reduced to £${state.pots['Personal Bills Pot']}/wk) ➔ boosted weekly Joint Surplus to £${finances.weeklyJointSurplus.toFixed(2)}/wk for £25k House Deposit!`
                            : `Monthly £${state.personalBills['Monzo Flex'] ?? 200} clearance payment due 25th (£${((state.personalBills['Monzo Flex'] ?? 200) / 4.333).toFixed(2)}/wk in Personal Bills Pot of £${state.pots['Personal Bills Pot'] ?? 139}/wk).`}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isPaidOff && (
                          <div className="flex items-center gap-1 mr-1">
                            <span className="text-slate-500 text-[10px]">£</span>
                            <input
                              type="number"
                              value={state.personalBills['Monzo Flex'] ?? 200}
                              onChange={(e) => handlePersonalBillChange('Monzo Flex', parseFloat(e.target.value) || 0)}
                              className="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-right text-white font-bold text-xs"
                            />
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const next = !isPaidOff;
                            markDebtPaidOff('Monzo Flex', next, originalMonthly);
                            if (next) {
                              toast.success(
                                'Monzo Flex Cleared! ✓',
                                `Worked out as £${weeklyEquivalent}/wk (£${originalMonthly}/mo) taken off your Personal Bills Pot, increasing weekly Joint Surplus to £${finances.weeklyJointSurplus.toFixed(2)}/wk for £25k House Deposit!`
                              );
                            } else {
                              toast.info('Monzo Flex Reopened', `Restored to active bills. Added +£${weeklyEquivalent}/wk back into Personal Bills Pot.`);
                            }
                          }}
                          className={`px-2.5 py-1.5 rounded-lg font-bold text-[10px] uppercase transition-all cursor-pointer ${
                            isPaidOff
                              ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                          }`}
                        >
                          {isPaidOff ? 'Revert to Active' : 'Mark Paid Off ✓'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 3. 0% Credit Card (£3,500 Target Milestone) */}
              {(() => {
                const isCleared = Boolean(state.creditCardCleared) || Boolean(state.paidOffDebts?.["0% Credit Card (Feb '27)"]);
                const originalMonthly =
                  state.paidOffDebts?.["0% Credit Card (Feb '27)"]?.originalMonthly ||
                  (state.personalBills["0% Credit Card (Feb '27)"] > 0
                    ? state.personalBills["0% Credit Card (Feb '27)"]
                    : 150);
                const currentMonthly = state.personalBills["0% Credit Card (Feb '27)"] ?? 150;
                const monthlyToDisplay = isCleared ? originalMonthly : currentMonthly;
                const weeklyEquivalent = (monthlyToDisplay / 4.333).toFixed(2);
                const balance = state.creditCardBalance || 3500;
                const monthsToPayoff = monthlyToDisplay > 0 ? Math.ceil(balance / monthlyToDisplay) : 0;

                return (
                  <div className={`p-2.5 rounded-xl border transition-all ${
                    isCleared
                      ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
                      : 'bg-slate-950 border-amber-500/30 text-amber-200'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-white text-xs">0% Credit Card (£3,500)</strong>
                          {isCleared ? (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                              CLEARED FOR MORTGAGE ✓ (+£{weeklyEquivalent}/wk)
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              ACTIVE (£{currentMonthly}/mo • £{weeklyEquivalent}/wk)
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {isCleared
                            ? debtReallocation.isHouseAndCarSecured
                              ? `£${originalMonthly}/mo freed (+£${weeklyEquivalent}/wk). Deducted from Personal Bills Pot (now £${state.pots['Personal Bills Pot']}/wk) to expand Discretionary Pots.`
                              : `£${originalMonthly}/mo worked out as £${weeklyEquivalent}/wk taken off Personal Bills Pot (reduced to £${state.pots['Personal Bills Pot']}/wk) ➔ boosted weekly Joint Surplus to £${finances.weeklyJointSurplus.toFixed(2)}/wk for £25k House Deposit!`
                            : `Repaying £${currentMonthly}/mo (£${weeklyEquivalent}/wk counted in Personal Bills Pot of £${state.pots['Personal Bills Pot'] ?? 174}/wk). Balance £${balance.toLocaleString()} clears in ~${monthsToPayoff} months (by Feb '27).`}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {!isCleared && (
                          <div className="flex items-center gap-1 mr-1">
                            <span className="text-slate-500 text-[10px]">£</span>
                            <input
                              type="number"
                              min="0"
                              step="10"
                              value={currentMonthly}
                              onChange={(e) =>
                                handlePersonalBillChange(
                                  "0% Credit Card (Feb '27)",
                                  parseFloat(e.target.value) || 0
                                )
                              }
                              className="w-16 bg-slate-900 border border-amber-500/40 rounded p-1 text-right text-white font-bold text-xs focus:ring-1 focus:ring-amber-400 focus:outline-none"
                              title="Monthly repayment amount to pay off credit card"
                            />
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handlePersonalBillChange(
                                    "0% Credit Card (Feb '27)",
                                    Math.max(0, currentMonthly - 25)
                                  )
                                }
                                className="px-1 py-0.5 text-[9px] bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded text-slate-300 cursor-pointer"
                                title="Decrease by £25/month"
                              >
                                -25
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handlePersonalBillChange(
                                    "0% Credit Card (Feb '27)",
                                    currentMonthly + 25
                                  )
                                }
                                className="px-1 py-0.5 text-[9px] bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded text-slate-300 cursor-pointer"
                                title="Increase by £25/month"
                              >
                                +25
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handlePersonalBillChange(
                                    "0% Credit Card (Feb '27)",
                                    currentMonthly + 50
                                  )
                                }
                                className="px-1 py-0.5 text-[9px] bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded text-slate-300 cursor-pointer"
                                title="Increase by £50/month"
                              >
                                +50
                              </button>
                            </div>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const next = !isCleared;
                            markCreditCardPaidOff(next, currentMonthly > 0 ? currentMonthly : 150);
                            if (next) {
                              toast.success(
                                '0% Credit Card Cleared! ✓',
                                `Worked out as £${weeklyEquivalent}/wk (£${currentMonthly}/mo) taken off your Personal Bills Pot, increasing weekly Joint Surplus to £${finances.weeklyJointSurplus.toFixed(2)}/wk for £25k House Deposit!`
                              );
                            } else {
                              toast.info(
                                '0% Credit Card Reopened',
                                `Restored to active monthly repayment (£${monthlyToDisplay}/mo). Added +£${weeklyEquivalent}/wk back into Personal Bills Pot.`
                              );
                            }
                          }}
                          className={`px-2.5 py-1.5 rounded-lg font-bold text-[10px] uppercase transition-all cursor-pointer ${
                            isCleared
                              ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700'
                              : 'bg-amber-400 hover:bg-amber-300 text-slate-950 font-black shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                          }`}
                        >
                          {isCleared ? 'Revert to Active' : 'Mark Cleared ✓'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Other Personal Bills (Subscriptions etc) */}
              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold">
                  Subscriptions & Operating Personal Bills:
                </span>
                {Object.entries(state.personalBills)
                  .filter(([name]) => name !== 'Loan' && name !== 'Monzo Flex' && !name.includes('Credit Card'))
                  .map(([billName, amount]) => (
                    <div key={billName} className="flex items-center justify-between gap-2 p-1.5 bg-slate-950/80 rounded-lg border border-slate-800/80">
                      <span className="text-slate-300 truncate font-bold text-[11px]">{billName}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-500 text-[10px]">£</span>
                        <input
                          type="number"
                          step="0.01"
                          value={amount}
                          onChange={(e) => handlePersonalBillChange(billName, parseFloat(e.target.value) || 0)}
                          className="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-right text-white font-bold text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemovePersonalBill(billName)}
                          title="Remove Bill"
                          className="px-1 text-slate-500 hover:text-rose-400 font-bold text-xs"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <form onSubmit={handleAddPersonalBill} className="mt-3 pt-2 border-t border-slate-800 flex items-center gap-1.5 font-mono">
              <input
                type="text"
                placeholder="New debt or personal bill..."
                value={newPersonalBillName}
                onChange={(e) => setNewPersonalBillName(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded p-1.5 text-white text-xs focus:border-rose-400 focus:outline-none"
              />
              <span className="text-slate-500 text-xs">£</span>
              <input
                type="number"
                value={newPersonalBillAmount}
                onChange={(e) => setNewPersonalBillAmount(parseFloat(e.target.value) || 0)}
                className="w-16 bg-slate-950 border border-slate-800 rounded p-1.5 text-right text-white font-bold text-xs"
              />
              <button
                type="submit"
                className="px-2 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 rounded text-[10px] font-bold uppercase"
              >
                + Add
              </button>
            </form>
          </div>

          <div className="pt-3 border-t border-slate-800 space-y-1.5 font-mono text-xs font-bold">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Total Active Personal Bills & Outgoings:</span>
                <span className="text-rose-400 text-sm">
                  £{finances.totalMonthlyPersonalBills.toFixed(2)}/mo{' '}
                  <span className="text-xs text-slate-400">
                    (£{finances.totalWeeklyPersonalBills.toFixed(2)}/wk)
                  </span>
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 block text-[10px] uppercase">Active Vaults in Bills:</span>
                <span className={`font-black text-sm ${finances.totalActivePersonalVaultsWeekly > 0 ? 'text-amber-300' : 'text-slate-500'}`}>
                  {finances.totalActivePersonalVaultsWeekly > 0
                    ? `+£${finances.totalActivePersonalVaultsWeekly.toFixed(2)}/wk (+£${finances.totalActivePersonalVaultsMonthly.toFixed(0)}/mo)`
                    : '£0.00/wk (Paused)'}
                </span>
              </div>
            </div>
            <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1 border-t border-slate-800/60 font-normal">
              <span>Fixed Debts/Bills: £{finances.baseMonthlyPersonalBills.toFixed(2)}/mo</span>
              <span className={debtReallocation.freedDebtsWeekly > 0 ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                Freed Debt: {debtReallocation.freedDebtsWeekly > 0 ? `+£${debtReallocation.freedDebtsWeekly.toFixed(2)}/wk` : '£0.00'}
              </span>
            </div>
          </div>
        </div>

        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-amber-500 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono mb-3 border-b border-slate-800 pb-2">
              Proportional Split & Personal / Joint Cashflow
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-slate-400 text-[10px] block mb-1">
                  Joint Transfer / wk:
                </span>
                <span className="text-white font-bold text-base">
                  £{finances.youTransfer.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Your Joint Contribution
                </span>
              </div>

              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-slate-400 text-[10px] block mb-1">
                  Active Personal Outgoings:
                </span>
                <span className="text-rose-400 font-bold text-base">
                  £{finances.totalWeeklyPersonalBills.toFixed(2)}/wk
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  £{finances.totalMonthlyPersonalBills.toFixed(0)}/mo (Bills + Vaults)
                </span>
              </div>

              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-slate-400 text-[10px] block mb-1">
                  Net Personal Discretionary / wk:
                </span>
                <span className={`font-bold text-base ${finances.netPersonalDiscretionaryWeekly > 0 ? 'text-emerald-400 digital-text-neon' : 'text-slate-400'}`}>
                  £{finances.netPersonalDiscretionaryWeekly.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  {finances.totalActivePersonalVaultsWeekly > 0
                    ? `After £${finances.totalActivePersonalVaultsWeekly.toFixed(0)}/wk Vaults`
                    : 'Vaults Paused · Max Cash'}
                </span>
              </div>

              <div className="p-3 bg-gradient-to-br from-amber-500/20 to-transparent rounded-xl border border-amber-500/40">
                <span className="text-amber-300 text-[10px] font-bold block mb-1">
                  Joint Surplus ISA / wk:
                </span>
                <span className="text-white font-black text-lg digital-text-gold">
                  £{finances.weeklyJointSurplus.toFixed(2)}
                </span>
                <span className="text-[10px] text-amber-300/80 block mt-0.5">
                  100% to £25k House Deposit
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] font-mono text-slate-400 flex flex-col sm:flex-row justify-between gap-1">
            <span>
              Monthly Joint Surplus: <strong className="text-emerald-400">£{finances.monthlyJointSurplus.toFixed(2)}/mo</strong>
            </span>
            <span>
              Active Vaults in Personal: <strong className="text-amber-300">£{finances.totalActivePersonalVaultsMonthly.toFixed(0)}/mo</strong>
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DEBTS, LOANS & CREDIT CARD REALLOCATION ENGINE (WATERFALL PROTOCOL) */}
      {/* ========================================================================= */}
      <div
        id="finance-debt-reallocation-waterfall"
        className={`hud-panel rounded-2xl p-5 sm:p-6 border-t-4 space-y-5 transition-all ${
          debtReallocation.isHouseAndCarSecured
            ? 'border-t-emerald-500 bg-gradient-to-br from-emerald-950/20 via-slate-950 to-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.1)]'
            : 'border-t-purple-500 bg-gradient-to-br from-purple-950/20 via-slate-950 to-slate-950 shadow-[0_0_20px_rgba(168,85,247,0.1)]'
        }`}
      >
        {/* Dynamic Mode Header */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded border ${
                debtReallocation.isHouseAndCarSecured
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                  : 'bg-purple-500/20 text-purple-300 border-purple-400/50'
              }`}>
                {debtReallocation.isHouseAndCarSecured
                  ? 'PHASE 2: HOUSE & CAR SECURED // DISCRETIONARY WATERFALL'
                  : 'PHASE 1: HOUSE UNSECURED // 100% HOUSE SAVINGS MAXIMISER'}
              </span>
              <span className="text-[10px] text-slate-400">
                · Debt Burndown ➔ Automatic Fund Reallocation
              </span>
            </div>
            <h3 className="font-bold text-white text-base uppercase font-mono tracking-tight flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-cyan-400" />
              Automated Debt Clearance & Capital Reallocation Protocol
            </h3>
            <p className="text-slate-300 text-xs font-mono leading-relaxed">
              {debtReallocation.isHouseAndCarSecured
                ? 'House and car are secured! All freed debt cashflow is now automatically focused on expanding discretionary pots (Holiday Fund, Date Nights Pot & Entertainment) whilst strictly maintaining a minimum of £100/week towards stocks & shares ISA for pension.'
                : 'Whilst house is not secured, any debt paid off (Loan £282/mo, Monzo Flex £200/mo, 0% Credit Card) automatically drops personal bills and routes 100% of freed cashflow directly into joint surplus to maximise your £25,000 house deposit.'}
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs shrink-0">
            <div className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-right">
              <span className="text-[9px] text-slate-400 uppercase block">Freed Debt Flow</span>
              <span className={`font-black text-sm block ${debtReallocation.freedDebtsWeekly > 0 ? 'text-emerald-300' : 'text-slate-400'}`}>
                {debtReallocation.freedDebtsWeekly > 0 ? `+£${debtReallocation.freedDebtsWeekly.toFixed(2)}/wk` : '£0.00/wk'}
              </span>
              <span className="text-[9px] text-slate-500">
                {debtReallocation.freedDebtsWeekly > 0 ? `(+£${debtReallocation.freedDebtsMonthly}/mo)` : 'None cleared yet'}
              </span>
            </div>
          </div>
        </div>

        {/* Phase Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs">
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase block mb-1">
              Active Debt Balance / Mo
            </span>
            <div className="flex items-baseline justify-between">
              <span className={`text-base font-bold ${
                debtReallocation.activeDebtsMonthly === 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}>
                £{debtReallocation.activeDebtsMonthly.toFixed(2)}/mo
              </span>
              <span className="text-[10px] text-slate-500">
                £{(debtReallocation.activeDebtsMonthly / 4.333).toFixed(2)}/wk
              </span>
            </div>
            <span className="text-[9px] text-slate-500 block mt-1">
              {debtReallocation.activeDebtsMonthly === 0 ? 'All debts cleared ✓' : 'Scheduled burndown'}
            </span>
          </div>

          <div className={`p-3.5 rounded-xl border ${
            debtReallocation.isHouseAndCarSecured
              ? 'bg-emerald-950/20 border-emerald-500/30'
              : 'bg-purple-950/20 border-purple-500/30'
          }`}>
            <span className="text-[10px] text-slate-400 uppercase block mb-1">
              Reallocation Target
            </span>
            <span className={`text-base font-bold flex items-center gap-1.5 ${
              debtReallocation.isHouseAndCarSecured ? 'text-emerald-300' : 'text-purple-300'
            }`}>
              {debtReallocation.isHouseAndCarSecured ? (
                <>
                  <Palmtree className="w-4 h-4 text-emerald-400" />
                  <span>Discretionary Pots</span>
                </>
              ) : (
                <>
                  <Home className="w-4 h-4 text-purple-400" />
                  <span>£25k House Deposit</span>
                </>
              )}
            </span>
            <span className="text-[9px] text-slate-400 block mt-1">
              {debtReallocation.isHouseAndCarSecured
                ? 'Holiday, Date Nights & Fun'
                : `Active Surplus: £${finances.weeklyJointSurplus.toFixed(2)}/wk`}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase block mb-1">
              Deposit Time Acceleration
            </span>
            <span className="text-base font-bold text-cyan-300 block">
              {debtReallocation.weeksSavedOnHouseDeposit > 0
                ? `${debtReallocation.weeksSavedOnHouseDeposit} Weeks Saved`
                : 'Baseline Pacing'}
            </span>
            <span className="text-[9px] text-slate-500 block mt-1">
              {debtReallocation.weeksSavedOnHouseDeposit > 0
                ? `~${(debtReallocation.weeksSavedOnHouseDeposit / 4.333).toFixed(1)} months faster to completion`
                : 'Clear debts to accelerate completion'}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-950/30 border border-blue-500/30">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-slate-400 uppercase block">
                S&S ISA Pension Foundation
              </span>
              <Shield className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-base font-bold text-blue-300">
                £{debtReallocation.isHouseAndCarSecured ? Math.max(100, pension.stocksIsaWeekly) : pension.stocksIsaWeekly}/wk
              </span>
              <span className="text-[10px] text-emerald-400 font-bold">
                {debtReallocation.isHouseAndCarSecured ? '✓ MIN £100/WK' : 'Target £100/wk'}
              </span>
            </div>
            <span className="text-[9px] text-blue-300/80 block mt-1">
              £{((debtReallocation.isHouseAndCarSecured ? Math.max(100, pension.stocksIsaWeekly) : pension.stocksIsaWeekly) * 52).toLocaleString()}/yr compound base
            </span>
          </div>
        </div>

        {/* Phase-Specific Visual Engine */}
        {!debtReallocation.isHouseAndCarSecured ? (
          /* ================= PHASE 1 ENGINE: HOUSE DEPOSIT ACCELERATOR ================= */
          <div className="p-4 sm:p-5 rounded-xl bg-slate-900/80 border border-purple-500/30 space-y-4 font-mono text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-400/40">
                  <Home className="w-4 h-4 text-purple-400" />
                </div>
                <div>
                  <h4 className="font-bold text-white text-xs uppercase">
                    Phase 1: House Savings Maximiser (House Not Secured)
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    100% of freed cashflow from cleared debts drops into Joint Surplus to accelerate your £25,000 deposit.
                  </p>
                </div>
              </div>

              {debtReallocation.freedDebtsWeekly > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      reallocateDebtSurplusToDeposit(1);
                      toast.success(
                        'Debt Savings Reallocated to Deposit! ✓',
                        `Channeled 1 week of freed debt cashflow (+£${debtReallocation.freedDebtsWeekly.toFixed(2)}) straight into your House Deposit Capital (£${(state.depositCapital + Math.round(debtReallocation.freedDebtsWeekly)).toLocaleString()}).`
                      );
                    }}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-500 to-emerald-500 hover:from-purple-400 hover:to-emerald-400 text-slate-950 font-black text-[11px] transition-all cursor-pointer shadow-[0_0_12px_rgba(168,85,247,0.3)] flex items-center gap-1.5"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Reallocate +1 Wk Debt Cashflow (+£{debtReallocation.freedDebtsWeekly.toFixed(0)})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      reallocateDebtSurplusToDeposit(4);
                      toast.success(
                        '4 Weeks Debt Savings Reallocated! ✓',
                        `Channeled 4 weeks (+£${(debtReallocation.freedDebtsWeekly * 4).toFixed(0)}) into House Deposit Capital.`
                      );
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-purple-300 border border-purple-500/40 font-bold text-[10px] cursor-pointer"
                  >
                    +4 Wks (+£{(debtReallocation.freedDebtsWeekly * 4).toFixed(0)})
                  </button>
                </div>
              )}
            </div>

            {/* Visual Stream Diagram */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase block">1. Debt Burndown</span>
                <span className="text-white font-bold block text-sm">
                  {debtReallocation.paidOffDebtsList.length} Cleared · {Object.keys(state.personalBills).filter(k => k === 'Loan' || k === 'Monzo Flex').length - debtReallocation.paidOffDebtsList.length} Active
                </span>
                <span className="text-[10px] text-emerald-400 block">
                  +£{debtReallocation.freedDebtsWeekly.toFixed(2)}/wk freed
                </span>
              </div>

              <div className="p-3 rounded-lg bg-purple-950/20 border border-purple-500/30 space-y-1">
                <span className="text-[10px] text-purple-300 uppercase block">2. Automatic Routing</span>
                <span className="text-white font-bold block text-sm">
                  ➔ Joint Weekly Surplus
                </span>
                <span className="text-[10px] text-purple-300 block">
                  Pushed into Joint Account: £{finances.weeklyJointSurplus.toFixed(2)}/wk
                </span>
              </div>

              <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-500/30 space-y-1">
                <span className="text-[10px] text-emerald-300 uppercase block">3. House Deposit Target</span>
                <span className="text-white font-bold block text-sm">
                  £{state.depositCapital.toLocaleString()} / £{(state.depositTarget || 25000).toLocaleString()}
                </span>
                <span className="text-[10px] text-emerald-300 block">
                  Pacing: ~{property.weeksRemaining} wks to complete
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* ================= PHASE 2 ENGINE: DISCRETIONARY WATERFALL ================= */
          <div className="p-4 sm:p-5 rounded-xl bg-slate-900/80 border border-emerald-500/30 space-y-4 font-mono text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                  <Palmtree className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <h4 className="font-bold text-white text-xs uppercase">
                    Phase 2: Discretionary Expansion & Pension Foundation
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    House & Car are secured. Debt cashflow expands lifestyle pots while strictly locking £100/wk for pension.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  distributeDebtSavingsToDiscretionary({ holidayPct: 0.4, dateNightsPct: 0.3, entertainmentPct: 0.3 });
                  toast.success(
                    'Discretionary Pots Supercharged! ✓',
                    `Distributed +£${debtReallocation.freedDebtsWeekly.toFixed(2)}/wk into Holiday (+40%), Date Nights (+30%), and Entertainment (+30%) while locking £100/wk ISA minimum.`
                  );
                }}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xs transition-all cursor-pointer shadow-[0_0_15px_rgba(16,185,129,0.3)] flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Auto-Distribute Debt Savings into Discretionary Pots</span>
              </button>
            </div>

            {/* Waterfall Breakdown Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Holiday Fund */}
              <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-white flex items-center gap-1">
                    <Palmtree className="w-3.5 h-3.5 text-emerald-400" />
                    Holiday Fund
                  </span>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                    +40% Share
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-black text-emerald-300">
                    £{state.pots['Holiday Fund'] || 60}/wk
                  </span>
                  <span className="text-[10px] text-slate-400">
                    +£{Math.round(debtReallocation.freedDebtsWeekly * 0.4)}/wk boost
                  </span>
                </div>
                <div className="flex items-center gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => adjustPotDelta('Holiday Fund', -10)}
                    className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-rose-400 text-[9px] font-bold"
                  >
                    -£10
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustPotDelta('Holiday Fund', +10)}
                    className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-emerald-400 text-[9px] font-bold"
                  >
                    +£10
                  </button>
                </div>
              </div>

              {/* Date Nights Pot */}
              <div className="p-3 rounded-xl bg-slate-950 border border-pink-500/30 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-white flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-pink-400" />
                    Date Nights Pot
                  </span>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300">
                    +30% Share
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-black text-pink-300">
                    £{state.pots['Date Nights Pot'] || 40}/wk
                  </span>
                  <span className="text-[10px] text-slate-400">
                    +£{Math.round(debtReallocation.freedDebtsWeekly * 0.3)}/wk boost
                  </span>
                </div>
                <div className="flex items-center gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => adjustPotDelta('Date Nights Pot', -10)}
                    className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-rose-400 text-[9px] font-bold"
                  >
                    -£10
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustPotDelta('Date Nights Pot', +10)}
                    className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-pink-400 text-[9px] font-bold"
                  >
                    +£10
                  </button>
                </div>
              </div>

              {/* Entertainment Pot */}
              <div className="p-3 rounded-xl bg-slate-950 border border-cyan-500/30 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-white flex items-center gap-1">
                    <PartyPopper className="w-3.5 h-3.5 text-cyan-400" />
                    Entertainment
                  </span>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                    +30% Share
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-black text-cyan-300">
                    £{state.pots['Entertainment'] || 85}/wk
                  </span>
                  <span className="text-[10px] text-slate-400">
                    +£{Math.round(debtReallocation.freedDebtsWeekly * 0.3)}/wk boost
                  </span>
                </div>
                <div className="flex items-center gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => adjustPotDelta('Entertainment', -10)}
                    className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-rose-400 text-[9px] font-bold"
                  >
                    -£10
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustPotDelta('Entertainment', +10)}
                    className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-cyan-400 text-[9px] font-bold"
                  >
                    +£10
                  </button>
                </div>
              </div>

              {/* S&S ISA Pension Shield */}
              <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-500/50 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-white flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5 text-blue-400" />
                    S&S ISA Pension
                  </span>
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-blue-500/30 text-blue-300 border border-blue-400/50">
                    LOCKED MIN
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-black text-blue-300">
                    £{Math.max(100, pension.stocksIsaWeekly)}/wk
                  </span>
                  <span className="text-[10px] text-slate-400">
                    £{Math.round(Math.max(100, pension.stocksIsaWeekly) * 52).toLocaleString()}/yr
                  </span>
                </div>
                <p className="text-[9px] text-blue-300/80 pt-1">
                  Protected foundation: Minimum £100/wk maintained for Age 63 retirement.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
