import React, { useState, useMemo } from 'react';
import {
  Bell,
  Clock,
  AlarmClock,
  CheckCircle2,
  Plus,
  Trash2,
  Bot,
  Sparkles,
  Calendar,
  Briefcase,
  Sun,
  RotateCcw,
  Send,
  Volume2,
  X,
  ArrowRight,
  ShieldCheck,
  BarChart3,
  FileText,
  RefreshCw,
  Check,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import {
  mobileNotifications,
  getMinutesUntilDue,
  NotificationTarget,
} from '../../services/mobileNotifications';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import { useToast } from '../toast/ToastContext';
import {
  AppState,
  SuggestedTaskAction,
  TabId,
  TaskCadence,
  TaskCategory,
  TaskDayScope,
} from '../../types';

interface Props {
  hook: AppStateHook;
  onClose?: () => void;
}

export function synthesizeSuggestedActionsFromState(state: AppState): {
  analysisSummary: string;
  suggestions: SuggestedTaskAction[];
} {
  const latestReflection = state.reflectionReports?.[0];
  const latestAudit = state.auditHistory?.[0];
  const latestDailyWin = state.dailyProgressLogs?.[0];
  const nutritionLogsCount = state.dailyNutritionLogs?.length || 0;
  const shiftVectorDaysCount = Object.keys(state.dailyShiftVectors || {}).length;
  const depositCapital = state.depositCapital || 0;
  const depositTarget = state.depositTarget || 25000;
  const emergencyFund = state.emergencyFund || 0;
  const emergencyTarget = state.emergencyFundTarget || 3000;
  const emergencyPct = Math.round((emergencyFund / emergencyTarget) * 100);
  const depositPct = ((depositCapital / depositTarget) * 100).toFixed(1);
  const hoursLogged = state.driving?.hoursLogged || 0;
  const theoryPassed = Boolean(state.driving?.theoryPassed || state.driving?.theoryTestResult === 'pass');
  const theoryBooked = Boolean(state.driving?.theoryBooked || state.driving?.theoryTestDate || theoryPassed);
  const theoryDateLabel = state.driving?.theoryTestDate || 'Booked';
  const dietGates = state.dietGates || { m1: false, m2: false, m3: false };
  const pension = state.pension || {
    stocksIsaBalance: 908,
    workplacePensionBalance: 8642,
    stocksIsaWeekly: 25,
    workplaceContributionPct: 5,
    workplaceMatchPct: 5,
  };

  const stageLabel =
    state.currentLifecycleStage === 'stage1_pre_house_pre_car'
      ? 'Stage 1 (Pre-House & Pre-Car)'
      : state.currentLifecycleStage === 'stage2_pre_house_with_car'
      ? 'Stage 2 (Car Secured, House Sprint)'
      : state.currentLifecycleStage === 'stage3_house_with_car'
      ? 'Stage 3 (House & Car Secured)'
      : 'Stage 4 (Long-Term Wealth Supercharge)';

  const analysisSummary = `Synthesized ${state.reflectionReports?.length || 0} Weekly 5-Pillar Reports, ${
    state.auditHistory?.length || 0
  } Locked Master Audits, ${
    state.dailyProgressLogs?.length || 0
  } Daily Wins Logs, and ${nutritionLogsCount} Nutrition/Shift Logs in ${stageLabel}. House Deposit is at £${depositCapital.toLocaleString()} (${depositPct}%), Emergency Fund is at £${emergencyFund.toLocaleString()} (${emergencyPct}%), and Practical Driving stands at ${hoursLogged} hrs.`;

  const suggestions: SuggestedTaskAction[] = [];

  const emotionsSnippet = (
    latestReflection?.emotions || 'Maintaining focus across night shifts'
  ).slice(0, 65);
  const shiftSnippet = (
    latestReflection?.health || '01:00–11:30 AMXL shift stamina & sleep anchor'
  ).slice(0, 65);
  const financeDrivingSnippet = (
    latestReflection?.wealth || 'Bedford DVSA driving progression & ISA pacing'
  ).slice(0, 75);
  const lifeUpkeepSnippet = (
    latestReflection?.upkeep || 'Pre-shift domestic reset, laundry & meal prep'
  ).slice(0, 80);
  const pensionSnippet = (
    latestReflection?.wealth || 'Steady background compounding until house secured'
  ).slice(0, 75);
  const auditReflectionSnippet = (
    latestAudit?.reflection || 'Weekly milestone verification'
  ).slice(0, 70);
  const dailyWinSnippet = (
    latestDailyWin?.wins || 'Daily execution logged'
  ).slice(0, 50);

  // 1. Shift Physiology & Emotional Battery Report Action
  suggestions.push({
    id: 'sug-shift-decompression-sleep',
    title: 'Post-Shift Blackout Sleep & 5-Min Spine Decompression Gate',
    description:
      'Execute 5-minute dead-hang/thoracic decompression and lock blackout sleep window immediately after 11:30 AM shift.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '12:15',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'exercise',
    linkedTab: 'health',
    geminiActionPrompt:
      'Give me a 5-minute post-shift spine decompression and blackout sleep wind-down routine after my 01:00–11:30 AMXL shift.',
    aiReasoning: latestReflection
      ? `Derived from 5-Pillar Weekly Report (Emotions: "${emotionsSnippet}..." & Shift/Physiology: "${shiftSnippet}...") + ${shiftVectorDaysCount} logged Vector 5 days.`
      : 'Derived from Shift Conditioning Telemetry: Prevents cumulative Mon–Thu night-shift lower-back fatigue and sleep drift.',
    sourceReportType: '5-Pillar Reflection Report + Shift Vector 5',
    priority: 'critical',
  });

  // 2. Nutrition & Zero-Takeaway Batch Prep Action
  suggestions.push({
    id: 'sug-nutrition-batch-prep',
    title: 'Pre-Shift High-Protein Meal & Mid-Shift Electrolyte Prep',
    description:
      'Portion 40g+ protein pre-shift meals and 04:30 mid-shift slow-carb snacks to guarantee 0 unplanned takeaways across Mon–Thu.',
    cadence: 'weekly',
    dayScope: 'day-off',
    dueTime: '16:30',
    dueDayLabel: 'Every Sunday',
    category: 'nutrition',
    linkedTab: 'health',
    geminiActionPrompt:
      'Generate a 4-day Mon–Thu night shift high-protein meal and 04:30 snack batch-prep checklist based on my recent nutrition logs.',
    aiReasoning: `Analyzed ${nutritionLogsCount} Daily Nutrition Logs & Diet Gate status (Pre-shift: ${
      dietGates.m1 ? 'Verified' : 'Pending'
    }, Mid-shift: ${dietGates.m3 ? 'Verified' : 'Pending'}, Recovery: ${
      dietGates.m2 ? 'Verified' : 'Pending'
    }). Sunday prep eliminates post-shift takeaway temptation.`,
    sourceReportType: 'Daily Nutrition & Balanced Diet Analytics',
    priority: 'critical',
  });

  // Derived milestone logic (Strictly milestone-based)
  const isCarSecured =
    state.driving?.carAcquired ||
    state.goalsChecklists.g2.s4;

  const isHouseSecured =
    state.houseBuyingSteps?.hb6 ||
    state.goalsChecklists.g1.s4;

  // 3. Driving & Mobility Report Action (Milestone-aware)
  if (!isCarSecured) {
    const theoryStatusText = theoryPassed
      ? 'Passed'
      : theoryBooked
      ? `Booked (${theoryDateLabel})`
      : 'Not Yet Booked';
    suggestions.push({
      id: 'sug-driving-bedford-drill',
      title: !theoryPassed
        ? theoryBooked
          ? `DVSA Theory Test Prep for ${theoryDateLabel} (Target 95%+ Mock Score)`
          : `Bedford DVSA Theory & Hazard Perception Mock (Target 95%+)`
        : `Log 2hr Bedford Automatic Roundabout & Independent Driving Block (${hoursLogged}/30 hrs)`,
      description: !theoryPassed
        ? theoryBooked
          ? `Your DVSA Theory Test is booked for ${theoryDateLabel}. Complete a 50-question mock test + 3 hazard perception clips.`
          : 'Complete 50-question DVSA mock test + 3 hazard perception clips before booking practical blocks.'
        : 'Focus on Bedford test routes, spiral roundabouts, and reverse bay parking manoeuvres.',
      cadence: 'daily',
      dayScope: 'day-off',
      dueTime: '11:00',
      dueDayLabel: 'Fri–Sun Day Off',
      category: 'driving',
      linkedTab: 'driving',
      geminiActionPrompt:
        'Coach me on Bedford DVSA driving test routes, spiral roundabouts, and my next practical milestone.',
      aiReasoning: latestReflection
        ? `Derived from Finances & Driving Report ("${financeDrivingSnippet}...") and Mobility Telemetry (${hoursLogged} practical hrs logged, Theory: ${theoryStatusText}).`
        : `Mobility Telemetry shows ${hoursLogged} practical hours logged (Theory: ${theoryStatusText}).`,
      sourceReportType: 'Mobility Telemetry + Weekly Report',
      priority: 'high',
    });
  } else {
    suggestions.push({
      id: 'sug-car-running-costs-check',
      title: 'Audit Car Running Costs Pot (Fuel, Insurance & Maintenance Buffer)',
      description:
        'Verify weekly Car Running Costs allocation (converted from Travel Pot) covers fuel and annual servicing.',
      cadence: 'weekly',
      dayScope: 'all',
      dueTime: '11:00',
      dueDayLabel: 'Every Saturday',
      category: 'isa-pension',
      linkedTab: 'finance',
      geminiActionPrompt:
        'Analyze my Car Running Costs pot and weekly fuel/maintenance efficiency.',
      aiReasoning:
        'Mobility Analytics: Travel Pot has transitioned to Car Running Costs following vehicle acquisition.',
      sourceReportType: 'Financial & Mobility Analytics',
      priority: 'recommended',
    });
  }

  // 4. Emergency Fund (£3,000 Pre-Move) & House Deposit ISA Action
  if (!isHouseSecured) {
    suggestions.push({
      id: 'sug-emergency-fund-3k-gate',
      title: `Build £3,000 Pre-Move Emergency Fund (£${emergencyFund.toLocaleString()} / £3,000 Secured)`,
      description:
        'Verify weekly surplus allocation toward the £3,000 Emergency Fund buffer alongside the £25,000 House Deposit ISA.',
      cadence: 'weekly',
      dayScope: 'all',
      dueTime: '10:30',
      dueDayLabel: 'Every Friday',
      category: 'isa-pension',
      linkedTab: 'property',
      geminiActionPrompt:
        'Calculate the optimal weekly split to finish my £3,000 Emergency Fund and £25,000 House Deposit on schedule.',
      aiReasoning: `Telemetry Analytics: Emergency Fund is at £${emergencyFund.toLocaleString()} (${emergencyPct}%) and Deposit is at £${depositCapital.toLocaleString()} (${depositPct}%). Securing £3k buffer is required prior to house move-in.`,
      sourceReportType: 'Property & Emergency Fund Telemetry',
      priority: 'high',
    });
  } else {
    suggestions.push({
      id: 'sug-lifestyle-pots-holiday-datenight',
      title: 'Allocate Post-House Holiday Fund (£60/wk) & Date Nights Pot (£40/wk)',
      description:
        'Verify automated weekly transfers to Holiday Fund, Date Nights, and Expanded Entertainment (£85/wk) alongside Mortgage.',
      cadence: 'weekly',
      dayScope: 'all',
      dueTime: '10:30',
      dueDayLabel: 'Every Friday',
      category: 'isa-pension',
      linkedTab: 'finance',
      geminiActionPrompt:
        'Review my post-house budget allocation across Mortgage, Holiday Fund, Date Nights, and Entertainment.',
      aiReasoning:
        'Telemetry: House & Car secured—unlocked Holiday Fund, Date Nights, and Expanded Entertainment pots.',
      sourceReportType: 'Lifestyle & Mortgage Analytics',
      priority: 'high',
    });
  }

  // 5. Life Upkeep & Domestic Reset from Weekly 5-Pillar Report
  suggestions.push({
    id: 'sug-life-upkeep-reset',
    title: 'Pre-Shift Week Domestic Reset (Work Uniforms, Laundry & Flat Upkeep)',
    description:
      'Complete laundry, work kit staging, and flat reset before Sunday 21:00 so Mon–Thu shifts require zero domestic admin.',
    cadence: 'weekly',
    dayScope: 'day-off',
    dueTime: '15:00',
    dueDayLabel: 'Every Sunday',
    category: 'reflection',
    linkedTab: 'analytics',
    geminiActionPrompt:
      'Give me a fast 45-minute Sunday life-upkeep checklist to clear laundry, cleaning, and shift staging before Monday 01:00.',
    aiReasoning: latestReflection
      ? `Directly synthesized from 5-Pillar Life Upkeep Report: "${lifeUpkeepSnippet}..."`
      : 'Synthesized from Weekly Life Upkeep Telemetry to prevent domestic backlog during Mon–Thu night shifts.',
    sourceReportType: '5-Pillar Life Upkeep Report',
    priority: 'recommended',
  });

  // 6. Master Audit & Car Vault / Monzo Flex Reconciliation
  suggestions.push({
    id: 'sug-audit-vault-flex-reconcile',
    title: `Personal Car Vault (£3k Pot) & Monzo Flex (£600) Audit Check`,
    description:
      `Review weekly personal Car Vault contribution (£${state.carVaultPersonalWeekly ?? 35}/wk) and verify monthly Monzo Flex burndown & zero-based consumables cap (£441).`,
    cadence: 'weekly',
    dayScope: 'all',
    dueTime: '18:30',
    dueDayLabel: 'Every Friday',
    category: 'audit',
    linkedTab: 'audit',
    geminiActionPrompt:
      'Audit my Personal Car Vault (£3,000 target from personal account), Monzo Flex burndown, and weekly consumables budget adherence.',
    aiReasoning: latestAudit
      ? `Derived from Master Weekly Audit Ledger (${latestAudit.date || 'Recent'}, ${
          latestAudit.verifiedCount || 10
        } verified: "${auditReflectionSnippet}...") and Daily Win Log (${dailyWinSnippet}).`
      : `Derived from Car Vault Telemetry (Balance: £${state.carVaultBalance ?? 0} / £${state.carVaultTarget || 3000}) and Monzo Flex status (${
          state.monzoFlexClearedThisMonth ? 'Cleared' : 'Pending'
        }).`,
    sourceReportType: 'Master Weekly Audit Ledger + Finance Telemetry',
    priority: 'high',
  });

  // 7. Pension Forecast & Supercharge Readiness Check
  suggestions.push({
    id: 'sug-pension-forecast-review',
    title:
      state.currentLifecycleStage === 'stage3_house_with_car' ||
      state.currentLifecycleStage === 'stage4_long_term_wealth'
        ? `Verify Supercharged Pension (10% You + 5% Match & £${pension.stocksIsaWeekly}/wk ISA)`
        : `Monthly Pension Baseline Check (£${pension.stocksIsaWeekly}/wk ISA + ${pension.workplaceContributionPct ?? 5}%/${pension.workplaceMatchPct ?? 5}% Match)`,
    description:
      'Reconcile monthly S&S ISA and Workplace Pension compounding curve toward age 63 retirement target.',
    cadence: 'monthly',
    dayScope: 'all',
    dueTime: '09:30',
    dueDayLabel: '1st of Month',
    category: 'isa-pension',
    linkedTab: 'finance',
    geminiActionPrompt:
      'Analyze my long-term pension forecast at age 63 based on my current S&S ISA and Workplace Pension contributions.',
    aiReasoning: latestReflection
      ? `Derived from Long-Term Pension Report ("${pensionSnippet}...") + Combined Pension Pot £${(
          (pension.stocksIsaBalance || 0) + (pension.workplacePensionBalance || 0)
        ).toLocaleString()}.`
      : `Derived from Pension Telemetry: £${(pension.stocksIsaBalance || 0).toLocaleString()} S&S ISA + £${(pension.workplacePensionBalance || 0).toLocaleString()} Workplace Pension.`,
    sourceReportType: 'Pension Telemetry & Weekly Report',
    priority: 'recommended',
  });

  return { analysisSummary, suggestions };
}

export const WorkDayAlarmClockModal: React.FC<{ hook: AppStateHook }> = ({ hook }) => {
  const { activeAlarmModal, dismissWorkDayAlarm, logWater, sendToCoach } = hook;
  const toast = useToast();

  if (!activeAlarmModal) return null;

  return (
    <div className="fixed inset-0 z-[10000] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in font-mono">
      <div className="max-w-md w-full bg-slate-950 border-2 border-rose-500 rounded-3xl p-6 shadow-[0_0_50px_rgba(244,63,94,0.4)] space-y-5 text-center relative overflow-hidden">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border-2 border-rose-400 text-rose-400 flex items-center justify-center mx-auto animate-bounce">
          <AlarmClock className="w-9 h-9" />
        </div>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
            DESIGNATED WORK-DAY ALARM ACTIVE · {activeAlarmModal.time}
          </span>
          <h3 className="text-xl font-black text-white uppercase tracking-tight mt-3">
            {activeAlarmModal.title}
          </h3>
          <p className="text-xs text-slate-300 mt-2 leading-relaxed">
            {activeAlarmModal.body}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-left space-y-1.5 text-[11px]">
          <div className="text-emerald-400 font-bold uppercase">Immediate Wake-Up Protocol:</div>
          <div className="text-slate-300">1. Drink 500ml water (+2 glasses logged automatically)</div>
          <div className="text-slate-300">2. Start cooking high-protein pre-shift dinner (23:45 gate)</div>
          <div className="text-slate-300">3. Pack shift snacks & 2.5L water bottle before 00:30 check</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              logWater(2);
              dismissWorkDayAlarm(true);
              toast.success(
                'Wake-Up Alarm Dismissed & Logged',
                'Marked wake-up task complete and logged +500ml hydration!'
              );
            }}
            className="w-full py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-all"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>I'm Up! (+500ml Water)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const prompt =
                activeAlarmModal.geminiPrompt ||
                'Give me a 60-second wake-up briefing and pre-shift checklist for my 01:00 AMXL shift.';
              dismissWorkDayAlarm(true);
              sendToCoach(prompt);
            }}
            className="w-full py-3 px-4 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
          >
            <Bot className="w-4 h-4" />
            <span>Gemini Briefing</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            dismissWorkDayAlarm(false);
            toast.info('Alarm Snoozed (5m)', 'Alarm silenced. Stay on schedule for your shift!');
          }}
          className="text-[11px] text-slate-400 hover:text-white underline"
        >
          Snooze / Silence Alarm Sound
        </button>
      </div>
    </div>
  );
};

