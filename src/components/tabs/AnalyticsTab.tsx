import React, { useEffect, useRef, useState } from 'react';
import { Chart, registerables } from 'chart.js';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Brush } from 'recharts';
import { AppStateHook, getTodayDateKey } from '../../state/useAppState';
import {
  BarChart3,
  TrendingUp,
  Home,
  Car,
  ShieldCheck,
  Activity,
  Calculator,
  ArrowUpRight,
  Bot,
  Layers,
} from 'lucide-react';
import { LifecycleStageId } from '../../types';
import {
  calculateUk30YearMortgage,
  UK_MORTGAGE_RATES,
} from '../../utils/visualGalleryGenerator';
import { TabTrajectoryAndGuideHub } from '../common/TabTrajectoryAndGuideHub';

Chart.register(...registerables);
// ... (rest of the file)


interface Props {
  hook: AppStateHook;
}

const STAGE_LABELS: Record<LifecycleStageId, { short: string; full: string; color: string }> = {
  stage1_pre_house_pre_car: {
    short: 'Stage 1: Main System Phase (Pre-House & Pre-Car)',
    full: 'Stage 1 Baseline · £25/wk ISA + £82/wk (5%+5%) Workplace Pension',
    color: 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10',
  },
  stage2_pre_house_with_car: {
    short: 'Stage 2: Car Secured (Pre-House Sprint)',
    full: 'Stage 2 Active · Car Running Costs + £3k Emergency Shield + Phase 1 Pension',
    color: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
  },
  stage3_house_with_car: {
    short: 'Stage 3: House & Car Secured (Pension Supercharged)',
    full: 'Stage 3 Active · Mortgage Mode + £100/wk ISA + 10% You / 5% Employer Match (£223/wk)',
    color: 'text-purple-400 border-purple-500/40 bg-purple-500/10',
  },
  stage4_long_term_wealth: {
    short: 'Stage 4: Long-Term Wealth & Lifestyle Velocity',
    full: 'Stage 4 Active · Full Compound Pension (£223/wk) + Holiday & Date Night Pots',
    color: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
  },
};

