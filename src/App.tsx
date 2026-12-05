import React, { useState, useEffect } from 'react';
import { useAppState } from './state/useAppState';
import { ToastProvider } from './components/toast/ToastContext';
import { BootScreen } from './components/BootScreen';
import { AppShell } from './components/layout/AppShell';
import { SettingsSheet } from './components/layout/SettingsSheet';
import { StartupDailyCheckInModal } from './components/dashboard/StartupDailyCheckInModal';
import { GoogleWorkspaceExportHubModal } from './components/modals/GoogleWorkspaceExportHubModal';
import { WorkDayAlarmClockModal } from './components/modals/WorkDayAlarmClockModal';
import { BlankTemplateSetupModal } from './components/common/BlankTemplateSetupModal';
import { GoogleFitActivationModal } from './components/health/GoogleFitActivationModal';
import { MobileToastContainer } from './components/toast/MobileToastContainer';
import { MobileSystemAlertStudio } from './components/toast/MobileSystemAlertStudio';
import { MobileAlertHistorySheet } from './components/toast/MobileAlertHistorySheet';
import { TheoryMockReminderModal } from './components/modals/TheoryMockReminderModal';
import { SuggestedTaskAction, DailyWeeklyTaskItem } from './types';
import { mobileNotifications } from './services/mobileNotifications';
import { initNotificationListener } from './services/notificationListener';
import { computeLocalSuggestedTasks } from './services/driftDetection';

const DashboardTab = React.lazy(() =>
  import('./components/tabs/DashboardTab').then((m) => ({ default: m.DashboardTab }))
);
const AnalyticsTab = React.lazy(() =>
  import('./components/tabs/AnalyticsTab').then((m) => ({ default: m.AnalyticsTab }))
);
const PropertyTab = React.lazy(() =>
  import('./components/tabs/PropertyTab').then((m) => ({ default: m.PropertyTab }))
);
const FinanceTab = React.lazy(() =>
  import('./components/tabs/FinanceTab').then((m) => ({ default: m.FinanceTab }))
);
const MobilityTab = React.lazy(() =>
  import('./components/tabs/MobilityTab').then((m) => ({ default: m.MobilityTab }))
);
const HealthTab = React.lazy(() =>
  import('./components/tabs/HealthTab').then((m) => ({ default: m.HealthTab }))
);
const ReflectionsTab = React.lazy(() =>
  import('./components/tabs/ReflectionsTab').then((m) => ({ default: m.ReflectionsTab }))
);
const AuditTab = React.lazy(() =>
  import('./components/tabs/AuditTab').then((m) => ({ default: m.AuditTab }))
);
const CoachTab = React.lazy(() =>
  import('./components/tabs/CoachTab').then((m) => ({ default: m.CoachTab }))
);

function TabLoading() {
  return (
    <div className="flex flex-col items-center justify-center py-20 space-y-3">
      <div className="w-8 h-8 rounded-full border-2 border-t-emerald-400 border-slate-800 animate-spin" />
      <div className="text-xs text-slate-400">Loading...</div>
    </div>
  );
}