export const ScheduledTasksAndAlarmsHub: React.FC<Props> = ({ hook, onClose }) => {
  const {
    state,
    setState,
    isWorkingToday,
    setWorkDayOverride,
    triggerWorkDayAlarm,
    triggerManualNotificationCheck,
    testPushNotification,
    toggleScheduledTask,
    updateScheduledTaskTime,
    addCustomScheduledTask,
    deleteScheduledTask,
    resetScheduledTasks,
    updateNotificationSettings,
    sendToCoach,
    setActiveTab,
  } = hook;
  const toast = useToast();

  const [cadenceTab, setCadenceTab] = useState<
    'daily' | 'weekly-monthly' | 'ai-suggestions' | 'schedule-config'
  >('daily');
  const [aiLoading, setAiLoading] = useState(false);
  const [customDueTimes, setCustomDueTimes] = useState<Record<string, string>>({});
  const [suggestionFilter, setSuggestionFilter] = useState<'all' | 'daily' | 'weekly' | 'monthly'>(
    'all'
  );
  const [showAlPicker, setShowAlPicker] = useState(false);
  const [alStart, setAlStart] = useState('');
  const [alEnd, setAlEnd] = useState('');

  const settings = state.notificationSettings;
  const allTasks = useMemo(() => {
    const rawTasks = state.scheduledTasks || [];
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const todayLabel = now.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    const seenTitles = new Set<string>();
    return rawTasks.filter((t) => {
      if (t.targetDateKey && t.targetDateKey < todayKey) return false;
      if (
        (t.id.startsWith('task-gcal-') || t.sourceReportType === 'Google Calendar Live Pull') &&
        !t.targetDateKey &&
        t.dueDayLabel &&
        t.dueDayLabel !== todayLabel &&
        t.dueDayLabel !== 'Every Day'
      ) {
        return false;
      }
      const normTitle = (t.title || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (seenTitles.has(normTitle)) return false;
      seenTitles.add(normTitle);
      return true;
    });
  }, [state.scheduledTasks]);

  // Baseline deterministic synthesis from all reports & recent analytics
  const baselineSynthesis = useMemo(
    () => synthesizeSuggestedActionsFromState(state),
    [state]
  );

  const activeSynthesis = state.lastAiSuggestedActions || baselineSynthesis;

  const filteredSuggestions = activeSynthesis.suggestions.filter(
    (s) => suggestionFilter === 'all' || s.cadence === suggestionFilter
  );

  // Filter daily tasks for today's active work-day vs day-off mode
  const dailyTasksForToday = allTasks.filter(
    (t) =>
      t.cadence === 'daily' &&
      (t.dayScope === 'all' ||
        (isWorkingToday && t.dayScope === 'work-day') ||
        (!isWorkingToday && t.dayScope === 'day-off'))
  );

  const weeklyAndMonthlyTasks = allTasks.filter(
    (t) => t.cadence === 'weekly' || t.cadence === 'monthly'
  );

  const completedDailyCount = dailyTasksForToday.filter((t) => t.completed).length;
  const completedWeeklyCount = weeklyAndMonthlyTasks.filter((t) => t.completed).length;

  // Automatically switch to the right cadence tab and scroll to the exact task when deep-linked from a notification
  React.useEffect(() => {
    const focusedTaskId = hook.focusedTarget?.taskId;
    if (!focusedTaskId) return;
    const matchedTask = (state.scheduledTasks || []).find((t) => t.id === focusedTaskId);
    if (matchedTask) {
      if (matchedTask.cadence === 'weekly' || matchedTask.cadence === 'monthly') {
        setCadenceTab('weekly-monthly');
      } else {
        setCadenceTab('daily');
      }
      setTimeout(() => {
        const el = document.getElementById(`scheduled-task-${focusedTaskId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 120);
    }
  }, [hook.focusedTarget?.taskId, state.scheduledTasks]);

  const isSuggestionAlreadyAdded = (suggestion: SuggestedTaskAction) => {
    return allTasks.some(
      (t) => t.title.toLowerCase().trim() === suggestion.title.toLowerCase().trim()
    );
  };

  const handleRunDeepAiReportScan = async () => {
    mobileAudio.click();
    mobileHaptics.tap();
    setAiLoading(true);
    setCadenceTab('ai-suggestions');
    try {
      const response = await fetch('/api/suggest-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appState: state }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(
          'AI Task Scan Unavailable',
          data?.error || `Gemini request failed (HTTP ${response.status}). Check Settings > Secrets.`
        );
        return;
      }
      if (
        data &&
        Array.isArray(data.tasks) &&
        data.tasks.length > 0
      ) {
        const normalized: SuggestedTaskAction[] = data.tasks.map(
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
            aiReasoning: 'Generated by AI Task Strategist.',
            sourceReportType: 'Gemini AI Report Synthesis',
            priority: (['critical', 'high', 'recommended'].includes(item.priority?.toLowerCase())
              ? item.priority.toLowerCase()
              : 'high') as 'critical' | 'high' | 'recommended',
          })
        );
        
        setState(prev => ({
          ...prev,
          lastAiSuggestedActions: {
            analysisSummary: 'AI Strategist generated the following high-priority tasks based on your telemetry.',
            suggestions: normalized,
          }
        }));
        
        // Auto-pin top 3
        normalized.slice(0, 3).forEach(sug => {
          hook.pinTask({
            ...sug,
            completed: false,
            aiSuggested: true
          });
        });

        mobileAudio.success();
        toast.success(
          'AI Report & Telemetry Scan Complete',
          `Synthesized ${normalized.length} suggested tasks, pinned top 3 to Dashboard.`
        );
      } else {
        toast.info(
          'Telemetry & Report Synthesis Updated',
          'Refreshed suggested actions from your latest reports, daily logs, and pillar analytics.'
        );
      }
    } catch {
      toast.info(
        'Telemetry & Report Synthesis Updated',
        'Generated suggested actions from your local reports and analytics.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateFromSuggestion = (suggestion: SuggestedTaskAction) => {
    if (isSuggestionAlreadyAdded(suggestion)) {
      toast.info('Already Scheduled', `"${suggestion.title}" is already in your active schedule.`);
      return;
    }

    const chosenDueTime = customDueTimes[suggestion.id] || suggestion.dueTime;

    addCustomScheduledTask({
      title: suggestion.title,
      description: suggestion.description,
      cadence: suggestion.cadence,
      dayScope: suggestion.dayScope,
      dueTime: chosenDueTime,
      dueDayLabel: suggestion.dueDayLabel,
      category: suggestion.category,
      linkedTab: suggestion.linkedTab,
      geminiActionPrompt: suggestion.geminiActionPrompt,
      aiReasoning: suggestion.aiReasoning,
      sourceReportType: suggestion.sourceReportType,
    });

    toast.success(
      'AI Suggested Action Scheduled',
      `Added "${suggestion.title}" (${suggestion.cadence.toUpperCase()} · ${chosenDueTime}) from ${suggestion.sourceReportType}.`
    );
  };

  const handleAddAllUnscheduledSuggestions = () => {
    const unscheduled = filteredSuggestions.filter((s) => !isSuggestionAlreadyAdded(s));
    if (unscheduled.length === 0) {
      toast.info('All Suggestions Active', 'All suggested tasks & actions are already in your schedule.');
      return;
    }
    unscheduled.forEach((s) => {
      const chosenDueTime = customDueTimes[s.id] || s.dueTime;
      addCustomScheduledTask({
        title: s.title,
        description: s.description,
        cadence: s.cadence,
        dayScope: s.dayScope,
        dueTime: chosenDueTime,
        dueDayLabel: s.dueDayLabel,
        category: s.category,
        linkedTab: s.linkedTab,
        geminiActionPrompt: s.geminiActionPrompt,
        aiReasoning: s.aiReasoning,
        sourceReportType: s.sourceReportType,
      });
    });
    toast.success(
      `Added ${unscheduled.length} Suggested Actions`,
      'All AI & analytics suggested tasks have been scheduled with due-time push alerts!'
    );
  };

  const handleConnectPush = async () => {
    const granted = await mobileNotifications.requestPermission();
    setState((prev) => ({ ...prev, pushRemindersEnabled: true }));
    if (granted) {
      mobileNotifications.send(
        '⚡ Synergy System Designated Push Active',
        `Scheduled ${isWorkingToday ? 'Work-Day Shift & Alarm' : 'Day-Off'} push notifications enabled.`
      );
      toast.success(
        'Phone Push Notifications Enabled',
        'Browser & Mobile push notifications will fire at designated times and when tasks are due.'
      );
    } else {
      toast.info(
        'In-App Push Engine Active',
        'Designated alerts and alarm clock will trigger inside Synergy System HUD.'
      );
    }
  };

  const handleSendSingleTaskPush = (
    title: string,
    body: string,
    tag?: string,
    target?: NotificationTarget
  ) => {
    mobileNotifications.send(
      title,
      body,
      '/icon-192.png',
      tag || `manual-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      target,
      true
    );
  };

  return (
    <div className="bg-slate-900/95 border-2 border-cyan-500/40 rounded-2xl p-4 sm:p-5 shadow-[0_0_30px_rgba(6,182,212,0.15)] space-y-5 animate-fade-in font-mono text-xs">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 shrink-0">
            <AlarmClock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-black text-white uppercase tracking-wider">
                Designated Push Notifications, Work-Day Alarm & AI-Suggested Tasks
              </h3>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                  isWorkingToday
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                }`}
              >
                {isWorkingToday ? '⚡ WORK-DAY SCHEDULE ACTIVE (01:00 SHIFT)' : '☀️ DAY-OFF SCHEDULE ACTIVE'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Sends designated push notifications for wake-up alarms, cooking dinner, work readiness, mid-shift checks, exercise/stairs/meal logs, weekly audits & monthly pension updates. New tasks are strictly created from AI & analytics report suggestions.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => triggerWorkDayAlarm()}
            className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-300 font-bold text-[11px] flex items-center gap-1.5 transition-all"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Test Alarm ({settings?.workDayAlarmTime || '23:15'})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (testPushNotification) {
                testPushNotification(
                  '⚡ Synergy System Push Alert Test',
                  'Notification pipeline verified! Audio, haptics, and system tray alerts active.'
                );
              } else {
                mobileNotifications.testPushNotification();
              }
            }}
            className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 font-bold text-[11px] flex items-center gap-1.5 transition-all"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Test Push Alert</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (triggerManualNotificationCheck) {
                triggerManualNotificationCheck();
              }
            }}
            className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-300 font-bold text-[11px] flex items-center gap-1.5 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Evaluate Triggers</span>
          </button>

          <button
            type="button"
            onClick={handleConnectPush}
            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[11px] flex items-center gap-1.5 transition-all"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Enable Phone Push</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Work-Day vs Day-Off Schedule Switcher Bar */}
      <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] text-slate-400 uppercase font-bold block">
            Today's Schedule Mode (Determines Designated Push Times & Daily Tasks)
          </span>
          <span className="text-[11px] text-white font-bold">
            {state.workDayOverride === 'auto'
              ? `Auto-Detected (${isWorkingToday ? 'Mon–Thu AMXL Work Shift' : 'Fri–Sun Day Off'})`
              : state.workDayOverride === 'work-day'
              ? 'Manual Override: Work Day (Shift Schedule & 23:15 Alarm)'
              : 'Manual Override: Day Off (Recovery, Workouts & Balanced Meals)'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setWorkDayOverride('auto')}
            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
              state.workDayOverride === 'auto'
                ? 'bg-cyan-500 text-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Auto (Mon–Thu)
          </button>
          <button
            type="button"
            onClick={() => setWorkDayOverride('work-day')}
            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all ${
              state.workDayOverride === 'work-day'
                ? 'bg-amber-500 text-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Briefcase className="w-3 h-3" />
            <span>Work Day</span>
          </button>
          <button
            type="button"
            onClick={() => setWorkDayOverride('day-off')}
            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all ${
              state.workDayOverride === 'day-off'
                ? 'bg-emerald-500 text-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sun className="w-3 h-3" />
            <span>Day Off</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAlPicker(!showAlPicker)}
            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all ${
              showAlPicker
                ? 'bg-purple-500 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="w-3 h-3" />
            <span>Schedule AL</span>
          </button>
        </div>
      </div>

      {showAlPicker && (
        <div className="p-3.5 rounded-xl bg-purple-950/20 border border-purple-500/30 space-y-3 animate-slide-down">
          <div className="flex items-center justify-between">
            <h4 className="text-[10px] font-black uppercase text-purple-300 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5" />
              Manual Annual Leave / Holiday Window
            </h4>
            <button 
              onClick={() => {
                hook.clearAllDayOverrides();
                toast.success('AL Cleared', 'All manual day overrides have been reset.');
              }}
              className="text-[9px] text-purple-400 hover:text-white underline uppercase font-bold"
            >
              Clear All Overrides
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-[9px] text-slate-400 uppercase font-bold">Start Date</span>
              <input 
                type="date" 
                value={alStart}
                onChange={(e) => setAlStart(e.target.value)}
                className="bg-slate-900 border border-purple-500/40 rounded-lg px-2 py-1 text-[10px] text-white"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[9px] text-slate-400 uppercase font-bold">End Date</span>
              <input 
                type="date" 
                value={alEnd}
                onChange={(e) => setAlEnd(e.target.value)}
                className="bg-slate-900 border border-purple-500/40 rounded-lg px-2 py-1 text-[10px] text-white"
              />
            </div>
            <button
              onClick={() => {
                if (!alStart || !alEnd) {
                  toast.error('Missing Dates', 'Please select both start and end dates.');
                  return;
                }
                hook.setAnnualLeaveRange(alStart, alEnd);
                toast.success('AL Scheduled', `Cycle locked to "Day Off" from ${alStart} to ${alEnd}.`);
                setShowAlPicker(false);
              }}
              className="mt-auto px-4 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-white font-black text-[10px] uppercase shadow-[0_0_10px_rgba(168,85,247,0.3)]"
            >
              Lock AL Cycle
            </button>
          </div>
          <p className="text-[9px] text-purple-300/60 leading-tight">
            Setting an AL range will force the system to "Day Off" mode for all dates in the window, disabling work alarms and prioritizing recovery/rest tasks.
          </p>
        </div>
      )}

      {/* GOOGLE CALENDAR LIVE LINK -> PULL EVENTS TO CREATE NEW ACTIONS, TASKS, ALARMS & AI ANALYSIS */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/35 via-slate-900/90 to-emerald-950/35 border border-cyan-500/40 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <span className="text-[11px] font-mono font-black uppercase text-white block">
                Google Calendar Live Link — Pull Events to Create Actions, Tasks, Alarms & Analysis
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                Pulls your upcoming Google Calendar events, detects Mon–Thu shift/sleep window conflicts, and auto-creates 15-min prep alarms & tasks.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                await hook.pullAndAnalyzeGoogleCalendar();
              } catch {}
            }}
            disabled={hook.isPullingCalendar}
            className="px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-mono text-[11px] font-black uppercase flex items-center gap-1.5 shadow-[0_0_15px_rgba(6,182,212,0.3)] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${hook.isPullingCalendar ? 'animate-spin' : ''}`} />
            <span>
              {hook.isPullingCalendar
                ? 'Pulling Google Calendar...'
                : 'Pull Google Calendar & Create Tasks/Alarms'}
            </span>
          </button>
        </div>

        {state.calendarAnalysisSummary && (
          <div className="p-2.5 rounded-xl bg-slate-950/90 border border-cyan-500/30 text-[11px] text-cyan-200 font-sans">
            {state.calendarAnalysisSummary}
          </div>
        )}

        {(state.pulledCalendarEvents || []).filter((ev) => new Date(ev.endIso || ev.startIso).getTime() >= Date.now() - 3600000).length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {(state.pulledCalendarEvents || [])
              .filter((ev) => new Date(ev.endIso || ev.startIso).getTime() >= Date.now() - 3600000)
              .slice(0, 6)
              .map((ev) => (
              <div
                key={ev.id}
                className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-white truncate">
                    📅 {ev.summary}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    {new Date(ev.startIso).toLocaleString('en-GB', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    · {ev.inferredVector}
                  </div>
                  {ev.shiftConflictType && ev.shiftConflictType !== 'none' && (
                    <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[9px] font-mono font-bold">
                      ⚠️ Conflict: {ev.shiftConflictType}
                    </span>
                  )}
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-mono font-bold shrink-0">
                  Task + Alarm Armed ✓
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MASTER NOTIFICATION & ALARM TRIGGER System (Every Single Trigger Sorted & Verified) */}
      <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-amber-500/30 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-400" />
            <span className="text-[11px] font-mono font-black uppercase text-amber-300">
              Master Notification & Alarm Trigger Schedule ({mobileNotifications.getCompleteTriggerSchedule(state).length} Active Triggers Sorted)
            </span>
          </div>
          <span className="text-[10px] font-mono text-emerald-400 font-bold">
            ● Real-Time 25s Clock Evaluator Active
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
          {mobileNotifications.getCompleteTriggerSchedule(state).map((trig) => (
            <div
              key={trig.id}
              className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-1.5"
            >
              <div className="flex items-start justify-between gap-1.5">
                <span className="text-[11px] font-bold text-white leading-tight">
                  {trig.isAlarm ? '⏰ ' : '🔔 '}
                  {trig.title}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold shrink-0 ${
                    trig.status === 'COMPLETED'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : trig.status === 'ARMED'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {trig.status}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 line-clamp-2">{trig.description}</div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                <span className="text-[10px] font-mono text-amber-300 font-bold">
                  {trig.dueTime} · {trig.cycleScope}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (trig.isAlarm) {
                      triggerWorkDayAlarm(
                        `⏰ ${trig.title} (${trig.dueTime})`,
                        trig.description
                      );
                    } else {
                      handleSendSingleTaskPush(
                        `🔔 ${trig.title} (${trig.dueTime})`,
                        trig.description,
                        trig.id
                      );
                    }
                  }}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[9px] font-mono font-bold cursor-pointer"
                >
                  Test Trigger
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCadenceTab('daily')}
            className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 border transition-all ${
              cadenceTab === 'daily'
                ? 'bg-cyan-500/20 border-cyan-400 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>
              Set Daily Tasks ({completedDailyCount}/{dailyTasksForToday.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCadenceTab('weekly-monthly')}
            className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 border transition-all ${
              cadenceTab === 'weekly-monthly'
                ? 'bg-purple-500/20 border-purple-400 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-purple-400" />
            <span>
              Weekly & Monthly Actions ({completedWeeklyCount}/{weeklyAndMonthlyTasks.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCadenceTab('ai-suggestions')}
            className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 border transition-all ${
              cadenceTab === 'ai-suggestions'
                ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_15px_rgba(16,185,129,0.25)]'
                : 'bg-slate-950 border-slate-800 text-emerald-300 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Create from AI & Report Suggestions ({activeSynthesis.suggestions.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCadenceTab('schedule-config')}
            className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 border transition-all ${
              cadenceTab === 'schedule-config'
                ? 'bg-amber-500/20 border-amber-400 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <AlarmClock className="w-3.5 h-3.5 text-amber-400" />
            <span>Designated Push & Alarm Times</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRunDeepAiReportScan}
            disabled={aiLoading}
            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-black font-black text-[11px] flex items-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
            <span>{aiLoading ? 'Analyzing Reports...' : '+ Create from Suggested Actions'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              resetScheduledTasks('all');
              toast.info('Tasks Reset', 'Unticked all daily and weekly scheduled tasks for a fresh cycle.');
            }}
            className="px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white text-[11px] flex items-center gap-1"
            title="Reset all task checkboxes"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Tasks</span>
          </button>
        </div>
      </div>

      {/* TAB 3: AI & ANALYTICS SUGGESTED ACTIONS HUB (ONLY WAY TO CREATE NEW TASKS/ACTIONS) */}
      {cadenceTab === 'ai-suggestions' && (
        <div className="space-y-4 animate-fade-in">
          {/* Governance & AI Synthesis Header Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-slate-950 to-cyan-950/60 border border-emerald-500/40 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500 text-black">
                      STRICT AI & TELEMETRY GOVERNANCE
                    </span>
                    <h4 className="text-sm font-black text-white uppercase">
                      Suggested Tasks & Actions from All Reports & Recent Analytics
                    </h4>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                    New tasks and actions can <strong>only</strong> be created from suggested actions synthesized from your recent analytics and AI analysis of all reports (5-Pillar Weekly Reflections, Locked Master Audits, Daily Wins, and Nutrition/Shift Logs).
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleRunDeepAiReportScan}
                  disabled={aiLoading}
                  className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 font-bold text-[11px] flex items-center gap-1.5 transition-all"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
                  <span>{aiLoading ? 'Scanning All Reports...' : 'Deep Scan Reports with Gemini AI'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleAddAllUnscheduledSuggestions}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[11px] flex items-center gap-1.5 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Schedule All Suggested</span>
                </button>
              </div>
            </div>

            {/* Scanned Report & Telemetry Sources Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800/80">
              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center gap-2">
                <FileText className="w-4 h-4 text-purple-400 shrink-0" />
                <div>
                  <div className="text-[9px] text-slate-400 uppercase">5-Pillar Weekly Reports</div>
                  <div className="text-xs font-black text-white">
                    {state.reflectionReports?.length || 0} Analyzed
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                <div>
                  <div className="text-[9px] text-slate-400 uppercase">Master Audit Ledger</div>
                  <div className="text-xs font-black text-white">
                    {state.auditHistory?.length || 0} Sealed Audits
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-[9px] text-slate-400 uppercase">Daily Wins & Shift Logs</div>
                  <div className="text-xs font-black text-white">
                    {(state.dailyProgressLogs?.length || 0) +
                      (state.dailyNutritionLogs?.length || 0)}{' '}
                    Entries
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <div className="text-[9px] text-slate-400 uppercase">Telemetry & Deposit</div>
                  <div className="text-xs font-black text-amber-300">
                    £{state.depositCapital.toLocaleString()} / £3k Emergency
                  </div>
                </div>
              </div>
            </div>

            {/* Executive AI Synthesis Summary */}
            <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] text-slate-300 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-emerald-300 font-bold uppercase">
                    AI Report & Telemetry Synthesis
                  </span>
                </div>
                {state.lastAiSuggestedActions && (
                  <span className="text-[9px] text-slate-500 font-mono">
                    Last Neural Sync: {new Date().toLocaleTimeString()}
                  </span>
                )}
              </div>
              <p className="leading-relaxed border-t border-slate-800 pt-2 italic text-slate-400">
                "{activeSynthesis.analysisSummary}"
              </p>
            </div>
          </div>

          {/* Cadence Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'daily', 'weekly', 'monthly'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSuggestionFilter(f)}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                    suggestionFilter === f
                      ? 'bg-emerald-500 text-black'
                      : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {f === 'all' ? 'All Suggested Actions' : `${f} Suggestions`}
                </button>
              ))}
            </div>
            <span className="text-[10px] text-slate-400">
              Adjust any designated due time before clicking <strong>Create Task / Action</strong>
            </span>
          </div>

          {/* Suggested Actions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredSuggestions.map((sug) => {
              const alreadyAdded = isSuggestionAlreadyAdded(sug);
              const dueTimeValue = customDueTimes[sug.id] || sug.dueTime;

              return (
                <div
                  key={sug.id}
                  className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                    alreadyAdded
                      ? 'bg-emerald-950/20 border-emerald-500/40'
                      : sug.priority === 'critical'
                      ? 'bg-slate-950/95 border-rose-500/40 hover:border-rose-400'
                      : sug.priority === 'high'
                      ? 'bg-slate-950/95 border-cyan-500/40 hover:border-cyan-400'
                      : 'bg-slate-950/95 border-slate-800 hover:border-emerald-500/40'
                  }`}
                >
                  <div className="space-y-2.5">
                    {/* Top Badges */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                            sug.priority === 'critical'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                              : sug.priority === 'high'
                              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                              : 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                          }`}
                        >
                          {sug.priority === 'critical'
                            ? '⚡ CRITICAL REPORT ACTION'
                            : sug.priority === 'high'
                            ? '★ HIGH IMPACT SUGGESTION'
                            : '◆ STAGE ANALYTICS SUGGESTION'}
                        </span>

                        <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded bg-slate-900 text-amber-300 border border-slate-700">
                          {sug.cadence.toUpperCase()} · {sug.dueDayLabel}
                        </span>
                      </div>

                      <span className="text-[9px] font-bold text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                        {sug.sourceReportType}
                      </span>
                    </div>

                    {/* Title & Description */}
                    <div>
                      <h5 className="font-black text-white text-xs">{sug.title}</h5>
                      <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                        {sug.description}
                      </p>
                    </div>

                    {/* AI & Report Evidence Box */}
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800/90 text-[10px] text-slate-300 space-y-1">
                      <div className="text-cyan-300 font-bold uppercase flex items-center gap-1">
                        <Bot className="w-3 h-3" />
                        <span>Report & Telemetry Evidence:</span>
                      </div>
                      <p className="text-slate-400 leading-relaxed">{sug.aiReasoning}</p>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-800/80">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400">Due Time:</span>
                      <input
                        type="time"
                        value={dueTimeValue}
                        onChange={(e) =>
                          setCustomDueTimes((prev) => ({
                            ...prev,
                            [sug.id]: e.target.value,
                          }))
                        }
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] font-bold text-cyan-300 w-[88px]"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      {alreadyAdded ? (
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-[11px] flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5" />
                          <span>Scheduled</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleCreateFromSuggestion(sug)}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[11px] flex items-center gap-1.5 shadow-[0_0_12px_rgba(16,185,129,0.3)] transition-all"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Create Task / Action</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 1: SET DAILY TASKS (Work-Day vs Day-Off) */}
      {cadenceTab === 'daily' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              Showing designated daily tasks for{' '}
              <strong className="text-white">
                {isWorkingToday ? 'Work Days (Mon–Thu 01:00 Shift)' : 'Days Off (Fri–Sun)'}
              </strong>
              . Push notifications fire automatically when due time is within 45 minutes.
            </span>
            <button
              type="button"
              onClick={() => setCadenceTab('ai-suggestions')}
              className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>+ Add from AI Report Suggestions ➔</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {dailyTasksForToday.map((task) => {
              const minsUntil = getMinutesUntilDue(task.dueTime);
              const isDueSoon = !task.completed && minsUntil >= -30 && minsUntil <= 60;
              const isFocusedTask = hook.focusedTarget?.taskId === task.id;

              return (
                <div
                  key={task.id}
                  id={`scheduled-task-${task.id}`}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                    isFocusedTask
                      ? 'bg-cyan-500/20 border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.4)]'
                      : task.completed
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : isDueSoon
                      ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                      : 'bg-slate-950/90 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={(e) => toggleScheduledTask(task.id, e)}
                      className="flex items-start gap-2.5 text-left flex-1"
                    >
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border ${
                          task.completed
                            ? 'bg-emerald-500 border-emerald-400 text-black font-black'
                            : 'border-slate-600 bg-slate-900 text-transparent'
                        }`}
                      >
                        ✓
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`font-bold text-xs ${
                              task.completed ? 'line-through text-emerald-300' : 'text-white'
                            }`}
                          >
                            {task.title}
                          </span>
                          {isDueSoon && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500 text-black animate-pulse">
                              {minsUntil > 0 ? `DUE IN ${minsUntil}M` : 'DUE NOW'}
                            </span>
                          )}
                          {task.sourceReportType && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              AI: {task.sourceReportType}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                          {task.description}
                        </p>
                        {task.aiReasoning && (
                          <p className="text-[10px] text-cyan-300/90 mt-1 italic">
                            {task.aiReasoning}
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <input
                        type="time"
                        value={task.dueTime}
                        onChange={(e) => updateScheduledTaskTime(task.id, e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-0.5 text-[11px] font-bold text-cyan-300 w-[86px]"
                        title="Edit designated push notification time"
                      />
                      <span className="text-[9px] text-slate-400">{task.dueDayLabel}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          task.isAlarmClock
                            ? triggerWorkDayAlarm(task.title, task.description)
                            : handleSendSingleTaskPush(
                                `🔔 ${task.title} [${task.dueTime}]`,
                                task.description,
                                task.id,
                                task.studyBlockId || task.id === 'task-theory-study-block'
                                  ? {
                                      tab: 'driving',
                                      sectionId: task.studyBlockId
                                        ? `study-block-${task.studyBlockId}`
                                        : 'mobility-mock-theory-logger',
                                      taskId: task.id,
                                      studyBlockId: task.studyBlockId || 'first-active',
                                      taskTitle: task.title,
                                      label: `Theory Study Block: ${task.title}`,
                                    }
                                  : {
                                      tab: 'dashboard',
                                      openDashboardPanel: 'tasks-alarms',
                                      sectionId: `scheduled-task-${task.id}`,
                                      taskId: task.id,
                                      taskTitle: task.title,
                                      label: `Task: ${task.title}`,
                                    }
                              )
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 text-[10px] font-bold flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>{task.isAlarmClock ? 'Ring Alarm' : 'Push Alert'}</span>
                      </button>

                      {task.geminiActionPrompt && (
                        <button
                          type="button"
                          onClick={() => sendToCoach(task.geminiActionPrompt!)}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-[10px] font-bold flex items-center gap-1"
                        >
                          <Bot className="w-3 h-3" />
                          <span>Gemini Action</span>
                        </button>
                      )}

                      {task.linkedTab && (
                        <button
                          type="button"
                          onClick={() => setActiveTab(task.linkedTab!)}
                          className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-[10px] flex items-center gap-1"
                        >
                          <span>Open Tab</span>
                          <ArrowRight className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>

                    {task.id.startsWith('task-custom-') && (
                      <button
                        type="button"
                        onClick={() => deleteScheduledTask(task.id)}
                        className="text-rose-400 hover:text-rose-300 p-1"
                        title="Delete AI-suggested task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: WEEKLY & MONTHLY SCHEDULED ACTIONS (Audit, Reflections, House Deposit ISA, Pension ISA & Workplace Pension Total) */}
      {cadenceTab === 'weekly-monthly' && (
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/30 text-[11px] text-purple-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Weekly & Monthly Wealth / Audit Cadence:</strong> Weekly push notifications for Master Audit, 5-Pillar Reflections, and House Deposit ISA + Pension S&S ISA transfers. Monthly push notifications for Workplace Pension total updates.
            </span>
            <button
              type="button"
              onClick={() => setCadenceTab('ai-suggestions')}
              className="text-emerald-300 hover:text-emerald-200 font-bold flex items-center gap-1 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>+ Add from AI Report Suggestions ➔</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {weeklyAndMonthlyTasks.map((task) => {
              const isFocusedTask = hook.focusedTarget?.taskId === task.id;
              return (
              <div
                key={task.id}
                id={`scheduled-task-${task.id}`}
                className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                  isFocusedTask
                    ? 'bg-cyan-500/20 border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.4)]'
                    : task.completed
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : 'bg-slate-950/90 border-slate-800 hover:border-purple-500/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={(e) => toggleScheduledTask(task.id, e)}
                    className="flex items-start gap-2.5 text-left flex-1"
                  >
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border ${
                        task.completed
                          ? 'bg-emerald-500 border-emerald-400 text-black font-black'
                          : 'border-slate-600 bg-slate-900 text-transparent'
                      }`}
                    >
                      ✓
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                            task.cadence === 'monthly'
                              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                              : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                          }`}
                        >
                          {task.cadence.toUpperCase()}
                        </span>
                        <span
                          className={`font-bold text-xs ${
                            task.completed ? 'line-through text-emerald-300' : 'text-white'
                          }`}
                        >
                          {task.title}
                        </span>
                        {task.sourceReportType && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            AI: {task.sourceReportType}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        {task.description}
                      </p>
                      {task.aiReasoning && (
                        <p className="text-[10px] text-cyan-300/90 mt-1 italic">
                          {task.aiReasoning}
                        </p>
                      )}
                    </div>
                  </button>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <input
                      type="time"
                      value={task.dueTime}
                      onChange={(e) => updateScheduledTaskTime(task.id, e.target.value)}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-0.5 text-[11px] font-bold text-purple-300 w-[86px]"
                    />
                    <span className="text-[9px] text-amber-300 font-bold">{task.dueDayLabel}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleSendSingleTaskPush(
                          `📅 ${task.cadence.toUpperCase()} DUE: ${task.title}`,
                          task.description,
                          task.id,
                          {
                            tab: 'dashboard',
                            openDashboardPanel: 'tasks-alarms',
                            sectionId: `scheduled-task-${task.id}`,
                            taskId: task.id,
                            taskTitle: task.title,
                            label: `Task: ${task.title}`,
                          }
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 text-[10px] font-bold flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" />
                      <span>Send Push Now</span>
                    </button>

                    {task.geminiActionPrompt && (
                      <button
                        type="button"
                        onClick={() => sendToCoach(task.geminiActionPrompt!)}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-[10px] font-bold flex items-center gap-1"
                      >
                        <Bot className="w-3 h-3" />
                        <span>Gemini Action</span>
                      </button>
                    )}

                    {task.linkedTab && (
                      <button
                        type="button"
                        onClick={() => setActiveTab(task.linkedTab!)}
                        className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-[10px] flex items-center gap-1"
                      >
                        <span>Go to {task.linkedTab.toUpperCase()}</span>
                        <ArrowRight className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>

                  {task.id.startsWith('task-custom-') && (
                    <button
                      type="button"
                      onClick={() => deleteScheduledTask(task.id)}
                      className="text-rose-400 hover:text-rose-300 p-1"
                      title="Delete AI-suggested action"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: DESIGNATED PUSH & ALARM CLOCK TIME CONFIGURATION */}
      {cadenceTab === 'schedule-config' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/30 space-y-3">
            <h4 className="font-bold text-amber-300 uppercase text-xs flex items-center gap-2">
              <Briefcase className="w-4 h-4" />
              Work-Day (Mon–Thu Shift) Designated Times
            </h4>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-300">⏰ Work-Day Wake-Up Alarm Clock:</span>
                <input
                  type="time"
                  value={settings?.workDayAlarmTime || '23:15'}
                  onChange={(e) => updateNotificationSettings({ workDayAlarmTime: e.target.value })}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-amber-300 font-bold"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300">🍳 Cook Pre-Shift Dinner Check:</span>
                <input
                  type="time"
                  value={settings?.dinnerCookTimeWork || '23:45'}
                  onChange={(e) => updateNotificationSettings({ dinnerCookTimeWork: e.target.value })}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-amber-300 font-bold"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300">🎒 Everything Ready for Work Check:</span>
                <input
                  type="time"
                  value={settings?.workReadyCheckTime || '00:30'}
                  onChange={(e) => updateNotificationSettings({ workReadyCheckTime: e.target.value })}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-amber-300 font-bold"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300">⚡ Mid-Shift Check-In & Stairs:</span>
                <input
                  type="time"
                  value={settings?.midShiftCheckTime || '05:00'}
                  onChange={(e) => updateNotificationSettings({ midShiftCheckTime: e.target.value })}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-amber-300 font-bold"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300">🏋️ Post-Shift Workouts, Stairs & Meal Log:</span>
                <input
                  type="time"
                  value={settings?.postShiftLogTime || '12:45'}
                  onChange={(e) => updateNotificationSettings({ postShiftLogTime: e.target.value })}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-amber-300 font-bold"
                />
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-3">
            <h4 className="font-bold text-emerald-300 uppercase text-xs flex items-center gap-2">
              <Sun className="w-4 h-4" />
              Day-Off (Fri–Sun) & Weekly/Monthly Times
            </h4>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-300">☀️ Day-Off Morning Wake-Up Check:</span>
                <input
                  type="time"
                  value={settings?.dayOffWakeTime || '08:30'}
                  onChange={(e) => updateNotificationSettings({ dayOffWakeTime: e.target.value })}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-emerald-300 font-bold"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300">🏃 Day-Off Exercise, Stairs & Workout Log:</span>
                <input
                  type="time"
                  value={settings?.dayOffExerciseTime || '16:00'}
                  onChange={(e) => updateNotificationSettings({ dayOffExerciseTime: e.target.value })}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-emerald-300 font-bold"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300">🍽️ Day-Off Dinner Cooking & Meal Log:</span>
                <input
                  type="time"
                  value={settings?.dayOffDinnerTime || '18:30'}
                  onChange={(e) => updateNotificationSettings({ dayOffDinnerTime: e.target.value })}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-emerald-300 font-bold"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-300">🏦 Monthly Workplace Pension Day of Month:</span>
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={settings?.monthlyPensionDay || 1}
                  onChange={(e) =>
                    updateNotificationSettings({ monthlyPensionDay: Number(e.target.value) || 1 })
                  }
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-blue-300 font-bold w-20 text-right"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-300">🔔 Due-Time Proximity Push Alerts:</span>
                <button
                  type="button"
                  onClick={() =>
                    updateNotificationSettings({
                      dueProximityAlertsEnabled: !(settings?.dueProximityAlertsEnabled !== false),
                    })
                  }
                  className={`px-3 py-1 rounded-lg font-bold text-[10px] ${
                    settings?.dueProximityAlertsEnabled !== false
                      ? 'bg-emerald-500 text-black'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {settings?.dueProximityAlertsEnabled !== false ? 'ENABLED' : 'MUTED'}
                </button>
              </div>
            </div>
          </div>

          {/* Quick-Test & Trigger Verification System */}
          <div className="col-span-1 md:col-span-2 p-4 rounded-2xl bg-slate-950 border border-cyan-500/30 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h4 className="font-bold text-cyan-300 uppercase text-xs flex items-center gap-2">
                <Bell className="w-4 h-4" />
                Live Notification Pipeline Verification & Quick Testing
              </h4>
              <span className="text-[10px] text-slate-400">
                Click any trigger to dispatch an immediate test notification with sound, haptics, and system tray delivery
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  mobileNotifications.send(
                    `⏰ WORK-DAY ALARM CLOCK (${settings?.workDayAlarmTime || '23:15'})`,
                    'Wake-up protocol active for your 01:00 shift! Hydrate with 500ml water and begin pre-shift preparation.',
                    '/icon-192.png',
                    'test-workday-alarm',
                    undefined,
                    true
                  )
                }
                className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 text-left transition-all group"
              >
                <div className="text-[11px] font-bold text-amber-300 group-hover:text-amber-200">⏰ Wake Alarm</div>
                <div className="text-[9px] text-slate-400">{settings?.workDayAlarmTime || '23:15'} Work Day</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  mobileNotifications.send(
                    `🍳 Cook Pre-Shift Dinner (${settings?.dinnerCookTimeWork || '23:45'})`,
                    'Ensure your high-protein pre-shift meal is being cooked now and pack your clean on-shift fuel snacks.',
                    '/icon-192.png',
                    'test-work-dinner',
                    undefined,
                    true
                  )
                }
                className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 text-left transition-all group"
              >
                <div className="text-[11px] font-bold text-amber-300 group-hover:text-amber-200">🍳 Dinner Cook</div>
                <div className="text-[9px] text-slate-400">{settings?.dinnerCookTimeWork || '23:45'} Pre-Shift</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  mobileNotifications.send(
                    `🎒 Ready for Work Check (${settings?.workReadyCheckTime || '00:30'})`,
                    'Ensure everything is ready for your 01:00 shift: ID pass, 2.5L water bottle, shift snacks, keys & route.',
                    '/icon-192.png',
                    'test-work-ready',
                    undefined,
                    true
                  )
                }
                className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 text-left transition-all group"
              >
                <div className="text-[11px] font-bold text-amber-300 group-hover:text-amber-200">🎒 Departure Check</div>
                <div className="text-[9px] text-slate-400">{settings?.workReadyCheckTime || '00:30'} Ready</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  mobileNotifications.send(
                    `⚡ Mid-Shift Check-In (${settings?.midShiftCheckTime || '05:00'})`,
                    'Mid-shift check-in: Log your clean break snack, water intake, and warehouse VILPA stair flights climbed so far!',
                    '/icon-192.png',
                    'test-mid-shift',
                    undefined,
                    true
                  )
                }
                className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 text-left transition-all group"
              >
                <div className="text-[11px] font-bold text-amber-300 group-hover:text-amber-200">⚡ Mid-Shift Break</div>
                <div className="text-[9px] text-slate-400">{settings?.midShiftCheckTime || '05:00'} Fuel & Stairs</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  mobileNotifications.send(
                    `🏋️ Post-Shift Exercise, Stairs & Meal Log (${settings?.postShiftLogTime || '12:45'})`,
                    `Shift finished! Log how many stairs climbed, any workouts/decompression done, and your recovery meal.`,
                    '/icon-192.png',
                    'test-post-shift-log',
                    undefined,
                    true
                  )
                }
                className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 text-left transition-all group"
              >
                <div className="text-[11px] font-bold text-amber-300 group-hover:text-amber-200">🏋️ Post-Shift Log</div>
                <div className="text-[9px] text-slate-400">{settings?.postShiftLogTime || '12:45'} Recovery</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  mobileNotifications.send(
                    `🛌 Blackout Sleep Window Lockdown (${settings?.sleepWindowStartWork || '14:00'})`,
                    'Begin your 6.5hr recovery sleep window (14:00–20:30) now to protect shift energy and cognitive recovery.',
                    '/icon-192.png',
                    'test-sleep-window',
                    undefined,
                    true
                  )
                }
                className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/40 text-left transition-all group"
              >
                <div className="text-[11px] font-bold text-amber-300 group-hover:text-amber-200">🛌 Sleep Window</div>
                <div className="text-[9px] text-slate-400">{settings?.sleepWindowStartWork || '14:00'} Lockdown</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  mobileNotifications.send(
                    '💷 Weekly ISA Update: House Deposit & Pension S&S ISA',
                    `Update your House Deposit ISA (£${state.depositCapital.toLocaleString()} + £139.51 surplus) and Pension S&S ISA contributions.`,
                    '/icon-192.png',
                    'test-weekly-isa',
                    undefined,
                    true
                  )
                }
                className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 text-left transition-all group"
              >
                <div className="text-[11px] font-bold text-emerald-300 group-hover:text-emerald-200">💷 Friday ISA Payday</div>
                <div className="text-[9px] text-slate-400">Fri 10:00 Updates</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  mobileNotifications.send(
                    '📋 End-of-Week Audit & Reflection Report Due (Sun 18:00)',
                    'Complete your weekly 5-pillar Reflection Report and lock in your Master Weekly Audit to close out the week.',
                    '/icon-192.png',
                    'test-weekly-audit',
                    undefined,
                    true
                  )
                }
                className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 text-left transition-all group"
              >
                <div className="text-[11px] font-bold text-emerald-300 group-hover:text-emerald-200">📋 Sunday Audit</div>
                <div className="text-[9px] text-slate-400">Sun 18:00 Governance</div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
