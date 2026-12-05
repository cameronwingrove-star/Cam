import React, { useState } from 'react';
import {
  TrendingUp,
  Sliders,
  Sparkles,
  Shield,
  Zap,
  Edit3,
  Check,
  RotateCcw,
  Home,
  Lock,
  Unlock,
  Bot,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { useToast } from '../toast/ToastContext';

interface Props {
  hook: AppStateHook;
  compact?: boolean;
}

export const PensionForecastCard: React.FC<Props> = ({ hook }) => {
  const {
    state,
    setTargetRetirementAge,
    pensionCalculations,
    updatePensionContributions,
    setLifecycleStage,
  } = hook;
  const toast = useToast();
  const pension = state.pension;

  const [isEditingContributions, setIsEditingContributions] = useState<boolean>(false);

  const currentAge = pensionCalculations.currentAge;
  const targetAge = pensionCalculations.targetRetirementAge;
  const yearsRemaining = pensionCalculations.yearsToRetirement;
  const retirementYear = pensionCalculations.retirementYear;
  const isSupercharged = pensionCalculations.isPensionSupercharged;

  const empPctPhase1 = pension.workplaceContributionPct ?? 5;
  const matchPctPhase1 = Math.min(5, pension.workplaceMatchPct ?? 5);
  const empPctPostHouse = pension.workplaceTargetPctPostHouse ?? 10;
  const matchPctPostHouse = Math.min(5, pension.workplaceEmployerPostHousePct ?? 5);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newAge = parseInt(e.target.value, 10);
    setTargetRetirementAge(newAge);
  };

  const handlePresetAge = (age: number) => {
    setTargetRetirementAge(age);
    const estYear = new Date().getFullYear() + Math.max(1, Math.round(age - pensionCalculations.currentAge));
    toast.info('Target Retirement Age Adjusted', `Simulating retirement at age ${age} (~${estYear}).`);
  };

  const handleResetDefaults = () => {
    updatePensionContributions({
      stocksIsaWeekly: 25,
      workplaceContributionPct: 5,
      workplaceMatchPct: 5,
      workplacePensionWeekly: 82,
      stocksIsaTargetPostHouse: 100,
      workplaceTargetPctPostHouse: 10,
      workplaceEmployerPostHousePct: 5,
      workplacePostHouseWeekly: 123,
    });
    toast.info(
      'Contributions Reset to Baseline',
      'Phase 1: £25 ISA + £82 Workplace (5%+5%). Post-House: £100 ISA + £123 Workplace (10%+5% max match).'
    );
  };

  return (
    <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-blue-500 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-white text-sm uppercase tracking-wider font-mono flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-400 shrink-0" />
              Pension & S&S ISA Compound Engine (Age {targetAge} Target)
            </h3>
            <span className="text-[10px] font-mono text-slate-400">
              {pensionCalculations.birthDateStr && pensionCalculations.birthDateStr !== 'Not set'
                ? `· DOB ${pensionCalculations.birthDateStr} · 5% Max Employer Match`
                : '· 5% Max Employer Match'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 font-mono mt-0.5">
            Supercharging automatically activates the moment your house is secured (10% your contribution + 5% max employer match).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <button
            type="button"
            onClick={() => setIsEditingContributions(!isEditingContributions)}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border transition-all ${
              isEditingContributions
                ? 'bg-emerald-500 text-black border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                : 'bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border-blue-500/40'
            }`}
          >
            {isEditingContributions ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>DONE EDITING CONTRIBUTIONS</span>
              </>
            ) : (
              <>
                <Edit3 className="w-3.5 h-3.5" />
                <span>EDIT CONTRIBUTION AMOUNTS</span>
              </>
            )}
          </button>

          <div className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-300">
            Age <strong className="text-white">{currentAge}</strong> →{' '}
            <strong className="text-blue-300">{targetAge}</strong> ({retirementYear})
          </div>
        </div>
      </div>

      {/* Supercharge Trigger Banner (House Secured Status) */}
      <div
        className={`p-3.5 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-mono text-xs transition-all ${
          isSupercharged
            ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
            : 'bg-slate-900/90 border-slate-800 text-slate-300'
        }`}
      >
        <div className="flex items-start sm:items-center gap-2.5">
          <div
            className={`p-2 rounded-lg shrink-0 ${
              isSupercharged
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
            }`}
          >
            {isSupercharged ? <Zap className="w-4 h-4" /> : <Home className="w-4 h-4" />}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-white uppercase text-xs">
                {isSupercharged
                  ? '⚡ PENSION SUPERCHARGING ACTIVE (HOUSE SECURED)'
                  : `⏳ SUPERCHARGING TRIGGERS ON HOUSE SECURED (~${pensionCalculations.phase1Years} YRS)`}
              </strong>
              <span className="text-[10px] text-slate-400">
                · Active Inflow: £{pensionCalculations.activeWeeklyInflow}/wk (£
                {pensionCalculations.activeMonthlyInflow.toFixed(0)}/mo)
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isSupercharged
                ? `Compounding at full post-house velocity: £${pension.stocksIsaTargetPostHouse}/wk ISA + £${pensionCalculations.workplacePostHouseWeekly}/wk Workplace (${empPctPostHouse}% You + ${matchPctPostHouse}% Max Match).`
                : `Currently in Phase 1 (£${pensionCalculations.weeklyPensionCurrent}/wk) while £25k deposit is prioritized. The moment the house is secured, inflow jumps to £${pensionCalculations.weeklyPensionPostHouse}/wk.`}
            </p>
          </div>
        </div>

        {!isSupercharged && (
          <button
            type="button"
            onClick={() => {
              setLifecycleStage('stage3_house_with_car', true);
              toast.success(
                'House Secured & Pension Supercharged!',
                `Advanced to Stage 3: House Secured. Pension supercharging (£${pensionCalculations.weeklyPensionPostHouse}/wk) is now active!`
              );
            }}
            className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-300 rounded-lg font-bold text-[11px] shrink-0 transition-all"
          >
            Simulate House Secured ⚡
          </button>
        )}
      </div>

      {/* Editable Contribution Amounts Configurator */}
      {isEditingContributions && (
        <div className="p-4 bg-slate-950/95 border-2 border-blue-500/50 rounded-2xl space-y-4 font-mono text-xs animate-fade-in">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div>
              <h4 className="font-bold text-white uppercase text-xs flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                Live Contribution & Employer Match Editor
              </h4>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Adjust weekly £ amounts or contribution %. Employer match is capped at 5% maximum. Changes sync across all tabs.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-lg text-[10px] font-bold flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Defaults</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Phase 1 Controls */}
            <div className="p-3.5 bg-slate-900/90 rounded-xl border border-blue-500/30 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="font-bold text-blue-300 text-[11px] uppercase">
                  Phase 1: Pre-House Contributions
                </span>
                <span className="text-white font-bold">
                  £{pensionCalculations.weeklyPensionCurrent}/wk
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">
                    S&S ISA Weekly (£/wk)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={pension.stocksIsaWeekly}
                    onChange={(e) =>
                      updatePensionContributions({
                        stocksIsaWeekly: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-blue-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">
                    Workplace Total (£/wk)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={pension.workplacePensionWeekly}
                    onChange={(e) =>
                      updatePensionContributions({
                        workplacePensionWeekly: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-blue-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">
                    Your Contribution (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step={1}
                    value={empPctPhase1}
                    onChange={(e) =>
                      updatePensionContributions({
                        workplaceContributionPct: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-blue-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">
                    Employer Match (Max 5%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    step={0.5}
                    value={matchPctPhase1}
                    onChange={(e) =>
                      updatePensionContributions({
                        workplaceMatchPct: Math.min(5, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-blue-300 font-bold focus:border-blue-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Phase 2 (Post-House Supercharge) Controls */}
            <div className="p-3.5 bg-slate-900/90 rounded-xl border border-emerald-500/40 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="font-bold text-emerald-300 text-[11px] uppercase">
                  Phase 2: Post-House Supercharge
                </span>
                <span className="text-emerald-400 font-bold">
                  £{pensionCalculations.weeklyPensionPostHouse}/wk
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] text-slate-400 block">
                      Post-House ISA (£/wk)
                    </label>
                    <span className="text-[8px] font-bold text-emerald-400">
                      MIN £100/WK
                    </span>
                  </div>
                  <input
                    type="number"
                    min={100}
                    step={5}
                    value={pension.stocksIsaTargetPostHouse}
                    onChange={(e) =>
                      updatePensionContributions({
                        stocksIsaTargetPostHouse: Math.max(100, parseFloat(e.target.value) || 100),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-emerald-400 font-bold focus:border-emerald-400 focus:outline-none"
                  />
                  <span className="text-[8px] text-slate-500 block mt-0.5">
                    Strict minimum £100/wk for retirement engine
                  </span>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">
                    Workplace Post-House (£/wk)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={pensionCalculations.workplacePostHouseWeekly}
                    onChange={(e) =>
                      updatePensionContributions({
                        workplacePostHouseWeekly: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-emerald-400 font-bold focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">
                    Your Post-House (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step={1}
                    value={empPctPostHouse}
                    onChange={(e) =>
                      updatePensionContributions({
                        workplaceTargetPctPostHouse: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-bold focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">
                    Employer Match (5% Cap)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    step={0.5}
                    value={matchPctPostHouse}
                    onChange={(e) =>
                      updatePensionContributions({
                        workplaceEmployerPostHousePct: Math.min(5, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-emerald-300 font-bold focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>
              <p className="text-[10px] text-slate-400">
                10% Your Contribution (£82/wk) + 5% Employer Maximum Match (£41/wk) = 15% (£123/wk).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Retirement Age Slider */}
      <div className="p-4 bg-slate-950/90 rounded-xl border border-blue-500/30 space-y-3 font-mono">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Adjust Target Retirement Age Slider
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">Horizon:</span>
            <span className="text-xs font-bold text-emerald-400">
              {yearsRemaining} years compounding ({retirementYear})
            </span>
          </div>
        </div>

        {/* The Range Input */}
        <div className="space-y-2 pt-1">
          <div className="relative flex items-center">
            <input
              type="range"
              min={50}
              max={75}
              step={1}
              value={targetAge}
              onChange={handleSliderChange}
              className="w-full h-2.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 focus:outline-none"
            />
          </div>

          {/* Tick markers */}
          <div className="flex justify-between text-[10px] text-slate-500 font-bold px-1">
            <span>50</span>
            <span className={targetAge === 55 ? 'text-blue-400 font-black' : ''}>55</span>
            <span className={targetAge === 60 ? 'text-blue-400 font-black' : ''}>60</span>
            <span className={targetAge === 63 ? 'text-amber-400 font-black' : ''}>63 (Default)</span>
            <span className={targetAge === 65 ? 'text-blue-400 font-black' : ''}>65</span>
            <span className={targetAge === 68 ? 'text-blue-400 font-black' : ''}>68</span>
            <span>75</span>
          </div>
        </div>

        {/* Quick Presets */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[10px] text-slate-400 mr-1">Quick Benchmarks:</span>
          {[
            { age: 55, label: 'Age 55 (FIRE)' },
            { age: 60, label: 'Age 60 (Stretch)' },
            { age: 63, label: 'Age 63 ★ (Target)' },
            { age: 65, label: 'Age 65' },
            { age: 68, label: 'Age 68 (UK State)' },
          ].map((preset) => (
            <button
              key={preset.age}
              type="button"
              onClick={() => handlePresetAge(preset.age)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all border ${
                targetAge === preset.age
                  ? preset.age === 63
                    ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.4)]'
                    : 'bg-blue-500 text-black border-blue-400'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Primary Forecast Display Cards (Workplace Pension vs 100% Tax-Free S&S ISA) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
        {/* Estimated Total Nest Egg */}
        <div className="p-4 bg-gradient-to-br from-blue-500/15 via-blue-500/5 to-transparent rounded-xl border border-blue-500/40 space-y-1">
          <span className="text-[10px] text-blue-300 uppercase tracking-widest block font-bold">
            Total Combined Nest Egg (Age {targetAge})
          </span>
          <div className="text-2xl font-black text-white digital-text-cyan">
            £{pensionCalculations.projectedNestEgg.toLocaleString()}
          </div>
          <span className="text-[10px] text-slate-400 block pt-1 border-t border-slate-800">
            Workplace: £{(pensionCalculations.projectedWorkplaceNestEgg ?? 0).toLocaleString()} · S&S ISA: £{(pensionCalculations.projectedIsaNestEgg ?? 0).toLocaleString()}
          </span>
        </div>

        {/* Workplace 25% Tax-Free Lump Sum (Workplace Pension ONLY) */}
        <div className="p-4 bg-gradient-to-br from-purple-500/15 via-purple-500/5 to-transparent rounded-xl border border-purple-500/40 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-purple-300 uppercase tracking-widest block font-bold">
              Workplace 25% Tax-Free Lump Sum
            </span>
            <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-purple-500/30 text-purple-200">
              PENSION ONLY
            </span>
          </div>
          <div className="text-2xl font-black text-purple-300 digital-text-purple">
            £{(pensionCalculations.workplaceTaxFreeLumpSum ?? pensionCalculations.taxFreeLumpSum25Pct).toLocaleString()}
          </div>
          <span className="text-[10px] text-slate-400 block pt-1 border-t border-slate-800">
            HMRC 25% rule applies to Workplace Pension only (75% remaining is taxable)
          </span>
        </div>

        {/* S&S ISA 100% Tax-Free Pot */}
        <div className="p-4 bg-gradient-to-br from-emerald-500/15 via-emerald-500/5 to-transparent rounded-xl border border-emerald-500/40 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-emerald-300 uppercase tracking-widest block font-bold">
              S&S ISA (100% Tax Free)
            </span>
            <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-300">
              0% TAX FOREVER
            </span>
          </div>
          <div className="text-2xl font-black text-emerald-400 digital-text-neon">
            £{(pensionCalculations.projectedIsaNestEgg ?? 0).toLocaleString()}
          </div>
          <span className="text-[10px] text-slate-400 block pt-1 border-t border-slate-800">
            Zero UK income tax & zero capital gains tax when withdrawn
          </span>
        </div>

        {/* Total Monthly Drawdown Split */}
        <div className="p-4 bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-transparent rounded-xl border border-amber-500/40 space-y-1">
          <span className="text-[10px] text-amber-300 uppercase tracking-widest block font-bold">
            Estimated Monthly Income
          </span>
          <div className="text-2xl font-black text-amber-300 digital-text-gold">
            £{pensionCalculations.projectedMonthlyDrawdown.toLocaleString()}
            <span className="text-xs text-slate-400 font-normal"> /mo</span>
          </div>
          <span className="text-[10px] text-slate-400 block pt-1 border-t border-slate-800">
            ISA £{(pensionCalculations.isaTaxFreeMonthlyDrawdown ?? 0).toLocaleString()}/mo (Tax-Free) + Pension £{(pensionCalculations.workplaceTaxableMonthlyDrawdown ?? 0).toLocaleString()}/mo (Taxable)
          </span>
        </div>
      </div>

      {/* Dedicated Pension vs ISA Tax Architecture Deep Dive */}
      <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-cyan-400" />
            <h4 className="font-bold text-white uppercase text-xs">
              UK Tax Architecture: Workplace Pension vs Stocks & Shares ISA at Age {targetAge}
            </h4>
          </div>
          <span className="text-[10px] text-slate-400">HMRC Statutory Treatment</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Workplace Pension Column */}
          <div className="p-3.5 rounded-lg bg-slate-950 border border-purple-500/30 space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span className="font-bold text-purple-300 uppercase text-[11px] flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
                Workplace Pension (Defined Contribution)
              </span>
              <span className="text-white font-black">
                £{(pensionCalculations.projectedWorkplaceNestEgg ?? 0).toLocaleString()}
              </span>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between items-center p-2 rounded bg-purple-500/10 border border-purple-500/20">
                <div>
                  <span className="font-bold text-purple-200 block">25% Tax-Free Lump Sum:</span>
                  <span className="text-[9px] text-slate-400">Zero tax payable under HMRC rules</span>
                </div>
                <span className="text-sm font-black text-purple-300">
                  £{(pensionCalculations.workplaceTaxFreeLumpSum ?? 0).toLocaleString()}
                </span>
              </div>

              <div className="flex justify-between items-center p-2 rounded bg-slate-900 border border-slate-800">
                <div>
                  <span className="font-bold text-slate-200 block">75% Remaining (Taxable Balance):</span>
                  <span className="text-[9px] text-slate-400">Drawdown subject to UK income tax</span>
                </div>
                <span className="text-sm font-bold text-amber-300">
                  £{(pensionCalculations.workplaceTaxableBalance ?? 0).toLocaleString()}
                </span>
              </div>

              <div className="flex justify-between items-center pt-1 text-slate-300">
                <span className="text-slate-400">Monthly Taxable Drawdown (4% Rule):</span>
                <span className="font-bold text-amber-300">
                  £{(pensionCalculations.workplaceTaxableMonthlyDrawdown ?? 0).toLocaleString()}/mo (Taxable)
                </span>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-800/80 leading-relaxed">
              ⚠️ <strong className="text-slate-200">Only the Workplace Pension</strong> is subject to the 25% tax-free lump sum allowance. The remaining 75% is added to your other earnings and taxed at your marginal UK Income Tax rate upon withdrawal.
            </p>
          </div>

          {/* Stocks & Shares ISA Column */}
          <div className="p-3.5 rounded-lg bg-slate-950 border border-emerald-500/30 space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <span className="font-bold text-emerald-300 uppercase text-[11px] flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                Stocks & Shares ISA
              </span>
              <span className="text-emerald-400 font-black">
                £{(pensionCalculations.projectedIsaNestEgg ?? 0).toLocaleString()}
              </span>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between items-center p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
                <div>
                  <span className="font-bold text-emerald-200 block">100% Tax-Free Lump Sum / Capital:</span>
                  <span className="text-[9px] text-emerald-300">Take out anytime with zero tax</span>
                </div>
                <span className="text-sm font-black text-emerald-300">
                  £{(pensionCalculations.projectedIsaNestEgg ?? 0).toLocaleString()}
                </span>
              </div>

              <div className="flex justify-between items-center p-2 rounded bg-slate-900 border border-slate-800">
                <div>
                  <span className="font-bold text-slate-200 block">Tax Due on Withdrawal:</span>
                  <span className="text-[9px] text-slate-400">Zero income tax, zero CGT</span>
                </div>
                <span className="text-sm font-black text-emerald-400">
                  £0.00 (ZERO TAX)
                </span>
              </div>

              <div className="flex justify-between items-center pt-1 text-slate-300">
                <span className="text-slate-400">Monthly Tax-Free Drawdown (4% Rule):</span>
                <span className="font-bold text-emerald-400">
                  £{(pensionCalculations.isaTaxFreeMonthlyDrawdown ?? 0).toLocaleString()}/mo (100% Net)
                </span>
              </div>
            </div>

            <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-800/80 leading-relaxed">
              ✓ <strong className="text-emerald-300">None of your Stocks & Shares ISA incurs tax</strong> when taking it out. Both capital withdrawals and monthly income drawdown are 100% tax-exempt in the UK.
            </p>
          </div>
        </div>

        {/* Combined Net Summary Banner */}
        <div className="p-2.5 rounded-lg bg-gradient-to-r from-purple-950/30 via-slate-900 to-emerald-950/30 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
          <div>
            <span className="text-slate-300 font-bold block">
              Total Tax-Free Capital at Age {targetAge}:
            </span>
            <span className="text-slate-400 text-[10px]">
              25% Workplace Pension (£{(pensionCalculations.workplaceTaxFreeLumpSum ?? 0).toLocaleString()}) + 100% S&S ISA (£{(pensionCalculations.projectedIsaNestEgg ?? 0).toLocaleString()})
            </span>
          </div>
          <div className="text-right">
            <span className="text-emerald-300 font-black text-base block">
              £{((pensionCalculations.workplaceTaxFreeLumpSum ?? 0) + (pensionCalculations.projectedIsaNestEgg ?? 0)).toLocaleString()} Tax-Free
            </span>
            <span className="text-[9px] text-amber-300">
              + £{(pensionCalculations.workplaceTaxableBalance ?? 0).toLocaleString()} taxable pension income
            </span>
          </div>
        </div>
      </div>

      {/* Two-Phase Strategy Roadmap */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
        {/* Phase 1 */}
        <div
          className={`p-3.5 rounded-xl border space-y-2 ${
            !isSupercharged
              ? 'bg-slate-900/90 border-blue-500/40'
              : 'bg-slate-900/40 border-slate-800 opacity-75'
          }`}
        >
          <div className="flex items-center justify-between text-blue-300 font-bold">
            <span className="flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  !isSupercharged ? 'bg-blue-400 animate-pulse' : 'bg-emerald-400'
                }`}
              />
              PHASE 1: PRE-HOUSE BASELINE
            </span>
            <span className="text-[10px] text-blue-400 font-black">
              {!isSupercharged ? 'ACTIVE NOW' : 'COMPLETED'}
            </span>
          </div>
          <div className="space-y-1 text-[11px] text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-400">• Stocks & Shares ISA:</span>
              <span className="font-bold text-white">
                £{pension.stocksIsaBalance.toLocaleString()} (@ £{pension.stocksIsaWeekly}/wk)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">
                • Workplace ({empPctPhase1}% You + {matchPctPhase1}% Match):
              </span>
              <span className="font-bold text-white">
                £{pension.workplacePensionBalance.toLocaleString()} (@ £{pension.workplacePensionWeekly}/wk)
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-800 pt-1 text-blue-300 font-bold">
              <span>Phase 1 Combined Inflow:</span>
              <span>
                £{pensionCalculations.weeklyPensionCurrent}/wk (£
                {pensionCalculations.monthlyPensionCurrent.toFixed(0)}/mo)
              </span>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 italic">
            Maintains full 5% employer match while routing surplus to the £25,000 House Deposit.
          </p>
        </div>

        {/* Phase 2 */}
        <div
          className={`p-3.5 rounded-xl border space-y-2 ${
            isSupercharged
              ? 'bg-emerald-950/20 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
              : 'bg-slate-900/60 border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between font-bold">
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span
                className={`w-2 h-2 rounded-full ${
                  isSupercharged ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'
                }`}
              />
              PHASE 2: PENSION SUPERCHARGE (MOMENT HOUSE IS SECURED)
            </span>
            <span className="text-[10px] text-emerald-400 font-black">
              {isSupercharged ? '⚡ ACTIVE' : 'STARTS ON HOUSE SECURED'}
            </span>
          </div>
          <div className="space-y-1 text-[11px] text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-400">• Stocks & Shares ISA Supercharge:</span>
              <span className="font-bold text-emerald-400">
                £{pension.stocksIsaTargetPostHouse}/wk (£
                {Math.round(pension.stocksIsaTargetPostHouse * 4.333)}/mo)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">
                • Workplace ({empPctPostHouse}% You + {matchPctPostHouse}% Max Match ={' '}
                {empPctPostHouse + matchPctPostHouse}%):
              </span>
              <span className="font-bold text-emerald-400">
                £{pensionCalculations.workplacePostHouseWeekly}/wk (£
                {Math.round(pensionCalculations.workplacePostHouseWeekly * 4.333)}/mo)
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-800 pt-1 text-emerald-300 font-bold">
              <span>Supercharged Combined Inflow:</span>
              <span>
                £{pensionCalculations.weeklyPensionPostHouse}/wk (£
                {pensionCalculations.monthlyPensionPostHouse.toFixed(0)}/mo)
              </span>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 italic">
            5% is the maximum employer match: post-house move scales to {empPctPostHouse}% your contribution + {matchPctPostHouse}% employer contribution.
          </p>
        </div>

        {/* Dedicated Analyse with AI Bot Action */}
        <button
          type="button"
          onClick={() => {
            const prompt = `Conduct an in-depth Pension & Long-Term Compounding analysis for Cameron Wingrove in Synergy System:
• Current Age: ${currentAge} | Target Retirement Age: ${targetAge} (${yearsRemaining} years compounding to ${retirementYear})
• Baseline Combined Fund: £${(pension.stocksIsaBalance + pension.workplacePensionBalance).toLocaleString()} (ISA: £${pension.stocksIsaBalance} | Workplace: £${pension.workplacePensionBalance})
• Pre-House Current Inflow: £${pensionCalculations.weeklyPensionCurrent}/wk (£${Math.round(pensionCalculations.monthlyPensionCurrent)}/mo)
• Post-House Supercharged Inflow: £${pensionCalculations.weeklyPensionPostHouse}/wk (£${Math.round(pensionCalculations.monthlyPensionPostHouse)}/mo)
• Projected Nest Egg at Age ${targetAge}: £${pensionCalculations.projectedNestEgg.toLocaleString()}
• 25% Tax-Free Lump Sum: £${pensionCalculations.taxFreeLumpSum25Pct.toLocaleString()}
• Safe Drawdown (4% SWR): £${pensionCalculations.projectedMonthlyDrawdown.toLocaleString()}/mo (£${pensionCalculations.projectedAnnualDrawdown.toLocaleString()}/yr)

Please evaluate:
1. Feasibility of retirement by Age ${targetAge} alongside the Rushden house purchase and Car Vault.
2. Index fund asset allocation strategy for the Stocks & Shares ISA (e.g. FTSE Global All Cap / S&P 500).
3. Exact tax efficiency and pension salary sacrifice gains on night shift gross earnings.`;
            hook.sendToCoach(prompt);
            toast.success('Analyzing Pension with AI Bot', 'Navigating to AI Chat with full compound projections...');
          }}
          className="w-full py-2.5 px-4 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/50 text-blue-200 font-bold flex items-center justify-center gap-2 transition-all cursor-pointer text-xs font-mono"
        >
          <Bot className="w-4 h-4 text-blue-300" />
          <span>Analyse Pension with AI Bot</span>
        </button>
      </div>
    </div>
  );
};
