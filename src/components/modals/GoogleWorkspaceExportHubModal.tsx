import React, { useState, useEffect } from 'react';
import {
  CloudUpload,
  FileText,
  Table,
  Calendar,
  CheckSquare,
  HardDrive,
  Download,
  ExternalLink,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import {
  exportToGoogleDocs,
  exportLogsToGoogleSheets,
  uploadFileToGoogleDrive,
  listsynergyDriveFiles,
  deletesynergyDriveFile,
  syncScheduleToGoogleCalendar,
  syncTasksToGoogleTasks,
  generateSynthesizedReport,
  generateAllLogsCsv,
  downloadLocalFile,
  DriveFileItem,
} from '../../services/googleWorkspace';
import {
  getAccessToken,
  googleSignInForWorkspace,
  initWorkspaceAuth,
} from '../../services/firebase';
import { useToast } from '../toast/ToastContext';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  hook: AppStateHook;
}

export const GoogleWorkspaceExportHubModal: React.FC<Props> = ({
  isOpen,
  onClose,
  hook,
}) => {
  const { state, currentUser, recordAction } = hook;
  const toast = useToast();

  const [hasWorkspaceToken, setHasWorkspaceToken] = useState<boolean>(false);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [lastCreatedUrl, setLastCreatedUrl] = useState<{ label: string; url: string } | null>(
    null
  );
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState<boolean>(false);

  // Mandatory Explicit User Confirmation Dialog State for mutating/deleting Workspace data
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    isDestructive?: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);

  useEffect(() => {
    const unsub = initWorkspaceAuth(
      () => setHasWorkspaceToken(true),
      () => setHasWorkspaceToken(false)
    );
    getAccessToken().then((t) => setHasWorkspaceToken(Boolean(t)));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (isOpen && hasWorkspaceToken) {
      handleRefreshDriveFiles();
    }
  }, [isOpen, hasWorkspaceToken]);

  if (!isOpen) return null;

  const handleGoogleWorkspaceConnect = async () => {
    setIsSigningIn(true);
    try {
      mobileHaptics.tap();
      mobileAudio.click();
      const res = await googleSignInForWorkspace();
      if (res?.accessToken) {
        setHasWorkspaceToken(true);
        toast.success(
          'Google Workspace Connected!',
          'Authorized Google Drive, Docs, Sheets, Calendar, and Tasks.'
        );
        handleRefreshDriveFiles();
      }
    } catch (err: any) {
      toast.error('Google Sign-In Failed', err?.message || 'Could not authorize Google Workspace.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleRefreshDriveFiles = async () => {
    setIsLoadingFiles(true);
    try {
      const files = await listsynergyDriveFiles();
      setDriveFiles(files);
    } catch {
      // Ignore if token not active yet
    } finally {
      setIsLoadingFiles(false);
    }
  };

  // 1. Export Report / Reflections to Google Docs
  const handleExportDocs = async (mode: 'monthly-report' | 'reflections' | 'action-journal') => {
    setBusyAction(`docs-${mode}`);
    try {
      let title = '';
      let content = '';
      if (mode === 'monthly-report') {
        const rep = generateSynthesizedReport(state, 'monthly');
        title = rep.title;
        content = rep.fullMarkdown;
      } else if (mode === 'reflections') {
        title = `Synergy System // Holistic Reflections & Audits Archive (${new Date().toLocaleDateString('en-GB')})`;
        content =
          `# ${title}\n\n` +
          (state.reflectionReports || [])
            .map(
              (r) =>
                `## ${r.tag} (${r.date})\nEnergy: ${r.energyLevel || 7}/10 | Stress: ${r.stressLevel || 3}/10\n- Wealth: ${r.wealth}\n- Health: ${r.health}\n- Driving: ${r.driving}\n- Emotions: ${r.emotions}\n- Upkeep: ${r.upkeep}`
            )
            .join('\n\n') +
          '\n\n## Master Audits\n' +
          (state.auditHistory || [])
            .map((a) => `- [${a.date}] ${a.status}: ${a.reflection}`)
            .join('\n');
      } else {
        title = `Synergy System // Complete Forensic Action & Telemetry Log (${new Date().toLocaleDateString('en-GB')})`;
        content =
          `# ${title}\n\n` +
          (state.actionJournal || [])
            .map((a) => `- [${a.timestamp}] (${a.vector} / ${a.category}) ${a.title}: ${a.detail}`)
            .join('\n');
      }

      const res = await exportToGoogleDocs(title, content);
      setLastCreatedUrl({ label: `Open "${title}" in Google Docs`, url: res.url });
      recordAction('REPORTS', 'Google Docs Export', `Created Google Doc: ${title}`, res.url);
      toast.success('Google Doc Created!', `Saved "${title}" to your Google Docs.`);
      handleRefreshDriveFiles();
    } catch (err: any) {
      toast.error('Google Docs Export Failed', err?.message || 'Sign in with Google first.');
    } finally {
      setBusyAction(null);
    }
  };

  // 2. Export All Logs & Telemetry to Google Sheets
  const handleExportSheets = async () => {
    setBusyAction('sheets');
    try {
      const res = await exportLogsToGoogleSheets(state);
      setLastCreatedUrl({
        label: 'Open Master Telemetry & Logs in Google Sheets',
        url: res.spreadsheetUrl,
      });
      recordAction(
        'REPORTS',
        'Google Sheets Export',
        'Exported 4-Tab Master Telemetry, Reflections, Meals & Action Journal to Google Sheets',
        res.spreadsheetUrl
      );
      toast.success(
        'Google Sheet Created!',
        'Exported Executive Summary, Reflections, Meals/Workouts, and Action Journal tabs.'
      );
      handleRefreshDriveFiles();
    } catch (err: any) {
      toast.error('Google Sheets Export Failed', err?.message || 'Sign in with Google first.');
    } finally {
      setBusyAction(null);
    }
  };

  // 3. Upload Backup Archive to Google Drive
  const handleDriveUpload = async (format: 'json' | 'csv' | 'md') => {
    setBusyAction(`drive-${format}`);
    try {
      const dateStamp = new Date().toISOString().slice(0, 10);
      let filename = '';
      let content = '';
      let mime = 'text/plain';

      if (format === 'json') {
        filename = `Synergy System-Full-State-Backup-${dateStamp}.json`;
        content = JSON.stringify(state, null, 2);
        mime = 'application/json';
      } else if (format === 'csv') {
        filename = `Synergy System-All-Logs-Reflections-${dateStamp}.csv`;
        content = generateAllLogsCsv(state);
        mime = 'text/csv';
      } else {
        const rep = generateSynthesizedReport(state, 'yearly');
        filename = `Synergy System-Master-Dossier-${dateStamp}.md`;
        content = rep.fullMarkdown;
        mime = 'text/markdown';
      }

      const file = await uploadFileToGoogleDrive(filename, content, mime);
      if (file.webViewLink) {
        setLastCreatedUrl({ label: `Open ${file.name} in Google Drive`, url: file.webViewLink });
      }
      recordAction('REPORTS', 'Google Drive Backup', `Uploaded ${filename} to Google Drive`, file.id);
      toast.success('Saved to Google Drive!', `Uploaded "${filename}" to your Google Drive.`);
      handleRefreshDriveFiles();
    } catch (err: any) {
      toast.error('Google Drive Upload Failed', err?.message || 'Sign in with Google first.');
    } finally {
      setBusyAction(null);
    }
  };

  // 4. Sync Shift Windows & House Viewings to Google Calendar (with explicit confirmation)
  const requestCalendarSync = () => {
    const securedHousesCount = (state.securedHouseViewings || []).filter(
      (h) => h.viewingSecured
    ).length;
    setPendingConfirm({
      title: 'Sync Schedule & Viewings to Google Calendar?',
      description: `This will add your 14:00–20:30 Recovery Sleep Window, 20:30 Wake-Up & Pre-Shift Dinner Prep, plus ${securedHousesCount} secured house viewing(s) with full street addresses to your primary Google Calendar.`,
      confirmLabel: 'Confirm & Add Events to Calendar',
      onConfirm: async () => {
        setBusyAction('calendar');
        try {
          const res = await syncScheduleToGoogleCalendar(state);
          recordAction(
            'TASKS',
            'Google Calendar Sync',
            `Synced ${res.createdEvents.length} events to Google Calendar`,
            'Added sleep window, shift prep, and secured house viewings.'
          );
          toast.success(
            'Synced to Google Calendar!',
            `Added ${res.createdEvents.length} events to your primary Google Calendar.`
          );
        } catch (err: any) {
          toast.error('Calendar Sync Failed', err?.message || 'Sign in with Google first.');
        } finally {
          setBusyAction(null);
        }
      },
    });
  };

  // 5. Sync Daily/Weekly/Monthly Tasks to Google Tasks (with explicit confirmation)
  const requestTasksSync = () => {
    const count = Math.min(12, (state.scheduledTasks || []).length);
    setPendingConfirm({
      title: `Sync ${count} Tasks to Google Tasks?`,
      description: `This will create or update the "Synergy System Digital System" list in your Google Tasks and sync ${count} scheduled daily, weekly, and monthly tasks.`,
      confirmLabel: 'Confirm & Sync to Google Tasks',
      onConfirm: async () => {
        setBusyAction('tasks');
        try {
          const res = await syncTasksToGoogleTasks(state);
          recordAction(
            'TASKS',
            'Google Tasks Sync',
            `Synced ${res.syncedCount} tasks to "${res.taskListTitle}" in Google Tasks`,
            'All daily/weekly/monthly tasks synchronized.'
          );
          toast.success(
            'Synced to Google Tasks!',
            `Added ${res.syncedCount} tasks to "${res.taskListTitle}".`
          );
        } catch (err: any) {
          toast.error('Google Tasks Sync Failed', err?.message || 'Sign in with Google first.');
        } finally {
          setBusyAction(null);
        }
      },
    });
  };

  // Delete Drive File (MANDATORY explicit confirmation dialog)
  const requestDeleteDriveFile = (file: DriveFileItem) => {
    setPendingConfirm({
      title: `Delete "${file.name}" from Google Drive?`,
      description: `Are you sure you want to permanently delete "${file.name}" from your Google Drive? This action cannot be undone.`,
      confirmLabel: 'Delete File from Drive',
      isDestructive: true,
      onConfirm: async () => {
        setBusyAction(`del-${file.id}`);
        try {
          await deletesynergyDriveFile(file.id);
          setDriveFiles((prev) => prev.filter((f) => f.id !== file.id));
          toast.info('File Deleted', `Removed "${file.name}" from Google Drive.`);
        } catch (err: any) {
          toast.error('Delete Failed', err?.message || 'Could not delete file.');
        } finally {
          setBusyAction(null);
        }
      },
    });
  };

  return (
    <div className="fixed inset-0 z-[125] bg-black/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 animate-fade-in">
      <div className="w-full max-w-4xl bg-[#0a0d18] border border-cyan-500/40 rounded-3xl shadow-[0_0_60px_rgba(0,242,255,0.2)] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#070912] border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <CloudUpload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-white uppercase tracking-tight">
                Google Workspace Deep Integration & Universal Export Studio
              </h3>
              <p className="text-[11px] font-mono text-slate-400">
                Google Drive · Google Docs · Google Sheets · Google Calendar · Google Tasks + Local CSV/MD/JSON Exports
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 custom-scrollbar font-mono text-xs">
          {/* Mandatory Confirmation Dialog Overlay when mutating/deleting Workspace data */}
          {pendingConfirm && (
            <div className="p-4 rounded-2xl bg-slate-900 border-2 border-amber-400/70 shadow-[0_0_30px_rgba(251,191,36,0.2)] space-y-3 animate-fade-in">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    pendingConfirm.isDestructive ? 'text-rose-400' : 'text-amber-400'
                  }`}
                />
                <div>
                  <h4 className="text-sm font-black text-white">{pendingConfirm.title}</h4>
                  <p className="text-xs text-slate-300 font-sans mt-1 leading-relaxed">
                    {pendingConfirm.description}
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  onClick={() => setPendingConfirm(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    const action = pendingConfirm.onConfirm;
                    setPendingConfirm(null);
                    await action();
                  }}
                  className={`px-4 py-2 rounded-xl font-black uppercase cursor-pointer ${
                    pendingConfirm.isDestructive
                      ? 'bg-rose-500 hover:bg-rose-400 text-white'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  {pendingConfirm.confirmLabel}
                </button>
              </div>
            </div>
          )}

          {/* Google Account & OAuth Connection Banner */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    hasWorkspaceToken ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                <strong className="text-white text-xs uppercase">
                  {hasWorkspaceToken
                    ? `Google Workspace Connected (${currentUser?.email || 'Authorized'})`
                    : 'Authorize Google Workspace APIs (Drive, Docs, Sheets, Calendar, Tasks)'}
                </strong>
              </div>
              <p className="text-[11px] text-slate-400 font-sans">
                {hasWorkspaceToken
                  ? 'In-memory OAuth access token active. You can create Docs, Sheets, Drive backups, Calendar events, and Google Tasks with 1 tap.'
                  : 'Sign in with Google to grant permission to export reports, reflections, and logs directly to your Google Workspace apps.'}
              </p>
            </div>

            {/* Official Styled Sign in with Google Button */}
            <button
              onClick={handleGoogleWorkspaceConnect}
              disabled={isSigningIn}
              className="gsi-material-button shrink-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-sans font-semibold text-xs shadow-md transition-all cursor-pointer"
            >
              <div className="w-4 h-4 shrink-0">
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  style={{ display: 'block', width: '100%', height: '100%' }}
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              </div>
              <span>
                {isSigningIn
                  ? 'Connecting...'
                  : hasWorkspaceToken
                  ? 'Reconnect / Refresh Google Token'
                  : 'Sign in with Google'}
              </span>
            </button>
          </div>

          {lastCreatedUrl && (
            <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-400/50 flex items-center justify-between gap-3">
              <span className="text-emerald-300 font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Google Workspace Export Ready!</span>
              </span>
              <a
                href={lastCreatedUrl.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-xl bg-emerald-400 text-slate-950 font-black uppercase flex items-center gap-1.5"
              >
                <span>{lastCreatedUrl.label}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* 5 Google Workspace Product Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Google Docs */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-blue-500/30 space-y-3">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-blue-400" />
                <div>
                  <h4 className="text-xs font-black text-white uppercase">
                    Google Docs // Reports & Reflections
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    Create formatted Google Docs from your reports, reflections, or logs
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleExportDocs('monthly-report')}
                  disabled={busyAction !== null}
                  className="px-3 py-2 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/40 text-blue-200 font-bold cursor-pointer"
                >
                  {busyAction === 'docs-monthly-report'
                    ? 'Creating Doc...'
                    : 'Export Executive Report to Docs'}
                </button>
                <button
                  onClick={() => handleExportDocs('reflections')}
                  disabled={busyAction !== null}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                >
                  {busyAction === 'docs-reflections'
                    ? 'Creating Doc...'
                    : 'Export Reflections & Audits'}
                </button>
                <button
                  onClick={() => handleExportDocs('action-journal')}
                  disabled={busyAction !== null}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                >
                  {busyAction === 'docs-action-journal'
                    ? 'Creating Doc...'
                    : 'Export Forensic Action Log'}
                </button>
              </div>
            </div>

            {/* Google Sheets */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-emerald-500/30 space-y-3">
              <div className="flex items-center gap-2.5">
                <Table className="w-5 h-5 text-emerald-400" />
                <div>
                  <h4 className="text-xs font-black text-white uppercase">
                    Google Sheets // Multi-Tab Telemetry & Logs
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    Creates a 4-sheet workbook: Summary, Reflections, Meals/Workouts & Action Log
                  </p>
                </div>
              </div>
              <button
                onClick={handleExportSheets}
                disabled={busyAction !== null}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-black uppercase flex items-center justify-center gap-2 cursor-pointer"
              >
                <Table className="w-4 h-4 text-emerald-400" />
                <span>
                  {busyAction === 'sheets'
                    ? 'Building 4-Tab Google Sheet...'
                    : 'Export All Logs & Finances to Google Sheets'}
                </span>
              </button>
            </div>

            {/* Google Calendar */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-cyan-500/30 space-y-3">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-cyan-400" />
                <div>
                  <h4 className="text-xs font-black text-white uppercase">
                    Google Calendar // Live Pull, Tasks, Alarms & Sync
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    Pulls live events to create tasks/alarms/analysis & syncs shift/sleep windows
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  onClick={async () => {
                    try {
                      await hook.pullAndAnalyzeGoogleCalendar();
                    } catch {}
                  }}
                  disabled={busyAction !== null || hook.isPullingCalendar}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-black uppercase flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 text-emerald-400 ${hook.isPullingCalendar ? 'animate-spin' : ''}`} />
                  <span>
                    {hook.isPullingCalendar
                      ? 'Pulling Live Calendar Events...'
                      : 'Pull Live Google Calendar Events -> Create Tasks & Alarms'}
                  </span>
                </button>
                <button
                  onClick={requestCalendarSync}
                  disabled={busyAction !== null}
                  className="w-full py-2 px-4 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 font-bold uppercase flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-cyan-400" />
                  <span>
                    {busyAction === 'calendar'
                      ? 'Syncing Events...'
                      : 'Push Shift Schedule & House Viewings to Calendar'}
                  </span>
                </button>
              </div>
              {state.calendarAnalysisSummary && (
                <div className="p-2.5 rounded-xl bg-slate-950/90 border border-cyan-500/30 text-[11px] text-cyan-200 font-sans">
                  {state.calendarAnalysisSummary}
                </div>
              )}
            </div>

            {/* Google Tasks */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-purple-500/30 space-y-3">
              <div className="flex items-center gap-2.5">
                <CheckSquare className="w-5 h-5 text-purple-400" />
                <div>
                  <h4 className="text-xs font-black text-white uppercase">
                    Google Tasks // Daily, Weekly & Monthly Actions
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    Syncs your scheduled tasks into the "Synergy System Digital System" Google Tasks list
                  </p>
                </div>
              </div>
              <button
                onClick={requestTasksSync}
                disabled={busyAction !== null}
                className="w-full py-2.5 px-4 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-200 font-black uppercase flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckSquare className="w-4 h-4 text-purple-400" />
                <span>
                  {busyAction === 'tasks'
                    ? 'Syncing Google Tasks...'
                    : 'Sync Scheduled Tasks to Google Tasks'}
                </span>
              </button>
            </div>
          </div>

          {/* Google Drive Cloud Archive & File Manager */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-amber-500/30 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <HardDrive className="w-5 h-5 text-amber-400" />
                <div>
                  <h4 className="text-xs font-black text-white uppercase">
                    Google Drive // Direct PDF Report & Cloud Archives
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    Save Beautifully Styled PDF Reports, Markdown, CSV, or JSON directly to Google Drive
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={async () => {
                    setBusyAction('drive-pdf');
                    try {
                      const file = await hook.saveReportPdfToGoogleDrive('weekly');
                      if (file.webViewLink) {
                        setLastCreatedUrl({
                          label: `Open ${file.name} in Google Drive`,
                          url: file.webViewLink,
                        });
                      }
                      handleRefreshDriveFiles();
                    } catch (err: any) {
                      toast.error(
                        'Google Drive PDF Upload Failed',
                        err?.message || 'Sign in with Google first.'
                      );
                    } finally {
                      setBusyAction(null);
                    }
                  }}
                  disabled={busyAction !== null}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black uppercase cursor-pointer"
                >
                  {busyAction === 'drive-pdf'
                    ? 'Saving PDF to Drive...'
                    : 'Save Styled PDF Report to Drive'}
                </button>
                <button
                  onClick={() => handleDriveUpload('md')}
                  disabled={busyAction !== null}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-bold cursor-pointer"
                >
                  Save .MD Report to Drive
                </button>
                <button
                  onClick={() => handleDriveUpload('csv')}
                  disabled={busyAction !== null}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-bold cursor-pointer"
                >
                  Save .CSV Logs to Drive
                </button>
                <button
                  onClick={() => handleDriveUpload('json')}
                  disabled={busyAction !== null}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-bold cursor-pointer"
                >
                  Save .JSON Backup to Drive
                </button>
                <button
                  onClick={handleRefreshDriveFiles}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  title="Refresh Drive Files"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {driveFiles.length > 0 && (
              <div className="pt-2 border-t border-slate-800 space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
                <span className="text-[10px] text-slate-400 uppercase block">
                  Recent Synergy System Files in Your Google Drive ({driveFiles.length}):
                </span>
                {driveFiles.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-950 border border-slate-800"
                  >
                    <span className="text-xs text-slate-200 truncate">{f.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {f.webViewLink && (
                        <a
                          href={f.webViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-cyan-400 hover:underline flex items-center gap-1 text-[11px]"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <button
                        onClick={() => requestDeleteDriveFile(f)}
                        className="p-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                        title="Delete from Google Drive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Local Instant File Downloads (PDF / CSV / Markdown / JSON) */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-white uppercase flex items-center gap-2">
                <Download className="w-4 h-4 text-emerald-400" />
                Instant Local Device Export (Styled PDF, CSV, Markdown & JSON)
              </span>
              <span className="text-[10px] text-slate-400">Offline Ready</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <button
                onClick={() => {
                  hook.downloadReportAsPdf('weekly');
                }}
                className="p-3 rounded-xl bg-emerald-950/40 hover:bg-emerald-950/60 border border-emerald-500/50 text-left flex items-center justify-between cursor-pointer"
              >
                <div>
                  <strong className="text-emerald-300 block">Download AI Report (.PDF)</strong>
                  <span className="text-[10px] text-slate-300">
                    Multi-page styled PDF of all logs, meals & reflections
                  </span>
                </div>
                <Download className="w-4 h-4 text-emerald-400 shrink-0" />
              </button>

              <button
                onClick={() => {
                  const csv = generateAllLogsCsv(state);
                  downloadLocalFile(
                    `Synergy System-All-Logs-Reflections-${new Date().toISOString().slice(0, 10)}.csv`,
                    csv,
                    'text/csv;charset=utf-8'
                  );
                  toast.success('CSV Downloaded', 'Exported all logs, reflections, and audits.');
                }}
                className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-left flex items-center justify-between cursor-pointer"
              >
                <div>
                  <strong className="text-white block">Export All Logs (.CSV)</strong>
                  <span className="text-[10px] text-slate-400">
                    Meals, Workouts, Reflections, Audits & Journal
                  </span>
                </div>
                <Download className="w-4 h-4 text-emerald-400 shrink-0" />
              </button>

              <button
                onClick={() => {
                  const rep = generateSynthesizedReport(state, 'monthly');
                  downloadLocalFile(
                    `Synergy System-Executive-Dossier-${new Date().toISOString().slice(0, 10)}.md`,
                    rep.fullMarkdown,
                    'text/markdown;charset=utf-8'
                  );
                  toast.success('Markdown Dossier Downloaded', 'Saved full executive report & logs.');
                }}
                className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-left flex items-center justify-between cursor-pointer"
              >
                <div>
                  <strong className="text-white block">Export Full Dossier (.MD)</strong>
                  <span className="text-[10px] text-slate-400">
                    6-Vector Telemetry + Reflections + Logs
                  </span>
                </div>
                <Download className="w-4 h-4 text-cyan-400 shrink-0" />
              </button>

              <button
                onClick={() => {
                  downloadLocalFile(
                    `Synergy System-State-Backup-${new Date().toISOString().slice(0, 10)}.json`,
                    JSON.stringify(state, null, 2),
                    'application/json;charset=utf-8'
                  );
                  toast.success('JSON Archive Downloaded', 'Complete state snapshot downloaded.');
                }}
                className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-left flex items-center justify-between cursor-pointer"
              >
                <div>
                  <strong className="text-white block">Export Full Backup (.JSON)</strong>
                  <span className="text-[10px] text-slate-400">
                    Complete state & historical logs archive
                  </span>
                </div>
                <Download className="w-4 h-4 text-purple-400 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
