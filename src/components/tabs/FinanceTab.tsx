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
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { useToast } from '../toast/ToastContext';
import { PensionForecastCard } from '../finance/PensionForecastCard';

interface Props {
  hook: AppStateHook;
}

export const FinanceTab: React.FC<Props> = ({ hook }) => {
  const {
    state,
    setState,
    setActiveTab,
    finances,
    property,
    updatePensionMonthly,
    pensionCalculations,
    markMonzoFlexCleared,
    adjustPotDelta,
    updatePotAmount,
    togglePersonalFurnitureVault,
    togglePersonalCarVault,
    debtReallocation,
    markDebtPaidOff,
    markCreditCardPaidOff,
    reallocateDebtSurplusToDeposit,
    distributeDebtSavingsToDiscretionary,
  } = hook;
  const toast = useToast();

  const pension = state.pension || {
    birthDate: '',
    targetRetirementAge: 63,
    stocksIsaBalance: 0,
    stocksIsaWeekly: 0,
    stocksIsaTargetPostHouse: 0,
    workplacePensionBalance: 0,
    workplacePensionWeekly: 0,
    workplaceContributionPct: 0,
    workplaceMatchPct: 0,
    workplaceTargetPctPostHouse: 0,
    workplaceEmployerPostHousePct: 5,
    history: [],
    lastUpdated: '',
  };

  const [isUpdatePensionOpen, setIsUpdatePensionOpen] = useState<boolean>(false);
  const [showPensionLog, setShowPensionLog] = useState<boolean>(false);
  const [showDebtRules, setShowDebtRules] = useState<boolean>(false);
  const [newIsaBalance, setNewIsaBalance] = useState<number>(pension.stocksIsaBalance);
  const [newPensionBalance, setNewPensionBalance] = useState<number>(pension.workplacePensionBalance);
  const [pensionNotes, setPensionNotes] = useState<string>('');
  const [simulatedIncome, setSimulatedIncome] = useState<number>(
    Math.round((finances.weeklyWage + state.transferHusband) * 4.333)
  );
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

      if (!isCleared && (key.includes('Credit Card') || key === 'Loan' || key === 'Monzo Flex')) {
        const deltaWeekly = (val - prevVal) / 4.333;
        const currentPBP = prev.pots['Personal Bills Pot'] ?? 0;
        nextPots['Personal Bills Pot'] = Math.max(0, Math.round((currentPBP + deltaWeekly) * 100) / 100);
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
    <div className="flex-1 space-y-6 pb-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex items-start gap-2.5 min-w-0">
          <CreditCard className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase">
              Money, Pots & Pension
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Weekly pots, joint & personal bills, debt burndown, and Age {pension.targetRetirementAge || 63} pension forecast.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <div className="px-3 py-1.5 bg-slate-900/90 rounded-xl border border-cyan-500/40 flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400">Gross Household:</span>
            <span className="font-bold text-cyan-300 text-xs sm:text-sm">
              £{(finances.weeklyWage + state.transferHusband).toFixed(2)}/wk
            </span>
            <span className="text-[10px] text-slate-500">
              (£{Math.round(((finances.weeklyWage + state.transferHusband) * 52) / 12).toLocaleString()}/mo)
            </span>
          </div>

          <div className="px-3 py-1.5 bg-slate-900/90 rounded-xl border border-emerald-500/40 flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400">Joint Inflow:</span>
            <span className="font-bold text-emerald-400 text-xs sm:text-sm">
              £{finances.totalWeeklyJoint.toFixed(2)}/wk
            </span>
            <span className="text-[10px] text-slate-500">
              (£{finances.totalMonthlyJoint.toFixed(0)}/mo)
            </span>
          </div>

          <div className="px-3 py-1.5 bg-slate-900/90 rounded-xl border border-purple-500/40 flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400">Deposit Surplus:</span>
            <span className="font-bold text-purple-300 text-xs sm:text-sm">
              £{finances.weeklyJointSurplus.toFixed(2)}/wk
            </span>
            <span className="text-[10px] text-slate-500">
              (£{finances.monthlyJointSurplus.toFixed(0)}/mo)
            </span>
          </div>
        </div>
      </div>

      {/* Single-Home Cross Links */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
        <button
          type="button"
          onClick={() => setActiveTab('property')}
          className="px-3 py-1.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-200 flex items-center gap-1.5 cursor-pointer"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>House & ISA (3 ISAs, £3k Shield & Furniture) →</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('driving')}
          className="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 flex items-center gap-1.5 cursor-pointer"
        >
          <Car className="w-3.5 h-3.5 shrink-0" />
          <span>Car & DVSA (£{(state.carVaultTarget || 3000).toLocaleString()} Car Vault) →</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 flex items-center gap-1.5 cursor-pointer"
        >
          <Layers className="w-3.5 h-3.5 shrink-0" />
          <span>Today (Lifecycle Stages) →</span>
        </button>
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

      {/* Dynamic Pot & Bill Evolution System */}
      <div className="font-mono text-xs">
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-purple-500 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400 shrink-0" />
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

      {/* Single-home note for Emergency Shield, Furniture Vault & Car Vault */}
      <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <span className="text-slate-400">
          Emergency Shield (£{(state.emergencyFund || 0).toLocaleString()}/£3k), Furniture (£{(state.furnitureStash || 0).toLocaleString()}/£3k), and Car Vault (£{finances.carVaultBalance.toLocaleString()}/£{finances.carVaultTarget.toLocaleString()}) live in their dedicated tabs.
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('property')}
            className="text-purple-300 hover:text-purple-200 underline cursor-pointer"
          >
            House & ISA →
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('driving')}
            className="text-cyan-300 hover:text-cyan-200 underline cursor-pointer"
          >
            Car & DVSA →
          </button>
        </div>
      </div>

      <div id="finance-pension-forecast">
        <PensionForecastCard hook={hook} />
      </div>

      {/* Collapsible MONTHLY PENSION STATEMENT LOGGING & CHECK-IN HISTORY (collapsed by default) */}
      <div className="hud-panel rounded-2xl border-t-4 border-t-blue-500 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowPensionLog((prev) => !prev)}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left hover:bg-slate-800/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Calendar className="w-4 h-4 text-blue-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-bold text-white text-sm uppercase tracking-wider font-mono">
                Monthly Pension Statement Log
              </h3>
              <p className="text-[11px] text-slate-400 font-mono truncate">
                {pension.history?.length || 0} statement entries · Log S&S ISA & Workplace Pension balances
              </p>
            </div>
          </div>
          {showPensionLog ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {showPensionLog && (
          <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-800 space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setIsUpdatePensionOpen(!isUpdatePensionOpen)}
                className="px-3.5 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/50 text-blue-300 font-mono text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-blue-400 shrink-0" />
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
                    <Calendar className="w-3.5 h-3.5 text-blue-400 shrink-0" />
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
                      placeholder="e.g. Monthly statement check-in notes."
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-blue-500 hover:bg-blue-400 text-black font-bold font-mono text-xs rounded-xl transition-all uppercase tracking-wider cursor-pointer"
                >
                  SAVE MONTHLY PENSION UPDATE
                </button>
              </form>
            )}

            <div className="space-y-2 pt-2 border-t border-slate-800 font-mono text-xs">
              <span className="text-[10px] text-slate-400 uppercase tracking-widest block">
                Monthly Check-in Log History
              </span>
              <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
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
        )}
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

      {/* Collapsible Debt Clearance Rules (collapsed by default) */}
      <div
        id="finance-debt-reallocation-waterfall"
        className={`hud-panel rounded-2xl border-t-4 overflow-hidden transition-all ${
          debtReallocation.isHouseAndCarSecured
            ? 'border-t-emerald-500'
            : 'border-t-purple-500'
        }`}
      >
        <button
          type="button"
          onClick={() => setShowDebtRules((prev) => !prev)}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left hover:bg-slate-800/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <RefreshCw className="w-4 h-4 text-cyan-400 shrink-0" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-white text-sm uppercase font-mono tracking-tight">
                  Debt Clearance Rules & Reallocation
                </h3>
                <span className="text-[10px] font-mono text-emerald-300">
                  {debtReallocation.freedDebtsWeekly > 0
                    ? `+£${debtReallocation.freedDebtsWeekly.toFixed(2)}/wk freed`
                    : `£${debtReallocation.activeDebtsMonthly.toFixed(0)}/mo active`}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono truncate">
                {debtReallocation.isHouseAndCarSecured
                  ? 'Phase 2: Freed debt boosts discretionary pots & locks £100/wk ISA'
                  : 'Phase 1: Cleared debts route 100% into £25k House Deposit surplus'}
              </p>
            </div>
          </div>
          {showDebtRules ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {showDebtRules && (
        <div className="px-4 sm:px-6 pb-6 pt-4 border-t border-slate-800 space-y-5">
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
        )}
      </div>
    </div>
  );
};
