import React, { useState } from 'react';
import {
  FileText,
  Plus,
  BookOpen,
  Calendar,
  Bot,
  Sparkles,
  Smile,
  Home,
  Heart,
  Car,
  TrendingUp,
  BatteryCharging,
  Send,
  Zap,
  Download,
  CloudUpload,
  RefreshCw,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { buildComprehensiveAiReport } from '../../services/pdfReportGenerator';
import { useToast } from '../toast/ToastContext';
import { ReflectionReportItem } from '../../types';
import { DailyGoalProgressLogger } from '../dashboard/DailyGoalProgressLogger';
import { GeminiAppModal } from '../common/GeminiAppModal';
import { copyAndPrepareGeminiApp } from '../../services/geminiDeepLink';
import { ExternalLink } from 'lucide-react';

import {
  exportToGoogleDocs,
  generateAllLogsCsv,
  generateSynthesizedReport,
  downloadLocalFile,
} from '../../services/googleWorkspace';

interface Props {
  hook: AppStateHook;
}

export const ReflectionsTab: React.FC<Props> = ({ hook }) => {
  const { state, saveReflectionReport, sendToCoach, recordAction } = hook;
  const toast = useToast();

  const [reportMode, setReportMode] = useState<'weekly' | 'daily'>('weekly');
  const [tag, setTag] = useState<string>('');
  const [wealth, setWealth] = useState<string>('');
  const [health, setHealth] = useState<string>('');
  const [driving, setDriving] = useState<string>('');
  const [emotions, setEmotions] = useState<string>('');
  const [upkeep, setUpkeep] = useState<string>('');
  const [energyLevel, setEnergyLevel] = useState<number>(7);
  const [stressLevel, setStressLevel] = useState<number>(3);
  const [geminiModalOpen, setGeminiModalOpen] = useState<boolean>(false);
  const [geminiPrompt, setGeminiPrompt] = useState<string>('');
  const [isExportingGoogle, setIsExportingGoogle] = useState<boolean>(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const savedTag = tag.trim() || `Report // ${new Date().toLocaleDateString('en-GB')}`;
    const report = saveReflectionReport(
      savedTag,
      wealth,
      health,
      driving,
      emotions,
      upkeep,
      stressLevel,
      energyLevel
    );
    setTag('');
    setWealth('');
    setHealth('');
    setDriving('');
    setEmotions('');
    setUpkeep('');
    toast.success('Executive Report Archived', `Saved "${savedTag}" into local logs.`);
  };

  const handleAnalyseWithAIBot = (report: ReflectionReportItem) => {
    const prompt = `Gemini, please conduct a comprehensive Executive Forensic Analysis on Cameron Wingrove's Holistic Weekly Report [${report.tag}]:

1. EMOTIONAL PROFILE & STRESS:
• Emotions & Mental Battery: ${report.emotions}
• Energy Level: ${report.energyLevel || 7}/10
• Stress Level: ${report.stressLevel || 3}/10

2. LIFE UPKEEP & ADMIN:
• General Upkeep: ${report.upkeep}

3. WEALTH & DEPOSIT VELOCITY:
• Notes: ${report.wealth}
• Deposit Saved: £${state.depositCapital.toLocaleString()} / £${(state.depositTarget || 25000).toLocaleString()}
• Monzo Flex Cleared: ${state.monzoFlexClearedThisMonth ? 'YES' : 'PENDING'}
• S&S ISA: £${state.pension?.stocksIsaBalance} | Workplace Pension: £${state.pension?.workplacePensionBalance}

4. NIGHT SHIFT PHYSIOLOGY:
• Health Notes: ${report.health}
• VILPA Flights: ${state.vilpaCount} | Hydration: ${(state.waterGlasses * 0.25).toFixed(1)}L

5. MOBILITY & DRIVING:
• Driving: ${report.driving} (${state.driving.hoursLogged}/30 Automatic Hours)
• Car Vault: Day ${state.vaultDay}/365

**Analysis Objectives**:
Evaluate stress & recovery consistency across night shifts, identify friction points in weekly upkeep, and provide 3 high-impact tactical directives for this week.`;

    sendToCoach(prompt);
    toast.success('Initiating Gemini Forensic Analysis', 'Navigating to chatbot with full holistic report telemetry...');
  };

  const handleSendReportToCoach = async (report: ReflectionReportItem, autoLaunch = true) => {
    const prompt = `Conduct a comprehensive executive coaching analysis on Cameron Wingrove's Holistic Weekly Report [${report.tag}] in Synergy System:
...`;
    await copyAndPrepareGeminiApp(prompt, autoLaunch);
    setGeminiPrompt(prompt);
    setGeminiModalOpen(true);
    toast.success('Copied Prompt & Launching Gemini', 'Report prompt copied to clipboard! Opening official Gemini App gateway...');
  };

  const handleExportReflectionsToDocs = async () => {
    setIsExportingGoogle(true);
    try {
      const rep = generateSynthesizedReport(state, 'monthly');
      const res = await exportToGoogleDocs(
        `Synergy System // Reflections & Executive Dossier (${new Date().toLocaleDateString('en-GB')})`,
        rep.fullMarkdown
      );
      recordAction('REPORTS', 'Google Docs Reflection Export', 'Exported Reflections & Dossier to Google Docs', res.url);
      toast.success('Exported to Google Docs!', 'Created formatted Google Doc in your Google Drive.');
    } catch (err: any) {
      toast.error('Google Docs Export Failed', err?.message || 'Sign in with Google via the Google & Export button in the header.');
    } finally {
      setIsExportingGoogle(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-6 pb-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight uppercase flex items-center gap-2">
            <FileText className="w-6 h-6 text-cyan-400" />
            Weekly Reflections & Holistic Reports
          </h2>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Expanded coverage: Emotions, general life upkeep, wealth, shift physiology, Google Docs export, and 1-tap Gemini App debrief.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <button
            onClick={() => {
              const csv = generateAllLogsCsv(state);
              downloadLocalFile(
                `Synergy System-Reflections-And-Logs-${new Date().toISOString().slice(0, 10)}.csv`,
                csv,
                'text/csv;charset=utf-8'
              );
              toast.success('Exported CSV', 'Downloaded all reflections, reports, audits & logs.');
            }}
            className="px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-emerald-300 font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleExportReflectionsToDocs}
            disabled={isExportingGoogle}
            className="px-3 py-2 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-400/50 text-blue-200 font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <CloudUpload className="w-3.5 h-3.5 text-blue-400" />
            <span>{isExportingGoogle ? 'Exporting...' : 'Export to Google Docs'}</span>
          </button>

          {state.reflectionReports.length > 0 && (
            <button
              onClick={() => handleSendReportToCoach(state.reflectionReports[0], true)}
              className="px-4 py-2 bg-gradient-to-r from-cyan-500/20 to-purple-500/20 hover:from-cyan-500/30 hover:to-purple-500/30 border border-cyan-400/50 text-cyan-300 font-bold rounded-xl flex items-center gap-2 transition-all shadow-[0_0_15px_rgba(6,182,212,0.2)] active:scale-95"
            >
              <Bot className="w-4 h-4 text-cyan-400" />
              <span>SEND LATEST REPORT TO GEMINI APP ↗</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher: Weekly Holistic Report vs Daily Goal Progress */}
      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        <button
          onClick={() => setReportMode('weekly')}
          className={`px-4 py-2 rounded-xl font-bold transition-all border ${
            reportMode === 'weekly'
              ? 'bg-cyan-500 text-black border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
              : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
          }`}
        >
          Weekly Executive Reports (Emotions & Upkeep)
        </button>
        <button
          onClick={() => setReportMode('daily')}
          className={`px-4 py-2 rounded-xl font-bold transition-all border ${
            reportMode === 'daily'
              ? 'bg-cyan-500 text-black border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
              : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
          }`}
        >
          Daily Goal Progress & Wins Logger
        </button>
      </div>

      {reportMode === 'daily' ? (
        <DailyGoalProgressLogger hook={hook} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Form: Expanded Weekly Reflection */}
          <div
            id="reflections-weekly-studio"
            className="hud-panel rounded-2xl p-5 border-t-4 border-t-cyan-500 lg:col-span-5 space-y-4"
          >
            <div className="border-b border-slate-800 pb-2 flex items-center justify-between">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
                New Holistic Reflection Report
              </h3>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/30">
                EXPANDED SCOPE
              </span>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5 font-mono text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Week Ending / Cycle Tag</label>
                <input
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="e.g. Sprint Cycle 42 // Oct 2026"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              {/* Emotions & Energy Level Sliders */}
              <div className="p-3.5 bg-slate-900/90 rounded-xl border border-slate-800 space-y-3">
                <span className="text-[11px] font-bold text-cyan-300 uppercase flex items-center gap-1.5">
                  <Smile className="w-3.5 h-3.5 text-cyan-400" />
                  1. Emotional State & Energy Battery
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">
                      Energy Level: <strong className="text-emerald-400">{energyLevel}/10</strong>
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={energyLevel}
                      onChange={(e) => setEnergyLevel(Number(e.target.value))}
                      className="w-full accent-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">
                      Stress Level: <strong className="text-rose-400">{stressLevel}/10</strong>
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={stressLevel}
                      onChange={(e) => setStressLevel(Number(e.target.value))}
                      className="w-full accent-rose-400"
                    />
                  </div>
                </div>

                <textarea
                  value={emotions}
                  onChange={(e) => setEmotions(e.target.value)}
                  placeholder="Mood, mental resilience, headspace, post-shift fatigue management, relationship harmony..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white focus:border-cyan-400 focus:outline-none h-16 resize-none custom-scrollbar"
                />
              </div>

              {/* General Life Upkeep */}
              <div>
                <label className="text-slate-400 block mb-1 flex items-center gap-1.5">
                  <Home className="w-3.5 h-3.5 text-amber-400" />
                  2. General Life Upkeep & Maintenance
                </label>
                <textarea
                  value={upkeep}
                  onChange={(e) => setUpkeep(e.target.value)}
                  placeholder="Laundry, batch meal prep, apartment cleanliness, vehicle upkeep, admin errands, life routine..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white focus:border-cyan-400 focus:outline-none h-16 resize-none custom-scrollbar"
                />
              </div>

              {/* Wealth & Savings Velocity */}
              <div>
                <label className="text-slate-400 block mb-1 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
                  3. Wealth, Deposit & Pension Velocity
                </label>
                <textarea
                  value={wealth}
                  onChange={(e) => setWealth(e.target.value)}
                  placeholder="Joint surplus saved (£139.51/wk), £25 S&S ISA pension contribution, Monzo Flex burndown..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white focus:border-cyan-400 focus:outline-none h-16 resize-none custom-scrollbar"
                />
              </div>

              {/* Shift Physiology & Health */}
              <div>
                <label className="text-slate-400 block mb-1 flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-emerald-400" />
                  4. Mon-Thu Shift Physiology & Nutrition
                </label>
                <textarea
                  value={health}
                  onChange={(e) => setHealth(e.target.value)}
                  placeholder="Pre-shift meal timing, on-shift snack adherence, hydration (2.5L), micro-workouts executed..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white focus:border-cyan-400 focus:outline-none h-16 resize-none custom-scrollbar"
                />
              </div>

              {/* Driving & Mobility */}
              <div>
                <label className="text-slate-400 block mb-1 flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-cyan-400" />
                  5. Driving & Mobility Progress
                </label>
                <textarea
                  value={driving}
                  onChange={(e) => setDriving(e.target.value)}
                  placeholder="Bedford lessons, roundabouts, parallel parking, mock theory scores..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white focus:border-cyan-400 focus:outline-none h-16 resize-none custom-scrollbar"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-cyan-400 hover:bg-cyan-300 text-black font-black font-mono text-xs rounded-xl transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] uppercase tracking-wider"
              >
                SAVE HOLISTIC REPORT
              </button>
            </form>
          </div>

          {/* Archived Executive Reports */}
          <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-cyan-500 lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
                Archived Holistic Reports ({state.reflectionReports.length})
              </h3>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/30">
                CLICK TO ANALYZE WITH GEMINI
              </span>
            </div>

            <div className="space-y-4 max-h-[700px] overflow-y-auto custom-scrollbar pr-1">
              {state.reflectionReports.length > 0 ? (
                state.reflectionReports.map((report) => (
                  <div
                    key={report.id}
                    className="p-4 bg-slate-900/90 rounded-2xl border border-cyan-500/30 space-y-3 shadow-md"
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <div>
                        <span className="font-bold text-cyan-300 font-mono text-sm block">
                          {report.tag}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">{report.date}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAnalyseWithAIBot(report)}
                          className="px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/60 text-cyan-200 font-mono text-[11px] font-bold rounded-xl flex items-center gap-1.5 shadow-[0_0_10px_rgba(6,182,212,0.15)] transition-all shrink-0 active:scale-95 cursor-pointer"
                        >
                          <Bot className="w-3.5 h-3.5 text-cyan-300" />
                          <span>Analyse with Gemini Bot</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSendReportToCoach(report, true)}
                          className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-700 text-slate-400 hover:text-slate-200 font-mono text-[10px] rounded-xl flex items-center gap-1 transition-all shrink-0 cursor-pointer"
                          title="Open in Gemini App"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span className="hidden sm:inline">Gemini App ↗</span>
                        </button>
                      </div>
                    </div>

                    {/* Energy & Stress Badges */}
                    <div className="flex gap-2 font-mono text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                        ⚡ Energy: {report.energyLevel || 7}/10
                      </span>
                      <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300">
                        ⚠️ Stress: {report.stressLevel || 3}/10
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 font-mono text-xs">
                      {/* Emotions */}
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <strong className="text-cyan-400 uppercase text-[10px] block mb-1">
                          Emotions & Mental Battery
                        </strong>
                        <p className="text-slate-300 text-[11px] leading-relaxed">
                          {report.emotions || 'No emotional notes logged'}
                        </p>
                      </div>

                      {/* Upkeep */}
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <strong className="text-amber-400 uppercase text-[10px] block mb-1">
                          General Life Upkeep
                        </strong>
                        <p className="text-slate-300 text-[11px] leading-relaxed">
                          {report.upkeep || 'No upkeep notes logged'}
                        </p>
                      </div>

                      {/* Wealth */}
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <strong className="text-purple-400 uppercase text-[10px] block mb-1">
                          Wealth & Savings
                        </strong>
                        <p className="text-slate-300 text-[11px] leading-relaxed">{report.wealth}</p>
                      </div>

                      {/* Health */}
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <strong className="text-emerald-400 uppercase text-[10px] block mb-1">
                          Health & Shifts
                        </strong>
                        <p className="text-slate-300 text-[11px] leading-relaxed">{report.health}</p>
                      </div>

                      {/* Driving */}
                      <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 md:col-span-2">
                        <strong className="text-cyan-400 uppercase text-[10px] block mb-1">
                          Driving & Mobility
                        </strong>
                        <p className="text-slate-300 text-[11px] leading-relaxed">{report.driving}</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 bg-slate-900/40 rounded-xl border border-slate-800 text-center font-mono text-xs text-slate-500">
                  No holistic reflection reports archived yet. Fill out the report form on the left.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI COMPREHENSIVE REPORT & OPINION ON ALL REFLECTIONS, MEALS & LOGS */}
      <div className="p-5 bg-gradient-to-br from-slate-900 via-[#0b101d] to-cyan-950/30 rounded-2xl border-2 border-cyan-500/40 space-y-4 font-mono text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-black uppercase text-cyan-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              AI EXECUTIVE REPORT & OPINION // ALL LOGS, REFLECTIONS & MEALS
            </span>
            <h3 className="text-sm sm:text-base font-black text-white uppercase mt-0.5">
              Holistic Period Analysis (Reflections · Shift Meals · Conditioning · Audits)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  await hook.generateLiveAiReportOpinion('weekly');
                  toast.success('AI Opinion Updated', 'Synthesized latest reflections, meals & logs.');
                } catch (err: any) {
                  toast.error(
                    'AI Report Unavailable',
                    err?.message || 'Unable to generate Gemini AI report right now.'
                  );
                }
              }}
              disabled={hook.isGeneratingAiReport}
              className="px-3 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-200 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${hook.isGeneratingAiReport ? 'animate-spin' : ''}`} />
              <span>{hook.isGeneratingAiReport ? 'Synthesizing...' : 'Generate AI Opinion'}</span>
            </button>

            <button
              type="button"
              onClick={() => hook.downloadReportAsPdf('weekly')}
              className="px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black uppercase flex items-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.3)] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Styled PDF (.PDF)</span>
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
              className="px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black uppercase flex items-center gap-1.5 shadow-[0_0_15px_rgba(6,182,212,0.3)] cursor-pointer"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>Save PDF to Google Drive</span>
            </button>
          </div>
        </div>

        {(() => {
          const aiDoc =
            state.aiReportOpinions?.weekly || buildComprehensiveAiReport(state, 'weekly');
          return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-sans text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-cyan-500/30 space-y-1.5 md:col-span-2">
                <strong className="text-cyan-300 font-mono uppercase text-[10px] block">
                  1. AI Executive Opinion & Period Synthesis
                </strong>
                <p className="text-slate-200 leading-relaxed">{aiDoc.executiveOpinion}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-purple-500/30 space-y-1.5">
                <strong className="text-purple-300 font-mono uppercase text-[10px] block">
                  2. Reflections, Emotional Battery & Life Upkeep Analysis
                </strong>
                <p className="text-slate-200 leading-relaxed">
                  {typeof aiDoc.reflectionsAnalysis === 'string'
                    ? aiDoc.reflectionsAnalysis
                    : aiDoc.reflectionsAnalysis?.summaryOpinion}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-emerald-500/30 space-y-1.5">
                <strong className="text-emerald-300 font-mono uppercase text-[10px] block">
                  3. Shift Meals, Macro Tags & Hydration Analysis
                </strong>
                <p className="text-slate-200 leading-relaxed">
                  {typeof aiDoc.mealsAndNutritionAnalysis === 'string'
                    ? aiDoc.mealsAndNutritionAnalysis
                    : aiDoc.mealsAndNutritionAnalysis?.summaryOpinion}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-amber-500/30 space-y-1.5 md:col-span-2">
                <strong className="text-amber-300 font-mono uppercase text-[10px] block">
                  4. Conditioning, Audits, Action Journal & Calendar Synthesis
                </strong>
                <p className="text-slate-200 leading-relaxed">{aiDoc.logsAndAuditsAnalysis}</p>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Direct Gemini App Gateway Modal */}
      <GeminiAppModal
        isOpen={geminiModalOpen}
        prompt={geminiPrompt}
        title="Weekly Report Analysis in Gemini App"
        onClose={() => setGeminiModalOpen(false)}
      />
    </div>
  );
};