export function AppContent() {
  const hook = useAppState();
  const [authorized, setAuthorized] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [startupCheckInOpen, setStartupCheckInOpen] = useState(false);
  const [googleExportHubOpen, setGoogleExportHubOpen] = useState(false);
  const [blankTemplateSetupOpen, setBlankTemplateSetupOpen] = useState(false);

  const isAuthenticated = Boolean(hook.authReady && hook.currentUser && hook.cloudHydrated);

  // Auto-lock immediately when signed out
  useEffect(() => {
    if (!isAuthenticated) {
      setAuthorized(false);
      setSettingsOpen(false);
      setStartupCheckInOpen(false);
      setGoogleExportHubOpen(false);
      setBlankTemplateSetupOpen(false);
    }
  }, [isAuthenticated]);

  // Close overlays when a notification deep-link is triggered
  useEffect(() => {
    const handleNotificationDeepLink = () => {
      setSettingsOpen(false);
      setGoogleExportHubOpen(false);
      setStartupCheckInOpen(false);
    };
    window.addEventListener('synergy-notification-click', handleNotificationDeepLink);
    return () => window.removeEventListener('synergy-notification-click', handleNotificationDeepLink);
  }, []);

  // Quiet background telemetry & daily task synthesis once signed in
  useEffect(() => {
    if (!authorized || !isAuthenticated) return;

    const suggestTasks = async () => {
      try {
        const todayStr = new Date().toISOString().split('T')[0];
        if (localStorage.getItem('synergy_last_auto_scan_date') === todayStr) return;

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
            if (Array.isArray(data?.tasks)) taskItems = data.tasks;
          }
        } catch {
          taskItems = computeLocalSuggestedTasks(hook.state);
        }

        if (taskItems.length === 0) {
          taskItems = computeLocalSuggestedTasks(hook.state);
        }

        if (taskItems.length > 0) {
          const normalized: SuggestedTaskAction[] = taskItems.map((item: any, idx: number) => ({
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
          }));

          const pinnedTasks: DailyWeeklyTaskItem[] = normalized.slice(0, 3).map((sug) => ({
            ...sug,
            completed: false,
            aiSuggested: true,
          }));

          hook.setState((prev) => ({
            ...prev,
            pinnedDashboardTasks: pinnedTasks,
            lastAiSuggestedActions: {
              analysisSummary: 'Synthesized high-priority actions from your latest logs.',
              suggestions: normalized,
            },
          }));
          localStorage.setItem('synergy_last_auto_scan_date', todayStr);
        }
      } catch {}
    };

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

    suggestTasks();
    syncTelemetryForBG();
    mobileNotifications.registerBackgroundSync();

    const interval = setInterval(() => {
      syncTelemetryForBG();
      mobileNotifications.sendHeartbeat();
    }, 300000);

    return () => clearInterval(interval);
  }, [authorized, isAuthenticated]);

  // Hard security gate: never mount personal/financial UI until Firebase Google Sign-In & hydration complete
  if (!isAuthenticated || !authorized) {
    return (
      <BootScreen
        hook={hook}
        onAuthorized={() => {
          setAuthorized(true);
          initNotificationListener();
        }}
      />
    );
  }

  return (
    <AppShell hook={hook} onOpenSettings={() => setSettingsOpen(true)}>
      <SettingsSheet
        hook={hook}
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenGoogleExportHub={() => setGoogleExportHubOpen(true)}
        onOpenStartupCheckIn={() => setStartupCheckInOpen(true)}
        onOpenBlankTemplateSetup={() => setBlankTemplateSetupOpen(true)}
      />

      <StartupDailyCheckInModal
        isOpen={startupCheckInOpen}
        onClose={() => setStartupCheckInOpen(false)}
        hook={hook}
      />

      <GoogleWorkspaceExportHubModal
        isOpen={googleExportHubOpen}
        onClose={() => setGoogleExportHubOpen(false)}
        hook={hook}
      />

      <GoogleFitActivationModal
        hook={hook}
        isOpen={Boolean(hook.googleFitActivationModal?.isOpen)}
        enableUrl={
          hook.googleFitActivationModal?.enableUrl ||
          'https://console.developers.google.com/apis/api/fitness.googleapis.com/overview?project=99507870246'
        }
        projectId={hook.googleFitActivationModal?.projectId || '99507870246'}
        onClose={() => hook.setGoogleFitActivationModal(null)}
      />

      <WorkDayAlarmClockModal hook={hook} />
      <TheoryMockReminderModal hook={hook} />
      <BlankTemplateSetupModal
        hook={hook}
        isOpen={blankTemplateSetupOpen}
        onClose={() => setBlankTemplateSetupOpen(false)}
      />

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
    </AppShell>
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
