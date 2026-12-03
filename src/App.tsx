import React, { useState, useEffect } from 'react';
import {
  Compass,
  X,
  Home,
  Car,
  Bot,
  Sparkles,
  Fingerprint,
  ArrowRight,
  Search,
  CheckCircle2,
  Lock,
  Unlock,
  CloudUpload,
  FileText,
  Tablet,
} from 'lucide-react';
import { useAppState } from './state/useAppState';
import { ToastProvider } from './components/toast/ToastContext';
import { BootScreen } from './components/BootScreen';
import { HUDCanvas } from './components/HUDCanvas';
import { MobileDeviceFrame } from './components/mobile/MobileDeviceFrame';
import { MobileStatusBar } from './components/mobile/MobileStatusBar';
import { MobileHeader } from './components/mobile/MobileHeader';
import { AlwaysOnStepWidget } from './components/mobile/AlwaysOnStepWidget';
import { MobileBottomNav, NAV_ITEMS } from './components/mobile/MobileBottomNav';
import { MobileNavigationBar } from './components/mobile/MobileNavigationBar';
import { MobileQuickSettings } from './components/mobile/MobileQuickSettings';
import { MobileAODScreen } from './components/mobile/MobileAODScreen';
import { MobileRecentsView } from './components/mobile/MobileRecentsView';
import { MobileStudioModal } from './components/mobile/MobileStudioModal';
import { MobilePWAInstallModal } from './components/mobile/MobilePWAInstallModal';
import {
  AdaptiveDeviceExtras,
  LaptopCommandSidebar,
  LaptopRightInspector,
} from './components/mobile/AdaptiveDeviceExtras';
import { StartupDailyCheckInModal } from './components/dashboard/StartupDailyCheckInModal';
import { ScheduledReportPopupModal } from './components/modals/ScheduledReportPopupModal';
import { GoogleWorkspaceExportHubModal } from './components/modals/GoogleWorkspaceExportHubModal';
import { WorkDayAlarmClockModal } from './components/modals/WorkDayAlarmClockModal';
import { BlankTemplateSetupModal } from './components/common/BlankTemplateSetupModal';
import { GoogleFitActivationModal } from './components/health/GoogleFitActivationModal';
import { TabTrajectoryAndGuideHub } from './components/common/TabTrajectoryAndGuideHub';
import { MobileToastContainer } from './components/toast/MobileToastContainer';
import { MobileSystemAlertStudio } from './components/toast/MobileSystemAlertStudio';
import { MobileAlertHistorySheet } from './components/toast/MobileAlertHistorySheet';
import { TheoryMockReminderModal } from './components/modals/TheoryMockReminderModal';

const DashboardTab = React.lazy(() => import('./components/tabs/DashboardTab').then(m => ({ default: m.DashboardTab })));
const AnalyticsTab = React.lazy(() => import('./components/tabs/AnalyticsTab').then(m => ({ default: m.AnalyticsTab })));
const PropertyTab = React.lazy(() => import('./components/tabs/PropertyTab').then(m => ({ default: m.PropertyTab })));
const FinanceTab = React.lazy(() => import('./components/tabs/FinanceTab').then(m => ({ default: m.FinanceTab })));
const MobilityTab = React.lazy(() => import('./components/tabs/MobilityTab').then(m => ({ default: m.MobilityTab })));
const HealthTab = React.lazy(() => import('./components/tabs/HealthTab').then(m => ({ default: m.HealthTab })));
const ReflectionsTab = React.lazy(() => import('./components/tabs/ReflectionsTab').then(m => ({ default: m.ReflectionsTab })));
const AuditTab = React.lazy(() => import('./components/tabs/AuditTab').then(m => ({ default: m.AuditTab })));
const CoachTab = React.lazy(() => import('./components/tabs/CoachTab').then(m => ({ default: m.CoachTab })));
import { TabId, ReportCadence, SuggestedTaskAction, DailyWeeklyTaskItem } from './types';
import { mobileAudio } from './services/mobileAudio';
import { mobileHaptics } from './services/mobileHaptics';
import { mobileNotifications } from './services/mobileNotifications';
import { getCycleKeyForCadence } from './services/googleWorkspace';
import { initNotificationListener } from './services/notificationListener';
import { computeLocalSuggestedTasks } from './services/driftDetection';


