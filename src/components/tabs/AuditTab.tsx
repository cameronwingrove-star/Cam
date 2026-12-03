import React, { useState } from 'react';
import {
  CheckSquare,
  Lock,
  Unlock,
  ShieldCheck,
  History,
  AlertCircle,
  Sparkles,
  ChevronRight,
  Clock,
  Layers,
  Bot,
  Bell,
  CheckCircle2,
  ExternalLink,
  Award,
  Zap,
  Download,
  CloudUpload,
  Mail,
  Send,
  FileText,
  BellOff,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import { useToast } from '../toast/ToastContext';
import { LifecycleStageId } from '../../types';
import { GeminiAppModal } from '../common/GeminiAppModal';
import { copyAndPrepareGeminiApp } from '../../services/geminiDeepLink';
import { GeminiChatBot } from '../common/GeminiChatBot';
import { getIsoWeekId, getMonthId } from '../../services/executiveReportEngine';

interface Props {
  hook: AppStateHook;
}

interface StageGoalItem {
  key: string;
  stageId: LifecycleStageId;
  vector: string;
  code: string;
  title: string;
  color: string;
  border: string;
}

const STAGE_DEFINITIONS: { id: LifecycleStageId; label: string; badge: string; desc: string }[] = [
  {
    id: 'stage1_pre_house_pre_car',
    label: 'Stage 1: Pre-House & Pre-Car',
    badge: 'CURRENT FOCUS',
    desc: 'Deposit pacing towards £25k, driving theory & 20hrs, Car Vault 1p-365, Monzo Flex burndown, daily shift nutrition & conditioning.',
  },
  {
    id: 'stage2_pre_house_with_car',
    label: 'Stage 2: Pre-House with Car Secured',
    badge: 'UNLOCKED WITH CAR',
    desc: 'Travel Pot becomes Car Running Costs, autonomous commuting active, final £25k deposit sprint + secure £3,000 Emergency Fund while house hunting.',
  },
  {
    id: 'stage3_house_with_car',
    label: 'Stage 3: House & Car Secured',
    badge: 'UNLOCKED AT £25K',
    desc: '£3k Emergency Fund & £25k Deposit secured! Rent becomes Mortgage, Entertainment expands, Holiday Fund & Date Nights unlock + Pension Supercharge (10%+5%) starts.',
  },
  {
    id: 'stage4_long_term_wealth',
    label: 'Stage 4: Long-Term Wealth & Lifestyle',
    badge: 'POST-MOVE ACCELERATION',
    desc: 'S&S ISA £100+/wk, workplace pension 10% employee + 5% max match (£123/wk), Holiday & Date Night funds active, retirement age 63 compounding.',
  },
];

const STAGE_GOALS: Record<LifecycleStageId, StageGoalItem[]> = {
  stage1_pre_house_pre_car: [
    { key: 's1_g1', stageId: 'stage1_pre_house_pre_car', vector: 'PROPERTY', code: 'V01', title: '£10k Baseline deposit secured in capital pot', color: 'text-purple-400', border: 'border-purple-500/30' },
    { key: 's1_g2', stageId: 'stage1_pre_house_pre_car', vector: 'PROPERTY', code: 'V01', title: 'Save towards £15k mid-point capital milestone & £3k Emergency Fund baseline', color: 'text-purple-400', border: 'border-purple-500/30' },
    { key: 's1_g3', stageId: 'stage1_pre_house_pre_car', vector: 'PROPERTY', code: 'V01', title: 'Maintain weekly proportional joint surplus flow to house deposit', color: 'text-purple-400', border: 'border-purple-500/30' },
    { key: 's1_g4', stageId: 'stage1_pre_house_pre_car', vector: 'MOBILITY', code: 'V02', title: 'Bedford theory test booking confirmed & practiced at 95%+ pass mark', color: 'text-cyan-400', border: 'border-cyan-500/30' },
    { key: 's1_g5', stageId: 'stage1_pre_house_pre_car', vector: 'MOBILITY', code: 'V02', title: 'Theory test passed & official DVSA pass certificate stored', color: 'text-cyan-400', border: 'border-cyan-500/30' },
    { key: 's1_g6', stageId: 'stage1_pre_house_pre_car', vector: 'MOBILITY', code: 'V02', title: 'Log initial 20 practical driving hours in automatic vehicle', color: 'text-cyan-400', border: 'border-cyan-500/30' },
    { key: 's1_g7', stageId: 'stage1_pre_house_pre_car', vector: 'CAR VAULT', code: 'V03', title: '1p & 4p daily savings challenge active (consistency maintained)', color: 'text-amber-400', border: 'border-amber-500/30' },
    { key: 's1_g8', stageId: 'stage1_pre_house_pre_car', vector: 'NUTRITION (DAILY)', code: 'V04', title: 'Daily shift checks logged (00:15 pre-shift meal, 04:30 snack, 11:30 recovery + day-off balance)', color: 'text-emerald-400', border: 'border-emerald-500/30' },
    { key: 's1_g9', stageId: 'stage1_pre_house_pre_car', vector: 'CONDITIONING (DAILY)', code: 'V05', title: 'Daily shift checks logged (5-min decompression, VILPA stairs & micro-workouts across Mon-Thu)', color: 'text-rose-400', border: 'border-rose-500/30' },
    { key: 's1_g10', stageId: 'stage1_pre_house_pre_car', vector: 'FINANCIALS', code: 'V06', title: 'Monzo Flex £600 monthly installment cleared on schedule', color: 'text-amber-400', border: 'border-amber-500/30' },
    { key: 's1_g11', stageId: 'stage1_pre_house_pre_car', vector: 'FINANCIALS', code: 'V06', title: 'Consumables spending kept within £441 zero-based budget cap', color: 'text-amber-400', border: 'border-amber-500/30' },
    { key: 's1_g12', stageId: 'stage1_pre_house_pre_car', vector: 'PENSION', code: 'V07', title: 'Pension baseline maintained (£25/wk S&S ISA + £82/wk 5%+5% Workplace match)', color: 'text-blue-400', border: 'border-blue-500/30' },
  ],
  stage2_pre_house_with_car: [
    { key: 's2_g1', stageId: 'stage2_pre_house_with_car', vector: 'MOBILITY', code: 'V02', title: 'DVSA Practical driving test passed & full UK driving license issued', color: 'text-cyan-400', border: 'border-cyan-500/30' },
    { key: 's2_g2', stageId: 'stage2_pre_house_with_car', vector: 'CAR VAULT', code: 'V03', title: '100% Cash outright vehicle purchase acquired (£3,339+ capital)', color: 'text-amber-400', border: 'border-amber-500/30' },
    { key: 's2_g3', stageId: 'stage2_pre_house_with_car', vector: 'FINANCIALS', code: 'V06', title: 'Travel Pot converted to Car Running Costs pot (Fuel, Insurance & Maintenance)', color: 'text-cyan-400', border: 'border-cyan-500/30' },
    { key: 's2_g4', stageId: 'stage2_pre_house_with_car', vector: 'PROPERTY', code: 'V01', title: 'Accelerate capital transfer to reach full £25,000 house deposit', color: 'text-purple-400', border: 'border-purple-500/30' },
    { key: 's2_g5', stageId: 'stage2_pre_house_with_car', vector: 'EMERGENCY FUND', code: 'V01', title: 'Secure £3,000 Pre-Move Emergency Fund while house hunting prior to moving in', color: 'text-emerald-400', border: 'border-emerald-500/30' },
    { key: 's2_g6', stageId: 'stage2_pre_house_with_car', vector: 'FINANCIALS', code: 'V06', title: 'Monzo Flex cleared down to £0 total balance', color: 'text-amber-400', border: 'border-amber-500/30' },
    { key: 's2_g7', stageId: 'stage2_pre_house_with_car', vector: 'FINANCIALS', code: 'V06', title: '0% Credit Card full clearance & May 2027 AIP broker approval', color: 'text-amber-400', border: 'border-amber-500/30' },
  ],
  stage3_house_with_car: [
    { key: 's3_g1', stageId: 'stage3_house_with_car', vector: 'PROPERTY', code: 'V01', title: 'Full £25,000 deposit & £3,000 Pre-Move Emergency Fund verified in savings', color: 'text-purple-400', border: 'border-purple-500/30' },
    { key: 's3_g2', stageId: 'stage3_house_with_car', vector: 'PROPERTY', code: 'V01', title: 'Conveyancing searches, exchange of contracts & keys collected (Rent ➔ Mortgage)', color: 'text-purple-400', border: 'border-purple-500/30' },
    { key: 's3_g3', stageId: 'stage3_house_with_car', vector: 'PENSION', code: 'V07', title: 'Moment house secured: Start Pension Supercharge (10% You + 5% Employer Match & £100/wk ISA)', color: 'text-blue-400', border: 'border-blue-500/30' },
    { key: 's3_g4', stageId: 'stage3_house_with_car', vector: 'LIFESTYLE POTS', code: 'V06', title: 'Unlock Holiday Fund (£60/wk) & Date Nights Pot (£40/wk) once House & Car secured', color: 'text-amber-400', border: 'border-amber-500/30' },
    { key: 's3_g5', stageId: 'stage3_house_with_car', vector: 'LIFESTYLE POTS', code: 'V06', title: 'Expand weekly Entertainment budget (£45 ➔ £85/wk) & deploy £3,000 Furniture Stash', color: 'text-emerald-400', border: 'border-emerald-500/30' },
  ],
  stage4_long_term_wealth: [
    { key: 's4_g1', stageId: 'stage4_long_term_wealth', vector: 'PENSION', code: 'V07', title: 'Maintain Supercharged Stocks & Shares ISA at £100+/wk (£433+/mo)', color: 'text-blue-400', border: 'border-blue-500/30' },
    { key: 's4_g2', stageId: 'stage4_long_term_wealth', vector: 'PENSION', code: 'V07', title: 'Maintain workplace pension at 10% employee + 5% max employer match (£123/wk)', color: 'text-blue-400', border: 'border-blue-500/30' },
    { key: 's4_g3', stageId: 'stage4_long_term_wealth', vector: 'LIFESTYLE', code: 'V06', title: 'Enjoy funded Holiday Pot, Date Nights & Expanded Entertainment alongside mortgage', color: 'text-amber-400', border: 'border-amber-500/30' },
    { key: 's4_g4', stageId: 'stage4_long_term_wealth', vector: 'FINANCIALS', code: 'V06', title: 'Maintain £3,000 Emergency Fund buffer & log monthly pension statement balances', color: 'text-purple-400', border: 'border-purple-500/30' },
    { key: 's4_g5', stageId: 'stage4_long_term_wealth', vector: 'HEALTH (DAILY)', code: 'V04', title: 'Sustain daily shift & day-off balanced nutrition and conditioning checks', color: 'text-emerald-400', border: 'border-emerald-500/30' },
  ],
};

export const AuditTab: React.FC<Props> = ({ hook }) => {
  const { state, lockAudit, setLifecycleStage } = hook;
  const toast = useToast();

  const currentStageId = state.currentLifecycleStage || 'stage1_pre_house_pre_car';
  const [viewStageId, setViewStageId] = useState<LifecycleStageId>(currentStageId);
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [notes, setNotes] = useState<string>('');

  // Checklist state for active stage goals
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    s1_g1: true,
    s1_g2: true,
    s1_g3: true,
    s1_g4: true,
    s1_g5: false,
    s1_g6: false,
    s1_g7: true,
    s1_g8: true,
    s1_g9: true,
    s1_g10: true,
    s1_g11: true,
    s1_g12: true,
  });

  const [geminiModalOpen, setGeminiModalOpen] = useState<boolean>(false);
  const [geminiPrompt, setGeminiPrompt] = useState<string>('');

  const currentStageDefinition =
    STAGE_DEFINITIONS.find((s) => s.id === viewStageId) || STAGE_DEFINITIONS[0];
  const activeStageGoals = STAGE_GOALS[viewStageId] || STAGE_GOALS.stage1_pre_house_pre_car;

  const verifiedCount = activeStageGoals.filter((g) => checklist[g.key]).length;
  const totalCount = activeStageGoals.length;
  const pctVerified = Math.round((verifiedCount / totalCount) * 100);

  const handleToggle = (key: string) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleLockAudit = () => {
    lockAudit(notes, verifiedCount);
    setNotes('');
    setActiveStep(1);
    toast.success(
      'Master Weekly Audit Sealed',
      `Archived weekly audit for ${currentStageDefinition.label} (${verifiedCount}/${totalCount} verified).`
    );
  };

  const handleSendAuditToGeminiApp = async (reflectionText?: string) => {
    const prompt = `Conduct a strategic weekly audit analysis for Cameron Wingrove in Synergy System:
...`;
    await copyAndPrepareGeminiApp(prompt, true);
    setGeminiPrompt(prompt);
    setGeminiModalOpen(true);
    toast.success('Audit Debrief Ready', 'Copied audit payload to clipboard! Opening Gemini App gateway...');
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 animate-fade-in font-mono text-xs overflow-hidden">
      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-6 pb-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
              <h2 className="text-2xl font-black text-white tracking-tight uppercase flex items-center gap-2">
                <CheckSquare className="w-6 h-6 text-cyan-400" />
                Master Weekly Audit & Staged Verification
              </h2>
            </div>
            <p className="text-slate-400 mt-1">
              Strictly filtered by your current lifecycle stage. Only relevant active goals are listed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => hook.downloadReportAsPdf('weekly')}
              className="px-3.5 py-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black uppercase rounded-xl flex items-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.25)] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF Report</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await hook.saveReportPdfToGoogleDrive('weekly');
                } catch (err: any) {
                  toast.error(
                    'Google Drive Save Error',
                    err?.message || 'Sign in with Google first to save PDF to Google Drive.'
                  );
                }
              }}
              className="px-3.5 py-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black uppercase rounded-xl flex items-center gap-1.5 shadow-[0_0_15px_rgba(6,182,212,0.25)] cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" />
              <span>Save PDF to Drive</span>
            </button>
            <GeminiChatBot contextData={state} title="Gemini Analysis Gateway" activeTab="audit" />
            <button
              type="button"
              onClick={() => handleSendAuditToGeminiApp()}
              className="px-3 py-2 bg-slate-900 hover:bg-slate-850 border border-slate-700 text-slate-400 hover:text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
              title="Open in Gemini App"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Gemini App ↗</span>
            </button>
          </div>
        </div>

        {/* WEEKLY & MONTHLY EXECUTIVE SUBMISSION & AUTO-EMAIL CENTER */}
        {(() => {
          const now = new Date();
          const currentWeekId = getIsoWeekId(now);
          const currentMonthId = getMonthId(now);
          const weekGate = state.weeklySubmissionGates?.[currentWeekId] || {
            weekId: currentWeekId,
            monthId: currentMonthId,
            weeklyInputsSubmitted: false,
            weeklyAuditSubmitted: false,
            weeklyReflectionSubmitted: false,
            status: 'draft' as const,
            updatedAt: '',
          };
          const monthGate = state.monthlySubmissionGates?.[currentMonthId] || {
            monthId: currentMonthId,
            monthlyWealthSubmitted: false,
            monthlyAuditSubmitted: false,
            monthlyReportSubmitted: false,
            status: 'draft' as const,
            updatedAt: '',
          };
          const weeklyDoneCount = [
            weekGate.weeklyInputsSubmitted,
            weekGate.weeklyAuditSubmitted,
            weekGate.weeklyReflectionSubmitted,
          ].filter(Boolean).length;
          const monthlyDoneCount = [
            monthGate.monthlyWealthSubmitted,
            monthGate.monthlyAuditSubmitted,
            monthGate.monthlyReportSubmitted,
          ].filter(Boolean).length;

          return (
            <div
              id="executive-submission-center"
              className="hud-panel rounded-2xl p-4 sm:p-5 border-t-4 border-t-emerald-400 space-y-4 bg-slate-950/85"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-emerald-400" />
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">
                      Weekly & Monthly Executive Submissions · Auto-Email Engine
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Includes every piece of progress (Property, Vaults, Debts, Pension/ISA, Driving, Health, Goals, Audits & Reflections). Completing all 3 gates automatically emails the full report + A4 PDF.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 shrink-0">
                  <BellOff className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Quiet Alerts: End-of-Week & Month Only</span>
                </div>
              </div>

              {hook.lastExecutiveDispatchMessage && (
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-emerald-500/30 text-[11px] text-emerald-200 flex items-center justify-between gap-2">
                  <span>{hook.lastExecutiveDispatchMessage}</span>
                  {hook.isDispatchingExecutiveEmail && (
                    <span className="text-[10px] text-cyan-300 animate-pulse font-bold shrink-0">
                      SENDING...
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* WEEKLY SUBMISSION CARD */}
                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest block">
                        Weekly Executive Cycle
                      </span>
                      <h4 className="text-sm font-black text-white">
                        Week {currentWeekId} ({weeklyDoneCount}/3 Submitted)
                      </h4>
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-black uppercase border ${
                        weekGate.status === 'sent'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : weekGate.status === 'ready'
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {weekGate.status === 'sent'
                        ? 'EMAILED ✓'
                        : weekGate.status === 'ready'
                        ? 'READY'
                        : 'IN PROGRESS'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={hook.isDispatchingExecutiveEmail}
                      onClick={() => hook.submitWeeklyGate('inputs')}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        weekGate.weeklyInputsSubmitted
                          ? 'bg-emerald-950/30 border-emerald-500/45 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-cyan-500/40'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            weekGate.weeklyInputsSubmitted ? 'text-emerald-400' : 'text-slate-600'
                          }`}
                        />
                        <div>
                          <div className="text-[11px] font-bold">1. Weekly Inputs Confirmed</div>
                          <div className="text-[10px] text-slate-400">
                            Finance pots, debts, vaults, driving & health telemetry up to date
                          </div>
                        </div>
                      </div>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-900">
                        {weekGate.weeklyInputsSubmitted ? 'DONE' : 'CONFIRM'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={hook.isDispatchingExecutiveEmail}
                      onClick={() => hook.submitWeeklyGate('audit')}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        weekGate.weeklyAuditSubmitted
                          ? 'bg-emerald-950/30 border-emerald-500/45 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-cyan-500/40'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            weekGate.weeklyAuditSubmitted ? 'text-emerald-400' : 'text-slate-600'
                          }`}
                        />
                        <div>
                          <div className="text-[11px] font-bold">2. Master Weekly Audit Sealed</div>
                          <div className="text-[10px] text-slate-400">
                            Auto-checks when you seal Step 3 below (or confirm here)
                          </div>
                        </div>
                      </div>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-900">
                        {weekGate.weeklyAuditSubmitted ? 'DONE' : 'CONFIRM'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={hook.isDispatchingExecutiveEmail}
                      onClick={() => hook.submitWeeklyGate('reflection')}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        weekGate.weeklyReflectionSubmitted
                          ? 'bg-emerald-950/30 border-emerald-500/45 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-cyan-500/40'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            weekGate.weeklyReflectionSubmitted ? 'text-emerald-400' : 'text-slate-600'
                          }`}
                        />
                        <div>
                          <div className="text-[11px] font-bold">3. 5-Pillar Weekly Reflection Submitted</div>
                          <div className="text-[10px] text-slate-400">
                            Auto-checks when saved in Reflections tab (or confirm here)
                          </div>
                        </div>
                      </div>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-900">
                        {weekGate.weeklyReflectionSubmitted ? 'DONE' : 'CONFIRM'}
                      </span>
                    </button>
                  </div>

                  {weekGate.commentary && (
                    <div className="p-3 rounded-xl bg-slate-950 border border-cyan-500/30 space-y-1.5 text-[11px]">
                      <div className="text-emerald-300">
                        <strong>Top Win:</strong> {weekGate.commentary.topWin}
                      </div>
                      <div className="text-rose-300">
                        <strong>Primary Leak:</strong> {weekGate.commentary.primaryLeak}
                      </div>
                      <div className="text-cyan-300">
                        <strong>#1 Directive:</strong> {weekGate.commentary.nextWeekDirective}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={hook.isDispatchingExecutiveEmail}
                      onClick={() =>
                        hook.dispatchExecutiveReportEmail('weekly', currentWeekId, weekGate.status === 'sent')
                      }
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black uppercase text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {weekGate.status === 'sent' ? 'Resend Weekly Email' : 'Email Weekly Report Now'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => hook.downloadCompleteExecutivePdf('weekly', currentWeekId)}
                      className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold uppercase text-[11px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-cyan-400" />
                      <span>A4 PDF</span>
                    </button>
                  </div>
                </div>

                {/* MONTHLY SUBMISSION CARD */}
                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] text-purple-400 font-bold uppercase tracking-widest block">
                        Monthly Executive Rollup
                      </span>
                      <h4 className="text-sm font-black text-white">
                        Month {currentMonthId} ({monthlyDoneCount}/3 Submitted)
                      </h4>
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-black uppercase border ${
                        monthGate.status === 'sent'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : monthGate.status === 'ready'
                          ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {monthGate.status === 'sent'
                        ? 'EMAILED ✓'
                        : monthGate.status === 'ready'
                        ? 'READY'
                        : 'IN PROGRESS'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={hook.isDispatchingExecutiveEmail}
                      onClick={() => hook.submitMonthlyGate('wealth')}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        monthGate.monthlyWealthSubmitted
                          ? 'bg-purple-950/30 border-purple-500/45 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-purple-500/40'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            monthGate.monthlyWealthSubmitted ? 'text-purple-400' : 'text-slate-600'
                          }`}
                        />
                        <div>
                          <div className="text-[11px] font-bold">1. Monthly Wealth, Pension & ISA Inputs</div>
                          <div className="text-[10px] text-slate-400">
                            Workplace pension, S&S ISA, Deposit LISAs, Vaults & Debts updated
                          </div>
                        </div>
                      </div>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-900">
                        {monthGate.monthlyWealthSubmitted ? 'DONE' : 'CONFIRM'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={hook.isDispatchingExecutiveEmail}
                      onClick={() => hook.submitMonthlyGate('audit')}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        monthGate.monthlyAuditSubmitted
                          ? 'bg-purple-950/30 border-purple-500/45 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-purple-500/40'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            monthGate.monthlyAuditSubmitted ? 'text-purple-400' : 'text-slate-600'
                          }`}
                        />
                        <div>
                          <div className="text-[11px] font-bold">2. Monthly Stage & Vector Audit Verified</div>
                          <div className="text-[10px] text-slate-400">
                            All 6 life vectors, goals & monthly milestones reconciled
                          </div>
                        </div>
                      </div>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-900">
                        {monthGate.monthlyAuditSubmitted ? 'DONE' : 'CONFIRM'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={hook.isDispatchingExecutiveEmail}
                      onClick={() => hook.submitMonthlyGate('report')}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        monthGate.monthlyReportSubmitted
                          ? 'bg-purple-950/30 border-purple-500/45 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-purple-500/40'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            monthGate.monthlyReportSubmitted ? 'text-purple-400' : 'text-slate-600'
                          }`}
                        />
                        <div>
                          <div className="text-[11px] font-bold">3. Monthly Executive Rollup Approved</div>
                          <div className="text-[10px] text-slate-400">
                            Triggers full monthly + weekly rollup auto-email & A4 PDF
                          </div>
                        </div>
                      </div>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-900">
                        {monthGate.monthlyReportSubmitted ? 'DONE' : 'CONFIRM'}
                      </span>
                    </button>
                  </div>

                  {monthGate.commentary && (
                    <div className="p-3 rounded-xl bg-slate-950 border border-purple-500/30 space-y-1.5 text-[11px]">
                      <div className="text-emerald-300">
                        <strong>Top Win:</strong> {monthGate.commentary.topWin}
                      </div>
                      <div className="text-rose-300">
                        <strong>Primary Leak:</strong> {monthGate.commentary.primaryLeak}
                      </div>
                      <div className="text-purple-300">
                        <strong>#1 Directive:</strong> {monthGate.commentary.nextWeekDirective}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={hook.isDispatchingExecutiveEmail}
                      onClick={() =>
                        hook.dispatchExecutiveReportEmail('monthly', currentMonthId, monthGate.status === 'sent')
                      }
                      className="flex-1 py-2 px-3 rounded-xl bg-purple-500 hover:bg-purple-400 disabled:opacity-50 text-slate-950 font-black uppercase text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {monthGate.status === 'sent' ? 'Resend Monthly Email' : 'Email Monthly Report Now'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => hook.downloadCompleteExecutivePdf('monthly', currentMonthId)}
                      className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold uppercase text-[11px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-purple-400" />
                      <span>A4 PDF</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
        
        {/* STAGE SELECTOR TABS */}
        <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-cyan-400" />
              System Lifecycle Stage Filter
            </span>
            <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
              ACTIVE STAGE: {currentStageDefinition.label.split(':')[0]}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
            {STAGE_DEFINITIONS.map((stage) => {
              const isSelected = viewStageId === stage.id;
              const isCurrent = currentStageId === stage.id;

              return (
                <button
                  key={stage.id}
                  onClick={() => {
                    mobileAudio.click();
                    mobileHaptics.tap();
                    setViewStageId(stage.id);
                  }}
                  className={`p-3 rounded-xl text-left transition-all border ${
                    isSelected
                      ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300">
                      {isCurrent ? '★ CURRENT' : stage.badge}
                    </span>
                    {isCurrent && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    )}
                  </div>
                  <strong className="text-xs text-white block mb-0.5">{stage.label}</strong>
                  <span className="text-[9px] text-slate-400 block line-clamp-2 leading-relaxed">
                    {stage.desc}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-slate-950 rounded-xl border border-slate-800 text-[11px]">
            <span className="text-slate-400">
              {viewStageId === currentStageId
                ? `Active System Phase: ${currentStageDefinition.label}`
                : `Previewing ${currentStageDefinition.label}`}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  hook.resetToSystemPhase('stage1_pre_house_pre_car', true);
                  setViewStageId('stage1_pre_house_pre_car');
                  setChecklist({});
                  toast.info(
                    'Reset to Main System Phase (Stage 1)',
                    'Unticked all audit & pillar goals, reset every tab, and reset Telemetry & Pension to Phase 1.'
                  );
                }}
                className="px-3 py-1 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-bold rounded-lg transition-colors"
              >
                Reset to Main Phase 1 (Untick All)
              </button>

              <button
                type="button"
                onClick={() => {
                  setLifecycleStage(viewStageId, true);
                  toast.success(
                    'All Pillars & Tabs Reset to Stage',
                    `Reset all 6 pillars, tabs, telemetry, and pension to ${currentStageDefinition.label}.`
                  );
                }}
                className="px-3 py-1 bg-cyan-500 text-black font-bold rounded-lg hover:bg-cyan-400 transition-colors"
              >
                {viewStageId === currentStageId
                  ? 'Reset All Tabs & Pension to Current Stage'
                  : 'Set & Reset All Tabs to This Stage'}
              </button>
            </div>
          </div>
        </div>

        {/* 3-STEP WIZARD PROGRESS BAR */}
        <div id="audit-master-checklist" className="grid grid-cols-3 gap-2">
          <button
            onClick={() => setActiveStep(1)}
            className={`p-3 rounded-xl border flex items-center justify-center gap-2 transition-all font-bold ${
              activeStep === 1
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                : 'bg-slate-900/60 border-slate-800 text-slate-400'
            }`}
          >
            <span>1. Pillar Checks ({verifiedCount}/{totalCount})</span>
          </button>
          <button
            onClick={() => setActiveStep(2)}
            className={`p-3 rounded-xl border flex items-center justify-center gap-2 transition-all font-bold ${
              activeStep === 2
                ? 'bg-purple-500/20 border-purple-400 text-purple-300'
                : 'bg-slate-900/60 border-slate-800 text-slate-400'
            }`}
          >
            <span>2. Weekly Notes</span>
          </button>
          <button
            onClick={() => setActiveStep(3)}
            className={`p-3 rounded-xl border flex items-center justify-center gap-2 transition-all font-bold ${
              activeStep === 3
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                : 'bg-slate-900/60 border-slate-800 text-slate-400'
            }`}
          >
            <span>3. Seal & Lock</span>
          </button>
        </div>

        {/* STEP 1: ACTIVE STAGE GOAL CHECKLIST */}
        {activeStep === 1 && (
          <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-cyan-500 space-y-4 animate-fade-in">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-sm uppercase">
                  {currentStageDefinition.label} // Active Milestones ({totalCount} Goals)
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Only goals relevant to your current stage are audited. No clutter from 2027/2028 milestones.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-[11px]">Audit Progress:</span>
                <span className="text-sm font-black text-emerald-400 digital-text-neon">
                  {verifiedCount} / {totalCount} ({pctVerified}%)
                </span>
              </div>
            </div>

            {/* Checklist Items */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {activeStageGoals.map((g) => {
                const isChecked = Boolean(checklist[g.key]);
                return (
                  <button
                    key={g.key}
                    onClick={() => handleToggle(g.key)}
                    className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                      isChecked
                        ? 'bg-emerald-950/20 border-emerald-500/50 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {isChecked ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-slate-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className={`text-[10px] font-bold uppercase block ${g.color}`}>
                          {g.vector} • {g.code}
                        </span>
                        <span className={`text-[11px] font-bold ${isChecked ? 'text-white' : 'text-slate-300'}`}>
                          {g.title}
                        </span>
                      </div>
                    </div>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 shrink-0 uppercase font-bold">
                      {isChecked ? 'VERIFIED' : 'PENDING'}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setActiveStep(2)}
              className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-black font-black uppercase tracking-wider rounded-xl transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] mt-2"
            >
              PROCEED TO WEEKLY NOTES ➔
            </button>
          </div>
        )}

        {/* STEP 2: WEEKLY REFLECTION NOTES */}
        {activeStep === 2 && (
          <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-purple-500 space-y-4 animate-fade-in">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-sm uppercase">
                Step 2: Weekly Qualitative Observations & Shift Log
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Note down weekly victories, energy levels across night shifts, and financial reconciliations.
              </p>
            </div>

            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Cleared Monzo Flex on time. Night shifts went smoothly with zero sugar crashes. Theory practice mock passed with 48/50. Ready to book test date next week."
              rows={5}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-white text-xs focus:border-purple-400 focus:outline-none"
            />

            <div className="flex gap-3">
              <button
                onClick={() => setActiveStep(1)}
                className="py-2.5 px-4 bg-slate-800 text-slate-300 rounded-xl font-bold"
              >
                Back to Checks
              </button>
              <button
                onClick={() => setActiveStep(3)}
                className="flex-1 py-2.5 bg-purple-500 hover:bg-purple-400 text-black font-black uppercase rounded-xl transition-all shadow-[0_0_15px_rgba(168,85,247,0.3)]"
              >
                PROCEED TO SEAL AUDIT ➔
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: SEAL & LOCK */}
        {activeStep === 3 && (
          <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-emerald-500 space-y-4 animate-fade-in text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center mx-auto text-emerald-400">
              <ShieldCheck className="w-6 h-6 animate-pulse" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-black text-white uppercase tracking-wider">
                Seal & Permanently Archive Master Audit
              </h3>
              <p className="text-slate-400 max-w-md mx-auto text-[11px]">
                You have verified <strong className="text-emerald-400">{verifiedCount} of {totalCount}</strong> active stage goals for this cycle.
              </p>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 max-w-md mx-auto text-left text-[11px] text-slate-300 space-y-1">
              <div><strong>Stage:</strong> {currentStageDefinition.label}</div>
              <div><strong>Reflections:</strong> {notes || 'All verified stage goals on track.'}</div>
              <div><strong>Status:</strong> Ready to archive into lifetime audit ledger.</div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto pt-2">
              <button
                type="button"
                onClick={handleLockAudit}
                className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase rounded-xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.35)] cursor-pointer"
              >
                LOCK & ARCHIVE AUDIT
              </button>
            </div>
          </div>
        )}

        {/* AUDIT ARCHIVE HISTORY */}
        <div className="space-y-3 pt-4 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-2">
              <History className="w-4 h-4 text-slate-400" />
              Locked Weekly Audit Ledger ({state.auditHistory?.length || 0})
            </span>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-1">
            {state.auditHistory && state.auditHistory.length > 0 ? (
              state.auditHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-white font-bold">{item.date}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                        {item.status} ({item.verifiedCount || 10} verified)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">{item.reflection}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800 text-center text-slate-500 text-xs">
                No locked weekly audits in ledger yet. Complete Step 3 above to seal this week's audit.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* NEURAL System OVERRIDES SECTION */}
      <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-amber-500 space-y-4 font-mono mt-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm uppercase tracking-tight">
                Neural System Overrides & Live System Patches
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-widest">
                Active directives and code modifications deployed by Gemini Core co-pilot.
              </p>
            </div>
          </div>
          <span className="text-[10px] text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
            SYSTEM_INTEGRITY: 100%
          </span>
        </div>

        <div className="space-y-2">
          {state.systemPatches && state.systemPatches.length > 0 ? (
            state.systemPatches.map((patch) => (
              <div
                key={patch.id}
                className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${patch.type === 'css' ? 'bg-emerald-400' : 'bg-cyan-400'} animate-pulse`} />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black text-white uppercase">{patch.type} PATCH</span>
                      <span className="text-[10px] text-slate-500">{new Date(patch.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5">{patch.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30 uppercase">
                    DEPLOYED
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center bg-slate-950/50 rounded-xl border border-slate-800 border-dashed">
              <div className="flex flex-col items-center gap-2">
                <AlertCircle className="w-6 h-6 text-slate-700" />
                <span className="text-[10px] text-slate-600 uppercase font-black">
                  No active system overrides detected in the neural buffer.
                </span>
                <p className="text-[9px] text-slate-700 max-w-xs leading-relaxed uppercase">
                  Gemini co-pilot can suggest real-time code and config modifications based on your forensic chat interactions.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <GeminiAppModal
        isOpen={geminiModalOpen}
        prompt={geminiPrompt}
        title="Weekly Audit Debrief"
        onClose={() => setGeminiModalOpen(false)}
      />
    </div>
  );
};
