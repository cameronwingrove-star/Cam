import React, { useState } from 'react';
import {
  FileText,
  Download,
  X,
  CheckCircle2,
  Bell,
  Sparkles,
  ExternalLink,
  CloudUpload,
  Bot,
  RefreshCw,
  Utensils,
  Brain,
  Activity,
  Calendar,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { ReportCadence } from '../../types';
import {
  generateSynthesizedReport,
  downloadLocalFile,
  exportToGoogleDocs,
} from '../../services/googleWorkspace';
import { buildComprehensiveAiReport } from '../../services/pdfReportGenerator';
import { useToast } from '../toast/ToastContext';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  isOpen: boolean;
  initialCadence: ReportCadence;
  hook: AppStateHook;
  onClose: () => void;
  onOpenGoogleExportHub?: () => void;
}

const CADENCE_TABS: { id: ReportCadence; label: string; badge: string; scheduleInfo: string }[] = [
  {
    id: 'daily',
    label: 'Daily',
    badge: 'AI Report + PDF/Drive ✓',
    scheduleInfo: 'Prompts at 13:30 on Work-Days (pre-sleep) or 20:30 on Days-Off',
  },
  {
    id: 'weekly',
    label: 'Weekly',
    badge: 'AI Report + PDF/Drive ✓',
    scheduleInfo: 'Prompts at the end of the week on Sunday from 17:30 onwards',
  },
  {
    id: 'monthly',
    label: 'Monthly',
    badge: 'Executive PDF/Drive ✓',
    scheduleInfo: 'Prompts on the last day of each month from 17:00 onwards',
  },
  {
    id: 'quarterly',
    label: 'Quarterly',
    badge: 'Strategic PDF/Drive ✓',
    scheduleInfo: 'Prompts at the end of Mar, Jun, Sep & Dec from 17:00 onwards',
  },
  {
    id: 'yearly',
    label: 'Yearly',
    badge: 'Master PDF/Drive ✓',
    scheduleInfo: 'Prompts on 31st December from 17:00 onwards',
  },
];

