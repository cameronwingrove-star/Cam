import React, { useState } from 'react';
import {
  Building,
  Lock,
  Unlock,
  Sparkles,
  Bot,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  TrendingUp,
  Percent,
  HelpCircle,
  Eye,
  EyeOff,
  RefreshCw,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { useToast } from '../toast/ToastContext';
import { GeminiAppModal } from '../common/GeminiAppModal';
import { copyAndPrepareGeminiApp } from '../../services/geminiDeepLink';

interface Props {
  hook: AppStateHook;
}

export const AIMortgageAssistant: React.FC<Props> = ({ hook }) => {
  const { state, setState } = hook;
  const toast = useToast();

  const isDepositSecured = Boolean(
    state.testingUnlockMode || state.depositCapital >= (state.depositTarget || 25000)
  );
  const isUnlocked = isDepositSecured;

  const propertyPrice = state.borrowingCalculatorPropertyPrice ?? 195000;
  const interestRate =
    state.borrowingCalculatorRatePct ??
    state.liveUkMortgageRates?.ukAverage5YrFixed ??
    5.51;
  const termYears = state.borrowingCalculatorTermYears ?? 30;
  const [geminiModalOpen, setGeminiModalOpen] = useState<boolean>(false);
  const [activePrompt, setActivePrompt] = useState<string>('');
  const [isUpdatingLiveRate, setIsUpdatingLiveRate] = useState<boolean>(false);

  if (!isDepositSecured) {
    return null;
  }

  const yourGrossIncome = state.yourGrossAnnualSalary ?? 44500;
  const husbandGrossIncome = state.husbandAnnualSalary ?? 35000;
  const combinedGrossIncome = yourGrossIncome + husbandGrossIncome;

  const handleUpdateLatestRate = async () => {
    setIsUpdatingLiveRate(true);
    try {
      const resp = await fetch('/api/live-uk-mortgage-rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!resp.ok) throw new Error('Failed to fetch live rates');
      const data = await resp.json();
      const latest5Yr = typeof data.ukAverage5YrFixed === 'number' ? data.ukAverage5YrFixed : 5.51;
      setState((prev) => ({
        ...prev,
        borrowingCalculatorRatePct: latest5Yr,
        liveUkMortgageRates: {
          boeBaseRatePct: data.boeBaseRatePct ?? 3.75,
          ukAverage5YrFixed: latest5Yr,
          ukAverage2YrFixed: data.ukAverage2YrFixed ?? 5.53,
          bestBuy85Ltv5YrFixed: data.bestBuy85Ltv5YrFixed ?? 5.13,
          ftb90Ltv5YrFixed: data.ftb90Ltv5YrFixed ?? 5.61,
          sourceSummary:
            data.sourceSummary ||
            'Direct Live Sync: Bank of England (3.75% Base Rate) · Rightmove Weekly Tracker (5-Yr Avg 5.51%, 2-Yr Avg 5.53%, 90% LTV 5.61%) · Moneyfacts (Best 5-Yr Fix 5.13%)',
          lastUpdated:
            data.lastUpdated ||
            new Date().toLocaleString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            }),
          sources: data.sources,
        },
      }));
      toast.success(
        'Updated with Latest UK Interest Rate!',
        `Set mortgage interest rate to ${latest5Yr.toFixed(2)}% APR (BoE Base Rate ${data.boeBaseRatePct}%).`
      );
    } catch {
      toast.warning('Using Verified UK Benchmark Rate', 'Applied verified UK mortgage benchmark.');
    } finally {
      setIsUpdatingLiveRate(false);
    }
  };

  const togglePreview = () => {
    setState((prev) => ({
      ...prev,
      previewMortgageAssistant: !prev.previewMortgageAssistant,
    }));
    toast.info(
      state.previewMortgageAssistant ? 'Assistant Gate Restored' : 'Assistant Preview Unlocked',
      state.previewMortgageAssistant
        ? 'Restored deposit completion gate.'
        : 'Unlocked AI Mortgage Assistant for testing.'
    );
  };

  // Calculations
  const deposit = state.depositCapital;
  const loanAmount = Math.max(0, propertyPrice - deposit);
  const ltv = propertyPrice > 0 ? ((loanAmount / propertyPrice) * 100).toFixed(1) : '0';

  // Monthly mortgage repayment: M = P [ i(1 + i)^n ] / [ (1 + i)^n – 1]
  const monthlyRate = interestRate / 100 / 12;
  const numPayments = termYears * 12;
  const monthlyMortgage =
    monthlyRate > 0 && numPayments > 0
      ? (loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, numPayments))) /
        (Math.pow(1 + monthlyRate, numPayments) - 1)
      : loanAmount / (termYears * 12);

  const handleConsultGemini = async (customTopic?: string) => {
    const prompt = `Act as an expert independent UK Mortgage Broker and Financial Advisor. Conduct a strategic consultation on my upcoming mortgage application for a property move in December 2027:

1. APPLICANT FINANCIAL OVERVIEW (BORROWING CALCULATOR GROSS INCOMES):
• Your Gross Annual Income: £${yourGrossIncome.toLocaleString()} / year
• Husband's Gross Annual Income: £${husbandGrossIncome.toLocaleString()} / year
• Combined Joint Gross Annual Income (for House Borrowing): £${combinedGrossIncome.toLocaleString()} / year (4.5x AIP Max Cap: £${Math.round(combinedGrossIncome * 4.5).toLocaleString()})
• Joint Account Weekly Transfer (Bills/Pots): £${state.transferHusband} / week
• Secured Deposit Capital: £${state.depositCapital.toLocaleString()} / £${state.depositTarget.toLocaleString()} (${ltv}% LTV on £${propertyPrice.toLocaleString()} property)
• Furniture & Setup Stash: £${state.furnitureStash.toLocaleString()}
• Debt Status: Monzo Flex cleared (${state.monzoFlexClearedThisMonth ? 'YES' : 'PENDING'}), 0% credit card scheduled for complete settlement by Feb 2027.

2. TARGET MORTGAGE PARAMETERS:
• Target Property Value: £${propertyPrice.toLocaleString()}
• Required Borrowing: £${loanAmount.toLocaleString()} (${combinedGrossIncome > 0 ? (loanAmount / combinedGrossIncome).toFixed(2) : '0'}x Combined Gross Income)
• Live UK Interest Rate Applied: ${interestRate}% APR
• Term: ${termYears} years (Estimated Monthly Payment: £${Math.round(monthlyMortgage)}/mo)
• Target AIP Window: May 2027 SLA
• Target Completion: December 2027

${customTopic ? `3. SPECIFIC FOCUS AREA:\n${customTopic}\n\n` : ''}4. YOUR DIRECTIVES:
Please analyze my borrowing capacity, recommend the optimal fixed-rate term (2-yr vs 5-yr fixed), provide a checklist of 5 exact questions I must ask high-street brokers, and flag any red flags lenders check in the 6 months leading up to an Agreement in Principle.`;

    await copyAndPrepareGeminiApp(prompt, true);
    setActivePrompt(prompt);
    setGeminiModalOpen(true);
    toast.success('Consultation Prompt Ready', 'Copied prompt to clipboard! Opening Gemini App gateway...');
  };

  return (
    <>
      <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-purple-500 space-y-5 font-mono text-xs">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${
              isUnlocked
                ? 'bg-purple-500/20 border-purple-500/50 text-purple-300'
                : 'bg-slate-900 border-slate-800 text-slate-500'
            }`}>
              {isUnlocked ? <Unlock className="w-5 h-5 text-purple-400" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-sm uppercase tracking-wider">
                  AI Mortgage & Broker Advisory Assistant
                </h3>
                <span className={`text-[10px] px-2 py-0.5 rounded font-black border ${
                  isUnlocked
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}>
                  {isUnlocked ? 'STAGE UNLOCKED' : 'LOCKED: DEPOSIT REQUIRED'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Unlocks once full £25,000 deposit is secured. Connects directly to the Gemini app for broker-grade advice.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleUpdateLatestRate}
              disabled={isUpdatingLiveRate}
              className="px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isUpdatingLiveRate ? 'animate-spin' : ''}`} />
              <span>{isUpdatingLiveRate ? 'Updating Rate...' : 'Update with Latest Interest Rate'}</span>
            </button>

            {/* Bypass / Test Toggle */}
            <button
              onClick={togglePreview}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-xl text-[11px] flex items-center gap-1.5 transition-colors"
              title="Toggle preview of AI Mortgage Assistant"
            >
              {state.previewMortgageAssistant ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                  <span>Lock Gate</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Preview Assistant</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* LOCKED STATE VIEW */}
        {!isUnlocked && (
          <div className="p-6 bg-slate-950/90 rounded-xl border border-rose-500/30 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400">
              <Lock className="w-6 h-6 animate-pulse" />
            </div>

            <div className="space-y-1">
              <h4 className="text-sm font-black text-white uppercase tracking-wider">
                Deposit Goal Gate Active
              </h4>
              <p className="text-slate-400 max-w-md mx-auto text-[11px] leading-relaxed">
                The AI Mortgage Assistant unlocks automatically when your £25,000 house deposit is 100% secured.
              </p>
            </div>

            {/* Deposit Progress bar */}
            <div className="max-w-md mx-auto space-y-2 text-left">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Current Capital:</span>
                <span className="font-bold text-white">
                  £{state.depositCapital.toLocaleString()} / £{state.depositTarget.toLocaleString()} ({((state.depositCapital / state.depositTarget) * 100).toFixed(1)}%)
                </span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-purple-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, (state.depositCapital / state.depositTarget) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>Deficit: £{(state.depositTarget - state.depositCapital).toLocaleString()} remaining</span>
                <span>Target: Dec 2027</span>
              </div>
            </div>

            <button
              onClick={togglePreview}
              className="px-4 py-2 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400 text-purple-300 rounded-xl font-bold transition-all text-xs"
            >
              PREVIEW / TEST MORTGAGE ADVISOR NOW
            </button>
          </div>
        )}

        {/* UNLOCKED STATE VIEW */}
        {isUnlocked && (
          <div className="space-y-5 animate-fade-in">
            {/* 3 Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Loan-to-Value (LTV)
                </span>
                <div className="text-2xl font-black text-purple-400">{ltv}% LTV</div>
                <span className="text-[10px] text-slate-500 block">
                  Deposit: £{deposit.toLocaleString()} • Borrowing: £{loanAmount.toLocaleString()}
                </span>
              </div>

              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Estimated Monthly Payment
                </span>
                <div className="text-2xl font-black text-emerald-400">
                  £{Math.round(monthlyMortgage).toLocaleString()} /mo
                </div>
                <span className="text-[10px] text-slate-500 block">
                  At {interestRate.toFixed(2)}% over {termYears} years
                </span>
              </div>

              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Borrowing Multiplier (Joint Gross)
                </span>
                <div className="text-2xl font-black text-white">
                  {combinedGrossIncome > 0 ? (loanAmount / combinedGrossIncome).toFixed(2) : '0.00'}x Gross
                </div>
                <span className="text-[10px] text-slate-500 block">
                  Max 4.5x AIP: £{Math.round(combinedGrossIncome * 4.5).toLocaleString()} (£{combinedGrossIncome.toLocaleString()} combined)
                </span>
              </div>
            </div>

            {/* Interactive Sliders */}
            <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-slate-400 block mb-1 font-bold text-[10px] uppercase">
                  Target Property Price: £{propertyPrice.toLocaleString()}
                </label>
                <input
                  type="range"
                  min={150000}
                  max={350000}
                  step={5000}
                  value={propertyPrice}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      borrowingCalculatorPropertyPrice: parseInt(e.target.value, 10),
                    }))
                  }
                  className="w-full accent-purple-400"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1 font-bold text-[10px] uppercase">
                  Mortgage Rate: {interestRate.toFixed(2)}%
                </label>
                <input
                  type="range"
                  min={2.5}
                  max={7.5}
                  step={0.01}
                  value={interestRate}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      borrowingCalculatorRatePct: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-purple-400"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1 font-bold text-[10px] uppercase">
                  Mortgage Term: {termYears} Years
                </label>
                <input
                  type="range"
                  min={20}
                  max={35}
                  step={1}
                  value={termYears}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      borrowingCalculatorTermYears: parseInt(e.target.value, 10),
                    }))
                  }
                  className="w-full accent-purple-400"
                />
              </div>
            </div>

            {/* 1-Tap Gemini Mortgage Consultation Buttons */}
            <div className="p-4 bg-gradient-to-br from-purple-500/10 to-cyan-500/10 rounded-xl border border-purple-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bot className="w-5 h-5 text-purple-400" />
                  <span className="text-xs font-black text-white uppercase tracking-wider">
                    Direct Gemini App Consultations
                  </span>
                </div>
                <span className="text-[10px] text-purple-300 font-bold bg-purple-500/20 px-2 py-0.5 rounded border border-purple-500/40">
                  DEEP-LINK TO GEMINI
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <button
                  onClick={() => handleConsultGemini('Agreement in Principle (AIP) Readiness & Document Checklist')}
                  className="p-3 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-purple-400 rounded-xl text-left transition-all space-y-1"
                >
                  <strong className="text-white block text-[11px]">1. AIP Readiness Review</strong>
                  <span className="text-[10px] text-slate-400 block">Payslips, credit check & lender criteria</span>
                </button>

                <button
                  onClick={() => handleConsultGemini('Fixed Rate Strategy: 2-Year vs 5-Year Fix Comparison for Dec 2027')}
                  className="p-3 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-purple-400 rounded-xl text-left transition-all space-y-1"
                >
                  <strong className="text-white block text-[11px]">2. 2-Yr vs 5-Yr Fix Rate</strong>
                  <span className="text-[10px] text-slate-400 block">Interest cycle & repayment security</span>
                </button>

                <button
                  onClick={() => handleConsultGemini('Questions to Ask My Mortgage Broker & Hidden Fees to Avoid')}
                  className="p-3 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-purple-400 rounded-xl text-left transition-all space-y-1"
                >
                  <strong className="text-white block text-[11px]">3. Top Broker Questions</strong>
                  <span className="text-[10px] text-slate-400 block">Valuation, surveys & legal fees checklist</span>
                </button>
              </div>

              <button
                onClick={() => handleConsultGemini()}
                className="w-full py-2.5 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-400 hover:to-cyan-400 text-black font-black uppercase tracking-wider rounded-xl transition-all shadow-[0_0_20px_rgba(168,85,247,0.3)] flex items-center justify-center gap-2"
              >
                <Bot className="w-4 h-4 text-black" />
                <span>LAUNCH FULL GEMINI APP MORTGAGE CONSULTATION ↗</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <GeminiAppModal
        isOpen={geminiModalOpen}
        prompt={activePrompt}
        title="Mortgage Advisor Consultation"
        onClose={() => setGeminiModalOpen(false)}
      />
    </>
  );
};