function TabLoading() {
  return (
    <div className="flex flex-col items-center justify-center py-20 space-y-4 animate-pulse">
      <div className="w-12 h-12 rounded-full border-2 border-t-cyan-500 border-slate-800 animate-spin" />
      <div className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">
        Initializing Neural Module...
      </div>
    </div>
  );
}

export function AppContent() {
  const hook = useAppState();
  const [booted, setBooted] = useState(false);
  const [quickSettingsOpen, setQuickSettingsOpen] = useState(false);
  const [apkStudioOpen, setApkStudioOpen] = useState(false);
  const [pwaModalOpen, setPwaModalOpen] = useState(false);
  const [startupCheckInOpen, setStartupCheckInOpen] = useState(false);
  const [notificationBypassStartup, setNotificationBypassStartup] = useState(false);
  const [showQuickNav, setShowQuickNav] = useState(false);
  const [quickNavQuery, setQuickNavQuery] = useState('');
  const [googleExportHubOpen, setGoogleExportHubOpen] = useState(false);
  const [blankTemplateSetupOpen, setBlankTemplateSetupOpen] = useState(false);
  const [reportPopupState, setReportPopupState] = useState<{
    isOpen: boolean;
    cadence: ReportCadence;
  }>({ isOpen: false, cadence: 'monthly' });

  // Trigger startup check-in popup every time the app is opened
  useEffect(() => {
    if (booted) {
      setStartupCheckInOpen(true);
    }
  }, [booted]);

  // Close any open overlay modals when a notification is clicked so the user lands directly on the target section
  useEffect(() => {
    const handleNotificationDeepLink = () => {
      setQuickSettingsOpen(false);
      setShowQuickNav(false);
      setGoogleExportHubOpen(false);
      setPwaModalOpen(false);
      setApkStudioOpen(false);
      setStartupCheckInOpen(false);
      setNotificationBypassStartup(true);
      setReportPopupState((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
    };
    window.addEventListener('synergy-notification-click', handleNotificationDeepLink);
    return () => window.removeEventListener('synergy-notification-click', handleNotificationDeepLink);
  }, []);

  // Scheduled Due Report Notification & Popup Evaluator (STRICTLY end-of-week & end-of-month submissions only)
  useEffect(() => {
    if (!booted || !hook.startupCompletion.allStartupStepsDone) return;

    const now = new Date();
    const dismissed = hook.state.dismissedReportCycles || {};
    const designatedDueCadences = mobileNotifications
      .getDesignatedDueReports(hook.state, now)
      .filter((c) => c === 'weekly' || c === 'monthly');

    let dueCadence: ReportCadence | null = null;
    for (const cad of designatedDueCadences) {
      const cycleKey = getCycleKeyForCadence(cad, now);
      if (dismissed[cad] !== cycleKey) {
        dueCadence = cad;
        break;
      }
    }

    if (dueCadence) {
      const timer = setTimeout(() => {
        mobileNotifications.send(
          `📊 ${dueCadence!.toUpperCase()} Submission & Report Due`,
          dueCadence === 'monthly'
            ? 'End of month reached: Complete your monthly wealth, audit & report submissions to trigger your automatic Monthly Executive Email & A4 PDF.'
            : 'End of week reached: Complete your weekly inputs, Master Audit & 5-pillar Reflection to trigger your automatic Weekly Executive Email & A4 PDF.',
          '/icon-192.png',
          `report-due-${dueCadence}`,
          { tab: 'audit', sectionId: 'executive-submission-center', label: `${dueCadence} Submission Center` }
        );
        setReportPopupState({ isOpen: true, cadence: dueCadence! });
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [booted, hook.startupCompletion.allStartupStepsDone]);

  // Background Telemetry Sync & Silent AI Task Synthesis (No routine push notification spam)
  useEffect(() => {
    if (!booted || !hook.startupCompletion.allStartupStepsDone) return;

    const suggestTasks = async (forceRun = false) => {
      try {
        const todayStr = new Date().toISOString().split('T')[0];
        const lastScan = localStorage.getItem('synergy_last_auto_scan_date');

        if (!forceRun && lastScan === todayStr) {
          return;
        }

        let taskItems: any[] = [];
        try {
          const compactPayload = {
            depositCapital: hook.state.depositCapital,
            depositTarget: hook.state.depositTarget,
            drivingHours: hook.state.driving?.hoursLogged,
            theoryPassed: hook.state.driving?.theoryPassed,
            vilpaCount: hook.state.vilpaCount,
            waterGlasses: hook.state.waterGlasses,
            dietGates: hook.state.dietGates,
            currentStage: hook.state.currentLifecycleStage,
          };
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 4000);
          const response = await fetch('/api/suggest-tasks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ appState: compactPayload }),
            signal: controller.signal,
          });
          clearTimeout(timer);
          if (response.ok) {
            const data = await response.json();
            if (data?.tasks && Array.isArray(data.tasks)) {
              taskItems = data.tasks;
            }
          }
        } catch {
          taskItems = computeLocalSuggestedTasks(hook.state);
        }

        if (taskItems.length === 0) {
          taskItems = computeLocalSuggestedTasks(hook.state);
        }

        if (taskItems.length > 0) {
          const normalized: SuggestedTaskAction[] = taskItems.map(
            (item: any, idx: number) => ({
              id: item.id || `ai-sug-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 9)}`,
              title: item.title,
              description: item.description,
              cadence: 'daily',
              dayScope: 'all',
              dueTime: '12:00',
              dueDayLabel: 'Every Day',
              category: 'daily-check',
              linkedTab: 'analytics',
              geminiActionPrompt: `Help me execute "${item.title}" based on my recent reports and analytics.`,
              aiReasoning: 'Generated by Synergy Task Strategist during silent synthesis.',
              sourceReportType: 'Gemini AI Report Synthesis',
              priority: (['critical', 'high', 'recommended'].includes(item.priority?.toLowerCase())
                ? item.priority.toLowerCase()
                : 'high') as 'critical' | 'high' | 'recommended',
            })
          );

          const pinnedTasks: DailyWeeklyTaskItem[] = normalized.slice(0, 3).map(sug => ({
            ...sug,
            completed: false,
            aiSuggested: true
          }));

          hook.setState(prev => ({
            ...prev,
            pinnedDashboardTasks: pinnedTasks,
            lastAiSuggestedActions: {
              analysisSummary: 'Proactive AI Strategist has synthesized these high-priority actions from your latest reports.',
              suggestions: normalized
            }
          }));
          localStorage.setItem('synergy_last_auto_scan_date', todayStr);
        }
      } catch (e) {
        console.warn('Silent task suggestion notice:', e);
      }
    };

    // Background Telemetry Sync for End-of-Week & End-of-Month submission reminders only
    const syncTelemetryForBG = async () => {
      try {
        const compactState = {
          notificationSettings: hook.state.notificationSettings,
          weeklySubmissionGates: hook.state.weeklySubmissionGates,
          monthlySubmissionGates: hook.state.monthlySubmissionGates,
          auditHistory: (hook.state.auditHistory || []).slice(0, 5),
          reflectionReports: (hook.state.reflectionReports || []).slice(0, 5),
        };
        await fetch('/api/system/update-telemetry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ appState: compactState }),
        });
      } catch {}
    };

    // Run silently on boot & periodically (no routine alert spam)
    suggestTasks();
    syncTelemetryForBG();
    mobileNotifications.registerBackgroundSync();

    const interval = setInterval(() => {
      syncTelemetryForBG();
      mobileNotifications.sendHeartbeat();
    }, 300000); // 5-minute quiet background sync

    return () => clearInterval(interval);
  }, [booted, hook.startupCompletion.allStartupStepsDone]);


  // Global keyboard shortcut (Ctrl+K or Cmd+K) for Quick Navigator
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowQuickNav((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!booted) {
    return (
      <BootScreen
        hook={hook}
        onAuthorized={() => {
          setBooted(true);
          initNotificationListener();
          if (!hook.startupCompletion.allStartupStepsDone) {
            setStartupCheckInOpen(true);
          }
        }}
      />
    );
  }

  // Strictly enforce startup modal until all 4 startup steps are completed, unless bypassed by clicking a deep-link notification
  const isStartupGateOpen = startupCheckInOpen;

  const filteredNavItems = NAV_ITEMS.filter(
    (item) =>
      !quickNavQuery.trim() ||
      item.label.toLowerCase().includes(quickNavQuery.toLowerCase()) ||
      item.desc.toLowerCase().includes(quickNavQuery.toLowerCase())
  );

  return (
    <MobileDeviceFrame hook={hook}>
      <HUDCanvas />
      <MobileAODScreen hook={hook} />
      <MobileRecentsView hook={hook} />
      <MobilePWAInstallModal
        isOpen={pwaModalOpen}
        onClose={() => setPwaModalOpen(false)}
      />
      <MobileStudioModal
        isOpen={apkStudioOpen}
        onClose={() => setApkStudioOpen(false)}
      />

      {/* Mandatory Step-by-Step Startup Execution Gate Modal */}
      <StartupDailyCheckInModal
        isOpen={isStartupGateOpen}
        onClose={() => {
          setStartupCheckInOpen(false);
        }}
        hook={hook}
      />

      {/* Non-Cluttering Scheduled Report Popup (Daily, Weekly, Monthly, Quarterly, Yearly) */}
      <ScheduledReportPopupModal
        isOpen={reportPopupState.isOpen && !isStartupGateOpen}
        initialCadence={reportPopupState.cadence}
        hook={hook}
        onClose={() => setReportPopupState((prev) => ({ ...prev, isOpen: false }))}
        onOpenGoogleExportHub={() => setGoogleExportHubOpen(true)}
      />

      {/* Google Workspace Deep Integration & Export Hub Modal */}
      <GoogleWorkspaceExportHubModal
        isOpen={googleExportHubOpen}
        onClose={() => setGoogleExportHubOpen(false)}
        hook={hook}
      />

      {/* Google Fit Activation Modal */}
      <GoogleFitActivationModal
        hook={hook}
        isOpen={Boolean(hook.googleFitActivationModal?.isOpen)}
        enableUrl={hook.googleFitActivationModal?.enableUrl || 'https://console.developers.google.com/apis/api/fitness.googleapis.com/overview?project=99507870246'}
        projectId={hook.googleFitActivationModal?.projectId || '99507870246'}
        onClose={() => hook.setGoogleFitActivationModal(null)}
      />

      {/* Full-Screen Mobile Alarm & Scheduled Task Alert Modal */}
      <WorkDayAlarmClockModal hook={hook} />
      {/* Proactive DVSA Mock Theory Test Reminder & Quick Logger Modal */}
      <TheoryMockReminderModal hook={hook} />
      <BlankTemplateSetupModal 
        hook={hook} 
        isOpen={blankTemplateSetupOpen} 
        onClose={() => setBlankTemplateSetupOpen(false)} 
      />

      {/* Universal Quick App Navigator Modal */}
      {showQuickNav && (
        <div className="fixed inset-0 z-[110] bg-black/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-3xl bg-[#0c0c14] border border-cyan-500/40 rounded-3xl shadow-[0_0_50px_rgba(0,242,255,0.2)] overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 bg-[#090910]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    UNIVERSAL APP QUICK NAVIGATOR
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400">
                    1-Tap Jump to Any Section, Google Workspace Export, Reports, or Testing Unlock (Ctrl+K)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowQuickNav(false)}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-800/80 bg-[#07070c]">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={quickNavQuery}
                  onChange={(e) => setQuickNavQuery(e.target.value)}
                  placeholder="Filter tabs, house search, car search, Google export, reports, or AI audit..."
                  autoFocus
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
                />
              </div>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
              {/* Instant Power Shortcuts */}
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 mb-2.5 font-bold">
                  ⚡ Instant Power Actions, Google Workspace & Testing Controls
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    onClick={() => {
                      hook.toggleTestingUnlockMode();
                    }}
                    className={`flex items-center justify-between p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      hook.state.testingUnlockMode
                        ? 'bg-amber-400/20 border-amber-400 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 border-amber-500/40 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {hook.state.testingUnlockMode ? (
                        <Unlock className="w-5 h-5 text-amber-400 shrink-0" />
                      ) : (
                        <Lock className="w-5 h-5 text-amber-400 shrink-0" />
                      )}
                      <div>
                        <div className="text-xs font-bold text-white">
                          Testing Unlock Mode: {hook.state.testingUnlockMode ? 'ON (All Unlocked)' : 'OFF (Normal)'}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Toggle ON to unlock everything for previewing; Toggle OFF to restore normal state
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" />
                  </button>

                  <button
                    onClick={() => {
                      mobileHaptics.tap();
                      mobileAudio.click();
                      setShowQuickNav(false);
                      setGoogleExportHubOpen(true);
                    }}
                    className="flex items-center justify-between p-3 rounded-2xl bg-blue-950/30 hover:bg-blue-950/50 border border-blue-500/40 text-left transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <CloudUpload className="w-5 h-5 text-blue-400 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-white">
                          Google Apps & Export Studio
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Google Drive, Docs, Sheets, Calendar, Tasks & Local CSV/MD/JSON Exports
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-blue-400 shrink-0" />
                  </button>

                  <button
                    onClick={() => {
                      mobileHaptics.tap();
                      mobileAudio.click();
                      setShowQuickNav(false);
                      setPwaModalOpen(true);
                    }}
                    className="flex items-center justify-between p-3 rounded-2xl bg-amber-950/30 hover:bg-amber-950/50 border border-amber-500/40 text-left transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <Tablet className="w-5 h-5 text-amber-400 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-white">
                          Download & Install App for Tablet / Mobile
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Full-screen TabletOS standalone app with Split View, Stage Manager & offline support
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" />
                  </button>

                  <button
                    onClick={() => {
                      mobileHaptics.tap();
                      mobileAudio.click();
                      setShowQuickNav(false);
                      setReportPopupState({ isOpen: true, cadence: 'monthly' });
                    }}
                    className="flex items-center justify-between p-3 rounded-2xl bg-emerald-950/25 hover:bg-emerald-950/40 border border-emerald-500/40 text-left transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-emerald-400 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-white">
                          Scheduled Reports Popup (D/W/M/Q/Y)
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Full report downloads for Monthly, Quarterly & Yearly + 1-tap dismiss
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-emerald-400 shrink-0" />
                  </button>

                  <button
                    onClick={() => {
                      mobileHaptics.tap();
                      mobileAudio.click();
                      hook.setActiveTab('coach');
                      setShowQuickNav(false);
                    }}
                    className="flex items-center justify-between p-3 rounded-2xl bg-emerald-950/25 hover:bg-emerald-950/40 border border-emerald-500/40 text-left transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <Bot className="w-5 h-5 text-emerald-400 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-white">
                          Forensic AI Log & Vector Examiner
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Examine every single log, report, audit, completed task & vector in detail
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-emerald-400 shrink-0" />
                  </button>

                  <button
                    onClick={() => {
                      mobileHaptics.tap();
                      mobileAudio.click();
                      hook.navigateToNotificationTarget({
                        tab: 'property',
                        sectionId: 'property-search-results-hub',
                        label: 'Rushden House Search Hub',
                      });
                      setShowQuickNav(false);
                    }}
                    className="flex items-center justify-between p-3 rounded-2xl bg-cyan-950/25 hover:bg-cyan-950/40 border border-cyan-500/40 text-left transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <Home className="w-5 h-5 text-cyan-400 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>Initiate House Search (Rushden)</span>
                          {!hook.isHouseSearchUnlocked && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">
                              LOCKED (£25k Deposit Req)
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Unlocks when full £25,000 deposit is secured (or Test Unlock ON)
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-cyan-400 shrink-0" />
                  </button>

                  <button
                    onClick={() => {
                      mobileHaptics.tap();
                      mobileAudio.click();
                      hook.navigateToNotificationTarget({
                        tab: 'driving',
                        sectionId: 'mobility-car-search-hub',
                        label: 'Bedford Automatic Car Search Hub',
                      });
                      setShowQuickNav(false);
                    }}
                    className="flex items-center justify-between p-3 rounded-2xl bg-purple-950/25 hover:bg-purple-950/40 border border-purple-500/40 text-left transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <Car className="w-5 h-5 text-purple-400 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span>Initiate Car Search (Bedford Auto)</span>
                          {!hook.isCarSearchUnlocked && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">
                              LOCKED (Practical Test Req)
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Unlocks when DVSA Practical Test is passed (or Test Unlock ON)
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-purple-400 shrink-0" />
                  </button>
                </div>
              </div>

              {/* All 9 Main App Tabs */}
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2.5 font-bold">
                  🧭 All 9 Primary App Modules
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {filteredNavItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = hook.activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          mobileHaptics.tap();
                          mobileAudio.click();
                          hook.setActiveTab(item.id as TabId);
                          setShowQuickNav(false);
                        }}
                        className={`flex items-start gap-3 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          isActive
                            ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                            : 'bg-slate-900/60 hover:bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <div
                          className={`p-2 rounded-xl border shrink-0 ${
                            isActive
                              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span className="truncate">{item.label}</span>
                            {isActive && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">
                            {item.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Biometric Lock Bar */}
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3">
                <div className="text-[11px] font-mono text-slate-400 flex items-center gap-2">
                  <Fingerprint className="w-4 h-4 text-purple-400" />
                  <span>Biometric Security Active — Lock session anytime</span>
                </div>
                <button
                  onClick={() => {
                    setShowQuickNav(false);
                    setBooted(false);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Fingerprint className="w-3.5 h-3.5" />
                  Biometric Lock Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top Status Bar & App Bar */}
      <MobileStatusBar
        hook={hook}
        onOpenQuickSettings={() => setQuickSettingsOpen(true)}
      />
      <MobileHeader
        hook={hook}
        onOpenQuickSettings={() => setQuickSettingsOpen(true)}
        onOpenStartupCheckIn={() => {
          setNotificationBypassStartup(false);
          setStartupCheckInOpen(true);
        }}
        onOpenQuickNav={() => setShowQuickNav(true)}
        onLockApp={() => setBooted(false)}
        onOpenGoogleExportHub={() => setGoogleExportHubOpen(true)}
        onOpenScheduledReports={() =>
          setReportPopupState({ isOpen: true, cadence: 'monthly' })
        }
        onOpenTabletInstall={() => setPwaModalOpen(true)}
        onOpenBlankTemplateSetup={() => setBlankTemplateSetupOpen(true)}
      />
      {/* Always-On Step Tracker Bar */}
      <AlwaysOnStepWidget hook={hook} />

      {/* Quick Settings & Notification Drawer */}
      <MobileQuickSettings
        hook={hook}
        isOpen={quickSettingsOpen}
        onClose={() => setQuickSettingsOpen(false)}
        onOpenApkStudio={() => {
          setQuickSettingsOpen(false);
          setApkStudioOpen(true);
        }}
        onOpenGoogleExportHub={() => {
          setQuickSettingsOpen(false);
          setGoogleExportHubOpen(true);
        }}
        onOpenTabletInstall={() => {
          setQuickSettingsOpen(false);
          setPwaModalOpen(true);
        }}
        onOpenStartupCheckIn={() => {
          setQuickSettingsOpen(false);
          setNotificationBypassStartup(false);
          setStartupCheckInOpen(true);
        }}
        onLockApp={() => {
          setQuickSettingsOpen(false);
          setBooted(false);
        }}
      />

      {/* Main Scrollable Viewport with Adaptive Sidebar & Companion Rail */}
      <div className="flex-1 flex overflow-hidden relative z-10">
        <LaptopCommandSidebar
          hook={hook}
          onOpenDailyCheckIn={() => {
            setNotificationBypassStartup(false);
            setStartupCheckInOpen(true);
          }}
          onOpenTabletInstall={() => setPwaModalOpen(true)}
        />
        <main className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-5">
          <AdaptiveDeviceExtras
            hook={hook}
            onOpenTabletInstall={() => setPwaModalOpen(true)}
          />

          {/* Proactive DVSA Mock Theory Test Reminder Prompt Bar (when a study block awaits a mock test) */}
          {!hook.state.driving?.theoryPassed &&
            hook.state.driving?.theoryTestResult !== 'pass' &&
            (() => {
              const blocks = hook.state.driving?.theoryStudyBlocks || [];
              const pendingBlock =
                blocks.find((b) => b.studyCompleted && !b.mockCompleted) ||
                blocks.find((b) => !b.mockCompleted);
              if (!pendingBlock) return null;
              return (
                <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-950/70 via-slate-900 to-purple-950/70 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2.5 font-mono text-xs">
                  <div className="flex items-center gap-2.5">
                    <Car className="w-4 h-4 text-amber-400 shrink-0" />
                    <div>
                      <span className="text-[10px] font-black uppercase text-amber-300 block">
                        📝 DVSA Theory Study Block & Mock Test Reminder
                      </span>
                      <span className="text-white font-bold text-xs">
                        {pendingBlock.studyCompleted
                          ? `Study Done for "${pendingBlock.title}" — Complete & Log Your Mock Theory Test Now!`
                          : `Active Study Block: "${pendingBlock.title}" (${pendingBlock.date} @ ${pendingBlock.scheduledTime || '21:45'}) — Complete Mock Test (/50 MC & /75 HP)`}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        hook.triggerMockTheoryReminder(
                          pendingBlock.id,
                          `Complete & log your 50-question Multiple Choice & 75-point Hazard Perception mock test for "${pendingBlock.title}".`
                        )
                      }
                      className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] uppercase cursor-pointer"
                    >
                      📝 Log Mock Test Score
                    </button>
                    <button
                      type="button"
                      onClick={() => hook.generateIntelligentStudyBlocks('today')}
                      className="px-2.5 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 font-bold text-[10px] uppercase cursor-pointer"
                    >
                      ⚡ +Smart Study Block
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        hook.navigateToNotificationTarget({
                          tab: 'driving',
                          sectionId: `study-block-${pendingBlock.id}`,
                          studyBlockId: pendingBlock.id,
                          taskId: `task-study-${pendingBlock.id}`,
                          taskTitle: pendingBlock.title,
                          label: `Study Block: ${pendingBlock.title}`,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 font-bold text-[10px] uppercase cursor-pointer"
                    >
                      Go to Study Block ➔
                    </button>
                  </div>
                </div>
              );
            })()}

          {/* Active Notification Task / Study Block Deep-Link Banner */}
          {hook.focusedTarget && (
            <div className="p-3.5 rounded-2xl bg-cyan-950/80 border-2 border-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.35)] flex flex-wrap items-center justify-between gap-3 font-mono text-xs animate-fade-in">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
                <div>
                  <span className="text-[10px] font-black uppercase text-cyan-300 block">
                    🎯 Notification Deep-Link Active — Routed Straight to Target
                  </span>
                  <strong className="text-white text-xs sm:text-sm">
                    {hook.focusedTarget.taskTitle || hook.focusedTarget.label}
                  </strong>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {hook.focusedTarget.taskId &&
                  hook.state.scheduledTasks?.some(
                    (t) => t.id === hook.focusedTarget?.taskId && !t.completed
                  ) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        if (hook.focusedTarget?.taskId) {
                          hook.toggleScheduledTask(hook.focusedTarget.taskId, e);
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] uppercase cursor-pointer"
                    >
                      ✓ Mark Task Complete
                    </button>
                  )}
                <button
                  type="button"
                  onClick={() => {
                    if (hook.focusedTarget) {
                      hook.navigateToNotificationTarget(hook.focusedTarget);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 font-bold text-[11px] uppercase cursor-pointer"
                >
                  Scroll to Target
                </button>
                <button
                  type="button"
                  onClick={() => hook.clearFocusedTarget()}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <React.Suspense fallback={<TabLoading />}>
            {hook.activeTab === 'dashboard' && <DashboardTab hook={hook} />}
            {hook.activeTab === 'analytics' && <AnalyticsTab hook={hook} />}
            {hook.activeTab === 'property' && <PropertyTab hook={hook} />}
            {hook.activeTab === 'finance' && <FinanceTab hook={hook} />}
            {hook.activeTab === 'driving' && <MobilityTab hook={hook} />}
            {hook.activeTab === 'health' && <HealthTab hook={hook} />}
            {hook.activeTab === 'reflections' && <ReflectionsTab hook={hook} />}
            {hook.activeTab === 'audit' && <AuditTab hook={hook} />}
            {hook.activeTab === 'coach' && <CoachTab hook={hook} />}
          </React.Suspense>

          {/* Detailed Tab Operational Explainer & Multi-Goal Trajectory Charts Across All Tabs */}
          <TabTrajectoryAndGuideHub tab={hook.activeTab} hook={hook} />
        </main>
        <LaptopRightInspector hook={hook} />
      </div>

      {/* Bottom Navigation & Gesture Bar */}
      <MobileBottomNav
        hook={hook}
        onOpenQuickNav={() => setShowQuickNav(true)}
      />
      <MobileNavigationBar
        hook={hook}
        onOpenQuickSettings={() => setQuickSettingsOpen(true)}
      />
    </MobileDeviceFrame>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AppContent />
      <MobileToastContainer />
      <MobileSystemAlertStudio />
      <MobileAlertHistorySheet />
    </ToastProvider>
  );
}

export default App;