export const ScheduledReportPopupModal: React.FC<Props> = ({
  isOpen,
  initialCadence,
  hook,
  onClose,
  onOpenGoogleExportHub,
}) => {
  const {
    state,
    dismissReportCycle,
    recordAction,
    isGeneratingAiReport,
    generateLiveAiReportOpinion,
    downloadReportAsPdf,
    saveReportPdfToGoogleDrive,
  } = hook;
  const toast = useToast();
  const [activeCadence, setActiveCadence] = useState<ReportCadence>(initialCadence);
  const [isExportingDocs, setIsExportingDocs] = useState(false);
  const [isSavingPdfDrive, setIsSavingPdfDrive] = useState(false);
  const [exportedDocUrl, setExportedDocUrl] = useState<string | null>(null);
  const [savedDrivePdfUrl, setSavedDrivePdfUrl] = useState<string | null>(null);

  if (!isOpen) return null;

  const report = generateSynthesizedReport(state, activeCadence);
  const aiReport =
    state.aiReportOpinions?.[activeCadence] ||
    buildComprehensiveAiReport(state, activeCadence);

  const handleDismiss = () => {
    mobileHaptics.tap();
    mobileAudio.click();
    dismissReportCycle(activeCadence);
    toast.info(
      `${activeCadence.toUpperCase()} Report Dismissed`,
      `Dismissed for cycle ${report.cycleKey} so your workspace stays uncluttered.`
    );
    onClose();
  };

  const handleRefreshAiOpinion = async () => {
    try {
      await generateLiveAiReportOpinion(activeCadence);
      toast.success(
        'AI Report & Opinion Synthesized',
        `Updated ${activeCadence.toUpperCase()} AI analysis across all reflections, meals, workouts, and logs.`
      );
    } catch (err: any) {
      toast.error(
        'AI Report Unavailable',
        err?.message || 'Unable to generate Gemini AI report right now.'
      );
    }
  };

  const handleDownloadPdf = () => {
    downloadReportAsPdf(activeCadence, aiReport);
    recordAction(
      'REPORTS',
      `PDF ${activeCadence.toUpperCase()} AI Report Downloaded`,
      `Downloaded styled multi-page PDF report for ${report.cycleKey}`,
      `Includes AI opinion, reflections analysis, meal logs & telemetry.`
    );
  };

  const handleSavePdfToDrive = async () => {
    setIsSavingPdfDrive(true);
    setSavedDrivePdfUrl(null);
    try {
      const file = await saveReportPdfToGoogleDrive(activeCadence, aiReport);
      setSavedDrivePdfUrl(file.webViewLink || 'https://drive.google.com');
      recordAction(
        'REPORTS',
        `PDF ${activeCadence.toUpperCase()} Report Saved to Google Drive`,
        `Saved ${file.name} directly to Google Drive`,
        `File ID: ${file.id}`
      );
    } catch (err: any) {
      toast.error(
        'Google Drive PDF Upload Error',
        err?.message || 'Please sign in with Google to save PDF reports to Google Drive.'
      );
    } finally {
      setIsSavingPdfDrive(false);
    }
  };

  const handleDownloadFullReport = (format: 'md' | 'txt') => {
    mobileHaptics.success();
    mobileAudio.success();
    const ext = format === 'md' ? 'md' : 'txt';
    const filename = `Synergy System-${activeCadence.toUpperCase()}-AI-REPORT-${report.cycleKey}.${ext}`;
    downloadLocalFile(
      filename,
      report.fullMarkdown,
      format === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8'
    );
    recordAction(
      'REPORTS',
      `Full ${activeCadence.toUpperCase()} Report Downloaded`,
      `Downloaded ${filename}`,
      `Full ${activeCadence} executive AI dossier exported locally.`
    );
    toast.success(
      `Full ${activeCadence.toUpperCase()} Report Downloaded`,
      `Saved ${filename} to your device.`
    );
  };

  const handleExportToGoogleDoc = async () => {
    setIsExportingDocs(true);
    setExportedDocUrl(null);
    try {
      const res = await exportToGoogleDocs(report.title, report.fullMarkdown);
      setExportedDocUrl(res.url);
      recordAction(
        'REPORTS',
        'Google Docs Full AI Report Export',
        `Exported ${report.title} to Google Docs`,
        `Document ID: ${res.documentId}`
      );
      toast.success(
        'Exported to Google Docs!',
        `Created "${report.title}" in your Google Drive.`
      );
    } catch (err: any) {
      toast.error(
        'Google Docs Export Error',
        err?.message || 'Please sign in with Google to export to Google Docs.'
      );
    } finally {
      setIsExportingDocs(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 animate-fade-in">
      <div className="w-full max-w-3xl bg-[#0a0d18] border-2 border-cyan-500/50 rounded-3xl shadow-[0_0_60px_rgba(6,182,212,0.25)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-cyan-950/50 via-slate-900 to-purple-950/40 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
              <Bell className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  AI EXECUTIVE REPORT & OPINION DOSSIER
                </span>
                <span className="text-[10px] font-mono text-emerald-400 font-bold">
                  PDF & GOOGLE DRIVE READY
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-white uppercase tracking-tight mt-0.5">
                {report.title}
              </h3>
            </div>
          </div>

          <button
            onClick={handleDismiss}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-700 cursor-pointer"
            title="Dismiss Report Popup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cadence Switcher Bar */}
        <div className="px-5 py-2.5 bg-[#060810] border-b border-slate-800/80 flex items-center justify-between gap-2 overflow-x-auto custom-scrollbar">
          <div className="flex items-center gap-1.5">
            {CADENCE_TABS.map((tab) => {
              const active = activeCadence === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    mobileHaptics.tap();
                    mobileAudio.click();
                    setActiveCadence(tab.id);
                    setExportedDocUrl(null);
                    setSavedDrivePdfUrl(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-cyan-500 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                      : 'bg-slate-900/90 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded ${
                      active
                        ? 'bg-slate-950/25 text-slate-950 font-black'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Report Body */}
        <div className="p-5 overflow-y-auto space-y-4 custom-scrollbar font-mono text-xs">
          {/* Primary Export Bar: Styled PDF & Direct Save to Google Drive */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-slate-900 to-cyan-950/40 border-2 border-emerald-500/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-black uppercase text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  BEAUTIFULLY CREATED PDF & GOOGLE DRIVE EXPORT ({activeCadence.toUpperCase()})
                </span>
                <p className="text-[11px] text-slate-300 font-sans mt-0.5">
                  Includes AI opinion, reflections & emotional battery analysis, shift meals & nutrition breakdown, workouts, audits & logs.
                </p>
              </div>
              <button
                onClick={handleRefreshAiOpinion}
                disabled={isGeneratingAiReport}
                className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-200 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingAiReport ? 'animate-spin' : ''}`} />
                <span>{isGeneratingAiReport ? 'Synthesizing AI Opinion...' : 'Refresh Live AI Opinion'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                onClick={handleDownloadPdf}
                className="px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black uppercase text-xs flex items-center gap-1.5 shadow-[0_0_20px_rgba(16,185,129,0.35)] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Styled PDF Report (.PDF)</span>
              </button>

              <button
                onClick={handleSavePdfToDrive}
                disabled={isSavingPdfDrive}
                className="px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black uppercase text-xs flex items-center gap-1.5 shadow-[0_0_20px_rgba(6,182,212,0.35)] cursor-pointer disabled:opacity-50"
              >
                <CloudUpload className="w-4 h-4" />
                <span>
                  {isSavingPdfDrive ? 'Saving PDF to Google Drive...' : 'Save PDF Directly to Google Drive'}
                </span>
              </button>

              <button
                onClick={handleExportToGoogleDoc}
                disabled={isExportingDocs}
                className="px-3.5 py-2 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/50 text-blue-200 font-bold uppercase text-[11px] flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-blue-400" />
                <span>{isExportingDocs ? 'Creating Google Doc...' : 'Save to Google Docs'}</span>
              </button>

              <button
                onClick={() => handleDownloadFullReport('md')}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold uppercase text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>.MD</span>
              </button>
            </div>

            {savedDrivePdfUrl && (
              <div className="pt-2 border-t border-emerald-500/30 flex items-center justify-between">
                <span className="text-[11px] text-emerald-300 font-bold">
                  ✓ PDF Report saved directly to your Google Drive!
                </span>
                <a
                  href={savedDrivePdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-cyan-300 underline flex items-center gap-1 font-bold"
                >
                  <span>View PDF in Google Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {exportedDocUrl && (
              <div className="pt-2 border-t border-blue-500/30 flex items-center justify-between">
                <span className="text-[11px] text-blue-300 font-bold">
                  ✓ Saved to your Google Docs!
                </span>
                <a
                  href={exportedDocUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-cyan-300 underline flex items-center gap-1 font-bold"
                >
                  <span>Open in Google Docs</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* 6-Vector Highlights Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {report.highlights.map((h, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800/90 flex flex-col justify-between"
              >
                <span className="text-[10px] text-slate-400 uppercase block">{h.label}</span>
                <span
                  className={`text-xs sm:text-sm font-black mt-1 ${
                    h.status === 'good'
                      ? 'text-emerald-400'
                      : h.status === 'warn'
                      ? 'text-amber-400'
                      : 'text-cyan-300'
                  }`}
                >
                  {h.value}
                </span>
              </div>
            ))}
          </div>

          {/* Section 1: AI Executive Opinion */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-cyan-400 flex items-center gap-1.5">
                <Bot className="w-4 h-4" />
                1. AI Executive Opinion & Period Synthesis
              </span>
              <span className="text-[10px] text-slate-400">Cycle: {report.cycleKey}</span>
            </div>
            <div className="text-[10px] text-emerald-300 bg-emerald-950/30 border border-emerald-500/30 rounded-lg px-2.5 py-1">
              ⏰ Designated Schedule: {CADENCE_TABS.find((t) => t.id === activeCadence)?.scheduleInfo}
            </div>
            <p className="text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-line">
              {aiReport.executiveOpinion}
            </p>
          </div>

          {/* Section 2: Reflections & Emotional Battery Analysis */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-purple-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-purple-300 flex items-center gap-1.5">
                <Brain className="w-4 h-4 text-purple-400" />
                2. AI Analysis of Reflections, Emotional Battery & Life Upkeep
              </span>
              <span className="text-[10px] text-purple-300 font-bold">
                {(state.reflectionReports || []).length} Reflection(s) Analyzed
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-line">
              {typeof aiReport.reflectionsAnalysis === 'string'
                ? aiReport.reflectionsAnalysis
                : aiReport.reflectionsAnalysis?.summaryOpinion}
            </p>
          </div>

          {/* Section 3: Shift Nutrition, Meals & Hydration Analysis */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-emerald-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-emerald-300 flex items-center gap-1.5">
                <Utensils className="w-4 h-4 text-emerald-400" />
                3. AI Analysis of Meals, Macro Adherence & Shift Hydration
              </span>
              <span className="text-[10px] text-emerald-300 font-bold">
                {(state.mealLogs || []).length} Meal(s) · {(state.waterGlasses * 0.25).toFixed(2)}L Water
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-line">
              {typeof aiReport.mealsAndNutritionAnalysis === 'string'
                ? aiReport.mealsAndNutritionAnalysis
                : aiReport.mealsAndNutritionAnalysis?.summaryOpinion}
            </p>
          </div>

          {/* Section 4: Conditioning, Audits, Logs & Calendar Synthesis */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-amber-300 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-amber-400" />
                4. AI Analysis of Conditioning, Audits, Logs & Calendar Events
              </span>
              <span className="text-[10px] text-amber-300 font-bold">
                {(state.actionJournal || []).length} Logged Actions
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-line">
              {aiReport.logsAndAuditsAnalysis}
            </p>
            {aiReport.calendarEventsSummary && (
              <div className="mt-2 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-cyan-200 font-sans flex items-start gap-2">
                <Calendar className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>{aiReport.calendarEventsSummary}</span>
              </div>
            )}
          </div>

          {/* Section 5: AI Actionable Recommendations */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/30 space-y-2">
            <span className="text-[11px] font-bold uppercase text-cyan-300 block">
              5. AI Strategic Recommendations & Next Sprint Priorities
            </span>
            <ul className="space-y-1.5 font-sans text-xs text-slate-200">
              {(aiReport.actionableRecommendations || aiReport.tacticalRecommendations || []).map((rec, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-400 font-mono font-bold">{idx + 1}.</span>
                  <span className="flex-1">{rec}</span>
                  <button 
                    onClick={() => hook.lockRecommendationToTask(rec)}
                    className="text-[9px] px-2 py-0.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold rounded border border-amber-500/40"
                  >
                    Lock into Tasks
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer: One-Tap Dismiss & Google Apps Hub */}
        <div className="px-5 py-3.5 bg-[#060810] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          {onOpenGoogleExportHub ? (
            <button
              onClick={() => {
                onClose();
                onOpenGoogleExportHub();
              }}
              className="px-3.5 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-300 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CloudUpload className="w-3.5 h-3.5 text-purple-400" />
              <span>Open Google Workspace & Export Hub</span>
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={handleDismiss}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black uppercase flex items-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.25)] cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Dismiss Report (Keep App Uncluttered)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