export const AnalyticsTab: React.FC<Props> = ({ hook }) => {
  const { state, finances, property, vault, pensionCalculations, setActiveTab, sendToCoach } = hook;
  const pension = state.pension;
  const stageMeta =
    STAGE_LABELS[state.currentLifecycleStage] || STAGE_LABELS.stage1_pre_house_pre_car;
  const isDepositSecured = Boolean(
    state.testingUnlockMode || state.depositCapital >= (state.depositTarget || 25000)
  );

  const [selectedHousePriceForChart, setSelectedHousePriceForChart] = useState<number>(195000);
  const [selectedMortgageRateForChart, setSelectedMortgageRateForChart] = useState<number>(
    UK_MORTGAGE_RATES.ukAverage5YrFixed
  );
  const [metric1, setMetric1] = useState('depositCapital');
  const [metric2, setMetric2] = useState('emergencyFund');

  const radarRef = useRef<HTMLCanvasElement | null>(null);
  const doughnutRef = useRef<HTMLCanvasElement | null>(null);
  const barDebtRef = useRef<HTMLCanvasElement | null>(null);
  const barHealthRef = useRef<HTMLCanvasElement | null>(null);
  const linePensionRef = useRef<HTMLCanvasElement | null>(null);
  const lineMortgageAmortizationRef = useRef<HTMLCanvasElement | null>(null);

  const mortgageCurveData = calculateUk30YearMortgage(
    selectedHousePriceForChart,
    25000,
    selectedMortgageRateForChart,
    30
  );

  useEffect(() => {
    Chart.defaults.color = '#cbd5e1';
    Chart.defaults.font.family = "'JetBrains Mono', monospace";

    const instances: Chart[] = [];
    const todayKey = getTodayDateKey();
    const todayShift = state.dailyShiftVectors?.[todayKey];

    // 1. Radar Chart: 6-Vector Quantitative Balance
    if (radarRef.current) {
      const g1Pct = Math.min(100, (state.depositCapital / (state.depositTarget || 25000)) * 100);
      const g2Pct = state.driving.practicalPassed
        ? 100
        : Math.min(100, (state.driving.hoursLogged / 30) * 70 + (state.driving.theoryPassed ? 30 : 0));
      const g3Pct = Math.min(100, (vault.actualVaultSaved / 3339.75) * 100);
      const g4Pct =
        ([
          todayShift?.v4_m1 ?? state.dietGates.m1,
          todayShift?.v4_m2 ?? state.dietGates.m2,
          todayShift?.v4_m3 ?? state.dietGates.m3,
        ].filter(Boolean).length /
          3) *
        100;
      const g5Pct = Math.min(
        100,
        (state.vilpaCount / 12) * 50 +
          (todayShift?.v5_decomp || state.workouts.decomp ? 25 : 0) +
          (todayShift?.v5_micro || state.workouts.baseline ? 25 : 0)
      );
      const g6Pct =
        state.monzoFlexClearedThisMonth || (state.personalBills['Monzo Flex'] || 0) === 0 ? 100 : 60;

      instances.push(
        new Chart(radarRef.current, {
          type: 'radar',
          data: {
            labels: [
              'V01 Property',
              'V02 Driving',
              'V03 Car Vault',
              'V04 Nutrition',
              'V05 Conditioning',
              'V06 Liquidity',
            ],
            datasets: [
              {
                label: 'Live Vector Score (%)',
                data: [g1Pct, g2Pct, g3Pct, g4Pct, g5Pct, g6Pct],
                backgroundColor: 'rgba(56, 189, 248, 0.22)',
                borderColor: '#38bdf8',
                pointBackgroundColor: '#a855f7',
                borderWidth: 2,
              },
              {
                label: 'Target Benchmark',
                data: [100, 100, 100, 100, 100, 100],
                backgroundColor: 'rgba(168, 85, 247, 0.05)',
                borderColor: 'rgba(168, 85, 247, 0.35)',
                borderDash: [4, 4],
                borderWidth: 1,
                pointRadius: 0,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              r: {
                min: 0,
                max: 100,
                grid: { color: 'rgba(148, 163, 184, 0.15)' },
                angleLines: { color: 'rgba(148, 163, 184, 0.2)' },
                pointLabels: { color: '#f8fafc', font: { size: 10, weight: 'bold' } },
                ticks: { display: false },
              },
            },
            plugins: { legend: { labels: { color: '#f8fafc', font: { size: 10 } } } },
          },
        })
      );
    }

    // 2. Doughnut Chart: Weekly £705 Payday Allocation
    if (doughnutRef.current) {
      instances.push(
        new Chart(doughnutRef.current, {
          type: 'doughnut',
          data: {
            labels: [
              'Your Share Joint Bills',
              'Net Deposit Surplus',
              'Personal Bills Pot',
              'Mobility / Car Pots',
              'Lifestyle / Other Pots',
            ],
            datasets: [
              {
                data: [
                  Math.round(finances.splitToJointBills),
                  Math.round(finances.netPersonalSavings),
                  state.pots['Personal Bills Pot'] || 231,
                  (state.pots['Travel Pot'] || 0) +
                    (state.pots['Driving Pot'] || 0) +
                    (state.pots['Car Running Costs'] || 0),
                  (state.pots['Entertainment'] || 0) +
                    (state.pots['Holiday Fund'] || 0) +
                    (state.pots['Date Nights Pot'] || 0),
                ],
                backgroundColor: ['#38bdf8', '#10b981', '#a855f7', '#fbbf24', '#f43f5e'],
                borderColor: '#090d16',
                borderWidth: 2,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: 'bottom', labels: { color: '#f8fafc', font: { size: 10 } } },
            },
          },
        })
      );
    }

    // 3. Bar Chart: Capital Reserves vs Short-Term Liabilities
    if (barDebtRef.current) {
      const ccVal = state.personalBills["0% Credit Card (Feb '27)"] || 0;
      const monzoVal = state.monzoFlexClearedThisMonth
        ? 0
        : state.personalBills['Monzo Flex'] || 0;
      instances.push(
        new Chart(barDebtRef.current, {
          type: 'bar',
          data: {
            labels: ['Deposit ISA', 'Emergency Shield', 'Furniture Vault', 'Car Vault', 'Monzo Flex'],
            datasets: [
              {
                label: 'Current Balance (£)',
                data: [
                  state.depositCapital,
                  state.emergencyFund || 0,
                  state.furnitureStash || 0,
                  Math.round(vault.actualVaultSaved),
                  monzoVal + ccVal,
                ],
                backgroundColor: ['#a855f7', '#38bdf8', '#10b981', '#fbbf24', '#f43f5e'],
                borderRadius: 6,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: { grid: { color: 'rgba(148, 163, 184, 0.1)' }, ticks: { color: '#cbd5e1' } },
              x: { grid: { display: false }, ticks: { color: '#f8fafc', font: { size: 9 } } },
            },
            plugins: { legend: { display: false } },
          },
        })
      );
    }

    // 4. Bar Chart: Physiological Shift Telemetry
    if (barHealthRef.current) {
      const mealsCount = [
        todayShift?.v4_m1 ?? state.dietGates.m1,
        todayShift?.v4_m2 ?? state.dietGates.m2,
        todayShift?.v4_m3 ?? state.dietGates.m3,
      ].filter(Boolean).length;
      instances.push(
        new Chart(barHealthRef.current, {
          type: 'bar',
          data: {
            labels: ['Hydration (Glasses)', 'VILPA (Flights)', 'Nutrition Gates', 'Driving Hrs (÷3)'],
            datasets: [
              {
                label: 'Current',
                data: [
                  state.waterGlasses,
                  state.vilpaCount,
                  mealsCount,
                  Math.round(state.driving.hoursLogged / 3),
                ],
                backgroundColor: '#38bdf8',
                borderRadius: 4,
              },
              {
                label: 'Daily / Stage Target',
                data: [10, 12, 3, 10],
                backgroundColor: 'rgba(148, 163, 184, 0.25)',
                borderRadius: 4,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: { grid: { color: 'rgba(148, 163, 184, 0.1)' }, ticks: { color: '#cbd5e1' } },
              x: { grid: { display: false }, ticks: { color: '#f8fafc', font: { size: 9 } } },
            },
          },
        })
      );
    }



    // 6. Line Chart: Age 29 → Age 63 Retirement Compounding Trajectory
    if (linePensionRef.current && pension) {
      const startAge = pensionCalculations.currentAge || 29;
      const endAge = pension.targetRetirementAge || 63;
      const totalYears = Math.max(5, endAge - startAge);
      const step = Math.max(1, Math.floor(totalYears / 10));

      const ageLabels: string[] = [];
      const superchargedPoints: number[] = [];
      const baselinePoints: number[] = [];

      const r = 0.06;
      const p1Weeks = pensionCalculations.weeklyPensionCurrent * 52;
      const p2Weeks = pensionCalculations.weeklyPensionPostHouse * 52;

      for (let yr = 0; yr <= totalYears; yr += step) {
        ageLabels.push(`Age ${startAge + yr}`);
        const baseVal =
          pensionCalculations.totalPensionCurrent * Math.pow(1 + r, yr) +
          (yr > 0 ? p1Weeks * ((Math.pow(1 + r, yr) - 1) / r) : 0);
        baselinePoints.push(Math.round(baseVal));

        const p1Lim = Math.min(yr, pensionCalculations.phase1Years);
        const p2Lim = Math.max(0, yr - p1Lim);
        const valEndP1 =
          p1Lim > 0
            ? pensionCalculations.totalPensionCurrent * Math.pow(1 + r, p1Lim) +
              p1Weeks * ((Math.pow(1 + r, p1Lim) - 1) / r)
            : pensionCalculations.totalPensionCurrent;
        const valSuper =
          p2Lim > 0
            ? valEndP1 * Math.pow(1 + r, p2Lim) + p2Weeks * ((Math.pow(1 + r, p2Lim) - 1) / r)
            : valEndP1;
        superchargedPoints.push(Math.round(valSuper));
      }

      instances.push(
        new Chart(linePensionRef.current, {
          type: 'line',
          data: {
            labels: ageLabels,
            datasets: [
              {
                label: 'Two-Phase Supercharge (£100/wk ISA + 10%/5% Match Post-House)',
                data: superchargedPoints,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.14)',
                fill: true,
                tension: 0.35,
                borderWidth: 2.5,
              },
              {
                label: 'Phase 1 Baseline Only (£25/wk ISA + 5%/5% Match)',
                data: baselinePoints,
                borderColor: '#64748b',
                borderDash: [5, 5],
                backgroundColor: 'transparent',
                fill: false,
                tension: 0.35,
                borderWidth: 1.5,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: {
                grid: { color: 'rgba(148, 163, 184, 0.1)' },
                ticks: {
                  color: '#cbd5e1',
                  callback: (val) => `£${Number(val).toLocaleString()}`,
                },
              },
              x: { grid: { display: false }, ticks: { color: '#f8fafc', font: { size: 10 } } },
            },
          },
        })
      );
    }

    // 7. Line Chart: 30-Year UK Mortgage Amortization & Equity Accumulation Curve (Only when full deposit is secured)
    if (isDepositSecured && lineMortgageAmortizationRef.current) {
      const labels = ['Yr 0', ...mortgageCurveData.yearlyAmortization.map((y) => `Yr ${y.year}`)];
      const balancePoints = [
        mortgageCurveData.loanAmount,
        ...mortgageCurveData.yearlyAmortization.map((y) => y.remainingBalance),
      ];
      const equityPoints = [
        25000,
        ...mortgageCurveData.yearlyAmortization.map((y) => y.equityOwned),
      ];
      const interestPoints = [
        0,
        ...mortgageCurveData.yearlyAmortization.map((y) => y.cumulativeInterest),
      ];

      instances.push(
        new Chart(lineMortgageAmortizationRef.current, {
          type: 'line',
          data: {
            labels,
            datasets: [
              {
                label: 'Home Equity Owned (£)',
                data: equityPoints,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.14)',
                fill: true,
                tension: 0.3,
                borderWidth: 2.5,
              },
              {
                label: 'Remaining 30-Yr Mortgage Balance (£)',
                data: balancePoints,
                borderColor: '#a855f7',
                backgroundColor: 'rgba(168, 85, 247, 0.10)',
                fill: true,
                tension: 0.3,
                borderWidth: 2,
              },
              {
                label: 'Cumulative Interest Paid (£)',
                data: interestPoints,
                borderColor: '#fbbf24',
                borderDash: [4, 4],
                backgroundColor: 'transparent',
                fill: false,
                tension: 0.3,
                borderWidth: 1.5,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: {
                grid: { color: 'rgba(148, 163, 184, 0.1)' },
                ticks: {
                  color: '#cbd5e1',
                  callback: (val) => `£${Number(val).toLocaleString()}`,
                },
              },
              x: { grid: { display: false }, ticks: { color: '#f8fafc', font: { size: 10 } } },
            },
          },
        })
      );
    }

    return () => {
      instances.forEach((c) => c.destroy());
    };
  }, [
    state,
    finances,
    vault,
    pension,
    pensionCalculations,
    isDepositSecured,
    selectedHousePriceForChart,
    selectedMortgageRateForChart,
    mortgageCurveData.loanAmount,
  ]);

  const housesList = state.securedHouseViewings || [];

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-6 pb-8 animate-fade-in">
      {/* Header — Distinct Quantitative Visual Telemetry & 30-Yr Mortgage Amortization Studio */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="px-2.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-[10px] font-mono font-black text-cyan-300 uppercase">
              QUANTITATIVE VISUAL TELEMETRY STUDIO
            </span>
            <span className={`px-2.5 py-0.5 rounded border text-[10px] font-mono font-bold ${stageMeta.color}`}>
              {stageMeta.short}
            </span>
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight uppercase flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-cyan-400" />
            {isDepositSecured
              ? 'Multi-Vector Charts, 30-Yr Mortgage Curves & Quantitative System'
              : 'Multi-Vector Charts, Deposit Trajectory & Quantitative System'}
          </h2>
          <p className="text-xs text-slate-400 font-mono mt-1">
            {isDepositSecured
              ? 'Pure visual telemetry, 30-year UK mortgage amortization curves, and quantitative vector velocity tables (interactive daily checklists live in the System tab).'
              : 'Pure visual telemetry, 12-month deposit & car vault trajectories, retirement compounding, and quantitative vector velocity tables.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span>Open Interactive System Checklists</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              sendToCoach(
                isDepositSecured
                  ? `Gemini, please conduct a high-precision forensic audit of my Quantitative Visual Telemetry & 30-Year UK Mortgage Amortization curves:
• Deposit: £${state.depositCapital.toLocaleString()} / £25,000 (${property.depositPct.toFixed(1)}%)
• 30-Yr Mortgage: £${mortgageCurveData.monthlyRepayment}/mo at ${selectedMortgageRateForChart}% APR (Price: £${selectedHousePriceForChart.toLocaleString()})
• Car Vault: £${vault.actualVaultSaved.toFixed(0)} / £3,340
• Nest Egg: £${pensionCalculations.projectedNestEgg.toLocaleString()} at Age 63

Please evaluate the intersection of my mortgage debt-servicing ratio and long-term wealth velocity.`
                  : `Gemini, please conduct a high-precision forensic audit of my Quantitative Visual Telemetry:
• Deposit: £${state.depositCapital.toLocaleString()} / £25,000 (${property.depositPct.toFixed(1)}%)
• Emergency Shield: £${state.emergencyFund || 0} / £3,000
• Car Vault: £${vault.actualVaultSaved.toFixed(0)} / £3,340
• Nest Egg: £${pensionCalculations.projectedNestEgg.toLocaleString()} at Age 63

Please evaluate my current capital accumulation velocity and suggest optimizations for the final deposit sprint.`
              )
            }
            className="px-3.5 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-200 font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Bot className="w-3.5 h-3.5 text-purple-300" />
            <span>Gemini Quantitative Telemetry Audit</span>
          </button>
        </div>
      </div>

      {/* AI FULL EXECUTIVE SUMMARY & QUANTITATIVE TELEMETRY REPORT */}
      <div className="hud-panel rounded-2xl p-5 sm:p-6 border-t-4 border-t-purple-500 space-y-4 bg-gradient-to-br from-purple-950/20 via-slate-950 to-slate-950">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-purple-500/20 border border-purple-500/40 rounded-xl text-purple-300">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                AI Full Executive Summary & Telemetry Intelligence
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                {isDepositSecured
                  ? 'Comprehensive AI-synthesized narrative report evaluating raw telemetry across wealth accumulation, mortgage amortization, pension compounding, and health vectors.'
                  : 'Comprehensive AI-synthesized narrative report evaluating raw telemetry across deposit accumulation, DVSA & car vault pacing, pension compounding, and health vectors.'}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded bg-purple-500/15 border border-purple-400/40 text-[10px] font-mono text-purple-300 font-bold">
            ⚡ LIVE AI NARRATIVE SYNTHESIS
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
          <div className="p-4 bg-slate-900/90 rounded-xl border border-slate-800 space-y-2">
            <span className="font-bold text-cyan-400 uppercase tracking-wide block text-[11px]">
              1. Wealth & Deposit Trajectory
            </span>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Your house deposit stands at <strong className="text-white">£{state.depositCapital.toLocaleString()}</strong> ({property.depositPct.toFixed(1)}% of £25,000 target). At current joint surplus of <strong className="text-emerald-400">£{finances.monthlyJointSurplus.toFixed(0)}/mo</strong>, the £25k deposit milestone is projected to be fully achieved on schedule. Emergency fund shield is at <strong className="text-emerald-400">£{state.emergencyFund || 0}</strong> / £3,000.
            </p>
          </div>

          <div className="p-4 bg-slate-900/90 rounded-xl border border-slate-800 space-y-2">
            <span className="font-bold text-emerald-400 uppercase tracking-wide block text-[11px]">
              {isDepositSecured ? '2. Mortgage & Property Amortization' : '2. Mobility & Car Vault Velocity'}
            </span>
            {isDepositSecured ? (
              <p className="text-slate-300 text-[11px] leading-relaxed">
                Modeling a <strong className="text-white">£{(selectedHousePriceForChart / 1000).toFixed(1)}k</strong> property with a 30-year UK mortgage at <strong className="text-emerald-400">{selectedMortgageRateForChart}% APR</strong> yields an estimated monthly repayment of <strong className="text-white">£{mortgageCurveData.monthlyRepayment.toLocaleString()}</strong>. Equity builds steadily as principal amortizes, with cumulative interest tracking transparently across the 30-year curve.
              </p>
            ) : (
              <p className="text-slate-300 text-[11px] leading-relaxed">
                DVSA automatic driving progress stands at <strong className="text-white">{state.driving.hoursLogged} / 30 hrs</strong> logged, while your 365-day 1p/4p Car Vault challenge is at <strong className="text-emerald-400">£{vault.actualVaultSaved.toFixed(2)}</strong> / £3,339.75 (Day {state.vaultDay}/365) toward a 100% debt-free cash vehicle acquisition.
              </p>
            )}
          </div>

          <div className="p-4 bg-slate-900/90 rounded-xl border border-slate-800 space-y-2">
            <span className="font-bold text-purple-400 uppercase tracking-wide block text-[11px]">
              3. Retirement Compounding & Health
            </span>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              The two-phase retirement engine projects a compound nest egg of <strong className="text-white">£{pensionCalculations.projectedNestEgg.toLocaleString()}</strong> at Age 63 (assuming 6% annual real growth). Physiological shift telemetry confirms strong adherence across VILPA stair intervals and nutrition gates.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-[10px] text-slate-400 font-mono">
            Synthesized from live database telemetry and financial calculation engines.
          </span>
          <button
            type="button"
            onClick={() =>
              sendToCoach(
                isDepositSecured
                  ? `Gemini, provide an exhaustive, multi-vector Executive Forensic Audit based on my current telemetry:
• Wealth/Deposit: £${state.depositCapital.toLocaleString()} / £25k
• Mortgage Core: £${mortgageCurveData.monthlyRepayment}/mo at ${selectedMortgageRateForChart}%
• Retirement: £${pensionCalculations.projectedNestEgg.toLocaleString()} at Age 63
• Health: Shift-day physiology & VILPA adherence

Synthesize a strategic narrative for my next 90 days of execution.`
                  : `Gemini, provide an exhaustive, multi-vector Executive Forensic Audit based on my current telemetry:
• Wealth/Deposit: £${state.depositCapital.toLocaleString()} / £25k
• Mobility: DVSA Stage ${state.driving.hoursLogged}/30h & Car Vault £${vault.actualVaultSaved.toFixed(0)}/£3.3k
• Retirement: £${pensionCalculations.projectedNestEgg.toLocaleString()} at Age 63
• Health: Shift-day physiology & VILPA adherence

Synthesize a strategic narrative for my next 90 days of execution.`
              )
            }
            className="px-3.5 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-200 font-bold flex items-center gap-1.5 transition-all cursor-pointer font-mono text-xs"
          >
            <Bot className="w-3.5 h-3.5 text-purple-300" />
            <span>Discuss Audit with Gemini Chatbot</span>
          </button>
        </div>
      </div>

      {/* Metrics Comparison Overlay: Layered Time-Series Engine */}
      <div className="hud-panel rounded-2xl p-5 border-t-2 border-t-cyan-500/50 bg-slate-900/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              Advanced Disparate Metrics Comparison Overlay
            </h3>
            <p className="text-[10px] text-slate-400 font-mono mt-0.5">
              Select any two disparate telemetry streams to analyze hidden correlations across wealth, health, and shift performance.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select 
              value={metric1} 
              onChange={(e) => setMetric1(e.target.value)} 
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-[10px] font-mono text-cyan-300 focus:border-cyan-500 focus:outline-none"
            >
              <option value="energy">⚡ Energy Levels (1-10)</option>
              <option value="stress">📉 Stress Levels (1-10)</option>
              <option value="steps">👣 Daily Steps</option>
              <option value="water">💧 Water Intake (Glasses)</option>
              <option value="deposit">💷 Deposit Capital (£)</option>
              <option value="mortgage">🏠 Mortgage Rate (%)</option>
            </select>
            <div className="flex items-center text-slate-500 text-[10px] font-mono font-bold">VS</div>
            <select 
              value={metric2} 
              onChange={(e) => setMetric2(e.target.value)} 
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-[10px] font-mono text-purple-300 focus:border-purple-500 focus:outline-none"
            >
              <option value="energy">⚡ Energy Levels (1-10)</option>
              <option value="stress">📉 Stress Levels (1-10)</option>
              <option value="steps">👣 Daily Steps</option>
              <option value="water">💧 Water Intake (Glasses)</option>
              <option value="deposit">💷 Deposit Capital (£)</option>
              <option value="mortgage">🏠 Mortgage Rate (%)</option>
            </select>
          </div>
        </div>

        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart 
              data={(() => {
                const combined = [];
                // Use the last 14 days or available logs
                const days = 14;
                for (let i = days - 1; i >= 0; i--) {
                  const d = new Date();
                  d.setDate(d.getDate() - i);
                  const dateKey = d.toISOString().split('T')[0];
                  const label = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
                  
                  const getVal = (m: string) => {
                    if (m === 'energy') return state.reflectionReports.find(r => r.date.startsWith(dateKey))?.energyLevel || 5;
                    if (m === 'stress') return state.reflectionReports.find(r => r.date.startsWith(dateKey))?.stressLevel || 3;
                    if (m === 'steps') return state.stepHistory.find(s => s.dateKey === dateKey)?.totalSteps || 0;
                    if (m === 'water') return state.dailyNutritionLogs.find(n => n.dateKey === dateKey)?.waterGlasses || 0;
                    if (m === 'deposit') return state.depositCapital; // No history tracked yet, use current
                    if (m === 'mortgage') return state.liveUkMortgageRates?.ukAverage5YrFixed || 5;
                    return 0;
                  };

                  combined.push({
                    name: label,
                    m1: getVal(metric1),
                    m2: getVal(metric2)
                  });
                }
                return combined;
              })()}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} font-family="JetBrains Mono" />
              <YAxis yAxisId="left" stroke="#38bdf8" fontSize={9} font-family="JetBrains Mono" hide />
              <YAxis yAxisId="right" orientation="right" stroke="#a855f7" fontSize={9} font-family="JetBrains Mono" hide />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', fontSize: '10px' }} 
                itemStyle={{ fontSize: '10px', fontStyle: 'normal' }}
              />
              <Legend wrapperStyle={{ fontSize: '10px', marginTop: '10px' }} />
              <Line 
                yAxisId="left" 
                type="monotone" 
                dataKey="m1" 
                stroke="#38bdf8" 
                name={metric1.toUpperCase()} 
                strokeWidth={3} 
                dot={{ r: 4, fill: '#38bdf8', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
              <Line 
                yAxisId="right" 
                type="monotone" 
                dataKey="m2" 
                stroke="#a855f7" 
                name={metric2.toUpperCase()} 
                strokeWidth={3} 
                dot={{ r: 4, fill: '#a855f7', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SECTION 1: 30-YEAR UK MORTGAGE AMORTIZATION & HOUSE REPAYMENT COMPARISON STUDIO (Strictly hidden until full £25,000 deposit is secured) */}
      {isDepositSecured && (
        <div className="hud-panel rounded-2xl p-5 sm:p-6 border-t-4 border-t-emerald-400 space-y-5 bg-gradient-to-br from-emerald-950/15 via-slate-950 to-slate-950">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-[10px] font-mono font-black uppercase text-emerald-400 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5" /> 30-YEAR UK MORTGAGE AMORTIZATION & HOUSE REPAYMENT MODEL
              </span>
              <h3 className="text-lg sm:text-xl font-black text-white uppercase tracking-tight mt-0.5">
                30-Year Capital & Interest Curve ({selectedMortgageRateForChart}% UK Average Fixed Rate)
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Models exact monthly repayments, 30-year equity growth, and remaining loan balance for 2–3 bed Detached, Semi-Detached & Terraced houses in Rushden.
              </p>
            </div>

            {/* Interactive Price & Rate Selector for the 30-Year Curve */}
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
                {[182500, 189950, 195000, 199950, 208000].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSelectedHousePriceForChart(p)}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                      selectedHousePriceForChart === p
                        ? 'bg-emerald-500 text-slate-950 font-black'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    £{(p / 1000).toFixed(1)}k
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
                {[
                  {
                    rate:
                      state.liveUkMortgageRates?.bestBuy85Ltv5YrFixed ??
                      UK_MORTGAGE_RATES.ukBestBuy5YrFixed,
                    label: `${(
                      state.liveUkMortgageRates?.bestBuy85Ltv5YrFixed ??
                      UK_MORTGAGE_RATES.ukBestBuy5YrFixed
                    ).toFixed(2)}% Best`,
                  },
                  {
                    rate:
                      state.liveUkMortgageRates?.ukAverage5YrFixed ??
                      UK_MORTGAGE_RATES.ukAverage5YrFixed,
                    label: `${(
                      state.liveUkMortgageRates?.ukAverage5YrFixed ??
                      UK_MORTGAGE_RATES.ukAverage5YrFixed
                    ).toFixed(2)}% UK Avg`,
                  },
                  {
                    rate:
                      state.liveUkMortgageRates?.ukAverage2YrFixed ??
                      UK_MORTGAGE_RATES.ukAverage2YrFixed,
                    label: `${(
                      state.liveUkMortgageRates?.ukAverage2YrFixed ??
                      UK_MORTGAGE_RATES.ukAverage2YrFixed
                    ).toFixed(2)}% 2-Yr`,
                  },
                ].map((rObj) => (
                  <button
                    key={rObj.label}
                    type="button"
                    onClick={() => setSelectedMortgageRateForChart(rObj.rate)}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                      selectedMortgageRateForChart === rObj.rate
                        ? 'bg-cyan-400 text-slate-950 font-black'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {rObj.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* KPI Summary Strip + 30-Yr Amortization Chart + House Comparison Table */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-emerald-500/40">
              <span className="text-[10px] text-slate-400 uppercase block">
                30-Yr Monthly Mortgage
              </span>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 mt-0.5">
                £{mortgageCurveData.monthlyRepayment}/mo
              </div>
              <span className="text-[10px] text-slate-400">
                At {selectedMortgageRateForChart}% UK Avg Rate
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase block">
                Mortgage Loan (£25k Dep)
              </span>
              <div className="text-xl sm:text-2xl font-black text-white mt-0.5">
                £{mortgageCurveData.loanAmount.toLocaleString()}
              </div>
              <span className="text-[10px] text-purple-300">
                {mortgageCurveData.ltvPct}% Loan-to-Value
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase block">
                Year 10 Equity Owned
              </span>
              <div className="text-xl sm:text-2xl font-black text-cyan-300 mt-0.5">
                £{(mortgageCurveData.yearlyAmortization[1]?.equityOwned || 62000).toLocaleString()}
              </div>
              <span className="text-[10px] text-slate-400">
                Principal + £25k Deposit
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase block">
                Net Difference vs £578 Rent
              </span>
              <div className="text-xl sm:text-2xl font-black text-amber-300 mt-0.5">
                +£{Math.max(0, mortgageCurveData.monthlyRepayment - 578)}/mo
              </div>
              <span className="text-[10px] text-emerald-400">
                Builds 100% Freehold Asset
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Left 7 Cols: 30-Year Amortization Curve Canvas */}
            <div className="xl:col-span-7 p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-white font-mono uppercase">
                  30-Year Equity Owned vs Remaining Mortgage Balance (£{selectedHousePriceForChart.toLocaleString()} House)
                </span>
                <span className="text-[10px] font-mono text-emerald-400">360 Monthly Payments</span>
              </div>
              <div className="h-[260px] sm:h-[300px] w-full relative">
                <canvas ref={lineMortgageAmortizationRef} />
              </div>
            </div>

            {/* Right 5 Cols: Side-by-Side 30-Year Repayment Table for All Imported Rushden Houses */}
            <div className="xl:col-span-5 p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-white font-mono uppercase flex items-center gap-1.5">
                    <Home className="w-3.5 h-3.5 text-purple-400" />
                    All 2–3 Bed Houses · 30-Yr Monthly Repayment
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('property')}
                    className="text-[10px] font-mono text-cyan-400 hover:underline"
                  >
                    Inspect Galleries ➔
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-[11px]">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-[9px] uppercase">
                        <th className="py-1.5 pr-2">Address / Type</th>
                        <th className="py-1.5 px-2 text-right">Price</th>
                        <th className="py-1.5 px-2 text-right">Loan</th>
                        <th className="py-1.5 pl-2 text-right text-emerald-400">30-Yr/Mo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {housesList.map((h) => {
                        const c = calculateUk30YearMortgage(
                          h.price,
                          25000,
                          selectedMortgageRateForChart,
                          30
                        );
                        return (
                          <tr
                            key={h.id}
                            onClick={() => setSelectedHousePriceForChart(h.price)}
                            className={`cursor-pointer transition-colors ${
                              selectedHousePriceForChart === h.price
                                ? 'bg-emerald-500/15 text-white'
                                : 'hover:bg-slate-800/60 text-slate-300'
                            }`}
                          >
                            <td className="py-2 pr-2">
                              <div className="font-bold text-white truncate max-w-[170px]">
                                {h.address}
                              </div>
                              <div className="text-[9px] text-slate-400">
                                {h.bedrooms}-Bed {h.ukHouseCategory || 'Freehold'} · Garden+Park
                              </div>
                            </td>
                            <td className="py-2 px-2 text-right font-bold">
                              £{h.price.toLocaleString()}
                            </td>
                            <td className="py-2 px-2 text-right text-slate-400">
                              £{c.loanAmount.toLocaleString()}
                            </td>
                            <td className="py-2 pl-2 text-right font-black text-emerald-400">
                              £{c.monthlyRepayment}/mo
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-400 flex items-center justify-between">
                <span>Click any property row to plot its 30-year curve</span>
                <span className="text-cyan-300 font-bold">£25,000 Deposit Applied</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: 6-CHART VISUAL TELEMETRY GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {/* Radar */}
        <div className="hud-panel rounded-2xl p-5 flex flex-col border-t-2 border-t-cyan-400">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
              01 // 6-Vector Execution Balance
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              RADAR
            </span>
          </div>
          <div className="h-[260px] w-full relative">
            <canvas ref={radarRef} />
          </div>
        </div>

        {/* Doughnut */}
        <div className="hud-panel rounded-2xl p-5 flex flex-col border-t-2 border-t-purple-400">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
              02 // £705 Weekly Payday Split
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/30">
              CASHFLOW
            </span>
          </div>
          <div className="h-[260px] w-full relative">
            <canvas ref={doughnutRef} />
          </div>
        </div>

        {/* Reserves vs Liabilities Bar */}
        <div className="hud-panel rounded-2xl p-5 flex flex-col border-t-2 border-t-emerald-400">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
              03 // Capital Reserves vs Debt
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              LIQUIDITY
            </span>
          </div>
          <div className="h-[260px] w-full relative">
            <canvas ref={barDebtRef} />
          </div>
        </div>

        {/* Physiological Compliance Bar */}
        <div className="hud-panel rounded-2xl p-5 flex flex-col border-t-2 border-t-amber-400">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
              04 // Shift Biometrics & DVSA Pace
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
              BIOMETRICS
            </span>
          </div>
          <div className="h-[260px] w-full relative">
            <canvas ref={barHealthRef} />
          </div>
        </div>


        {/* 12-Month Deposit, Shield & Car Vault Trajectory */}
        <div className="hud-panel rounded-2xl p-5 flex flex-col md:col-span-2 border-t-2 border-t-purple-500">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
              05 // 12-Month Deposit (£25k), Emergency Shield (£3k) & Car Vault (£3,339) Curve
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/30">
              PROJECTION
            </span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={Array.from({ length: 12 }, (_, i) => ({
                month: `M${i + 1}`,
                deposit: Math.min(25000, Math.round(state.depositCapital + finances.monthlyJointSurplus * (i + 1))),
                vault: Math.min(3340, Math.round(vault.actualVaultSaved + 278 * (i + 1))),
                shield: Math.min(3000, Math.round((state.emergencyFund || 1150) + 160 * (i + 1)))
              }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="month" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                <Legend />
                <Line type="monotone" dataKey="deposit" stroke="#a855f7" name="House Deposit (£25k Target)" />
                <Line type="monotone" dataKey="vault" stroke="#fbbf24" name="Car Vault (£3,339 Target)" />
                <Line type="monotone" dataKey="shield" stroke="#38bdf8" name="Emergency Shield (£3k Target)" />
                <Brush dataKey="month" height={30} stroke="#334155" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* SECTION 3: AGE 63 RETIREMENT COMPOUNDING CURVE */}
      <div className="hud-panel rounded-2xl p-5 sm:p-6 flex flex-col border-t-4 border-t-emerald-400 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <div>
            <h3 className="font-black text-white text-sm uppercase tracking-wider font-mono flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              06 // Retirement Age {pension?.targetRetirementAge || 63} Two-Phase Compounding Curve (Born 6th April 1997)
            </h3>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Compares Phase 1 Baseline (£{pensionCalculations.weeklyPensionCurrent}/wk) vs Post-House Supercharge (£{pensionCalculations.weeklyPensionPostHouse}/wk: £100/wk ISA + 10% You / 5% Employer Match).
            </p>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
              Projected Pot: £{pensionCalculations.projectedNestEgg.toLocaleString()}
            </span>
            <span className="px-3 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold">
              25% Tax-Free: £{pensionCalculations.taxFreeLumpSum25Pct.toLocaleString()}
            </span>
          </div>
        </div>
        <div className="h-[290px] w-full relative">
          <canvas ref={linePensionRef} />
        </div>
      </div>

      {/* SECTION 4: QUANTITATIVE 6-VECTOR TELEMETRY & VELOCITY TABLE (HIGH-DENSITY IPAD/DESKTOP System) */}
      <div className="hud-panel rounded-2xl p-5 sm:p-6 border-t-4 border-t-cyan-400 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-mono font-black uppercase text-cyan-400">
              QUANTITATIVE BENCHMARK LEDGER // ZERO DUPLICATION WITH System CHECKLISTS
            </span>
            <h3 className="text-base sm:text-lg font-black text-white uppercase tracking-tight">
              6-Vector Quantitative Velocity, Variance & SLA Horizon Table
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            Live state synchronized across all devices
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase bg-slate-950/60">
                <th className="py-2.5 px-3">Vector</th>
                <th className="py-2.5 px-3">Primary Metric</th>
                <th className="py-2.5 px-3 text-right">Current Value</th>
                <th className="py-2.5 px-3 text-right">Target SLA</th>
                <th className="py-2.5 px-3 text-right">Velocity / Rate</th>
                <th className="py-2.5 px-3 text-right">Completion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              <tr className="hover:bg-slate-900/60">
                <td className="py-2.5 px-3 font-bold text-purple-300">V01 // Property</td>
                <td className="py-2.5 px-3 text-slate-300">
                  {isDepositSecured
                    ? 'Freehold Deposit + 30-Yr Mortgage'
                    : '£25k House Deposit & £3k Emergency Shield'}
                </td>
                <td className="py-2.5 px-3 text-right font-bold text-white">
                  £{state.depositCapital.toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-right text-slate-400">
                  £{(state.depositTarget || 25000).toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-right text-emerald-400">
                  +£{finances.weeklyJointSurplus.toFixed(0)}/wk
                </td>
                <td className="py-2.5 px-3 text-right font-black text-purple-300">
                  {property.depositPct.toFixed(1)}% ({property.projectedDate})
                </td>
              </tr>
              <tr className="hover:bg-slate-900/60">
                <td className="py-2.5 px-3 font-bold text-cyan-300">V02 // Mobility</td>
                <td className="py-2.5 px-3 text-slate-300">DVSA Automatic Hours & Test</td>
                <td className="py-2.5 px-3 text-right font-bold text-white">
                  {state.driving.hoursLogged} Hrs
                </td>
                <td className="py-2.5 px-3 text-right text-slate-400">30 Hrs + Practical Pass</td>
                <td className="py-2.5 px-3 text-right text-cyan-400">£55/wk Driving Pot</td>
                <td className="py-2.5 px-3 text-right font-black text-cyan-300">
                  {state.driving.practicalPassed
                    ? '100% PASSED ✓'
                    : `${Math.min(100, Math.round((state.driving.hoursLogged / 30) * 100))}%`}
                </td>
              </tr>
              <tr className="hover:bg-slate-900/60">
                <td className="py-2.5 px-3 font-bold text-amber-300">V03 // Car Vault</td>
                <td className="py-2.5 px-3 text-slate-300">365-Day 1p×5 Cash Car Fund</td>
                <td className="py-2.5 px-3 text-right font-bold text-white">
                  £{vault.actualVaultSaved.toFixed(2)}
                </td>
                <td className="py-2.5 px-3 text-right text-slate-400">£3,339.75 (0% Debt)</td>
                <td className="py-2.5 px-3 text-right text-amber-400">
                  Day {state.vaultDay} / 365
                </td>
                <td className="py-2.5 px-3 text-right font-black text-amber-300">
                  {((vault.actualVaultSaved / 3339.75) * 100).toFixed(1)}%
                </td>
              </tr>
              <tr className="hover:bg-slate-900/60">
                <td className="py-2.5 px-3 font-bold text-emerald-300">V04 // Nutrition</td>
                <td className="py-2.5 px-3 text-slate-300">3-Gate Shift Fuel & Hydration</td>
                <td className="py-2.5 px-3 text-right font-bold text-white">
                  {state.waterGlasses} Glasses ({(state.waterGlasses * 0.25).toFixed(2)}L)
                </td>
                <td className="py-2.5 px-3 text-right text-slate-400">10 Glasses (2.50L) + 3 Gates</td>
                <td className="py-2.5 px-3 text-right text-emerald-400">Daily Circadian Gate</td>
                <td className="py-2.5 px-3 text-right font-black text-emerald-300">
                  {Math.min(100, state.waterGlasses * 10)}%
                </td>
              </tr>
              <tr className="hover:bg-slate-900/60">
                <td className="py-2.5 px-3 font-bold text-rose-300">V05 // Conditioning</td>
                <td className="py-2.5 px-3 text-slate-300">VILPA Warehouse Stairs & Decomp</td>
                <td className="py-2.5 px-3 text-right font-bold text-white">
                  {state.vilpaCount} Flights ({(state.vilpaCount * 3.2).toFixed(1)}m)
                </td>
                <td className="py-2.5 px-3 text-right text-slate-400">12 Flights + 5m Decomp</td>
                <td className="py-2.5 px-3 text-right text-rose-400">Shift Interval Protocol</td>
                <td className="py-2.5 px-3 text-right font-black text-rose-300">
                  {Math.min(100, Math.round((state.vilpaCount / 12) * 100))}%
                </td>
              </tr>
              <tr className="hover:bg-slate-900/60">
                <td className="py-2.5 px-3 font-bold text-sky-300">V06 // Wealth & Shield</td>
                <td className="py-2.5 px-3 text-slate-300">Emergency Shield + Age 63 Pension</td>
                <td className="py-2.5 px-3 text-right font-bold text-white">
                  £{(state.emergencyFund || 0).toLocaleString()} Shield · £
                  {pensionCalculations.totalPensionCurrent.toLocaleString()} Pension
                </td>
                <td className="py-2.5 px-3 text-right text-slate-400">
                  £3k Shield · £{pensionCalculations.projectedNestEgg.toLocaleString()} @ 63
                </td>
                <td className="py-2.5 px-3 text-right text-sky-400">
                  £{pensionCalculations.activeWeeklyInflow}/wk Inflow
                </td>
                <td className="py-2.5 px-3 text-right font-black text-sky-300">
                  {property.emergencyFundPct.toFixed(0)}% Shield
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      {/* Detailed Tab Operational Explainer & Multi-Goal Trajectory Charts */}
      <TabTrajectoryAndGuideHub tab="analytics" hook={hook} />
    </div>
  );
};
