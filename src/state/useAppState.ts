import { useState, useEffect, useCallback, useRef } from 'react';
import confetti from 'canvas-confetti';
import { User, onAuthStateChanged } from 'firebase/auth';
import { useToast } from '../components/toast/ToastContext';
import { performBackup } from '../utils/dbBackup';
import { getScheduledTasksForToday } from '../utils/taskScheduler';
import {
  analyzeTheoryStudyIntelligence,
  buildSmartMultiDayStudyBlocks,
} from '../services/theoryStudyIntelligence';
import {
  AppState,
  TabId,
  DrivingManoeuvres,
  MicroWorkoutItem,
  NotificationSettings,
  PensionState,
  PensionUpdateItem,
  DailyGoalProgressItem,
  LifecycleStageId,
  MealCategory,
  DailyNutritionGateLog,
  DailyShiftVectorCheck,
  DailyWeeklyTaskItem,
  StepActivityLog,
  HouseViewingItem,
  CarListingItem,
  ActionJournalItem,
  VectorFilterId,
  ReportCadence,
  UkHouseCategory,
  PulledCalendarEvent,
  AiComprehensiveReportData,
  DebtReallocationSummary,
  PaidOffDebtInfo,
  SystemPatch,
  TheoryStudyBlock,
  TheoryMockTestResult,
  WeeklySubmissionGateState,
  MonthlySubmissionGateState,
  ExecutiveReportCommentary,
} from '../types';
import {
  getCycleKeyForCadence,
  pullGoogleCalendarEvents,
  uploadBlobToGoogleDrive,
  generateSynthesizedReport,
  deleteGoogleCalendarEvent,
  patchGoogleCalendarEvent,
  listGoogleTasks,
  deleteGoogleTask,
  patchGoogleTask,
  reconcileGoogleTasks,
  syncTasksToGoogleTasks,
} from '../services/googleWorkspace';
import {
  buildComprehensiveAiReport,
  generateStyledReportPdfBlob,
  downloadStyledReportPdf,
} from '../services/pdfReportGenerator';
import {
  DEFAULT_HOUSE_SEARCH_RESULTS,
  DEFAULT_CAR_SEARCH_RESULTS,
} from '../data/searchCatalogs';
import {
  buildHouseGallery,
  buildCarGallery,
  calculateUk30YearMortgage,
} from '../utils/visualGalleryGenerator';
import { mobileAudio } from '../services/mobileAudio';
import { mobileHaptics } from '../services/mobileHaptics';
import {
  auth,
  loginWithGoogle,
  logoutUser,
  saveUserStateToCloud,
  fetchUserStateFromCloud,
  getAccessToken,
  getFirebaseIdToken,
  saveWeeklySubmissionToCloud,
  fetchWeeklySubmissionFromCloud,
  saveMonthlySubmissionToCloud,
  fetchMonthlySubmissionFromCloud,
} from '../services/firebase';
import {
  getIsoWeekId,
  getMonthId,
  buildCompleteProgressSnapshot,
  buildExecutiveReportPdfBytes,
} from '../services/executiveReportEngine';
import {
  mobileNotifications,
  MobileNotification,
  NotificationTarget,
  resolveNotificationTarget,
} from '../services/mobileNotifications';
import { initNotificationListener } from '../services/notificationListener';
import {
  fetchGoogleFitStepsToday,
  runGoogleFitDiagnostics,
  ensureFitnessToken,
  getGoogleFitBridgeSteps,
  setGoogleFitBridgeSteps,
} from '../services/googleFit';
import { googleFitSyncService } from '../services/googleFitSyncService';
import { alwaysOnStepTracker } from '../services/alwaysOnStepTracker';

const STORAGE_KEY = 'synergy_v12_state';

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function makeUniqueId(prefix: string): string {
  const rand = Math.random().toString(36).substring(2, 11);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function deduplicateById<T extends { id: string }>(items: T[] | undefined, idPrefix: string): T[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    if (!item) continue;
    let id = item.id;
    if (!id || seen.has(id)) {
      id = makeUniqueId(idPrefix);
    }
    seen.add(id);
    result.push({ ...item, id });
  }
  return result;
}

export function prependWithUniqueId<T extends { id: string }>(
  existingList: T[] | undefined,
  newItem: T,
  maxItems = 150
): T[] {
  const current = existingList || [];
  const filtered = current.filter((item) => item && item.id !== newItem.id);
  return [newItem, ...filtered].slice(0, maxItems);
}

export function isShiftDayOfWeek(
  date = new Date(),
  workDayOverride: 'auto' | 'work-day' | 'day-off' = 'auto',
  dayOverrides?: Record<string, 'auto' | 'work-day' | 'day-off'>
): boolean {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const dateKey = `${y}-${m}-${d}`;
  const specificOverride = dayOverrides?.[dateKey];
  if (specificOverride === 'work-day') return true;
  if (specificOverride === 'day-off') return false;

  const todayKey = getTodayDateKey();
  if (dateKey === todayKey) {
    if (workDayOverride === 'work-day') return true;
    if (workDayOverride === 'day-off') return false;
  }

  const day = date.getDay(); // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  // Shifts are Mon-Thu 01:00-11:30.
  return day >= 1 && day <= 4; 
}

export function getShiftWeekDays(
  weekOffset = 0,
  workDayOverride: 'auto' | 'work-day' | 'day-off' = 'auto',
  dayOverrides?: Record<string, 'auto' | 'work-day' | 'day-off'>
): {
  dateKey: string;
  dayShort: string;
  dateFormatted: string;
  isShiftDay: boolean;
  isToday: boolean;
  overrideMode: 'auto' | 'work-day' | 'day-off';
}[] {
  const now = new Date();
  const todayKey = getTodayDateKey();
  const currentDay = now.getDay(); // 0..6
  const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday + (weekOffset * 7));

  const days: {
    dateKey: string;
    dayShort: string;
    dateFormatted: string;
    isShiftDay: boolean;
    isToday: boolean;
    overrideMode: 'auto' | 'work-day' | 'day-off';
  }[] = [];

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dayNum = String(d.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${dayNum}`;
    const dayOfWeek = d.getDay();
    const isToday = key === todayKey;

    const specificOverride =
      dayOverrides?.[key] || (isToday ? workDayOverride : 'auto') || 'auto';

    const isShift =
      specificOverride === 'work-day'
        ? true
        : specificOverride === 'day-off'
        ? false
        : dayOfWeek >= 1 && dayOfWeek <= 4;

    days.push({
      dateKey: key,
      dayShort: dayNames[i],
      dateFormatted: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
      isShiftDay: isShift,
      isToday,
      overrideMode: specificOverride,
    });
  }
  return days;
}

export function getStartupCompletionStatus(state: AppState) {
  const todayKey = getTodayDateKey();
  const todayFormattedShort = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const todayFormattedFull = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const hasLoggedDailyWinToday = (state.dailyProgressLogs || []).some(
    (item) =>
      item.id !== 'dp-seed-1' &&
      ((item.timestamp && item.timestamp.slice(0, 10) === todayKey) ||
        item.date === todayFormattedShort ||
        item.date === todayFormattedFull)
  );

  const dailyWinsTaskCompleted = (state.scheduledTasks || []).some(
    (t) => t.id === 'task-daily-wins' && t.completed
  );

  const todayShift = state.dailyShiftVectors?.[todayKey];
  const allDailyShiftVectorsChecked = Boolean(
    todayShift &&
      todayShift.v4_m1 &&
      todayShift.v4_m2 &&
      todayShift.v4_m3 &&
      todayShift.v5_decomp &&
      todayShift.v5_vilpa &&
      todayShift.v5_micro
  );

  // Ongoing day/night physiology thresholds (tracked continuously throughout day & night, do NOT block initial app entry)
  const waterTargetMet = state.waterGlasses >= 10;
  const vilpaTargetMet = state.vilpaCount >= 12;

  // Check if reflection report and audit were completed within the current week (since Monday 00:00)
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - daysSinceMonday);
  startOfWeek.setHours(0, 0, 0, 0);

  const currentWeekKey = `${startOfWeek.getFullYear()}-${String(startOfWeek.getMonth() + 1).padStart(2, '0')}-${String(startOfWeek.getDate()).padStart(2, '0')}`;

  const isIdFromThisWeek = (id?: string) => {
    if (!id) return false;
    const match = id.match(/(\d{13})/);
    if (!match) return false;
    const ts = parseInt(match[1], 10);
    return !isNaN(ts) && ts >= startOfWeek.getTime();
  };

  const thisWeekReflectionEntry = (state.reflectionReports || []).find(
    (r) => r.reportType !== 'daily' && (r.weekKey === currentWeekKey || isIdFromThisWeek(r.id))
  );
  const thisWeekAuditEntry = (state.auditHistory || []).find(
    (a) => a.weekKey === currentWeekKey || isIdFromThisWeek(a.id)
  );

  const weeklySealedByStartupThisWeek =
    state.startupChecklist?.weeklySealedWeekKey === currentWeekKey;

  const hasReflectionReportThisWeek = Boolean(
    thisWeekReflectionEntry || weeklySealedByStartupThisWeek
  );

  const hasAuditLockedThisWeek = Boolean(
    thisWeekAuditEntry || weeklySealedByStartupThisWeek
  );

  const isWeeklyAllDone = hasReflectionReportThisWeek && hasAuditLockedThisWeek;

  // Step-by-step startup execution checklist for today
  const checklistToday =
    state.startupChecklist && state.startupChecklist.dateKey === todayKey
      ? state.startupChecklist
      : null;

  const step1Done = Boolean(state.testingUnlockMode || checklistToday?.step1ScheduleConfirmed);
  const step2Done = Boolean(state.testingUnlockMode || checklistToday?.step2FinancialPacingVerified);
  const step3Done = Boolean(
    state.testingUnlockMode ||
      checklistToday?.step3DailyWinLogged ||
      hasLoggedDailyWinToday ||
      dailyWinsTaskCompleted
  );

  const todayDayOfWeek = now.getDay(); // 0=Sun, 5=Fri, 6=Sat
  const isEndOfWeek = todayDayOfWeek === 0 || todayDayOfWeek === 5 || todayDayOfWeek === 6;
  const hasCompletedWeeklyThisWeek = hasReflectionReportThisWeek && hasAuditLockedThisWeek;
  // Require Step 4 (Full Audit & Reports) to be verified in startup if not already completed this week
  const step4Done = Boolean(
    state.testingUnlockMode ||
      (checklistToday?.step4WeeklyGovernanceVerified && (hasCompletedWeeklyThisWeek || !isEndOfWeek)) ||
      hasCompletedWeeklyThisWeek
  );

  const isDailyDoneToday = step1Done && step2Done && step3Done;
  const allStartupStepsDone = Boolean(
    state.testingUnlockMode || (step1Done && step2Done && step3Done && step4Done)
  );
  const shouldPromptStartup = !allStartupStepsDone;

  return {
    step1Done,
    step2Done,
    step3Done,
    step4Done,
    completedSteps: [step1Done, step2Done, step3Done, step4Done].filter(Boolean).length,
    totalSteps: 4,
    allStartupStepsDone,
    isDailyDoneToday,
    currentWeekKey,
    thisWeekAuditEntry,
    thisWeekReflectionEntry,
    hasReflectionReportThisWeek,
    hasAuditLockedThisWeek,
    isWeeklyAllDone,
    shouldPromptStartup,
    waterTargetMet,
    vilpaTargetMet,
    allDailyShiftVectorsChecked,
  };
}

export function getCurrentWeekKey(now = new Date()): string {
  const dayOfWeek = now.getDay();
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - daysSinceMonday);
  startOfWeek.setHours(0, 0, 0, 0);
  return `${startOfWeek.getFullYear()}-${String(startOfWeek.getMonth() + 1).padStart(2, '0')}-${String(startOfWeek.getDate()).padStart(2, '0')}`;
}

const defaultNotificationSettings: NotificationSettings = {
  goalsOverdueAlerts: true,
  mealSnackReminders: true,
  weeklyAuditAlerts: true,
  workoutPlanAlerts: true,
  workDayAlarmEnabled: true,
  workDayAlarmTime: '20:30',
  dinnerCookTimeWork: '21:00',
  workReadyCheckTime: '00:30',
  midShiftCheckTime: '05:00',
  postShiftLogTime: '13:00',
  dayOffWakeTime: '08:30',
  dayOffDinnerTime: '18:30',
  dayOffExerciseTime: '16:00',
  weeklyAuditDayTime: 'Sun 18:00',
  weeklyIsaUpdateDayTime: 'Fri 10:00',
  monthlyPensionDay: 1,
  dueProximityAlertsEnabled: true,
  sleepWindowStartWork: '14:00',
  hydrationAlertIntervalMins: 90,
  calendarAutoPullEnabled: true,
};

export const ALL_SCHEDULED_TASKS: DailyWeeklyTaskItem[] = [
  // WORK-DAY DAILY TASKS (Mon–Thu Shift: Leave 00:30, Return ~13:00, Sleep 14:00-20:30, Wake 20:30, Dinner 21:00)
  {
    id: 'task-work-alarm',
    title: '⏰ Work-Day Wake-Up Alarm & 500ml Hydration (20:30)',
    description: 'Wake up at 20:30 (8:30 PM) after your 14:00–20:30 sleep window. Drink 500ml water before dinner prep.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '20:30',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'alarm',
    completed: false,
    isAlarmClock: true,
    linkedTab: 'dashboard',
    geminiActionPrompt:
      'Gemini Scheduled Action — Work-Day Wake-Up & Sleep Transition: Give me a crisp briefing for waking up at 20:30 (8:30 PM) after my 2pm-8:30pm sleep, prior to cooking dinner at 9pm and my 00:30 AMXL shift departure.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-work-dinner',
    title: '🍳 Cook Pre-Shift High-Protein Dinner & Pack Snacks (21:00)',
    description: 'Cook pre-shift high-protein dinner from 21:00 (9 PM) after waking up at 20:30. Ensure clean on-shift fuel snacks are packed before 00:30.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '21:00',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'nutrition',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Pre-Shift Dinner & Fuel Prep: Guide my pre-shift high-protein dinner cooking starting at 21:00 (9 PM) and clean on-shift snacks packing so I avoid any impulse sugar or takeaway.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-work-ready',
    title: '🎒 Leave for Work Departure Check (00:30 AM)',
    description: 'Leave for work at 00:30 AM. Check AMXL pass, 2.5L water bottle filled, packed shift snacks, and commute.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '00:30',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'shift-prep',
    completed: false,
    linkedTab: 'dashboard',
    geminiActionPrompt:
      'Gemini Scheduled Action — Pre-Departure Readiness Check: Run a quick pre-shift readiness check before I leave for my 00:30 AMXL shift.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-mid-shift',
    title: '⚡ Mid-Shift Check-In: Snack, Hydration & VILPA Stairs (05:00)',
    description: 'Log your break snack (Greek yogurt/almonds/whey), water intake, and warehouse stair intervals.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '05:00',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'shift-prep',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Mid-Shift Check-In: Check my mid-shift energy, hydration, break fuel, and warehouse VILPA stair flights.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-post-shift-return',
    title: '🏠 Return Home & Eat Post-Shift Recovery Meal (13:00 / 1 PM)',
    description: 'Arrive home at 1 PM after shift. Eat high-protein post-shift recovery meal (Gate 3) and prepare for 2:00 PM sleep window.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '13:00',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'nutrition',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Post-Shift Arrival & Recovery Meal: Guide my post-shift meal upon returning home at 1 PM and transition to my 2:00 PM sleep window.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-post-shift-sleep',
    title: '🛌 Post-Shift Sleep Window (14:00 - 20:30 / 2pm - 8:30pm)',
    description: 'Dedicated work-day sleep window from 2 PM to 8:30 PM to ensure 6.5 hours core rest after night shift.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '14:00',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'alarm',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Post-Shift Sleep Window Check: Optimize my room blackout and sleep environment for my 2 PM – 8:30 PM rest.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-post-shift-exercise',
    title: '🏋️ Log Daily Exercise: Stairs Climbed & Workouts Done (12:45)',
    description: 'Record VILPA stair flights climbed today, 5-min spinal decompression, and micro-workouts.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '12:45',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'exercise',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Daily Exercise & Stair Log: Help me review my VILPA stair climbs, post-shift spinal decompression, and conditioning progress today.',
    requiredStage: 'stage1_pre_house_pre_car',
  },

  // DAY-OFF DAILY TASKS (Fri–Sun Days Off - Relevant Nutrition Tasks)
  {
    id: 'task-dayoff-wake',
    title: '☀️ Day-Off Morning Wake-Up & Circadian Hydration (08:30)',
    description: 'Start day off refreshed on normal circadian rhythm, drink 500ml water, and review day-off goals.',
    cadence: 'daily',
    dayScope: 'day-off',
    dueTime: '08:30',
    dueDayLabel: 'Fri–Sun Day Off',
    category: 'daily-check',
    completed: false,
    linkedTab: 'dashboard',
    geminiActionPrompt:
      'Gemini Scheduled Action — Day-Off Morning Plan: Suggest an optimal day-off schedule balancing recovery, driving practice, and clean daytime nutrition.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-dayoff-brunch',
    title: '🥗 Day-Off Balanced Brunch & Micronutrient Meal (12:00)',
    description: 'Day-off nutrition: Enjoy a balanced daytime brunch with complex carbs, healthy fats, and fresh vegetables (independent of shift pattern).',
    cadence: 'daily',
    dayScope: 'day-off',
    dueTime: '12:00',
    dueDayLabel: 'Fri–Sun Day Off',
    category: 'nutrition',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Day-Off Balanced Nutrition: Suggest a clean, micronutrient-dense daytime meal supporting non-shift metabolic recovery.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-dayoff-exercise',
    title: '🏃 Day-Off Exercise Log: Stairs Climbed & Workouts (16:00)',
    description: 'Log your day-off workouts, mobility sessions, and stair climbs in the Conditioning Hub.',
    cadence: 'daily',
    dayScope: 'day-off',
    dueTime: '16:00',
    dueDayLabel: 'Fri–Sun Day Off',
    category: 'exercise',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Day-Off Conditioning Check: Review my day-off workouts and suggest a 10-minute strength or mobility session.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-dayoff-dinner',
    title: '🍽️ Day-Off Balanced Dinner & Meal Log (18:30)',
    description: 'Prepare a balanced home-cooked dinner and log all day-off meals & snacks for the Balanced Diet Analyzer.',
    cadence: 'daily',
    dayScope: 'day-off',
    dueTime: '18:30',
    dueDayLabel: 'Fri–Sun Day Off',
    category: 'nutrition',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Day-Off Balanced Diet Check: Compare my day-off meals against my shift-day nutrition balance.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-sunday-evening-sleep',
    title: '🌙 Sunday Evening Sleep & Shift Prep (20:00)',
    description: 'Sunday evening rest and sleep preparation before leaving for the Monday 01:00 AMXL shift.',
    cadence: 'daily',
    dayScope: 'day-off',
    dueTime: '20:00',
    dueDayLabel: 'Sunday Evening',
    dueDayOfWeek: 0,
    category: 'alarm',
    completed: false,
    linkedTab: 'dashboard',
    geminiActionPrompt:
      'Gemini Scheduled Action — Sunday Evening Sleep & Shift Prep: Guide my Sunday evening wind-down and sleep prep before transitioning back to the Monday 01:00 shift.',
    requiredStage: 'stage1_pre_house_pre_car',
  },

  // UNIVERSAL DAILY TASK (All Days)
  {
    id: 'task-theory-study-block',
    title: '📚 DVSA Theory Study Block & Mock Test Practice (19:30)',
    description: 'Complete a 45-minute Highway Code / Hazard Perception study block and log your Multiple Choice (/50) & Hazard Perception (/75) mock test scores.',
    cadence: 'daily',
    dayScope: 'all',
    dueTime: '19:30',
    dueDayLabel: 'Every Day',
    category: 'driving',
    completed: false,
    linkedTab: 'driving',
    studyBlockId: 'first-active',
    geminiActionPrompt:
      'Gemini Scheduled Action — DVSA Theory Study Block: Quiz me on UK Highway Code rules, road signs, and Hazard Perception CGI clips to hit 43+/50 and 44+/75.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-daily-wins',
    title: '🏆 Log Daily Wins & Vector 4/5 Daily Check-In',
    description: 'Record today’s wins, energy rating, and verify daily nutrition & conditioning checks.',
    cadence: 'daily',
    dayScope: 'all',
    dueTime: '14:30',
    dueDayLabel: 'Every Day',
    category: 'daily-check',
    completed: false,
    linkedTab: 'dashboard',
    geminiActionPrompt:
      'Gemini Scheduled Action — Daily Wins Review: Review my daily wins and give me 1 high-impact focus point for tomorrow.',
    requiredStage: 'stage1_pre_house_pre_car',
  },

  // WEEKLY SCHEDULED ACTIONS
  {
    id: 'task-weekly-deposit-isa',
    title: '🏠 Update House Deposit ISA (+£139.51 Weekly Surplus)',
    description: 'Execute Friday payday transfer to House Deposit ISA and update deposit capital tracker.',
    cadence: 'weekly',
    dayScope: 'all',
    dueTime: '10:00',
    dueDayLabel: 'Every Friday',
    dueDayOfWeek: 5,
    category: 'isa-pension',
    completed: false,
    linkedTab: 'property',
    geminiActionPrompt:
      'Gemini Scheduled Action — Weekly House Deposit ISA Check: Analyze my £25,000 house deposit trajectory and £3,000 Pre-Move Emergency Fund pace.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-weekly-pension-isa',
    title: '📈 Update Pension S&S ISA Weekly Contribution (£25 / £100)',
    description: 'Verify weekly Stocks & Shares ISA contribution (£25/wk pre-house or £100/wk post-house supercharge).',
    cadence: 'weekly',
    dayScope: 'all',
    dueTime: '10:30',
    dueDayLabel: 'Every Friday',
    dueDayOfWeek: 5,
    category: 'isa-pension',
    completed: false,
    linkedTab: 'finance',
    geminiActionPrompt:
      'Gemini Scheduled Action — Weekly Pension S&S ISA Check: Review my S&S ISA weekly contribution and compound retirement forecast.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-weekly-reflection',
    title: '📝 Complete Weekly 5-Pillar Reflection Report',
    description: 'Log your weekly reflection across Wealth, Physiology, Driving, Emotional Battery, and Upkeep.',
    cadence: 'weekly',
    dayScope: 'all',
    dueTime: '17:30',
    dueDayLabel: 'Every Sunday',
    dueDayOfWeek: 0,
    category: 'reflection',
    completed: false,
    linkedTab: 'reflections',
    geminiActionPrompt:
      'Gemini Scheduled Action — Weekly 5-Pillar Reflection: Help me synthesize my weekly reflection across wealth, health, driving, and mindset.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
  {
    id: 'task-weekly-audit',
    title: '📋 Lock In Weekly Master Vector Audit',
    description: 'Verify all active stage milestones in the Audit tab and seal your weekly compliance report.',
    cadence: 'weekly',
    dayScope: 'all',
    dueTime: '18:30',
    dueDayLabel: 'Every Sunday',
    dueDayOfWeek: 0,
    category: 'audit',
    completed: false,
    linkedTab: 'audit',
    geminiActionPrompt:
      'Gemini Scheduled Action — Weekly Master Audit: Conduct a full weekly audit across my 6 life vectors and current lifecycle stage.',
    requiredStage: 'stage1_pre_house_pre_car',
  },

  // MONTHLY SCHEDULED ACTIONS
  {
    id: 'task-monthly-workplace-pension',
    title: '🏦 Monthly Update: Workplace Pension Total & S&S ISA Balance',
    description: 'Log your latest monthly Workplace Pension statement balance (5%/10% + 5% match) and S&S ISA total.',
    cadence: 'monthly',
    dayScope: 'all',
    dueTime: '10:00',
    dueDayLabel: '1st of Month',
    dueDayOfMonth: 1,
    category: 'isa-pension',
    completed: false,
    linkedTab: 'analytics',
    geminiActionPrompt:
      'Gemini Scheduled Action — Monthly Pension & ISA Statement Audit: Review my updated Workplace Pension total and S&S ISA balance towards Age 63 retirement.',
    requiredStage: 'stage1_pre_house_pre_car',
  },
];

const initialScheduledTasks: DailyWeeklyTaskItem[] = ALL_SCHEDULED_TASKS;

const initialPensionState: PensionState = {
  birthDate: '1997-04-06',
  targetRetirementAge: 63,
  stocksIsaBalance: 908,
  stocksIsaWeekly: 25,
  stocksIsaTargetPostHouse: 100,
  workplacePensionBalance: 8642,
  workplacePensionWeekly: 82, // 5% employee + 5% employer match
  workplaceContributionPct: 5,
  workplaceMatchPct: 5,
  workplaceTargetPctPostHouse: 10,
  workplaceEmployerPostHousePct: 5,
  workplacePostHouseWeekly: 123, // 10% employee (£82) + 5% max employer match (£41)
  history: [
    {
      id: 'pension-base-1',
      date: 'Oct 2026 (Baseline)',
      stocksIsaBalance: 908,
      workplacePensionBalance: 8642,
      totalCombined: 9550,
      notes: 'Initial recorded baseline. Phase 1 active (£107/wk combined accumulation).',
    },
  ],
  lastUpdated: new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
};

const todayInitialKey = getTodayDateKey();

const initialAppState: AppState = {
  oneIncomeMode: false,
  currentLifecycleStage: 'stage1_pre_house_pre_car',
  previewMortgageAssistant: false,
  testingUnlockMode: false,
  preTestingSnapshot: null,
  dismissedReportCycles: {},
  workDayOverride: 'auto',
  dayOverrides: {},
  preOneIncomePots: null,
  vilpaCount: 0,
  waterGlasses: 0,
  transferHusband: 150,
  yourGrossAnnualSalary: 44500,
  husbandAnnualSalary: 35000,
  borrowingCalculatorRatePct: 5.51,
  borrowingCalculatorTermYears: 30,
  borrowingCalculatorPropertyPrice: 195000,
  borrowingCalculatorMultiplier: 4.5,
  liveUkMortgageRates: {
    boeBaseRatePct: 3.75,
    ukAverage5YrFixed: 5.51,
    ukAverage2YrFixed: 5.53,
    bestBuy85Ltv5YrFixed: 5.13,
    ftb90Ltv5YrFixed: 5.61,
    sourceSummary:
      'Direct Live Sync: Bank of England (3.75% Base Rate) · Rightmove Weekly Tracker (5-Yr Avg 5.51%, 2-Yr Avg 5.53%, 90% LTV 5.61%) · Moneyfacts (Best 5-Yr Fix 5.13%)',
    lastUpdated: new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    sources: [
      {
        title: 'Bank of England — Official Bank Rate (3.75%)',
        uri: 'https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate',
      },
      {
        title: 'Rightmove — UK Mortgage Tracker (5-Yr Avg 5.51% · 2-Yr Avg 5.53% · 90% LTV 5.61%)',
        uri: 'https://www.rightmove.co.uk/news/articles/property-news/current-uk-mortgage-rates/',
      },
      {
        title: 'Moneyfacts — UK Mortgage Rate Watch (Best 5-Yr Fix 5.13%)',
        uri: 'https://moneyfactscompare.co.uk/mortgages/',
      },
    ],
  },
  depositCapital: 11900,
  depositTarget: 25000,
  houseDepositBreakdown: {
    myLifetimeIsa: 5000,
    husbandLifetimeIsa: 4400,
    myCashIsa: 2500,
  },
  emergencyFund: 1150,
  emergencyFundTarget: 3000,
  emergencyFundJointWeekly: 45,
  emergencyFundExcluded: false,
  emergencyFundUserWeekly: 30.5,
  emergencyFundHusbandWeekly: 14.5,
  furnitureStash: 1250,
  furnitureTarget: 3000,
  furnitureVaultPersonalWeekly: 35,
  furnitureVaultJointWeekly: 35,
  furnitureVaultExcluded: false,
  furnitureVaultUserWeekly: 23.7,
  furnitureVaultHusbandWeekly: 11.3,
  carVaultBalance: 0,
  carVaultTarget: 3000,
  carVaultPersonalWeekly: 35,
  carVaultExcluded: false,
  pots: {
    'Personal Bills Pot': 174,
    'Travel Pot': 58,
    'Driving Pot': 55,
    'Entertainment': 45,
    'Furniture Vault': 35,
    'Car Vault': 35,
  },
  jointBills: {
    'Rent': 578,
    'Council Tax': 180,
    'Gas & Elec': 75,
    'Sky TV': 46,
    'Broadband': 23.99,
    'TV License': 12.5,
    'Water': 40,
    'Phones': 60,
    'Food Pot': 395,
  },
  personalBills: {
    'Loan': 282,
    'Monzo Flex': 200,
    'Google Storage': 9.49,
    'Microsoft 365': 8.49,
    'HP Ink': 6.49,
    "0% Credit Card (Feb '27)": 150,
  },
  paidOffDebts: {},
  creditCardBalance: 3500,
  creditCardCleared: false,
  monzoFlexClearedThisMonth: false,
  monzoFlexLastClearedDate: undefined,
  pension: initialPensionState,
  goalsChecklists: {
    g1: { s1: true, s2: true, s3: false, s4: false, s5: false },
    g2: { s1: false, s2: false, s3: false, s4: false },
    g3: { s1: false, s2: false, s3: false },
    g4: { s1: true, s2: false, s3: false },
    g5: { s1: true, s2: false, s3: false },
    g6: { s1: true, s2: false, s3: false },
  },
  houseBuyingSteps: {
    hb1: true,
    hb2: false,
    hb3: false,
    hb4: false,
    hb5: false,
    hb6: false,
  },
  driving: {
    theoryBooked: false,
    theoryPassed: false,
    practicalBooked: false,
    practicalPassed: false,
    carAcquired: false,
    hoursLogged: 4,
    theoryStudyBlocks: [
      {
        id: 'study-block-seed-1',
        title: 'Highway Code Rules, Road Signs & CGI Hazard Clips',
        date: todayInitialKey,
        scheduledTime: '19:30',
        durationMins: 45,
        studyCompleted: true,
        mockCompleted: false,
        notes: 'Completed 45-min Highway Code & road signs study block — ready to log DVSA mock test scores.',
        timestamp: new Date().toISOString(),
      },
    ],
    mockTheoryTests: [],
    manoeuvres: {
      parallelPark: false,
      bayParkForward: false,
      bayParkReverse: false,
      pullUpRight: false,
      emergencyStop: true,
      spiralRoundabouts: false,
      independentSatNav: true,
      showMeTellMe: false,
    },
  },
  vaultDay: 1,
  vaultCompletedDays: [1, 2, 3],
  dietGates: { m1: true, m2: false, m3: false, lastCheckedDate: todayInitialKey },
  dailyNutritionLogs: [
    {
      id: 'dnl-seed-1',
      dateKey: todayInitialKey,
      dateLabel: new Date().toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      dayType: isShiftDayOfWeek() ? 'shift-day' : 'day-off',
      m1: true,
      m2: false,
      m3: false,
      waterGlasses: 4,
      notes: '00:15 Pre-shift high-protein oats & whey locked in prior to AMXL shift.',
      timestamp: new Date().toISOString(),
    },
  ],
  dailyShiftVectors: {
    [todayInitialKey]: {
      dateKey: todayInitialKey,
      dayLabel: new Date().toLocaleDateString('en-GB', { weekday: 'short' }),
      isShiftDay: isShiftDayOfWeek(),
      v4_m1: true,
      v4_m2: false,
      v4_m3: false,
      v5_decomp: true,
      v5_vilpa: false,
      v5_micro: true,
      v2_study_mock: false,
      updatedAt: new Date().toISOString(),
    },
  },
  scheduledTasks: initialScheduledTasks,
  workouts: { decomp: false, baseline: false },
  workoutHistory: [],
  microWorkouts: [
    {
      id: 'mw-seed-1',
      name: '5-Min Night Shift Decompression',
      category: 'decompression',
      durationMinutes: 5,
      sets: 1,
      reps: 4,
      calories: 32,
      notes: 'Child pose, cat-cow, hamstring stretches after 11.5hr shift',
      timestamp: new Date(Date.now() - 86400000).toISOString(),
      dateFormatted: 'Yesterday at 12:15',
    },
    {
      id: 'mw-seed-2',
      name: 'Stair Interval Sprints (AMXL)',
      category: 'vilpa',
      durationMinutes: 4,
      sets: 3,
      reps: 16,
      calories: 48,
      notes: 'Quick high-tempo flights during 05:00 break',
      timestamp: new Date(Date.now() - 43200000).toISOString(),
      dateFormatted: 'Today at 05:10',
    },
  ],
  auditHistory: [],
  reflectionReports: [],
  dailyProgressLogs: [
    {
      id: 'dp-seed-1',
      date: new Date(Date.now() - 86400000).toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }),
      timestamp: new Date(Date.now() - 86400000).toISOString(),
      goalsAdvanced: ['Vector 01: Property (£139.51 Surplus Transfer)', 'Vector 05: Conditioning (VILPA Stair Flight)'],
      wins: 'Consistently logged shift nutrition gates with zero takeaway relapse.',
      energy: 8,
      notes: 'Paced energy well across 11.5hr shift. S&S ISA £25 automated transfer complete.',
      dayType: isShiftDayOfWeek() ? 'shift-day' : 'day-off',
    },
  ],
  mealLogs: [
    {
      id: 'meal-seed-1',
      date: 'Mon, 00:15',
      dateKey: todayInitialKey,
      entry: 'Oats, banoffee whey isolate, chia seeds & black coffee before AMXL shift',
      dayType: 'shift-day',
      category: 'pre-shift',
      macroTags: ['High Protein', 'Complex Carbs'],
    },
    {
      id: 'meal-seed-2',
      date: 'Mon, 04:30',
      dateKey: todayInitialKey,
      entry: '200g Greek yogurt, mixed berries & 25g roasted almonds on break',
      dayType: 'shift-day',
      category: 'on-shift-snack',
      macroTags: ['High Protein', 'Micronutrients/Veg'],
    },
    {
      id: 'meal-seed-3',
      date: 'Fri, 13:00',
      dateKey: todayInitialKey,
      entry: 'Grilled chicken breast wrap, avocado, spinach salad & sweet potato wedges',
      dayType: 'day-off',
      category: 'off-lunch',
      macroTags: ['High Protein', 'Complex Carbs', 'Micronutrients/Veg'],
    },
  ],
  dailySteps: 0,
  stepHistory: [],
  securedHouseViewings: DEFAULT_HOUSE_SEARCH_RESULTS,
  carSearchShortlist: DEFAULT_CAR_SEARCH_RESULTS,
  actionJournal: [
    {
      id: 'act-seed-1',
      timestamp: new Date().toLocaleString('en-GB'),
      dateKey: todayInitialKey,
      vector: 'V01',
      category: 'Deposit & Emergency Shield',
      title: 'Weekly Joint Surplus & Deposit Baseline Verified',
      detail: '£11,900 Deposit Capital & joint surplus flow active toward £25,000 target.',
      metricsSnapshot: 'Deposit: £11,900 / £25,000',
    },
    {
      id: 'act-seed-2',
      timestamp: new Date().toLocaleString('en-GB'),
      dateKey: todayInitialKey,
      vector: 'V04',
      category: 'Shift Nutrition Gate 1',
      title: '00:15 Pre-Shift High-Protein Meal Gate Locked',
      detail: 'Oats, banoffee whey isolate & chia seeds consumed prior to 01:00 AMXL shift.',
      metricsSnapshot: 'Gate 1: SEALED · Water: 1.0L',
    },
  ],
  startupChecklist: {
    dateKey: todayInitialKey,
    step1ScheduleConfirmed: false,
    step2FinancialPacingVerified: false,
    step3DailyWinLogged: false,
    step4WeeklyGovernanceVerified: false,
  },
  pushRemindersEnabled: true,
  notificationSettings: defaultNotificationSettings,
  audioEnabled: true,
  hapticsEnabled: true,
  ttsEnabled: true,
  systemVolume: 85,
  isAODActive: false,
  isRecentsOpen: false,
  coachPersona: 'executive',
  userXP: 0,
  userLevel: 1,
  achievements: [],
  matrixLogs: [{ id: 'log-seed-1', msg: 'Neural System Initialized. Protocol Active.', time: new Date().toLocaleTimeString(), type: 'info' }],
  themeMode: 'digital',
  deviceFrame: 'fullscreen',
  pulledCalendarEvents: [],
  lastCalendarPullTimestamp: '',
  calendarAnalysisSummary: '',
  aiReportOpinions: {},
  firedTriggerKeys: {},
  systemPatches: [],
  lastDailyAnalysisDate: '',
  lastActiveDateKey: todayInitialKey,
  lastGoogleFitSyncTime: '',
};

export function performDailyRollover(state: AppState, todayKey: string): AppState {
  const prevDateKey = state.lastActiveDateKey || state.dietGates?.lastCheckedDate;
  if (!prevDateKey || prevDateKey === todayKey) {
    return {
      ...state,
      lastActiveDateKey: todayKey,
    };
  }

  const prevDateObj = new Date(prevDateKey + 'T12:00:00');
  const prevDateLabel = prevDateObj.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const isPrevShift = isShiftDayOfWeek(prevDateObj, state.workDayOverride, state.dayOverrides);

  // 1. Archive Step count into stepHistory if not already present
  const nextStepHistory: StepActivityLog[] = [...(state.stepHistory || [])];
  const prevSteps = state.dailySteps || 0;
  if (prevSteps > 0) {
    const existingStepIndex = nextStepHistory.findIndex((s) => s.dateKey === prevDateKey);
    const stepEntry: StepActivityLog = {
      id: `step-${prevDateKey}`,
      dateKey: prevDateKey,
      totalSteps: prevSteps,
      walkingSteps: Math.round(prevSteps * 0.7),
      briskSteps: Math.round(prevSteps * 0.25),
      runningSteps: Math.round(prevSteps * 0.05),
      caloriesBurned: Math.round(prevSteps * 0.045),
      distanceKm: Number((prevSteps * 0.00075).toFixed(2)),
      timestamp: `${prevDateKey}T23:59:00.000Z`,
    };
    if (existingStepIndex >= 0) {
      if (prevSteps > nextStepHistory[existingStepIndex].totalSteps) {
        nextStepHistory[existingStepIndex] = stepEntry;
      }
    } else {
      nextStepHistory.unshift(stepEntry);
    }
  }

  // 2. Archive Water & Diet Gates into dailyNutritionLogs
  const nextNutritionLogs: DailyNutritionGateLog[] = [...(state.dailyNutritionLogs || [])];
  const waterG = state.waterGlasses || 0;
  const hasDietActivity = waterG > 0 || state.dietGates?.m1 || state.dietGates?.m2 || state.dietGates?.m3;

  if (hasDietActivity) {
    const existingNutrIndex = nextNutritionLogs.findIndex((l) => l.dateKey === prevDateKey);
    const logItem: DailyNutritionGateLog = {
      id: `nutr-${prevDateKey}`,
      dateKey: prevDateKey,
      dateLabel: prevDateLabel,
      dayType: isPrevShift ? 'shift-day' : 'day-off',
      m1: Boolean(state.dietGates?.m1),
      m2: Boolean(state.dietGates?.m2),
      m3: Boolean(state.dietGates?.m3),
      waterGlasses: waterG,
      notes: `End-of-day auto-archive: ${waterG}/8 glasses (${(waterG * 0.25).toFixed(2)}L water).`,
      timestamp: `${prevDateKey}T23:59:00.000Z`,
    };
    if (existingNutrIndex >= 0) {
      nextNutritionLogs[existingNutrIndex] = {
        ...nextNutritionLogs[existingNutrIndex],
        ...logItem,
      };
    } else {
      nextNutritionLogs.unshift(logItem);
    }
  }

  // 3. Archive Stair climbs (VILPA) into microWorkouts and dailyShiftVectors
  const nextMicroWorkouts: MicroWorkoutItem[] = [...(state.microWorkouts || [])];
  const vilpaCount = state.vilpaCount || 0;
  if (vilpaCount > 0) {
    const hasVilpaLogged = nextMicroWorkouts.some(
      (w) =>
        (w.timestamp?.startsWith(prevDateKey) || w.dateFormatted?.includes(prevDateKey)) &&
        w.category === 'vilpa'
    );
    if (!hasVilpaLogged) {
      nextMicroWorkouts.unshift({
        id: `vilpa-eod-${prevDateKey}`,
        name: `Warehouse VILPA Stairs (${vilpaCount} flights)`,
        category: 'vilpa',
        durationMinutes: Math.max(5, Math.round(vilpaCount * 1.5)),
        sets: vilpaCount,
        reps: vilpaCount * 18,
        calories: vilpaCount * 15,
        notes: `End-of-day auto-archive: ${vilpaCount} stair flights climbed.`,
        timestamp: `${prevDateKey}T23:59:00.000Z`,
        dateFormatted: prevDateLabel,
      });
    }
  }

  const nextDailyShiftVectors: Record<string, DailyShiftVectorCheck> = {
    ...(state.dailyShiftVectors || {}),
  };
  const prevShiftVector = nextDailyShiftVectors[prevDateKey];
  nextDailyShiftVectors[prevDateKey] = {
    dateKey: prevDateKey,
    dayLabel: prevDateObj.toLocaleDateString('en-GB', { weekday: 'short' }),
    isShiftDay: isPrevShift,
    v4_m1: prevShiftVector ? prevShiftVector.v4_m1 || Boolean(state.dietGates?.m1) : Boolean(state.dietGates?.m1),
    v4_m2: prevShiftVector ? prevShiftVector.v4_m2 || Boolean(state.dietGates?.m2) : Boolean(state.dietGates?.m2),
    v4_m3: prevShiftVector ? prevShiftVector.v4_m3 || Boolean(state.dietGates?.m3) : Boolean(state.dietGates?.m3),
    v5_decomp: prevShiftVector ? prevShiftVector.v5_decomp : false,
    v5_vilpa: vilpaCount >= 10 || (prevShiftVector ? prevShiftVector.v5_vilpa : false),
    v5_micro: prevShiftVector ? prevShiftVector.v5_micro : false,
    updatedAt: new Date().toISOString(),
  };

  // 4. Reset live active daily counters for the new day and prune past-day/duplicate tasks
  return {
    ...state,
    lastActiveDateKey: todayKey,
    dailySteps: 0,
    waterGlasses: 0,
    vilpaCount: 0,
    dietGates: { m1: false, m2: false, m3: false, lastCheckedDate: todayKey },
    stepHistory: nextStepHistory.slice(0, 45),
    dailyNutritionLogs: nextNutritionLogs.slice(0, 45),
    microWorkouts: nextMicroWorkouts.slice(0, 60),
    dailyShiftVectors: nextDailyShiftVectors,
    scheduledTasks: deduplicateAndPruneTasks(
      (state.scheduledTasks || []).map((t) => {
        if (t.cadence === 'daily') {
          return { ...t, completed: false, completedAt: undefined };
        }
        return t;
      }),
      todayKey
    ),
  };
}

function isTaskFromPastDay(task: DailyWeeklyTaskItem, todayKey: string): boolean {
  if (task.targetDateKey && task.targetDateKey < todayKey) {
    return true;
  }
  if (
    (task.id.startsWith('task-gcal-') || task.sourceReportType === 'Google Calendar Live Pull') &&
    !task.targetDateKey &&
    task.dueDayLabel
  ) {
    const todayLabel = new Date().toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    if (task.dueDayLabel !== todayLabel && task.dueDayLabel !== 'Every Day') {
      // Parse "Mon, 20 Oct" in current year to check if it's in the past
      const parts = task.dueDayLabel.replace(',', '').split(' ');
      if (parts.length >= 3) {
        const dayNum = parseInt(parts[1], 10);
        const monthStr = parts[2];
        const parsedDate = new Date(`${dayNum} ${monthStr} ${new Date().getFullYear()}`);
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        if (!isNaN(parsedDate.getTime()) && parsedDate.getTime() < todayStart.getTime()) {
          return true;
        }
      }
      return true;
    }
  }
  // Prune old auto-injected drift correction / daily analysis custom tasks from previous sessions if they lack targetDateKey
  if (
    task.id.startsWith('task-custom-') &&
    task.aiSuggested &&
    (task.title.startsWith('[DRIFT CORRECTION]') || task.aiReasoning === 'Automated daily System analysis synthesis.') &&
    (!task.targetDateKey || task.targetDateKey < todayKey)
  ) {
    return true;
  }
  return false;
}

function deduplicateAndPruneTasks(tasks: DailyWeeklyTaskItem[], todayKey: string): DailyWeeklyTaskItem[] {
  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  const result: DailyWeeklyTaskItem[] = [];

  for (const t of tasks) {
    if (!t || !t.id || !t.title) continue;
    if (isTaskFromPastDay(t, todayKey)) continue;

    const normTitle = t.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (seenIds.has(t.id) || seenTitles.has(normTitle)) continue;

    seenIds.add(t.id);
    seenTitles.add(normTitle);
    result.push(t);
  }
  return result;
}

function normalizeHydratedState(parsed: Partial<AppState> | null | undefined, base: AppState): AppState {
  if (!parsed || typeof parsed !== 'object') return base;
  const todayKey = getTodayDateKey();
  const savedDietGates = parsed.dietGates || base.dietGates;
  const normalizedDietGates =
    savedDietGates && savedDietGates.lastCheckedDate === todayKey
      ? {
          m1: Boolean(savedDietGates.m1),
          m2: Boolean(savedDietGates.m2),
          m3: Boolean(savedDietGates.m3),
          lastCheckedDate: todayKey,
        }
      : { m1: false, m2: false, m3: false, lastCheckedDate: todayKey };

  const hydratedStage = parsed.currentLifecycleStage || base.currentLifecycleStage || 'stage1_pre_house_pre_car';
  const isCarSecuredHydrated = Boolean(
    (parsed.driving?.carAcquired || parsed.goalsChecklists?.g3?.s3) &&
      hydratedStage !== 'stage1_pre_house_pre_car'
  );
  const isHouseSecuredHydrated = Boolean(
    (parsed.houseBuyingSteps?.hb6 || parsed.goalsChecklists?.g1?.s4) &&
      (hydratedStage === 'stage3_house_with_car' || hydratedStage === 'stage4_long_term_wealth')
  );

  const mergedPots: Record<string, number> = { ...base.pots, ...(parsed.pots || {}) };
  if (!isCarSecuredHydrated) {
    delete mergedPots['Car Running Costs'];
    if (!('Travel Pot' in mergedPots) || mergedPots['Travel Pot'] === 0) {
      mergedPots['Travel Pot'] = 58;
    }
    if (!('Driving Pot' in mergedPots) || mergedPots['Driving Pot'] === 0) {
      mergedPots['Driving Pot'] = 55;
    }
  } else {
    delete mergedPots['Travel Pot'];
    if (!('Car Running Costs' in mergedPots) || mergedPots['Car Running Costs'] === 0) {
      mergedPots['Car Running Costs'] = 65;
    }
  }

  if (!isHouseSecuredHydrated) {
    delete mergedPots['Holiday Fund'];
    delete mergedPots['Date Nights Pot'];
  }

  // Remove legacy challenge balance pot key if present
  delete mergedPots['Car Vault (Active in Jan)'];

  // Automatically adjust Furniture Vault and Car Vault in weekly personal pots
  const fvWeekly = parsed.furnitureVaultPersonalWeekly ?? base.furnitureVaultPersonalWeekly ?? 35;
  const fvExcluded = parsed.furnitureVaultExcluded !== undefined ? Boolean(parsed.furnitureVaultExcluded) : false;
  mergedPots['Furniture Vault'] = fvExcluded ? 0 : (mergedPots['Furniture Vault'] !== undefined && mergedPots['Furniture Vault'] > 0 ? mergedPots['Furniture Vault'] : fvWeekly);

  const cvWeekly = parsed.carVaultPersonalWeekly ?? base.carVaultPersonalWeekly ?? 35;
  const cvExcluded = parsed.carVaultExcluded !== undefined ? Boolean(parsed.carVaultExcluded) : false;
  mergedPots['Car Vault'] = cvExcluded ? 0 : (mergedPots['Car Vault'] !== undefined && mergedPots['Car Vault'] > 0 ? mergedPots['Car Vault'] : cvWeekly);

  const mergedPersonalBills: Record<string, number> = {
    ...base.personalBills,
    ...(parsed.personalBills || {}),
  };
  const mergedPaidOffDebts = {
    ...(base.paidOffDebts || {}),
    ...(parsed.paidOffDebts || {}),
  };

  // Reactivate Monzo Flex and ensure it is set at £200/month per user specification
  delete mergedPaidOffDebts['Monzo Flex'];
  mergedPersonalBills['Monzo Flex'] = 200;

  // Ensure 0% Credit Card has an active monthly repayment unless explicitly marked cleared
  const isCCCleared = Boolean(parsed.creditCardCleared) || Boolean(mergedPaidOffDebts["0% Credit Card (Feb '27)"]);
  if (!isCCCleared) {
    if (!mergedPersonalBills["0% Credit Card (Feb '27)"] || mergedPersonalBills["0% Credit Card (Feb '27)"] === 0) {
      mergedPersonalBills["0% Credit Card (Feb '27)"] = 150;
    }
  }

  // Realign Personal Bills Pot if it was on legacy values (£231, £92.53, or unadjusted £139 without CC)
  if (mergedPots['Personal Bills Pot'] === 231 || mergedPots['Personal Bills Pot'] === 92.53 || mergedPots['Personal Bills Pot'] === 139) {
    const ccVal = isCCCleared ? 0 : (mergedPersonalBills["0% Credit Card (Feb '27)"] ?? 150);
    const ccWeekly = Math.round(ccVal / 4.333);
    mergedPots['Personal Bills Pot'] = 139 + ccWeekly;
  }

  const merged: AppState = {
    ...base,
    ...parsed,
    currentLifecycleStage: hydratedStage,
    workDayOverride: parsed.workDayOverride || base.workDayOverride || 'auto',
    dayOverrides: parsed.dayOverrides && typeof parsed.dayOverrides === 'object' ? parsed.dayOverrides : {},
    preOneIncomePots: parsed.preOneIncomePots || null,
    yourGrossAnnualSalary: parsed.yourGrossAnnualSalary ?? base.yourGrossAnnualSalary ?? 44500,
    husbandAnnualSalary: parsed.husbandAnnualSalary ?? base.husbandAnnualSalary ?? 35000,
    borrowingCalculatorRatePct:
      parsed.borrowingCalculatorRatePct &&
      parsed.borrowingCalculatorRatePct !== 4.48 &&
      parsed.borrowingCalculatorRatePct !== 4.42
        ? parsed.borrowingCalculatorRatePct
        : 5.51,
    borrowingCalculatorTermYears: parsed.borrowingCalculatorTermYears ?? base.borrowingCalculatorTermYears ?? 30,
    borrowingCalculatorPropertyPrice:
      parsed.borrowingCalculatorPropertyPrice ?? base.borrowingCalculatorPropertyPrice ?? 195000,
    borrowingCalculatorMultiplier: parsed.borrowingCalculatorMultiplier ?? base.borrowingCalculatorMultiplier ?? 4.5,
    liveUkMortgageRates:
      parsed.liveUkMortgageRates &&
      parsed.liveUkMortgageRates.ukAverage5YrFixed !== 4.48 &&
      parsed.liveUkMortgageRates.ukAverage5YrFixed !== 4.42 &&
      parsed.liveUkMortgageRates.boeBaseRatePct !== 4.0 &&
      parsed.liveUkMortgageRates.boeBaseRatePct !== 4.25
        ? parsed.liveUkMortgageRates
        : base.liveUkMortgageRates,
    houseDepositBreakdown: (() => {
      const cap = parsed.depositCapital ?? base.depositCapital ?? 11900;
      const savedBd = parsed.houseDepositBreakdown;
      if (
        savedBd &&
        typeof savedBd.myLifetimeIsa === 'number' &&
        typeof savedBd.husbandLifetimeIsa === 'number' &&
        typeof savedBd.myCashIsa === 'number'
      ) {
        const sum = savedBd.myLifetimeIsa + savedBd.husbandLifetimeIsa + savedBd.myCashIsa;
        if (Math.abs(sum - cap) <= 1) {
          return savedBd;
        }
        // Adjust myCashIsa by the delta if depositCapital was updated directly
        const diff = cap - (savedBd.myLifetimeIsa + savedBd.husbandLifetimeIsa);
        if (diff >= 0) {
          return {
            ...savedBd,
            myCashIsa: Math.round(diff * 100) / 100,
          };
        }
      }
      // Default proportional split across My LISA (~42%), Husband's LISA (~37%), My Cash ISA (~21%)
      const myLisa = Math.round(cap * 0.42);
      const husbandLisa = Math.round(cap * 0.37);
      const cashIsa = Math.max(0, Math.round((cap - myLisa - husbandLisa) * 100) / 100);
      return {
        myLifetimeIsa: myLisa,
        husbandLifetimeIsa: husbandLisa,
        myCashIsa: cashIsa,
      };
    })(),
    emergencyFund: parsed.emergencyFund ?? base.emergencyFund ?? 1000,
    emergencyFundTarget: parsed.emergencyFundTarget ?? base.emergencyFundTarget ?? 3000,
    pots: mergedPots,
    jointBills: { ...base.jointBills, ...(parsed.jointBills || {}) },
    personalBills: mergedPersonalBills,
    paidOffDebts: mergedPaidOffDebts,
    creditCardBalance: parsed.creditCardBalance ?? base.creditCardBalance ?? 3500,
    creditCardCleared: parsed.creditCardCleared ?? base.creditCardCleared ?? false,
    monzoFlexClearedThisMonth: false,
    goalsChecklists: (() => {
      const mergedG2 = { ...base.goalsChecklists.g2, ...(parsed.goalsChecklists?.g2 || {}) };
      const mergedG6 = { ...base.goalsChecklists.g6, ...(parsed.goalsChecklists?.g6 || {}) };
      mergedG6.s2 = false; // Monzo Flex active at £200/mo, not cleared
      const hasTheoryPassed = Boolean(
        parsed.driving?.theoryPassed || parsed.driving?.theoryTestResult === 'pass'
      );
      const hasTheoryBooked = Boolean(
        parsed.driving?.theoryBooked || parsed.driving?.theoryTestDate || hasTheoryPassed
      );
      if (hasTheoryBooked) mergedG2.s1 = true;
      if (hasTheoryPassed) mergedG2.s2 = true;
      return {
        g1: { ...base.goalsChecklists.g1, ...(parsed.goalsChecklists?.g1 || {}) },
        g2: mergedG2,
        g3: { ...base.goalsChecklists.g3, ...(parsed.goalsChecklists?.g3 || {}) },
        g4: { ...base.goalsChecklists.g4, ...(parsed.goalsChecklists?.g4 || {}) },
        g5: { ...base.goalsChecklists.g5, ...(parsed.goalsChecklists?.g5 || {}) },
        g6: mergedG6,
      };
    })(),
    houseBuyingSteps: {
      ...base.houseBuyingSteps,
      ...(parsed.houseBuyingSteps || {}),
    },
    workouts: {
      ...base.workouts,
      ...(parsed.workouts || {}),
    },
    dietGates: normalizedDietGates,
    dailyNutritionLogs: Array.isArray(parsed.dailyNutritionLogs)
      ? parsed.dailyNutritionLogs
      : base.dailyNutritionLogs,
    dailyShiftVectors:
      parsed.dailyShiftVectors && typeof parsed.dailyShiftVectors === 'object'
        ? parsed.dailyShiftVectors
        : base.dailyShiftVectors,
    dailySteps: (() => {
      const trackerTotal = typeof window !== 'undefined' ? alwaysOnStepTracker.getSteps().total : 0;
      const bridgeTotal = typeof window !== 'undefined' ? getGoogleFitBridgeSteps(true) : 0;
      const bestToday = Math.max(parsed.dailySteps ?? 0, base.dailySteps ?? 0, trackerTotal, bridgeTotal);
      if (typeof window !== 'undefined' && bestToday > trackerTotal) {
        alwaysOnStepTracker.setSteps(bestToday);
      }
      return bestToday;
    })(),
    stepHistory: Array.isArray(parsed.stepHistory) ? parsed.stepHistory : base.stepHistory ?? [],
    scheduledTasks: (() => {
      const savedTasks = Array.isArray(parsed.scheduledTasks) && parsed.scheduledTasks.length > 0
        ? parsed.scheduledTasks
        : base.scheduledTasks;
      const savedMap = new Map(savedTasks.map((t) => [t.id, t]));
      const mergedTasks: DailyWeeklyTaskItem[] = ALL_SCHEDULED_TASKS.map((defTask) => {
        const saved = savedMap.get(defTask.id);
        if (saved) {
          savedMap.delete(defTask.id);
          return { ...defTask, ...saved };
        }
        return defTask;
      });
      for (const customTask of savedMap.values()) {
        mergedTasks.push(customTask);
      }
      const normalizedList = mergedTasks.map((t: DailyWeeklyTaskItem) => {
        if (t.id === 'task-work-alarm') {
          return {
            ...t,
            title: '⏰ Work-Day Wake-Up Alarm & 500ml Hydration (20:30)',
            description: 'Wake up at 20:30 (8:30 PM) after your 14:00–20:30 sleep window. Drink 500ml water before dinner prep.',
            dueTime: '20:30',
            geminiActionPrompt:
              'Gemini Scheduled Action — Work-Day Wake-Up & Sleep Transition: Give me a crisp briefing for waking up at 20:30 (8:30 PM) after my 2pm-8:30pm sleep, prior to cooking dinner at 9pm and my 00:30 AMXL shift departure.',
          };
        }
        if (t.id === 'task-work-dinner') {
          return {
            ...t,
            title: '🍳 Cook Pre-Shift High-Protein Dinner & Pack Snacks (21:00)',
            description: 'Cook pre-shift high-protein dinner from 21:00 (9 PM) after waking up at 20:30. Ensure clean on-shift fuel snacks are packed before 00:30.',
            dueTime: '21:00',
            geminiActionPrompt:
              'Gemini Scheduled Action — Pre-Shift Dinner & Fuel Prep: Guide my pre-shift high-protein dinner cooking starting at 21:00 (9 PM) and clean on-shift snacks packing so I avoid any impulse sugar or takeaway.',
          };
        }
        if (t.id === 'task-post-shift-return') {
          return {
            ...t,
            title: '🏠 Return Home & Eat Post-Shift Recovery Meal (13:00 / 1 PM)',
            description: 'Arrive home at 1 PM after shift. Eat high-protein post-shift recovery meal (Gate 3) and prepare for 2:00 PM sleep window.',
            dueTime: '13:00',
            category: 'nutrition' as const,
            geminiActionPrompt:
              'Gemini Scheduled Action — Post-Shift Arrival & Recovery Meal: Guide my post-shift meal upon returning home at 1 PM and transition to my 2:00 PM sleep window.',
          };
        }
        return t;
      });
      return deduplicateAndPruneTasks(normalizedList, todayKey);
    })(),
    pension: {
      ...initialPensionState,
      ...(base.pension || {}),
      ...(parsed.pension || {}),
      birthDate: parsed.pension?.birthDate || base.pension?.birthDate || initialPensionState.birthDate,
      targetRetirementAge: parsed.pension?.targetRetirementAge || 63,
      workplaceEmployerPostHousePct: 5,
      workplacePostHouseWeekly:
        parsed.pension?.workplacePostHouseWeekly && parsed.pension?.workplacePostHouseWeekly !== 164
          ? parsed.pension.workplacePostHouseWeekly
          : 123,
      history: Array.isArray(parsed.pension?.history)
        ? parsed.pension.history
        : initialPensionState.history,
    },
    driving: (() => {
      const rawDriving = {
        ...base.driving,
        ...(parsed.driving || {}),
        manoeuvres: {
          ...base.driving.manoeuvres,
          ...(parsed.driving?.manoeuvres || {}),
        },
      };
      const theoryPassed = Boolean(
        rawDriving.theoryPassed || rawDriving.theoryTestResult === 'pass'
      );
      const theoryBooked = Boolean(
        rawDriving.theoryBooked || rawDriving.theoryTestDate || theoryPassed
      );
      const existingMocks: TheoryMockTestResult[] = Array.isArray(rawDriving.mockTheoryTests)
        ? rawDriving.mockTheoryTests
        : [];
      const existingBlocks: TheoryStudyBlock[] = Array.isArray(rawDriving.theoryStudyBlocks)
        ? rawDriving.theoryStudyBlocks
        : [];
      const blockIds = new Set(existingBlocks.map((b) => b.id));
      const migratedFromMocks: TheoryStudyBlock[] = existingMocks
        .filter((m) => !blockIds.has(m.id))
        .map((m) => ({
          id: m.id,
          title: m.studyBlockTitle || 'DVSA Theory Study Block & Mock Exam',
          date: m.date,
          scheduledTime: '19:30',
          durationMins: m.durationMins || 45,
          studyCompleted: true,
          mockCompleted: true,
          multipleChoiceScore: m.multipleChoiceScore,
          hazardPerceptionScore: m.hazardPerceptionScore,
          passed: m.passed,
          notes: m.notes,
          timestamp: m.timestamp,
        }));
      const mergedBlocks =
        existingBlocks.length > 0 || migratedFromMocks.length > 0
          ? [...existingBlocks, ...migratedFromMocks]
          : base.driving.theoryStudyBlocks || [];
      return {
        ...rawDriving,
        theoryBooked,
        theoryPassed,
        theoryStudyBlocks: deduplicateById(mergedBlocks, 'study-block'),
        mockTheoryTests: deduplicateById(existingMocks, 'mock-theory'),
      };
    })(),
    microWorkouts: deduplicateById(
      Array.isArray(parsed.microWorkouts) ? parsed.microWorkouts : base.microWorkouts,
      'mw'
    ),
    dailyProgressLogs: deduplicateById(
      Array.isArray(parsed.dailyProgressLogs) ? parsed.dailyProgressLogs : base.dailyProgressLogs,
      'dp'
    ),
    mealLogs: deduplicateById(
      Array.isArray(parsed.mealLogs) && parsed.mealLogs.length > 0 ? parsed.mealLogs : base.mealLogs,
      'meal'
    ),
    workoutHistory: Array.isArray(parsed.workoutHistory)
      ? parsed.workoutHistory
      : base.workoutHistory,
    auditHistory: deduplicateById(
      Array.isArray(parsed.auditHistory) ? parsed.auditHistory : base.auditHistory,
      'audit'
    ),
    reflectionReports: deduplicateById(
      Array.isArray(parsed.reflectionReports) ? parsed.reflectionReports : base.reflectionReports,
      'ref'
    ),
    vaultCompletedDays: Array.isArray(parsed.vaultCompletedDays)
      ? parsed.vaultCompletedDays
      : base.vaultCompletedDays,
    notificationSettings: {
      ...defaultNotificationSettings,
      ...(base.notificationSettings || {}),
      ...(parsed.notificationSettings || {}),
      workDayAlarmTime: '20:30',
      dinnerCookTimeWork: '21:00',
      postShiftLogTime: '13:00',
    },
    previewMortgageAssistant: Boolean(parsed.previewMortgageAssistant),
    testingUnlockMode: Boolean(parsed.testingUnlockMode),
    preTestingSnapshot: parsed.preTestingSnapshot || null,
    dismissedReportCycles:
      parsed.dismissedReportCycles && typeof parsed.dismissedReportCycles === 'object'
        ? parsed.dismissedReportCycles
        : {},
    securedHouseViewings: (() => {
      if (!Array.isArray(parsed.securedHouseViewings) || parsed.securedHouseViewings.length === 0) {
        return DEFAULT_HOUSE_SEARCH_RESULTS;
      }
      const hydratedList: HouseViewingItem[] = [];
      const savedMap = new Map(parsed.securedHouseViewings.map((h) => [h.id, h]));

      for (const defHouse of DEFAULT_HOUSE_SEARCH_RESULTS) {
        const saved = savedMap.get(defHouse.id);
        if (saved) {
          const price = saved.price || defHouse.price;
          const mCalc = calculateUk30YearMortgage(price, 25000);
          hydratedList.push({
            ...defHouse,
            viewingSecured: Boolean(saved.viewingSecured),
            viewingDate: saved.viewingDate || defHouse.viewingDate,
            viewingTime: saved.viewingTime || defHouse.viewingTime,
            viewingNotes: saved.viewingNotes ?? defHouse.viewingNotes,
            price,
            predictedMonthlyMortgage30Yr: mCalc.monthlyRepayment,
          });
          savedMap.delete(defHouse.id);
        } else {
          hydratedList.push(defHouse);
        }
      }

      // Preserve any custom added houses and enrich with gallery + 30yr UK mortgage
      for (const custom of savedMap.values()) {
        const cat: UkHouseCategory =
          custom.ukHouseCategory ||
          (custom.propertyType?.includes('Detached') && !custom.propertyType?.includes('Semi')
            ? 'Detached'
            : custom.propertyType?.includes('Semi')
            ? 'Semi-Detached'
            : 'Terraced');
        const beds = custom.bedrooms === 2 ? 2 : 3;
        const mCalc = calculateUk30YearMortgage(custom.price || 195000, 25000);
        const gal =
          Array.isArray(custom.gallery) && custom.gallery.length >= 5
            ? custom.gallery
            : buildHouseGallery({
                houseId: custom.id,
                category: cat,
                brickTone: 'red-brick',
                bedrooms: beds,
                addressLabel: `${custom.address}, ${custom.postcode}`,
                gardenSummary: custom.gardenDetails || 'Enclosed Private Rear Garden & Patio',
                parkingSummary: custom.parkingDetails || 'Private Off-Road Driveway Parking',
                priceLabel: `£${(custom.price || 195000).toLocaleString()}`,
              });
        hydratedList.push({
          ...custom,
          bedrooms: beds,
          ukHouseCategory: cat,
          tenure: 'Freehold',
          purchaseOnly: true,
          gardenDetails: custom.gardenDetails || 'Enclosed Private Rear Garden & Patio',
          parkingDetails: custom.parkingDetails || 'Private Off-Road Driveway Parking',
          predictedMonthlyMortgage30Yr: mCalc.monthlyRepayment,
          mortgageRatePct: mCalc.annualInterestRatePct,
          mortgageLoanAmount: mCalc.loanAmount,
          imageUrl: gal[0].imageUrl,
          gallery: gal,
        });
      }

      return hydratedList;
    })(),
    carSearchShortlist: (() => {
      if (!Array.isArray(parsed.carSearchShortlist) || parsed.carSearchShortlist.length === 0) {
        return DEFAULT_CAR_SEARCH_RESULTS;
      }
      const hydratedCars: CarListingItem[] = [];
      const savedCarMap = new Map(parsed.carSearchShortlist.map((c) => [c.id, c]));

      for (const defCar of DEFAULT_CAR_SEARCH_RESULTS) {
        const saved = savedCarMap.get(defCar.id);
        if (saved) {
          hydratedCars.push({
            ...defCar,
            inspectionSecured: Boolean(saved.inspectionSecured),
            inspectionDate: saved.inspectionDate || defCar.inspectionDate,
            notes: saved.notes ?? defCar.notes,
          });
          savedCarMap.delete(defCar.id);
        } else {
          hydratedCars.push(defCar);
        }
      }
      return hydratedCars;
    })(),
    actionJournal: deduplicateById(
      Array.isArray(parsed.actionJournal) && parsed.actionJournal.length > 0
        ? parsed.actionJournal
        : base.actionJournal,
      'aj'
    ).slice(0, 150),
    matrixLogs: deduplicateById(
      Array.isArray(parsed.matrixLogs) && parsed.matrixLogs.length > 0
        ? parsed.matrixLogs
        : base.matrixLogs,
      'log'
    ).slice(0, 50),
    startupChecklist:
      parsed.startupChecklist && parsed.startupChecklist.dateKey === todayKey
        ? parsed.startupChecklist
        : {
            dateKey: todayKey,
            step1ScheduleConfirmed: false,
            step2FinancialPacingVerified: false,
            step3DailyWinLogged: false,
            step4WeeklyGovernanceVerified: false,
          },
    biometricCredentialId: parsed.biometricCredentialId || base.biometricCredentialId,
    biometricPin: parsed.biometricPin || base.biometricPin || '2027',
    pulledCalendarEvents: Array.isArray(parsed.pulledCalendarEvents)
      ? parsed.pulledCalendarEvents.filter(
          (ev) => new Date(ev.endIso || ev.startIso).getTime() >= Date.now() - 3600000
        )
      : [],
    lastCalendarPullTimestamp: parsed.lastCalendarPullTimestamp || '',
    calendarAnalysisSummary: parsed.calendarAnalysisSummary || '',
    aiReportOpinions: parsed.aiReportOpinions && typeof parsed.aiReportOpinions === 'object' ? parsed.aiReportOpinions : {},
    firedTriggerKeys: parsed.firedTriggerKeys && typeof parsed.firedTriggerKeys === 'object' ? parsed.firedTriggerKeys : {},
    lastDailyAnalysisDate: parsed.lastDailyAnalysisDate || '',
    lastActiveDateKey: parsed.lastActiveDateKey || parsed.dietGates?.lastCheckedDate || todayKey,
    lastGoogleFitSyncTime: parsed.lastGoogleFitSyncTime || '',
  };

  if (merged.lastActiveDateKey && merged.lastActiveDateKey !== todayKey) {
    return performDailyRollover(merged, todayKey);
  }
  return {
    ...merged,
    lastActiveDateKey: todayKey,
  };
}

export function useAppState() {
  const { success, error, alert, info, warning, showToast } = useToast();
  const [googleFitActivationModal, setGoogleFitActivationModal] = useState<{
    isOpen: boolean;
    enableUrl: string;
    projectId: string;
  } | null>(null);
  const [state, setState] = useState<AppState>(() => {
    if (typeof window === 'undefined') return initialAppState;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return normalizeHydratedState(parsed, initialAppState);
      }
    } catch {}
    return normalizeHydratedState({}, initialAppState);
  });

  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [focusedTarget, setFocusedTarget] = useState<NotificationTarget | null>(null);
  const [pendingCoachPrompt, setPendingCoachPrompt] = useState<string | null>(null);
  const [activeAlarmModal, setActiveAlarmModal] = useState<{
    title: string;
    body: string;
    time: string;
    geminiPrompt?: string;
  } | null>(null);

  const clearFocusedTarget = useCallback(() => {
    setFocusedTarget(null);
  }, []);

  const navigateToNotificationTarget = useCallback((target: NotificationTarget) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setActiveTab(target.tab);
    setFocusedTarget({ ...target });

    const scrollAttempt = (delay: number) => {
      setTimeout(() => {
        let el: HTMLElement | null = null;

        // 1. Priority: Specific Study Block element if studyBlockId is targeted
        if (target.studyBlockId) {
          if (target.studyBlockId !== 'first-active') {
            el = document.getElementById(`study-block-${target.studyBlockId}`);
          }
          if (!el) {
            el =
              (document.querySelector('[id^="study-block-"]') as HTMLElement | null) ||
              document.getElementById('mobility-mock-theory-logger');
          }
        }

        // 2. Specific Scheduled Task card if in Schedule Hub or Dashboard
        if (!el && target.taskId) {
          el = document.getElementById(`scheduled-task-${target.taskId}`);
        }

        // 3. Explicit sectionId
        if (!el && target.sectionId) {
          el = document.getElementById(target.sectionId);
        }

        // 4. Fallback to task card or section container
        if (!el && target.taskId) {
          el = document.getElementById('dashboard-tasks-alarms-hub');
        }

        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add(
            'ring-2',
            'ring-cyan-400',
            'ring-offset-2',
            'ring-offset-slate-950',
            'transition-all'
          );
          setTimeout(() => {
            el?.classList.remove(
              'ring-2',
              'ring-cyan-400',
              'ring-offset-2',
              'ring-offset-slate-950'
            );
          }, 3600);
        }
      }, delay);
    };

    scrollAttempt(120);
    scrollAttempt(380);
    scrollAttempt(700);
  }, []);

  // Listen for OS / Service Worker / In-App notification clicks and URL deep-link params
  useEffect(() => {
    const handleCustomClick = (e: Event) => {
      const customEvent = e as CustomEvent<NotificationTarget>;
      if (customEvent.detail) {
        navigateToNotificationTarget(customEvent.detail);
      }
    };

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'Synergy_NOTIFICATION_CLICK') {
        const resolved =
          event.data.target ||
          resolveNotificationTarget(event.data.tag, event.data.title);
        navigateToNotificationTarget(resolved);
      }
    };

    window.addEventListener('synergy-notification-click', handleCustomClick);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    // Check URL search parameters if opened directly from OS system tray notification
    try {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab') as TabId | null;
      if (tabParam) {
        const sectionParam = params.get('section') || undefined;
        const subTabParam = (params.get('subTab') as NotificationTarget['subTab']) || undefined;
        const panelParam =
          (params.get('panel') as NotificationTarget['openDashboardPanel']) || undefined;
        navigateToNotificationTarget({
          tab: tabParam,
          sectionId: sectionParam,
          subTab: subTabParam,
          openDashboardPanel: panelParam,
        });
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch {}

    return () => {
      window.removeEventListener('synergy-notification-click', handleCustomClick);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, [navigateToNotificationTarget]);

  // Firebase Auth & Cloud Sync States
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isCloudSyncing, setIsCloudSyncing] = useState<boolean>(false);
  const [lastCloudSync, setLastCloudSync] = useState<string | null>(null);
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialLoadRef = useRef<boolean>(true);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Sync state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  const forceHardSync = useCallback(async () => {
    if (!currentUser) return;
    setIsCloudSyncing(true);
    try {
      localStorage.removeItem(STORAGE_KEY);
      const remoteJson = await fetchUserStateFromCloud(currentUser.uid);
      if (remoteJson) {
        const parsedRemote = JSON.parse(remoteJson);
        setState((prev) => normalizeHydratedState(parsedRemote, prev));
        setLastCloudSync(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
      }
    } catch (err) {
      console.error('Failed to force sync:', err);
    } finally {
      setIsCloudSyncing(false);
    }
  }, [currentUser]);

  const importStateFromJson = useCallback((jsonString: string) => {
    try {
      const parsed = JSON.parse(jsonString);
      setState((prev) => normalizeHydratedState(parsed, prev));
      success('State Imported', 'Application state updated from backup.');
      return true;
    } catch (err) {
      console.error('Failed to import state:', err);
      error('Import Failed', 'Invalid backup format.');
      return false;
    }
  }, [setState, success, error]);

  // Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        initNotificationListener();
        try {
          setIsCloudSyncing(true);
          const remoteJson = await fetchUserStateFromCloud(user.uid);
          if (remoteJson) {
            const parsedRemote = JSON.parse(remoteJson);
            setState((prev) => normalizeHydratedState(parsedRemote, prev));
            setLastCloudSync(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
          }
        } catch (err) {
          console.warn('Could not restore cloud state:', err);
        } finally {
          setIsCloudSyncing(false);
          isInitialLoadRef.current = false;
        }
      } else {
        isInitialLoadRef.current = false;
      }
    });

    return () => unsubscribe();
  }, []);

  // Keep background worker provided with fresh Google Fit token on auth change
  useEffect(() => {
    if (currentUser) {
      getAccessToken().then((token) => {
        if (token) {
          googleFitSyncService.saveAuthTokenToWorker(token, currentUser.uid);
        }
      });
    }
  }, [currentUser]);

  // Debounced auto-save to Firestore when state changes & user is logged in
  useEffect(() => {
    if (!currentUser || isInitialLoadRef.current) return;

    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }

    syncTimeoutRef.current = setTimeout(async () => {
      try {
        setIsCloudSyncing(true);
        await saveUserStateToCloud(currentUser.uid, state);
        setLastCloudSync(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
      } catch (err) {
        console.warn('Cloud sync failed:', err);
      } finally {
        setIsCloudSyncing(false);
      }
    }, 30000); // 30 second debounce restored now that billing is enabled

    return () => {
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    };
  }, [state, currentUser]);

  // Periodic periodic backup to IndexedDB & Secondary Firestore (15 mins)
  useEffect(() => {
    if (!currentUser) return;
    
    const interval = setInterval(async () => {
      try {
        await performBackup(currentUser.uid, state);
      } catch (err) {
        console.error('Auto-backup failed:', err);
      }
    }, 15 * 60 * 1000);

    return () => clearInterval(interval);
  }, [currentUser, state]);

  // Sync audio/haptics settings to engines
  useEffect(() => {
    mobileAudio.enabled = state.audioEnabled;
    mobileHaptics.enabled = state.hapticsEnabled;
  }, [state.audioEnabled, state.hapticsEnabled]);

  // Periodic automatic reminder & designated-time notification / alarm evaluator
  useEffect(() => {
    if (!state.pushRemindersEnabled) return;

    const handleEval = () => {
      const currentToday = getTodayDateKey();
      if (stateRef.current.lastActiveDateKey && stateRef.current.lastActiveDateKey !== currentToday) {
        setState((prev) => performDailyRollover(prev, currentToday));
      }

      const currentState = stateRef.current;
      const res = mobileNotifications.evaluateAndTriggerAlerts(currentState);
      if (res.alarmTriggered) {
        setActiveAlarmModal({
          title: res.alarmTriggered.title,
          body: res.alarmTriggered.body,
          time: res.alarmTriggered.time,
          geminiPrompt: res.alarmTriggered.geminiPrompt,
        });
      }
    };

    const initialTimer = setTimeout(handleEval, 2000);
    // Rapid 30-second interval guarantees no scheduled time or task alarm is missed
    const interval = setInterval(handleEval, 30000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        handleEval();
      }
    };
    const handleFocus = () => handleEval();

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [state.pushRemindersEnabled, showToast]);

  // Periodic Synergy System Schedule Reconciliation (Conflict/Duplicate resolution)
  useEffect(() => {
    if (!currentUser || !state.notificationSettings.calendarAutoPullEnabled) return;

    const interval = setInterval(async () => {
      // @ts-ignore - we'll define this below
      reconcileAndAdjustSchedule();
    }, 45 * 60 * 1000); // Every 45 mins

    return () => clearInterval(interval);
  }, [currentUser, state.notificationSettings.calendarAutoPullEnabled, state.scheduledTasks]); // Dependencies to ensure it has latest state

  const triggerCelebration = useCallback((originX = 0.5, originY = 0.5, color = '#39ff14') => {
    mobileAudio.success();
    mobileHaptics.success();
    try {
      confetti({
        particleCount: 55,
        spread: 75,
        origin: { x: originX, y: originY },
        colors: [color, '#ffffff', '#06b6d4', '#8b5cf6'],
        disableForReducedMotion: true,
        zIndex: 10000,
      });
    } catch {}
  }, []);

  // Google Login action
  const handleGoogleLogin = useCallback(async () => {
    try {
      mobileAudio.click();
      mobileHaptics.tap();
      const user = await loginWithGoogle();
      setCurrentUser(user);
      mobileAudio.success();
      return user;
    } catch (error) {
      console.error('Google login error:', error);
      throw error;
    }
  }, []);

  const handleGoogleLogout = useCallback(async () => {
    mobileAudio.click();
    mobileHaptics.tap();
    await logoutUser();
    setCurrentUser(null);
    setLastCloudSync(null);
  }, []);

  const syncToCloudNow = useCallback(async () => {
    if (!currentUser) return false;
    setIsCloudSyncing(true);
    mobileAudio.click();
    mobileHaptics.tap();
    try {
      await saveUserStateToCloud(currentUser.uid, state);
      setLastCloudSync(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
      mobileAudio.success();
      return true;
    } catch {
      return false;
    } finally {
      setIsCloudSyncing(false);
    }
  }, [currentUser, state]);

  const forceLoadFromLocalStorage = useCallback(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setState((prev) => normalizeHydratedState(parsed, prev));
        success('Restored from Local Storage', 'State restored successfully.');
      } else {
        error('No Local Storage Data', 'No saved state found in local storage.');
      }
    } catch (e) {
      error('Failed to Restore', 'Could not parse local storage data.');
    }
  }, [success, error]);


  // Send report or prompt directly to Gemini Coach
  const sendToCoach = useCallback((prompt: string) => {
    mobileAudio.success();
    mobileHaptics.alert();
    setPendingCoachPrompt(prompt);
    setActiveTab('coach');
  }, []);

  const consumePendingCoachPrompt = useCallback(() => {
    const p = pendingCoachPrompt;
    setPendingCoachPrompt(null);
    return p;
  }, [pendingCoachPrompt]);

  // Work-Day vs Day-Off Override & Alarm Clock Controls
  const isWorkingToday = mobileNotifications.isTodayWorkDay(state);

  const setWorkDayOverride = useCallback(
    (mode: 'auto' | 'work-day' | 'day-off', targetDateKey?: string) => {
      mobileAudio.click();
      mobileHaptics.tap();
      const todayKey = getTodayDateKey();
      const dateKey = targetDateKey || todayKey;

      setState((prev) => {
        const nextDayOverrides = { ...(prev.dayOverrides || {}) };
        if (mode === 'auto') {
          delete nextDayOverrides[dateKey];
        } else {
          nextDayOverrides[dateKey] = mode;
        }

        const nextGlobalWorkDayOverride =
          dateKey === todayKey ? mode : prev.workDayOverride;

        const targetDateObj = new Date(dateKey + 'T12:00:00');
        const isTargetShiftDay = isShiftDayOfWeek(
          targetDateObj,
          nextGlobalWorkDayOverride,
          nextDayOverrides
        );

        const updatedShiftVectors = { ...(prev.dailyShiftVectors || {}) };
        const existingTarget = updatedShiftVectors[dateKey];
        updatedShiftVectors[dateKey] = existingTarget
          ? {
              ...existingTarget,
              isShiftDay: isTargetShiftDay,
              updatedAt: new Date().toISOString(),
            }
          : {
              dateKey,
              dayLabel: targetDateObj.toLocaleDateString('en-GB', { weekday: 'short' }),
              isShiftDay: isTargetShiftDay,
              v4_m1: dateKey === todayKey ? prev.dietGates.m1 : false,
              v4_m2: dateKey === todayKey ? prev.dietGates.m2 : false,
              v4_m3: dateKey === todayKey ? prev.dietGates.m3 : false,
              v5_decomp: false,
              v5_vilpa: false,
              v5_micro: false,
              updatedAt: new Date().toISOString(),
            };

        const nextLogs = (prev.dailyNutritionLogs || []).map((log) =>
          log.dateKey === dateKey
            ? {
                ...log,
                dayType: (isTargetShiftDay ? 'shift-day' : 'day-off') as 'shift-day' | 'day-off',
              }
            : log
        );

        return {
          ...prev,
          workDayOverride: nextGlobalWorkDayOverride,
          dayOverrides: nextDayOverrides,
          dailyShiftVectors: updatedShiftVectors,
          dailyNutritionLogs: nextLogs,
        };
      });
    },
    []
  );

  const setAnnualLeaveRange = useCallback((startDate: string, endDate: string) => {
    mobileAudio.success();
    mobileHaptics.tap();
    const todayKey = getTodayDateKey();

    setState((prev) => {
      const nextDayOverrides = { ...(prev.dayOverrides || {}) };
      const updatedShiftVectors = { ...(prev.dailyShiftVectors || {}) };
      let nextNutritionLogs = [...(prev.dailyNutritionLogs || [])];
      
      const current = new Date(startDate + 'T12:00:00');
      const end = new Date(endDate + 'T12:00:00');
      
      while (current <= end) {
        const y = current.getFullYear();
        const m = String(current.getMonth() + 1).padStart(2, '0');
        const d = String(current.getDate()).padStart(2, '0');
        const key = `${y}-${m}-${d}`;
        
        nextDayOverrides[key] = 'day-off';
        
        // Update shift vectors for this date
        const existingTarget = updatedShiftVectors[key];
        updatedShiftVectors[key] = existingTarget
          ? {
              ...existingTarget,
              isShiftDay: false,
              updatedAt: new Date().toISOString(),
            }
          : {
              dateKey: key,
              dayLabel: current.toLocaleDateString('en-GB', { weekday: 'short' }),
              isShiftDay: false,
              v4_m1: false,
              v4_m2: false,
              v4_m3: false,
              v5_decomp: false,
              v5_vilpa: false,
              v5_micro: false,
              updatedAt: new Date().toISOString(),
            };

        // Update nutrition logs for this date
        nextNutritionLogs = nextNutritionLogs.map((log) =>
          log.dateKey === key ? { ...log, dayType: 'day-off' } : log
        );

        current.setDate(current.getDate() + 1);
      }

      return { 
        ...prev, 
        dayOverrides: nextDayOverrides,
        dailyShiftVectors: updatedShiftVectors,
        dailyNutritionLogs: nextNutritionLogs
      };
    });
  }, []);

  const clearAllDayOverrides = useCallback(() => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({ 
      ...prev, 
      dayOverrides: {}, 
      workDayOverride: 'auto' 
    }));
  }, []);

  const triggerWorkDayAlarm = useCallback(
    (customTitle?: string, customBody?: string) => {
      const alarmTime = state.notificationSettings?.workDayAlarmTime || '23:15';
      const title = customTitle || `⏰ WORK-DAY ALARM CLOCK (${alarmTime})`;
      const body =
        customBody ||
        'Wake-up alarm active for your 01:00 AMXL shift! Ensure you are up at the planned time, drink 500ml water, and begin pre-shift dinner prep.';
      mobileAudio.startAlarmLoop(10000);
      mobileHaptics.alert();
      setActiveAlarmModal({
        title,
        body,
        time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        geminiPrompt:
          'Gemini Scheduled Action — Work-Day Wake-Up Alarm: Give me a crisp 60-second wake-up briefing, hydration check, and pre-shift focus checklist for my 01:00 AMXL shift.',
      });
    },
    [state.notificationSettings?.workDayAlarmTime]
  );

  const triggerManualNotificationCheck = useCallback(() => {
    mobileAudio.click();
    mobileHaptics.tap();
    const res = mobileNotifications.evaluateAndTriggerAlerts(state);
    if (res.alarmTriggered) {
      setActiveAlarmModal({
        title: res.alarmTriggered.title,
        body: res.alarmTriggered.body,
        time: res.alarmTriggered.time,
        geminiPrompt: res.alarmTriggered.geminiPrompt,
      });
    } else {
      info(res.summary);
    }
    return res;
  }, [state, info]);

  const testPushNotification = useCallback(
    async (title?: string, body?: string, explicitTarget?: NotificationTarget) => {
      mobileAudio.click();
      mobileHaptics.tap();
      await mobileNotifications.testPushNotification(title, body, explicitTarget);
    },
    []
  );

  const dismissWorkDayAlarm = useCallback((markAlarmTaskComplete = true) => {
    mobileAudio.stopAlarmLoop();
    mobileAudio.success();
    mobileHaptics.tap();
    setActiveAlarmModal(null);
    if (markAlarmTaskComplete) {
      setState((prev) => ({
        ...prev,
        scheduledTasks: (prev.scheduledTasks || []).map((t) =>
          t.id === 'task-work-alarm'
            ? {
                ...t,
                completed: true,
                completedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
              }
            : t
        ),
      }));
    }
  }, []);

  const snoozeWorkDayAlarm = useCallback(() => {
    mobileAudio.stopAlarmLoop();
    mobileAudio.click();
    mobileHaptics.tap();
    const currentModal = activeAlarmModal;
    setActiveAlarmModal(null);
    success('Alarm Snoozed (+5 Mins)', 'Alarm will re-trigger in 5 minutes.');
    setTimeout(() => {
      mobileAudio.startAlarmLoop(10000);
      mobileHaptics.alert();
      setActiveAlarmModal({
        title: currentModal?.title || '⏰ Snoozed Alarm Active',
        body: currentModal?.body || '5-minute snooze completed. Execute scheduled protocol now!',
        time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        geminiPrompt: currentModal?.geminiPrompt,
      });
    }, 5 * 60 * 1000);
  }, [activeAlarmModal, success]);

  // Pull Live Google Calendar Events & Automatically Create Tasks, Alarms & AI Analysis
  const [isPullingCalendar, setIsPullingCalendar] = useState(false);

  const pullAndAnalyzeGoogleCalendar = useCallback(async () => {
    setIsPullingCalendar(true);
    mobileAudio.click();
    mobileHaptics.tap();
    try {
      const events = await pullGoogleCalendarEvents(14);
      const nowStamp = new Date().toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });

      const conflicts = events.filter(
        (e) => e.shiftConflictType && e.shiftConflictType !== 'none'
      );

      // --- AUTOMATED ANNUAL LEAVE DETECTION ---
      const alKeywords = ['annual leave', 'holiday', 'vacation', 'al ', ' al', '[al]'];
      const alEvents = events.filter(ev => 
        alKeywords.some(kw => ev.summary.toLowerCase().includes(kw))
      );

      const summaryText =
        events.length === 0
          ? `Google Calendar Live Sync (${nowStamp}): 0 upcoming events found in the next 14 days. Your AMXL shift (01:00–11:30) and recovery sleep windows (14:00–20:30) have 100% clear runway.`
          : `Google Calendar Live Sync (${nowStamp}): Pulled ${events.length} upcoming event(s) over the next 14 days. ${
              alEvents.length > 0 ? `detected ${alEvents.length} Annual Leave entry(s). ` : ''
            }${
              conflicts.length > 0
                ? `⚠️ Detected ${conflicts.length} potential overlap(s) with Mon–Thu shift/sleep windows (${conflicts.map((c) => c.summary).join(', ')}). Automated prep alarms & adjusted recovery tasks have been created.`
                : 'Zero shift or sleep window conflicts detected. Automated prep tasks and alarms have been linked to your schedule.'
            }`;

      setState((prev) => {
        const existingIds = new Set((prev.scheduledTasks || []).map((t) => t.id));
        const newCalendarTasks: DailyWeeklyTaskItem[] = [];
        const nextDayOverrides = { ...(prev.dayOverrides || {}) };
        const updatedShiftVectors = { ...(prev.dailyShiftVectors || {}) };
        let nextNutritionLogs = [...(prev.dailyNutritionLogs || [])];

        // Process Annual Leave first
        alEvents.forEach(al => {
          const start = new Date(al.startIso);
          const end = new Date(al.endIso || al.startIso);
          // Loop through all days of the holiday
          const current = new Date(start);
          while (current <= end) {
            const y = current.getFullYear();
            const m = String(current.getMonth() + 1).padStart(2, '0');
            const d = String(current.getDate()).padStart(2, '0');
            const key = `${y}-${m}-${d}`;
            
            nextDayOverrides[key] = 'day-off';

            // Update shift vectors for this date
            const existingTarget = updatedShiftVectors[key];
            updatedShiftVectors[key] = existingTarget
              ? {
                  ...existingTarget,
                  isShiftDay: false,
                  updatedAt: new Date().toISOString(),
                }
              : {
                  dateKey: key,
                  dayLabel: current.toLocaleDateString('en-GB', { weekday: 'short' }),
                  isShiftDay: false,
                  v4_m1: false,
                  v4_m2: false,
                  v4_m3: false,
                  v5_decomp: false,
                  v5_vilpa: false,
                  v5_micro: false,
                  updatedAt: new Date().toISOString(),
                };

            // Update nutrition logs for this date
            nextNutritionLogs = nextNutritionLogs.map((log) =>
              log.dateKey === key ? { ...log, dayType: 'day-off' } : log
            );

            current.setDate(current.getDate() + 1);
          }
        });

        const todayKey = getTodayDateKey();
        const upcomingEvents = events.filter(
          (ev) => new Date(ev.endIso || ev.startIso).getTime() >= Date.now() - 5 * 60000
        );

        upcomingEvents.slice(0, 10).forEach((ev) => {
          const taskId = `task-gcal-${ev.id.slice(0, 14)}`;
          if (existingIds.has(taskId)) return;

          const startObj = new Date(ev.startIso);
          const eventDateKey = `${startObj.getFullYear()}-${String(startObj.getMonth() + 1).padStart(2, '0')}-${String(startObj.getDate()).padStart(2, '0')}`;
          // Set alarm/prep time 15 mins prior to event start (or 09:00 for all-day events)
          const prepObj = ev.isAllDay
            ? new Date(new Date(ev.startIso).setHours(9, 0, 0, 0))
            : new Date(startObj.getTime() - 15 * 60000);
          const dueHHMM = `${String(prepObj.getHours()).padStart(2, '0')}:${String(
            prepObj.getMinutes()
          ).padStart(2, '0')}`;
          const dateLabel = new Date(ev.startIso).toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          });

          const linkedTab: TabId = ev.inferredVector?.includes('Property')
            ? 'property'
            : ev.inferredVector?.includes('Mobility')
            ? 'driving'
            : ev.inferredVector?.includes('Conditioning') || ev.inferredVector?.includes('Nutrition')
            ? 'health'
            : 'dashboard';

          newCalendarTasks.push({
            id: taskId,
            title: `📅 [GCal] ${ev.summary}`,
            description: `${
              ev.description ? `${ev.description} · ` : ''
            }${ev.location ? `Location: ${ev.location} · ` : ''}${
              ev.shiftConflictType && ev.shiftConflictType !== 'none'
                ? `⚠️ Shift/Sleep Conflict (${ev.shiftConflictType}) — Adjust recovery sleep window accordingly.`
                : 'Synced from Google Calendar with 15-min pre-event alarm.'
            }`,
            cadence: 'daily',
            dayScope: 'all',
            dueTime: dueHHMM,
            dueDayLabel: dateLabel,
            targetDateKey: eventDateKey,
            category: 'alarm',
            completed: false,
            isAlarmClock: true,
            linkedTab,
            aiSuggested: true,
            aiReasoning: `Automatically created from Google Calendar event "${ev.summary}" (${dateLabel}).`,
            sourceReportType: 'Google Calendar Live Pull',
            geminiActionPrompt: `Google Calendar Event Analysis: Help me prepare for "${ev.summary}" on ${dateLabel} at ${dueHHMM} and optimize my shift/sleep schedule around it.`,
          });
        });

        const journalItem: ActionJournalItem = {
          id: `act-gcal-pull-${Date.now()}`,
          timestamp: nowStamp,
          dateKey: todayKey,
          vector: 'TASKS',
          category: 'Google Calendar Live Pull & Task Creation',
          title: `Pulled ${upcomingEvents.length} Google Calendar Events & Created ${newCalendarTasks.length} Tasks/Alarms`,
          detail: summaryText,
          metricsSnapshot: `Events: ${upcomingEvents.length} · New Tasks: ${newCalendarTasks.length} · Conflicts: ${conflicts.length}`,
        };

        return {
          ...prev,
          dayOverrides: nextDayOverrides,
          dailyShiftVectors: updatedShiftVectors,
          dailyNutritionLogs: nextNutritionLogs,
          pulledCalendarEvents: upcomingEvents,
          lastCalendarPullTimestamp: nowStamp,
          calendarAnalysisSummary: summaryText,
          scheduledTasks: deduplicateAndPruneTasks(
            [...newCalendarTasks, ...(prev.scheduledTasks || [])],
            todayKey
          ),
          actionJournal: [journalItem, ...(prev.actionJournal || []).slice(0, 149)],
        };
      });

      mobileAudio.success();
      success(
        'Google Calendar Pulled & Analyzed',
        `Synced ${events.length} event(s) and created automated tasks, alarms & schedule analysis.`
      );
      return events;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not pull Google Calendar events';
      error('Google Calendar Sync', msg);
      throw err;
    } finally {
      setIsPullingCalendar(false);
    }
  }, [success, error]);

  /**
   * Automatically reconcile Google Calendar & Tasks:
   * 1. Remove duplicates (same title/time)
   * 2. Reschedule conflicts (moving events out of shift/sleep windows)
   * 3. Re-sync tasks
   */
  const reconcileAndAdjustSchedule = useCallback(async () => {
    if (!currentUser || !state.notificationSettings.calendarAutoPullEnabled) return;

    try {
      const events = await pullGoogleCalendarEvents(14);
      if (events.length === 0) return;

      const now = new Date();
      const todayKey = getTodayDateKey();

      // --- DUPLICATE REMOVAL ---
      const seen = new Map<string, string>(); // key -> id
      const duplicatesToDelete: string[] = [];

      events.forEach((ev) => {
        const key = `${ev.summary}|${ev.startIso}|${ev.endIso}`;
        if (seen.has(key)) {
          duplicatesToDelete.push(ev.id);
        } else {
          seen.set(key, ev.id);
        }
      });

      for (const id of duplicatesToDelete) {
        await deleteGoogleCalendarEvent(id);
      }

      // --- CONFLICT RESOLUTION (Rescheduling) ---
      let adjustmentCount = 0;
      for (const ev of events) {
        // Skip if we just deleted it as a duplicate
        if (duplicatesToDelete.includes(ev.id)) continue;

        if (ev.shiftConflictType && ev.shiftConflictType !== 'none') {
          const start = new Date(ev.startIso);
          const end = new Date(ev.endIso || ev.startIso);
          const duration = end.getTime() - start.getTime();

          // Rule: Move to first available 'safe' slot on that same day
          // Shift conflict (01:00-11:30) -> Move to 12:15 (Post-shift recovery meal window start)
          // Sleep conflict (14:00-20:30) -> Move to 21:15 (Post-wake dinner prep window start)
          let targetHour = 12;
          let targetMin = 15;

          if (ev.shiftConflictType === 'sleep-window') {
            targetHour = 21;
            targetMin = 15;
          }

          const newStart = new Date(start);
          newStart.setHours(targetHour, targetMin, 0, 0);
          const newEnd = new Date(newStart.getTime() + duration);

          await patchGoogleCalendarEvent(ev.id, {
            start: { dateTime: newStart.toISOString() },
            end: { dateTime: newEnd.toISOString() },
            description: `${ev.description || ''}\n\n[Synergy System // AUTO-ADJUSTED]: Rescheduled to avoid ${ev.shiftConflictType.replace('-', ' ')} conflict with your life System.`,
          });
          adjustmentCount++;
        }
      }

      // --- TASK RE-SYNC & DUPLICATE REMOVAL ---
      const { removedCount: taskDuplicatesRemoved } = await reconcileGoogleTasks();
      const { syncedCount } = await syncTasksToGoogleTasks(state);

      if (adjustmentCount > 0 || duplicatesToDelete.length > 0 || taskDuplicatesRemoved > 0) {
        // Update local state to reflect changes silently (no notification spam)
        pullAndAnalyzeGoogleCalendar();
      }
    } catch (err) {
      console.error('Synergy System Reconciliation Error:', err);
    }
  }, [currentUser, state, pullAndAnalyzeGoogleCalendar]);


  // Generate Live AI Report & Opinion across all logs, reflections, meals, workouts & audits
  const [isGeneratingAiReport, setIsGeneratingAiReport] = useState(false);

  const generateLiveAiReportOpinion = useCallback(
    async (cadence: ReportCadence): Promise<AiComprehensiveReportData> => {
      setIsGeneratingAiReport(true);
      mobileAudio.click();
      mobileHaptics.tap();
      try {
        const localReport = buildComprehensiveAiReport(state, cadence);
        const resp = await fetch('/api/generate-ai-report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ appState: state, cadence }),
        });

        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          throw new Error(
            data?.error ||
              `Gemini AI report request failed (HTTP ${resp.status}). Check GEMINI_API_KEY in Settings > Secrets.`
          );
        }

        if (!data.executiveOpinion) {
          throw new Error('Gemini returned an incomplete report response. Please try again.');
        }

        const merged: AiComprehensiveReportData = {
          ...localReport,
          executiveOpinion: data.executiveOpinion,
          reflectionsAnalysis: data.reflectionsAnalysis || localReport.reflectionsAnalysis,
          mealsAndNutritionAnalysis:
            data.mealsAndNutritionAnalysis || localReport.mealsAndNutritionAnalysis,
          logsAndAuditsAnalysis:
            data.logsAndAuditsAnalysis || localReport.logsAndAuditsAnalysis,
          calendarEventsSummary:
            data.calendarEventsSummary || localReport.calendarEventsSummary,
          actionableRecommendations:
            Array.isArray(data.actionableRecommendations) &&
            data.actionableRecommendations.length > 0
              ? data.actionableRecommendations
              : localReport.actionableRecommendations,
        };
        setState((prev) => ({
          ...prev,
          aiReportOpinions: {
            ...(prev.aiReportOpinions || {}),
            [cadence]: merged,
          },
        }));
        mobileAudio.success();
        return merged;
      } finally {
        setIsGeneratingAiReport(false);
      }
    },
    [state]
  );

  // Download Beautifully Styled Multi-Page PDF Report
  const downloadReportAsPdf = useCallback(
    (cadence: ReportCadence, customReport?: AiComprehensiveReportData) => {
      mobileAudio.success();
      mobileHaptics.tap();
      const synth = generateSynthesizedReport(state, cadence);
      const aiReport =
        customReport ||
        state.aiReportOpinions?.[cadence] ||
        buildComprehensiveAiReport(state, cadence);
      const filename = `Synergy System-${cadence.toUpperCase()}-AI-Report-${synth.cycleKey}.pdf`;
      downloadStyledReportPdf(filename, state, cadence, synth, aiReport);
      success(
        'PDF Report Downloaded',
        `Saved ${filename} with full AI opinion, reflections, meals, and logs analysis.`
      );
    },
    [state, success]
  );

  // Save Beautifully Styled Multi-Page PDF Report Directly to Google Drive
  const saveReportPdfToGoogleDrive = useCallback(
    async (cadence: ReportCadence, customReport?: AiComprehensiveReportData) => {
      mobileAudio.click();
      mobileHaptics.tap();
      const synth = generateSynthesizedReport(state, cadence);
      const aiReport =
        customReport ||
        state.aiReportOpinions?.[cadence] ||
        buildComprehensiveAiReport(state, cadence);
      const filename = `Synergy System-${cadence.toUpperCase()}-AI-Report-${synth.cycleKey}.pdf`;
      const pdfBlob = generateStyledReportPdfBlob(state, cadence, synth, aiReport);
      const uploaded = await uploadBlobToGoogleDrive(filename, pdfBlob, 'application/pdf');
      mobileAudio.success();
      success(
        'PDF Saved to Google Drive',
        `Uploaded ${filename} directly to your Google Drive.`
      );
      return uploaded;
    },
    [state, success]
  );

  const addXP = useCallback((amount: number, reason: string) => {
    setState((prev) => {
      const nextXP = (prev.userXP || 0) + amount;
      const nextLevel = Math.floor(nextXP / 1000) + 1;
      const leveledUp = nextLevel > (prev.userLevel || 1);
      
      const nextAchievements = [...(prev.achievements || [])];
      const checkAndAdd = (id: string, _achTitle: string) => {
        if (!nextAchievements.includes(id)) {
          nextAchievements.push(id);
          setTimeout(() => {
            mobileAudio.success();
          }, 1500);
        }
      };

      if (leveledUp) {
        setTimeout(() => {
          triggerCelebration(0.5, 0.3, '#fbbf24');
          mobileAudio.success();
        }, 500);
      }

      // Achievement Triggers
      if (nextLevel >= 5) checkAndAdd('lvl-5', 'System Elite (Level 5)');
      if (prev.waterGlasses >= 10) checkAndAdd('hydro-master', 'Hydration Sovereign');
      if (prev.vilpaCount >= 12) checkAndAdd('vilpa-ace', 'Altitude Specialist');
      if (prev.depositCapital >= 15000) checkAndAdd('capital-shield', 'Deposit Guardian');

      const newLogId = makeUniqueId('log');
      const nextLogs = prependWithUniqueId(
        prev.matrixLogs,
        { 
          id: newLogId, 
          msg: `${reason}: +${amount} XP`, 
          time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), 
          type: (amount >= 100 ? 'success' : 'info') as 'success' | 'info' | 'warn' 
        },
        50
      );

      const actionEntry: ActionJournalItem = {
        id: makeUniqueId('act-xp'),
        timestamp: new Date().toLocaleString('en-GB', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        dateKey: getTodayDateKey(),
        vector: reason.toLowerCase().includes('hydration') || reason.toLowerCase().includes('nutrition')
          ? 'V04'
          : reason.toLowerCase().includes('vilpa') || reason.toLowerCase().includes('workout')
          ? 'V05'
          : reason.toLowerCase().includes('emergency') || reason.toLowerCase().includes('deposit')
          ? 'V01'
          : reason.toLowerCase().includes('reflection')
          ? 'REPORTS'
          : 'ALL',
        category: reason,
        title: `${reason} (+${amount} XP)`,
        detail: `Action logged and synchronized into telemetry System. Total XP: ${nextXP} (Level ${nextLevel}).`,
      };

      return {
        ...prev,
        userXP: nextXP,
        userLevel: nextLevel,
        achievements: nextAchievements,
        matrixLogs: nextLogs,
        actionJournal: prependWithUniqueId(prev.actionJournal, actionEntry, 150),
      };
    });
  }, [triggerCelebration]);

  // Scheduled Daily Tasks & Weekly/Monthly Actions CRUD
  const toggleScheduledTask = useCallback(
    (taskId: string, e?: React.MouseEvent) => {
      let rectX = 0.5;
      let rectY = 0.5;
      if (e?.currentTarget) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        rectX = (rect.left + rect.width / 2) / window.innerWidth;
        rectY = (rect.top + rect.height / 2) / window.innerHeight;
      }

      setState((prev) => {
        const tasks = prev.scheduledTasks || initialScheduledTasks;
        const target = tasks.find((t) => t.id === taskId);
        const nextCompleted = target ? !target.completed : true;
        if (nextCompleted) {
          triggerCelebration(rectX, rectY, '#39ff14');
        } else {
          mobileAudio.click();
          mobileHaptics.tap();
        }
        const actionEntry: ActionJournalItem = {
          id: makeUniqueId('act-task'),
          timestamp: new Date().toLocaleString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }),
          dateKey: getTodayDateKey(),
          vector: 'TASKS',
          category: nextCompleted ? 'Task Completed ✓' : 'Task Reopened',
          title: `${nextCompleted ? 'Completed' : 'Reopened'}: ${target?.title || taskId}`,
          detail: `${target?.description || ''} (${target?.cadence || 'daily'} · ${target?.dueTime || ''})`,
        };
        return {
          ...prev,
          scheduledTasks: tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  completed: nextCompleted,
                  completedAt: nextCompleted
                    ? new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
                    : undefined,
                }
              : t
          ),
          actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
        };
      });
    },
    [triggerCelebration]
  );

  const updateScheduledTaskTime = useCallback((taskId: string, dueTime: string) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({
      ...prev,
      scheduledTasks: (prev.scheduledTasks || initialScheduledTasks).map((t) =>
        t.id === taskId ? { ...t, dueTime } : t
      ),
    }));
  }, []);

  const addCustomScheduledTask = useCallback(
    (newTask: Omit<DailyWeeklyTaskItem, 'id' | 'completed'>) => {
      mobileAudio.success();
      mobileHaptics.tap();
      const todayKey = getTodayDateKey();
      const item: DailyWeeklyTaskItem = {
        ...newTask,
        id: makeUniqueId('task-custom'),
        completed: false,
        targetDateKey:
          newTask.targetDateKey ||
          (newTask.cadence === 'daily' && newTask.aiSuggested ? todayKey : undefined),
      };
      setState((prev) => ({
        ...prev,
        scheduledTasks: deduplicateAndPruneTasks(
          [item, ...(prev.scheduledTasks || initialScheduledTasks)],
          todayKey
        ),
      }));
      return item;
    },
    []
  );

  const deleteScheduledTask = useCallback((taskId: string) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({
      ...prev,
      scheduledTasks: (prev.scheduledTasks || []).filter((t) => t.id !== taskId),
    }));
  }, []);

  const resetScheduledTasks = useCallback((cadenceFilter?: 'daily' | 'weekly' | 'monthly' | 'all') => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({
      ...prev,
      scheduledTasks: (prev.scheduledTasks || initialScheduledTasks).map((t) =>
        !cadenceFilter || cadenceFilter === 'all' || t.cadence === cadenceFilter
          ? { ...t, completed: false, completedAt: undefined }
          : t
      ),
    }));
  }, []);

  const performDailySystemAnalysis = useCallback(async () => {
    if (!currentUser) return;
    const todayKey = getTodayDateKey();
    if (state.lastDailyAnalysisDate === todayKey) return;

    try {
      // 1. Analyze Drift
      const driftResp = await fetch('/api/ai/analyze-drift', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appState: state }),
      });
      
      if (driftResp.ok) {
        await driftResp.json();
      }

      // 2. AI Suggested Tasks (update suggestions & pinned tasks without polluting scheduledTasks with duplicate daily alarms)
      const tasksResp = await fetch('/api/suggest-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appState: state }),
      });

      if (tasksResp.ok) {
        const tasksData = await tasksResp.json();
        if (tasksData && Array.isArray(tasksData.tasks) && tasksData.tasks.length > 0) {
          const normalized = tasksData.tasks.map((item: any, idx: number) => ({
            id: item.id || `ai-sug-${todayKey}-${idx}`,
            title: item.title,
            description: item.description,
            cadence: 'daily' as const,
            dayScope: 'all' as const,
            dueTime: '12:00',
            dueDayLabel: 'Every Day',
            targetDateKey: todayKey,
            category: 'daily-check' as const,
            linkedTab: 'analytics' as TabId,
            geminiActionPrompt: `Help me execute "${item.title}" based on my recent reports and analytics.`,
            aiReasoning: 'Automated daily System analysis synthesis.',
            sourceReportType: 'Gemini AI Report Synthesis',
            priority: (['critical', 'high', 'recommended'].includes(item.priority?.toLowerCase())
              ? item.priority.toLowerCase()
              : 'high') as 'critical' | 'high' | 'recommended',
          }));

          setState((prev) => ({
            ...prev,
            pinnedDashboardTasks: normalized.slice(0, 3).map((sug: any) => ({
              ...sug,
              completed: false,
              aiSuggested: true,
            })),
            lastAiSuggestedActions: {
              analysisSummary:
                'AI Strategist synthesized these high-priority actions from your latest telemetry.',
              suggestions: normalized,
            },
          }));
        }
      }

      // 3. Reconcile Schedule (Calendar/Google Tasks)
      await reconcileAndAdjustSchedule();

      // 4. Update Analysis Timestamp
      setState((prev) => ({
        ...prev,
        lastDailyAnalysisDate: todayKey,
      }));
    } catch (err) {
      console.error('Synergy System Daily Analysis Error:', err);
    }
  }, [currentUser, state, reconcileAndAdjustSchedule]);

  // Trigger daily automated analysis
  useEffect(() => {
    const today = getTodayDateKey();
    if (currentUser && state.lastDailyAnalysisDate !== today) {
      // Small delay to ensure state is hydrated and initial logic settled
      const timer = setTimeout(() => {
        performDailySystemAnalysis();
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [currentUser, state.lastDailyAnalysisDate, performDailySystemAnalysis]);

  // 1-Tap Monzo Flex Payoff & Reallocation Engine (£200/mo worked out as £46.16/wk taken from Personal Bills Pot)
  const handleMonzoFlexPayoff = useCallback(
    (cleared: boolean, customMonthly?: number) => {
      const todayStr = new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      const monthlyAmount = customMonthly || (state.personalBills['Monzo Flex'] > 0 ? state.personalBills['Monzo Flex'] : 200);
      const weeklyDebtAmount = Math.round((monthlyAmount / 4.333) * 100) / 100; // £46.16/wk for £200/mo
      if (cleared) {
        triggerCelebration(0.5, 0.5, '#f43f5e');
        mobileAudio.success();
      } else {
        mobileAudio.click();
        mobileHaptics.tap();
      }

      setState((prev) => {
        const nextPaidOff = { ...(prev.paidOffDebts || {}) };
        const nextPersonalBills = { ...prev.personalBills };
        const nextPots = { ...prev.pots };

        const isHouseSec = Boolean(
          (prev.houseBuyingSteps.hb6 || prev.goalsChecklists.g1.s4) &&
            (prev.currentLifecycleStage === 'stage3_house_with_car' ||
              prev.currentLifecycleStage === 'stage4_long_term_wealth')
        );

        const wasAlreadyCleared =
          Boolean(prev.monzoFlexClearedThisMonth) || Boolean(nextPaidOff['Monzo Flex']);

        if (cleared && !wasAlreadyCleared) {
          nextPaidOff['Monzo Flex'] = {
            originalMonthly: monthlyAmount,
            paidOffAt: todayStr,
            category: 'flex',
          };
          nextPersonalBills['Monzo Flex'] = 0;

          // Deduct weekly debt from Personal Bills Pot so it flows directly to Joint Surplus / House Deposit
          if (!isHouseSec) {
            const currentPersonalBillsPot = nextPots['Personal Bills Pot'] ?? 139;
            nextPots['Personal Bills Pot'] = Math.max(
              15,
              Math.round((currentPersonalBillsPot - weeklyDebtAmount) * 100) / 100
            );
          }
        } else if (!cleared && wasAlreadyCleared) {
          const restoredMonthly = nextPaidOff['Monzo Flex']?.originalMonthly || monthlyAmount || 200;
          const restoredWeekly = Math.round((restoredMonthly / 4.333) * 100) / 100;
          delete nextPaidOff['Monzo Flex'];
          nextPersonalBills['Monzo Flex'] = restoredMonthly;

          // Restore weekly debt to Personal Bills Pot
          if (!isHouseSec) {
            const currentPersonalBillsPot = nextPots['Personal Bills Pot'] ?? 92.53;
            nextPots['Personal Bills Pot'] =
              Math.round((currentPersonalBillsPot + restoredWeekly) * 100) / 100;
          }
        }

        const actionEntry: ActionJournalItem = {
          id: makeUniqueId('act-monzo'),
          timestamp: new Date().toLocaleString('en-GB'),
          dateKey: getTodayDateKey(),
          vector: 'V06',
          category: cleared ? 'Monzo Flex Cleared & Reallocated' : 'Monzo Flex Reopened',
          title: cleared
            ? `Monzo Flex (£${monthlyAmount}/mo) Paid Off & Reallocated`
            : `Monzo Flex (£${monthlyAmount}/mo) Reopened`,
          detail: cleared
            ? `Cleared Monzo Flex (£${monthlyAmount}/mo). Worked out as £${weeklyDebtAmount.toFixed(2)}/wk taken off Personal Bills Pot (reduced to £${nextPots['Personal Bills Pot']}/wk), increasing Joint Surplus straight into £25k House Deposit!`
            : `Reopened Monzo Flex (£${monthlyAmount}/mo). Restored £${weeklyDebtAmount.toFixed(2)}/wk back into Personal Bills Pot.`,
          metricsSnapshot: `Personal Bills Pot: £${nextPots['Personal Bills Pot']}/wk (Freed: £${weeklyDebtAmount.toFixed(2)}/wk)`,
        };

        return {
          ...prev,
          monzoFlexClearedThisMonth: cleared,
          monzoFlexLastClearedDate: cleared ? todayStr : prev.monzoFlexLastClearedDate,
          paidOffDebts: nextPaidOff,
          personalBills: nextPersonalBills,
          pots: nextPots,
          goalsChecklists: {
            ...prev.goalsChecklists,
            g6: {
              ...prev.goalsChecklists.g6,
              s2: cleared,
            },
          },
          actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
        };
      });
    },
    [triggerCelebration]
  );

  const markMonzoFlexCleared = useCallback(
    (cleared: boolean, customMonthly?: number) => {
      handleMonzoFlexPayoff(cleared, customMonthly);
    },
    [handleMonzoFlexPayoff]
  );

  // Joint Account Secondary Allocations: Emergency Fund & Furniture Vault Handlers
  const toggleJointEmergencyFund = useCallback((excluded?: boolean) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => {
      const nextExcluded = excluded !== undefined ? excluded : !prev.emergencyFundExcluded;
      const actionEntry: ActionJournalItem = {
        id: makeUniqueId('act-ef-toggle'),
        timestamp: new Date().toLocaleString('en-GB'),
        dateKey: getTodayDateKey(),
        vector: 'V01',
        category: nextExcluded
          ? 'Emergency Fund Joint Allocation Paused'
          : 'Emergency Fund Joint Allocation Included',
        title: nextExcluded
          ? 'Emergency Fund Paused from Joint Account'
          : 'Emergency Fund Included in Joint Account',
        detail: nextExcluded
          ? 'Excluded Emergency Fund contribution from joint account. 100% of joint surplus now flows into £25k House Deposit sprint (Priority #1).'
          : `Included £${prev.emergencyFundJointWeekly ?? 45}/wk joint contribution towards £3,000 Emergency Shield funded from joint account.`,
      };
      return {
        ...prev,
        emergencyFundExcluded: nextExcluded,
        actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
      };
    });
  }, []);

  const updateJointEmergencyFundWeekly = useCallback(
    (totalWeekly: number, userShare?: number, husbandShare?: number) => {
      mobileAudio.click();
      mobileHaptics.tap();
      setState((prev) => {
        const tot = Math.max(0, totalWeekly);
        const uShare =
          userShare !== undefined ? userShare : Math.round(tot * 0.677 * 100) / 100;
        const hShare =
          husbandShare !== undefined ? husbandShare : Math.round((tot - uShare) * 100) / 100;
        return {
          ...prev,
          emergencyFundJointWeekly: tot,
          emergencyFundUserWeekly: uShare,
          emergencyFundHusbandWeekly: hShare,
        };
      });
    },
    []
  );

  const bankJointEmergencyFundWeekly = useCallback(() => {
    mobileAudio.success();
    mobileHaptics.success();
    setState((prev) => {
      const weekly = prev.emergencyFundJointWeekly ?? 45;
      const nextBal = (prev.emergencyFund || 0) + weekly;
      const actionEntry: ActionJournalItem = {
        id: makeUniqueId('act-ef-bank'),
        timestamp: new Date().toLocaleString('en-GB'),
        dateKey: getTodayDateKey(),
        vector: 'V01',
        category: 'Joint Emergency Fund Contribution Banked',
        title: `Banked +£${weekly} to Emergency Fund from Joint Account`,
        detail: `Transferred +£${weekly} from Joint Account (You: £${prev.emergencyFundUserWeekly ?? 30.5} | Husband: £${prev.emergencyFundHusbandWeekly ?? 14.5}) into £3k Emergency Shield.`,
        metricsSnapshot: `Emergency Shield: £${nextBal.toLocaleString()} / £${(prev.emergencyFundTarget || 3000).toLocaleString()}`,
      };
      return {
        ...prev,
        emergencyFund: nextBal,
        actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
      };
    });
  }, []);

  const togglePersonalFurnitureVault = useCallback((excluded?: boolean) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => {
      const nextExcluded = excluded !== undefined ? excluded : !prev.furnitureVaultExcluded;
      const weekly = prev.furnitureVaultPersonalWeekly ?? prev.furnitureVaultJointWeekly ?? 35;
      const actionEntry: ActionJournalItem = {
        id: makeUniqueId('act-fv-toggle'),
        timestamp: new Date().toLocaleString('en-GB'),
        dateKey: getTodayDateKey(),
        vector: 'V01',
        category: nextExcluded
          ? 'Furniture Vault Weekly Pot Paused'
          : 'Furniture Vault Weekly Pot Included',
        title: nextExcluded
          ? 'Furniture Vault Paused from Weekly Pots'
          : 'Furniture Vault Included in Weekly Pots',
        detail: nextExcluded
          ? 'Adjusted Furniture Vault weekly pot to £0/wk (paused).'
          : `Adjusted Furniture Vault weekly pot to £${weekly}/wk towards £3,000 target.`,
      };
      return {
        ...prev,
        furnitureVaultExcluded: nextExcluded,
        pots: {
          ...prev.pots,
          'Furniture Vault': nextExcluded ? 0 : weekly,
        },
        actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
      };
    });
  }, []);

  const togglePersonalCarVault = useCallback((excluded?: boolean) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => {
      const nextExcluded = excluded !== undefined ? excluded : !prev.carVaultExcluded;
      const weekly = prev.carVaultPersonalWeekly ?? 35;
      const actionEntry: ActionJournalItem = {
        id: makeUniqueId('act-cv-toggle'),
        timestamp: new Date().toLocaleString('en-GB'),
        dateKey: getTodayDateKey(),
        vector: 'V01',
        category: nextExcluded
          ? 'Car Vault Weekly Pot Paused'
          : 'Car Vault Weekly Pot Included',
        title: nextExcluded
          ? 'Car Vault Paused from Weekly Pots'
          : 'Car Vault Included in Weekly Pots',
        detail: nextExcluded
          ? 'Adjusted Car Vault weekly pot to £0/wk (paused).'
          : `Adjusted Car Vault weekly pot to £${weekly}/wk towards £3,000 target.`,
      };
      const nextPots: Record<string, number> = {
        ...prev.pots,
        'Car Vault': nextExcluded ? 0 : weekly,
      };
      delete nextPots['Car Vault (Active in Jan)'];
      return {
        ...prev,
        carVaultExcluded: nextExcluded,
        pots: nextPots,
        actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
      };
    });
  }, []);

  const updatePersonalCarVaultWeekly = useCallback(
    (totalWeekly: number) => {
      mobileAudio.click();
      mobileHaptics.tap();
      setState((prev) => {
        const tot = Math.max(0, totalWeekly);
        const nextPots: Record<string, number> = {
          ...prev.pots,
          'Car Vault': prev.carVaultExcluded ? 0 : tot,
        };
        delete nextPots['Car Vault (Active in Jan)'];
        return {
          ...prev,
          carVaultPersonalWeekly: tot,
          pots: nextPots,
        };
      });
    },
    []
  );

  const bankPersonalCarVaultWeekly = useCallback(() => {
    mobileAudio.success();
    mobileHaptics.success();
    setState((prev) => {
      const weekly = prev.carVaultPersonalWeekly ?? 35;
      const currentBal = prev.carVaultBalance ?? (prev.pots['Car Vault (Active in Jan)'] || 0);
      const nextBal = currentBal + weekly;
      const target = prev.carVaultTarget || 3000;
      const actionEntry: ActionJournalItem = {
        id: makeUniqueId('act-cv-bank'),
        timestamp: new Date().toLocaleString('en-GB'),
        dateKey: getTodayDateKey(),
        vector: 'V01',
        category: 'Personal Car Vault Contribution Banked',
        title: `Banked +£${weekly} to Car Vault from Personal Account`,
        detail: `Transferred +£${weekly} from Personal Account into £3,000 Car Vault pot.`,
        metricsSnapshot: `Car Vault: £${nextBal.toLocaleString()} / £${target.toLocaleString()}`,
      };
      const nextPots = { ...prev.pots };
      delete nextPots['Car Vault (Active in Jan)'];
      return {
        ...prev,
        carVaultBalance: nextBal,
        pots: nextPots,
        actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
      };
    });
  }, []);

  const updateCarVaultBalance = useCallback((amount: number) => {
    mobileAudio.click();
    setState((prev) => {
      const val = Math.max(0, amount);
      const nextPots = { ...prev.pots };
      delete nextPots['Car Vault (Active in Jan)'];
      return {
        ...prev,
        carVaultBalance: val,
        pots: nextPots,
      };
    });
  }, []);

  const adjustCarVaultDelta = useCallback((delta: number) => {
    mobileAudio.click();
    setState((prev) => {
      const currentBal = prev.carVaultBalance ?? (prev.pots['Car Vault (Active in Jan)'] || 0);
      const nextBal = Math.max(0, currentBal + delta);
      const nextPots = { ...prev.pots };
      delete nextPots['Car Vault (Active in Jan)'];
      return {
        ...prev,
        carVaultBalance: nextBal,
        pots: nextPots,
      };
    });
  }, []);

  const updatePersonalFurnitureVaultWeekly = useCallback(
    (totalWeekly: number) => {
      mobileAudio.click();
      mobileHaptics.tap();
      setState((prev) => {
        const tot = Math.max(0, totalWeekly);
        return {
          ...prev,
          furnitureVaultPersonalWeekly: tot,
          furnitureVaultJointWeekly: tot,
          pots: {
            ...prev.pots,
            'Furniture Vault': prev.furnitureVaultExcluded ? 0 : tot,
          },
        };
      });
    },
    []
  );

  const bankPersonalFurnitureVaultWeekly = useCallback(() => {
    mobileAudio.success();
    mobileHaptics.success();
    setState((prev) => {
      const weekly = prev.furnitureVaultPersonalWeekly ?? prev.furnitureVaultJointWeekly ?? 35;
      const nextBal = (prev.furnitureStash || 0) + weekly;
      const target = prev.furnitureTarget || 3000;
      const actionEntry: ActionJournalItem = {
        id: makeUniqueId('act-fv-bank'),
        timestamp: new Date().toLocaleString('en-GB'),
        dateKey: getTodayDateKey(),
        vector: 'V01',
        category: 'Personal Furniture Vault Contribution Banked',
        title: `Banked +£${weekly} to Furniture Vault from Personal Account`,
        detail: `Transferred +£${weekly} from Personal Account into £3,000 Furniture Vault pot.`,
        metricsSnapshot: `Furniture Stash: £${nextBal.toLocaleString()} / £${target.toLocaleString()}`,
      };
      return {
        ...prev,
        furnitureStash: nextBal,
        actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
      };
    });
  }, []);

  const updateFurnitureStash = useCallback((amount: number) => {
    mobileAudio.click();
    setState((prev) => ({
      ...prev,
      furnitureStash: Math.max(0, amount),
    }));
  }, []);

  const adjustFurnitureStashDelta = useCallback((delta: number) => {
    mobileAudio.click();
    setState((prev) => ({
      ...prev,
      furnitureStash: Math.max(0, (prev.furnitureStash || 0) + delta),
    }));
  }, []);


  const updateEmergencyFund = useCallback(
    (amount: number) => {
      mobileAudio.click();
      mobileHaptics.tap();
      setState((prev) => {
        const nextVal = Math.max(0, amount);
        if (nextVal >= (prev.emergencyFundTarget || 3000) && prev.emergencyFund < (prev.emergencyFundTarget || 3000)) {
          triggerCelebration(0.5, 0.4, '#10b981');
          setTimeout(() => addXP(500, 'Emergency Fund Milestone'), 100);
        }
        return {
          ...prev,
          emergencyFund: nextVal,
        };
      });
    },
    [triggerCelebration, addXP]
  );

  const adjustEmergencyFundDelta = useCallback(
    (delta: number) => {
      mobileAudio.click();
      mobileHaptics.tap();
      setState((prev) => {
        const nextVal = Math.max(0, (prev.emergencyFund || 0) + delta);
        if (nextVal >= (prev.emergencyFundTarget || 3000) && prev.emergencyFund < (prev.emergencyFundTarget || 3000)) {
          triggerCelebration(0.5, 0.4, '#10b981');
        }
        return {
          ...prev,
          emergencyFund: nextVal,
        };
      });
    },
    [triggerCelebration]
  );

  // Pot Adjustment actions (Auto-syncs Furniture Vault & Car Vault weekly values & active/paused flags)
  const updatePotAmount = useCallback((potKey: string, val: number) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => {
      const nextVal = Math.max(0, val);
      const nextPots: Record<string, number> = {
        ...prev.pots,
        [potKey]: nextVal,
      };
      if (potKey === 'Furniture Vault') {
        return {
          ...prev,
          pots: nextPots,
          furnitureVaultExcluded: nextVal === 0,
          furnitureVaultPersonalWeekly: nextVal > 0 ? nextVal : (prev.furnitureVaultPersonalWeekly || 35),
        };
      }
      if (potKey === 'Car Vault') {
        delete nextPots['Car Vault (Active in Jan)'];
        return {
          ...prev,
          pots: nextPots,
          carVaultExcluded: nextVal === 0,
          carVaultPersonalWeekly: nextVal > 0 ? nextVal : (prev.carVaultPersonalWeekly || 35),
        };
      }
      return {
        ...prev,
        pots: nextPots,
      };
    });
  }, []);

  const adjustPotDelta = useCallback((potKey: string, delta: number) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => {
      const current = prev.pots[potKey] || 0;
      const next = Math.max(0, current + delta);
      const nextPots: Record<string, number> = {
        ...prev.pots,
        [potKey]: next,
      };
      if (potKey === 'Furniture Vault') {
        return {
          ...prev,
          pots: nextPots,
          furnitureVaultExcluded: next === 0,
          furnitureVaultPersonalWeekly: next > 0 ? next : (prev.furnitureVaultPersonalWeekly || 35),
        };
      }
      if (potKey === 'Car Vault') {
        delete nextPots['Car Vault (Active in Jan)'];
        return {
          ...prev,
          pots: nextPots,
          carVaultExcluded: next === 0,
          carVaultPersonalWeekly: next > 0 ? next : (prev.carVaultPersonalWeekly || 35),
        };
      }
      return {
        ...prev,
        pots: nextPots,
      };
    });
  }, []);

  // Update Stocks & Shares ISA Weekly contribution (minimum £100/wk maintained once house & car secured)
  const updateStocksIsaWeekly = useCallback((weekly: number) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => {
      const isHouseSec = Boolean(
        (prev.houseBuyingSteps.hb6 || prev.goalsChecklists.g1.s4) &&
          (prev.currentLifecycleStage === 'stage3_house_with_car' ||
            prev.currentLifecycleStage === 'stage4_long_term_wealth')
      );
      const isCarSec = Boolean(
        (prev.driving.carAcquired || prev.goalsChecklists.g3.s3) &&
          prev.currentLifecycleStage !== 'stage1_pre_house_pre_car'
      );
      const isBothSecured = isHouseSec && isCarSec;
      const minWeekly = isBothSecured ? 100 : 0;

      return {
        ...prev,
        pension: {
          ...prev.pension,
          stocksIsaWeekly: Math.max(minWeekly, weekly),
        },
      };
    });
  }, []);

  // Update any Pension & ISA Contribution amounts/percentages across tabs (5% max employer match enforced)
  const updatePensionContributions = useCallback(
    (
      updates: Partial<{
        stocksIsaBalance: number;
        stocksIsaWeekly: number;
        stocksIsaTargetPostHouse: number;
        workplacePensionBalance: number;
        workplacePensionWeekly: number;
        workplaceContributionPct: number;
        workplaceMatchPct: number;
        workplaceTargetPctPostHouse: number;
        workplaceEmployerPostHousePct: number;
        workplacePostHouseWeekly: number;
      }>
    ) => {
      mobileAudio.click();
      mobileHaptics.tap();
      setState((prev) => {
        const current = prev.pension || initialPensionState;
        const unitPerPct = 8.2;

        const isHouseSec = Boolean(
          (prev.houseBuyingSteps.hb6 || prev.goalsChecklists.g1.s4) &&
            (prev.currentLifecycleStage === 'stage3_house_with_car' ||
              prev.currentLifecycleStage === 'stage4_long_term_wealth')
        );
        const isCarSec = Boolean(
          (prev.driving.carAcquired || prev.goalsChecklists.g3.s3) &&
            prev.currentLifecycleStage !== 'stage1_pre_house_pre_car'
        );
        const isBothSecured = isHouseSec && isCarSec;
        const minIsaWeekly = isBothSecured ? 100 : 0;

        const nextEmpPct =
          updates.workplaceContributionPct !== undefined
            ? Math.max(0, updates.workplaceContributionPct)
            : current.workplaceContributionPct ?? 5;
        const nextMatchPct =
          updates.workplaceMatchPct !== undefined
            ? Math.min(5, Math.max(0, updates.workplaceMatchPct))
            : Math.min(5, nextEmpPct);

        const nextWorkplaceWeekly =
          updates.workplacePensionWeekly !== undefined
            ? Math.max(0, updates.workplacePensionWeekly)
            : updates.workplaceContributionPct !== undefined || updates.workplaceMatchPct !== undefined
            ? Math.round((nextEmpPct + nextMatchPct) * unitPerPct * 100) / 100
            : current.workplacePensionWeekly ?? 82;

        const nextPostEmpPct =
          updates.workplaceTargetPctPostHouse !== undefined
            ? Math.max(0, updates.workplaceTargetPctPostHouse)
            : current.workplaceTargetPctPostHouse ?? 10;
        const nextPostEmployerPct =
          updates.workplaceEmployerPostHousePct !== undefined
            ? Math.min(5, Math.max(0, updates.workplaceEmployerPostHousePct))
            : Math.min(5, nextPostEmpPct);

        const nextPostWorkplaceWeekly =
          updates.workplacePostHouseWeekly !== undefined
            ? Math.max(0, updates.workplacePostHouseWeekly)
            : updates.workplaceTargetPctPostHouse !== undefined ||
              updates.workplaceEmployerPostHousePct !== undefined
            ? Math.round((nextPostEmpPct + nextPostEmployerPct) * unitPerPct * 100) / 100
            : current.workplacePostHouseWeekly ?? 123;

        return {
          ...prev,
          pension: {
            ...current,
            stocksIsaBalance:
              updates.stocksIsaBalance !== undefined
                ? Math.max(0, updates.stocksIsaBalance)
                : current.stocksIsaBalance,
            workplacePensionBalance:
              updates.workplacePensionBalance !== undefined
                ? Math.max(0, updates.workplacePensionBalance)
                : current.workplacePensionBalance,
            stocksIsaWeekly:
              updates.stocksIsaWeekly !== undefined
                ? Math.max(minIsaWeekly, updates.stocksIsaWeekly)
                : current.stocksIsaWeekly,
            stocksIsaTargetPostHouse:
              updates.stocksIsaTargetPostHouse !== undefined
                ? Math.max(100, updates.stocksIsaTargetPostHouse)
                : current.stocksIsaTargetPostHouse,
            workplaceContributionPct: nextEmpPct,
            workplaceMatchPct: nextMatchPct,
            workplacePensionWeekly: nextWorkplaceWeekly,
            workplaceTargetPctPostHouse: nextPostEmpPct,
            workplaceEmployerPostHousePct: nextPostEmployerPct,
            workplacePostHouseWeekly: nextPostWorkplaceWeekly,
          },
        };
      });
    },
    []
  );

  // Set Target Retirement Age (Default 63)
  const setTargetRetirementAge = useCallback((age: number) => {
    mobileHaptics.slider();
    setState((prev) => ({
      ...prev,
      pension: {
        ...prev.pension,
        targetRetirementAge: Math.min(75, Math.max(50, age)),
      },
    }));
  }, []);

  // Monthly Pension Update action
  const updatePensionMonthly = useCallback(
    (stocksIsa: number, workplacePension: number, notes?: string) => {
      mobileAudio.success();
      mobileHaptics.success();
      const now = new Date();
      const dateLabel = now.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
      const newEntry: PensionUpdateItem = {
        id: makeUniqueId('pen'),
        date: dateLabel,
        stocksIsaBalance: stocksIsa,
        workplacePensionBalance: workplacePension,
        totalCombined: stocksIsa + workplacePension,
        notes: notes || `Monthly pension log (${dateLabel})`,
      };

      setState((prev) => ({
        ...prev,
        pension: {
          ...prev.pension,
          stocksIsaBalance: stocksIsa,
          workplacePensionBalance: workplacePension,
          history: [newEntry, ...(prev.pension?.history || [])].slice(0, 48),
          lastUpdated: dateLabel,
        },
      }));
      triggerCelebration(0.5, 0.5, '#3b82f6');
    },
    [triggerCelebration]
  );

  // Daily Goal Progress Logger
  const logDailyGoalProgress = useCallback(
    (entry: Omit<DailyGoalProgressItem, 'id' | 'timestamp'>) => {
      mobileAudio.success();
      mobileHaptics.success();
      const now = new Date();
      const newItem: DailyGoalProgressItem = {
        ...entry,
        id: makeUniqueId('dp'),
        timestamp: now.toISOString(),
      };

      setState((prev) => ({
        ...prev,
        dailyProgressLogs: [newItem, ...(prev.dailyProgressLogs || [])].slice(0, 100),
        scheduledTasks: (prev.scheduledTasks || []).map((t) =>
          t.id === 'task-daily-wins'
            ? {
                ...t,
                completed: true,
                completedAt: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
              }
            : t
        ),
      }));
      triggerCelebration(0.5, 0.5, '#06b6d4');
      return newItem;
    },
    [triggerCelebration]
  );

  const deleteDailyGoalProgress = useCallback((id: string) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({
      ...prev,
      dailyProgressLogs: (prev.dailyProgressLogs || []).filter((item) => item.id !== id),
    }));
  }, []);

  // Log each and every small workout (Micro-Workouts)
  const logMicroWorkout = useCallback(
    (workout: Omit<MicroWorkoutItem, 'id' | 'timestamp' | 'dateFormatted'>, customDate?: string) => {
      mobileAudio.success();
      mobileHaptics.success();
      const targetDate = customDate ? new Date(customDate) : new Date();
      const dateKey = customDate || getTodayDateKey();
      const now = targetDate;
      const todayKey = dateKey;
      const item: MicroWorkoutItem = {
        ...workout,
        id: makeUniqueId('mw'),
        timestamp: now.toISOString(),
        dateFormatted: now.toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }),
      };

      setState((prev) => {
        const existingShiftVec = prev.dailyShiftVectors?.[todayKey] || {
          dateKey: todayKey,
          dayLabel: now.toLocaleDateString('en-GB', { weekday: 'short' }),
          isShiftDay: isShiftDayOfWeek(now),
          v4_m1: prev.dietGates.m1,
          v4_m2: prev.dietGates.m2,
          v4_m3: prev.dietGates.m3,
          v5_decomp: false,
          v5_vilpa: false,
          v5_micro: false,
        };
        const isDecomp = workout.category === 'decompression';
        const isVilpa = workout.category === 'vilpa';
        return {
          ...prev,
          microWorkouts: [item, ...(prev.microWorkouts || [])].slice(0, 100),
          dailyShiftVectors: {
            ...(prev.dailyShiftVectors || {}),
            [todayKey]: {
              ...existingShiftVec,
              v5_decomp: existingShiftVec.v5_decomp || isDecomp,
              v5_vilpa: existingShiftVec.v5_vilpa || isVilpa,
              v5_micro: true,
              updatedAt: now.toISOString(),
            },
          },
        };
      });
      return item;
    },
    []
  );

  const deleteMicroWorkout = useCallback((id: string) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({
      ...prev,
      microWorkouts: (prev.microWorkouts || []).filter((w) => w.id !== id),
    }));
  }, []);

  const runNotificationEvaluation = useCallback(
    (onAlert?: (notif: MobileNotification) => void) => {
      mobileAudio.click();
      mobileHaptics.tap();
      const res = mobileNotifications.evaluateAndTriggerAlerts(state, onAlert);
      if (res.alarmTriggered) {
        setActiveAlarmModal({
          title: res.alarmTriggered.title,
          body: res.alarmTriggered.body,
          time: res.alarmTriggered.time,
          geminiPrompt: res.alarmTriggered.geminiPrompt,
        });
      }
      return res;
    },
    [state]
  );

  const updateNotificationSettings = useCallback((settings: Partial<NotificationSettings>) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({
      ...prev,
      notificationSettings: {
        ...prev.notificationSettings,
        ...settings,
      },
    }));
  }, []);

  // Update a sub-goal in 6 vectors
  const toggleGoalSubstep = useCallback(
    (goalKey: keyof AppState['goalsChecklists'], stepKey: string, e?: React.MouseEvent) => {
      let rectX = 0.5;
      let rectY = 0.5;
      if (e?.currentTarget) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        rectX = (rect.left + rect.width / 2) / window.innerWidth;
        rectY = (rect.top + rect.height / 2) / window.innerHeight;
      }

      setState((prev) => {
        const goal = prev.goalsChecklists[goalKey] as Record<string, boolean>;
        const newVal = !goal[stepKey];
        if (newVal) {
          triggerCelebration(rectX, rectY);
          setTimeout(() => addXP(100, 'Life Vector Advancement'), 50);
        } else {
          mobileAudio.click();
          mobileHaptics.tap();
        }
        const nextPots = { ...prev.pots };
        const nextDriving = { ...prev.driving };
        let nextStage = prev.currentLifecycleStage;

        if (goalKey === 'g3' && stepKey === 's3') {
          nextDriving.carAcquired = newVal;
          if (newVal) {
            delete nextPots['Travel Pot'];
            nextPots['Car Running Costs'] = 65;
            nextPots['Driving Pot'] = 0;
            if (prev.currentLifecycleStage === 'stage1_pre_house_pre_car') {
              nextStage = 'stage2_pre_house_with_car';
            }
          } else {
            delete nextPots['Car Running Costs'];
            nextPots['Travel Pot'] = 58;
            nextPots['Driving Pot'] = 55;
            if (prev.currentLifecycleStage === 'stage2_pre_house_with_car') {
              nextStage = 'stage1_pre_house_pre_car';
            }
          }
        }

        return {
          ...prev,
          currentLifecycleStage: nextStage,
          pots: nextPots,
          driving: nextDriving,
          goalsChecklists: {
            ...prev.goalsChecklists,
            [goalKey]: {
              ...goal,
              [stepKey]: newVal,
            },
          },
        };
      });
    },
    [triggerCelebration, addXP]
  );

  const promoteNeuralTask = useCallback((task: DailyWeeklyTaskItem) => {
      mobileAudio.success();
      mobileHaptics.success();
      setState((prev) => ({
        ...prev,
        scheduledTasks: [...(prev.scheduledTasks || []), { ...task, completed: false }],
        pinnedDashboardTasks: (prev.pinnedDashboardTasks || []).filter(t => t.id !== task.id)
      }));
  }, []);

  const pinTask = useCallback((task: DailyWeeklyTaskItem) => {
    mobileAudio.success();
    mobileHaptics.success();
    setState((prev) => {
      const alreadyPinned = (prev.pinnedDashboardTasks || []).some(t => t.id === task.id);
      if (alreadyPinned) return prev;
      return {
        ...prev,
        pinnedDashboardTasks: [...(prev.pinnedDashboardTasks || []), task].slice(-3) // Limit to top 3
      };
    });
  }, []);

  const unpinTask = useCallback((taskId: string) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({
      ...prev,
      pinnedDashboardTasks: (prev.pinnedDashboardTasks || []).filter(t => t.id !== taskId)
    }));
  }, []);

  const lockRecommendationToTask = useCallback(
    (recommendation: string) => {
      mobileAudio.success();
      mobileHaptics.success();
      const newTask: DailyWeeklyTaskItem = {
        id: makeUniqueId('task'),
        title: 'AI Rec: ' + recommendation.slice(0, 30) + '...',
        description: recommendation,
        cadence: 'daily',
        dayScope: 'all',
        dueTime: '12:00',
        dueDayLabel: 'Immediate',
        category: 'task',
        completed: false,
        linkedTab: 'dashboard',
        geminiActionPrompt: 'Gemini Action: ' + recommendation,
        requiredStage: 'stage1_pre_house_pre_car',
      };
      setState((prev) => ({
        ...prev,
        scheduledTasks: [...(prev.scheduledTasks || []), newTask],
      }));
    },
    []
  );

  // Toggle Daily Shift-Day Vector 4 (Nutrition), Vector 5 (Conditioning) & Vector 2 (Driving Study Block / Mock) Checks
  const toggleDailyShiftVector = useCallback(
    (
      dateKey: string,
      field: 'v4_m1' | 'v4_m2' | 'v4_m3' | 'v5_decomp' | 'v5_vilpa' | 'v5_micro' | 'v2_study_mock',
      e?: React.MouseEvent,
      forceVal?: boolean
    ) => {
      let rectX = 0.5;
      let rectY = 0.5;
      if (e?.currentTarget) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        rectX = (rect.left + rect.width / 2) / window.innerWidth;
        rectY = (rect.top + rect.height / 2) / window.innerHeight;
      }


      setState((prev) => {
        const todayKey = getTodayDateKey();
        const isDayShift = isShiftDayOfWeek(
          new Date(dateKey + 'T12:00:00'),
          prev.workDayOverride,
          prev.dayOverrides
        );
        const existing: DailyShiftVectorCheck = prev.dailyShiftVectors?.[dateKey] || {
          dateKey,
          dayLabel: new Date(dateKey + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' }),
          isShiftDay: isDayShift,
          v4_m1: false,
          v4_m2: false,
          v4_m3: false,
          v5_decomp: false,
          v5_vilpa: false,
          v5_micro: false,
          v2_study_mock: false,
        };

        const newVal = forceVal !== undefined ? forceVal : !existing[field];
        if (newVal) {
          triggerCelebration(
            rectX,
            rectY,
            field.startsWith('v4') ? '#10b981' : field.startsWith('v2') ? '#06b6d4' : '#f43f5e'
          );
          setTimeout(() => addXP(50, 'Shift Protocol Sync'), 50);
        } else {
          mobileAudio.click();
          mobileHaptics.tap();
        }

        const updatedCheck: DailyShiftVectorCheck = {
          ...existing,
          [field]: newVal,
          updatedAt: new Date().toISOString(),
        };

        const nextDietGates = { ...prev.dietGates };
        const nextGoals = {
          ...prev.goalsChecklists,
          g4: { ...prev.goalsChecklists.g4 },
          g5: { ...prev.goalsChecklists.g5 },
        };

        let nextDailyNutritionLogs = [...(prev.dailyNutritionLogs || [])];

        if (dateKey === todayKey) {
          if (field === 'v4_m1') nextDietGates.m1 = newVal;
          if (field === 'v4_m2') nextDietGates.m2 = newVal;
          if (field === 'v4_m3') nextDietGates.m3 = newVal;
          nextDietGates.lastCheckedDate = todayKey;

          nextGoals.g4 = {
            s1: updatedCheck.v4_m1,
            s2: updatedCheck.v4_m2,
            s3: updatedCheck.v4_m3,
          };
          nextGoals.g5 = {
            s1: updatedCheck.v5_decomp,
            s2: updatedCheck.v5_vilpa,
            s3: updatedCheck.v5_micro,
          };

          if (field.startsWith('v4')) {
            const existingIdx = nextDailyNutritionLogs.findIndex((l) => l.dateKey === todayKey);
            const logEntry: DailyNutritionGateLog = {
              id: existingIdx >= 0 ? nextDailyNutritionLogs[existingIdx].id : makeUniqueId('dnl'),
              dateKey: todayKey,
              dateLabel: new Date().toLocaleDateString('en-GB', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              }),
              dayType: isShiftDayOfWeek(new Date(), prev.workDayOverride) ? 'shift-day' : 'day-off',
              m1: updatedCheck.v4_m1,
              m2: updatedCheck.v4_m2,
              m3: updatedCheck.v4_m3,
              waterGlasses: prev.waterGlasses,
              notes:
                existingIdx >= 0
                  ? nextDailyNutritionLogs[existingIdx].notes
                  : isShiftDayOfWeek(new Date(), prev.workDayOverride)
                  ? 'Daily shift adherence check updated.'
                  : 'Daily day-off balanced nutrition check updated.',
              timestamp: new Date().toISOString(),
            };
            if (existingIdx >= 0) {
              nextDailyNutritionLogs[existingIdx] = logEntry;
            } else {
              nextDailyNutritionLogs = [logEntry, ...nextDailyNutritionLogs].slice(0, 60);
            }
          }
        }

        return {
          ...prev,
          dietGates: nextDietGates,
          dailyNutritionLogs: nextDailyNutritionLogs,
          goalsChecklists: nextGoals,
          dailyShiftVectors: {
            ...(prev.dailyShiftVectors || {}),
            [dateKey]: updatedCheck,
          },
        };
      });
    },
    [triggerCelebration, addXP]
  );

  // Toggle house buying step
  const toggleHouseBuyingStep = useCallback(
    (stepKey: keyof AppState['houseBuyingSteps'], e?: React.MouseEvent) => {
      let rectX = 0.5;
      let rectY = 0.5;
      if (e?.currentTarget) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        rectX = (rect.left + rect.width / 2) / window.innerWidth;
        rectY = (rect.top + rect.height / 2) / window.innerHeight;
      }

      setState((prev) => {
        const newVal = !prev.houseBuyingSteps[stepKey];
        if (newVal) {
          triggerCelebration(rectX, rectY, '#8b5cf6');
        } else {
          mobileAudio.click();
          mobileHaptics.tap();
        }
        const nextHouseSteps = {
          ...prev.houseBuyingSteps,
          [stepKey]: newVal,
        };
        const nextG1 = { ...prev.goalsChecklists.g1 };
        if (stepKey === 'hb2' && newVal) nextG1.s3 = true;
        if (stepKey === 'hb4' && newVal) nextG1.s4 = true;

        let nextEmergencyFund = prev.emergencyFund;
        const nextJointBills = { ...prev.jointBills };
        const nextPots = { ...prev.pots };

        if (stepKey === 'hb6' && newVal) {
          nextG1.s1 = true;
          nextG1.s2 = true;
          nextG1.s3 = true;
          nextG1.s4 = true;
          nextG1.s5 = true;
          nextEmergencyFund = Math.max(prev.emergencyFund, prev.emergencyFundTarget || 3000);
          if ('Rent' in nextJointBills) {
            const rentVal = nextJointBills['Rent'];
            delete nextJointBills['Rent'];
            nextJointBills['Mortgage'] = rentVal || 895;
          }
          if ((nextPots['Entertainment'] || 45) <= 45) {
            nextPots['Entertainment'] = 85;
          }
          if (!('Holiday Fund' in nextPots)) {
            nextPots['Holiday Fund'] = 60;
          }
          if (!('Date Nights Pot' in nextPots)) {
            nextPots['Date Nights Pot'] = 40;
          }

          // If debts were already paid off, reallocate the freed debt cashflow from Personal Bills Pot to Discretionary Pots
          const paidOffMap = prev.paidOffDebts || {};
          let freedWeeklyFromDebts = 0;
          Object.entries(paidOffMap).forEach(([, info]) => {
            if (info?.originalMonthly) {
              freedWeeklyFromDebts += info.originalMonthly / 4.333;
            }
          });
          if (freedWeeklyFromDebts > 0) {
            nextPots['Holiday Fund'] = (nextPots['Holiday Fund'] || 60) + Math.round(freedWeeklyFromDebts * 0.4);
            nextPots['Date Nights Pot'] = (nextPots['Date Nights Pot'] || 40) + Math.round(freedWeeklyFromDebts * 0.3);
            nextPots['Entertainment'] = (nextPots['Entertainment'] || 85) + Math.round(freedWeeklyFromDebts * 0.3);
          }
        }

        const nextStage =
          stepKey === 'hb6' &&
          newVal &&
          (prev.currentLifecycleStage === 'stage1_pre_house_pre_car' ||
            prev.currentLifecycleStage === 'stage2_pre_house_with_car')
            ? 'stage3_house_with_car'
            : prev.currentLifecycleStage;

        const nextPension = { ...prev.pension };
        if (stepKey === 'hb6' && newVal && nextPension.stocksIsaWeekly < 100) {
          nextPension.stocksIsaWeekly = 100;
          nextPension.stocksIsaTargetPostHouse = 100;
        }

        return {
          ...prev,
          currentLifecycleStage: nextStage,
          depositCapital:
            stepKey === 'hb6' && newVal
              ? Math.max(prev.depositCapital, prev.depositTarget || 25000)
              : prev.depositCapital,
          emergencyFund: nextEmergencyFund,
          jointBills: nextJointBills,
          pots: nextPots,
          pension: nextPension,
          houseBuyingSteps: nextHouseSteps,
          goalsChecklists: {
            ...prev.goalsChecklists,
            g1: nextG1,
          },
        };
      });
    },
    [triggerCelebration]
  );

  // Toggle driving stage
  const toggleDrivingStage = useCallback(
    (stageKey: keyof Omit<AppState['driving'], 'hoursLogged' | 'manoeuvres'>, e?: React.MouseEvent) => {
      let rectX = 0.5;
      let rectY = 0.5;
      if (e?.currentTarget) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        rectX = (rect.left + rect.width / 2) / window.innerWidth;
        rectY = (rect.top + rect.height / 2) / window.innerHeight;
      }

      setState((prev) => {
        const newVal = !prev.driving[stageKey];
        if (newVal) {
          triggerCelebration(rectX, rectY, '#06b6d4');
        } else {
          mobileAudio.click();
          mobileHaptics.tap();
        }
        const nextDriving = {
          ...prev.driving,
          [stageKey]: newVal,
        };
        const nextG2 = { ...prev.goalsChecklists.g2 };
        const nextG3 = { ...prev.goalsChecklists.g3 };
        const nextPots = { ...prev.pots };

        if (stageKey === 'theoryBooked') nextG2.s1 = newVal;
        if (stageKey === 'theoryPassed') {
          nextG2.s2 = newVal;
          if (newVal) {
            nextDriving.theoryBooked = true;
            nextG2.s1 = true;
          }
        }
        if (stageKey === 'practicalPassed' && newVal) {
          nextDriving.theoryBooked = true;
          nextDriving.theoryPassed = true;
          nextDriving.practicalBooked = true;
          nextDriving.hoursLogged = Math.max(prev.driving.hoursLogged, 30);
          nextG2.s1 = true;
          nextG2.s2 = true;
          nextG2.s3 = true;
          nextG2.s4 = true;
        }
        if (stageKey === 'carAcquired') {
          if (newVal) {
            nextDriving.theoryBooked = true;
            nextDriving.theoryPassed = true;
            nextDriving.practicalBooked = true;
            nextDriving.practicalPassed = true;
            nextDriving.hoursLogged = Math.max(prev.driving.hoursLogged, 30);
            nextG2.s1 = true;
            nextG2.s2 = true;
            nextG2.s3 = true;
            nextG2.s4 = true;
            nextG3.s1 = true;
            nextG3.s2 = true;
            nextG3.s3 = true;

            const travelVal = nextPots['Travel Pot'];
            delete nextPots['Travel Pot'];
            nextPots['Car Running Costs'] = travelVal || 65;
            if ('Driving Pot' in nextPots) {
              nextPots['Driving Pot'] = 0;
            }
          } else {
            nextG3.s3 = false;
            delete nextPots['Car Running Costs'];
            nextPots['Travel Pot'] = 58;
            nextPots['Driving Pot'] = 55;
          }
        }

        const shouldPromoteToStage2 =
          newVal &&
          stageKey === 'carAcquired' &&
          prev.currentLifecycleStage === 'stage1_pre_house_pre_car';

        const shouldRevertToStage1 =
          !newVal &&
          stageKey === 'carAcquired' &&
          prev.currentLifecycleStage === 'stage2_pre_house_with_car';

        return {
          ...prev,
          currentLifecycleStage: shouldPromoteToStage2
            ? 'stage2_pre_house_with_car'
            : shouldRevertToStage1
            ? 'stage1_pre_house_pre_car'
            : prev.currentLifecycleStage,
          vaultDay: stageKey === 'carAcquired' && newVal ? 365 : prev.vaultDay,
          pots: nextPots,
          driving: nextDriving,
          goalsChecklists: {
            ...prev.goalsChecklists,
            g2: nextG2,
            g3: nextG3,
          },
        };
      });
    },
    [triggerCelebration]
  );

  const toggleDrivingManoeuvre = useCallback((manoeuvreKey: keyof DrivingManoeuvres) => {
    setState((prev) => {
      const current = prev.driving.manoeuvres[manoeuvreKey];
      const nextVal = !current;
      if (nextVal) {
        mobileAudio.success();
        mobileHaptics.tap();
      } else {
        mobileAudio.click();
      }
      return {
        ...prev,
        driving: {
          ...prev.driving,
          manoeuvres: {
            ...prev.driving.manoeuvres,
            [manoeuvreKey]: nextVal,
          },
        },
      };
    });
  }, []);

  const toggleVaultCompletedDay = useCallback((day: number) => {
    setState((prev) => {
      const exists = prev.vaultCompletedDays.includes(day);
      let updated: number[];
      if (exists) {
        updated = prev.vaultCompletedDays.filter((d) => d !== day);
        mobileAudio.click();
      } else {
        updated = [...prev.vaultCompletedDays, day];
        mobileAudio.success();
        mobileHaptics.tap();
      }
      return {
        ...prev,
        vaultCompletedDays: updated,
      };
    });
  }, []);

  const updateDrivingHours = useCallback((delta: number) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({
      ...prev,
      driving: {
        ...prev.driving,
        hoursLogged: Math.max(0, prev.driving.hoursLogged + delta),
      },
    }));
  }, []);

  const addDrivingLesson = useCallback((lesson: { title: string; bookedDate: string; bookedTime: string; hours?: number }) => {
    mobileAudio.success();
    mobileHaptics.tap();
    setState((prev) => {
      const newItem = {
        id: makeUniqueId('lesson'),
        title: lesson.title.trim() || 'Bedford Automatic Lesson',
        bookedDate: lesson.bookedDate,
        bookedTime: lesson.bookedTime,
        hours: lesson.hours ?? 2,
        completed: false,
        timestamp: new Date().toISOString(),
      };
      return {
        ...prev,
        driving: {
          ...prev.driving,
          lessons: [newItem, ...(prev.driving.lessons || [])],
        },
      };
    });
  }, []);

  const completeDrivingLesson = useCallback((id: string, reflectionNotes: string) => {
    mobileAudio.success();
    mobileHaptics.tap();
    setState((prev) => {
      const lessonToComplete = (prev.driving.lessons || []).find(l => l.id === id);
      const addedHours = lessonToComplete && !lessonToComplete.completed ? (lessonToComplete.hours || 2) : 0;

      const updated = (prev.driving.lessons || []).map((l) =>
        l.id === id ? { ...l, completed: true, reflectionNotes: reflectionNotes.trim() || 'Lesson completed successfully with positive skill progression.' } : l
      );
      return {
        ...prev,
        driving: {
          ...prev.driving,
          hoursLogged: prev.driving.hoursLogged + addedHours,
          lessons: updated,
        },
      };
    });
  }, []);

  const deleteDrivingLesson = useCallback((id: string) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({
      ...prev,
      driving: {
        ...prev.driving,
        lessons: (prev.driving.lessons || []).filter((l) => l.id !== id),
      },
    }));
  }, []);

  const updateTheoryTest = useCallback((data: { booked: boolean; passed: boolean; testDate?: string; testCentre?: string; result?: 'pass' | 'fail' | null; reflection?: string }) => {
    mobileAudio.success();
    mobileHaptics.tap();
    const isPassed = Boolean(data.passed || data.result === 'pass');
    const isBooked = Boolean(data.booked || data.testDate || isPassed);
    setState((prev) => ({
      ...prev,
      driving: {
        ...prev.driving,
        theoryBooked: isBooked,
        theoryPassed: isPassed,
        theoryTestDate: data.testDate,
        theoryTestCentre: data.testCentre,
        theoryTestResult: data.result,
        theoryTestReflection: data.reflection,
      },
      goalsChecklists: {
        ...prev.goalsChecklists,
        g2: {
          ...prev.goalsChecklists.g2,
          s1: isBooked || prev.goalsChecklists.g2.s1,
          s2: isPassed || prev.goalsChecklists.g2.s2,
        },
      },
    }));
  }, []);

  const addTheoryStudyBlock = useCallback(
    (data: {
      title: string;
      date: string;
      scheduledTime?: string;
      durationMins?: number;
      studyCompleted?: boolean;
      includeMockNow?: boolean;
      multipleChoiceScore?: number;
      hazardPerceptionScore?: number;
      passed?: boolean;
      notes?: string;
    }) => {
      mobileAudio.success();
      mobileHaptics.success();
      const targetDate = data.date || getTodayDateKey();
      const duration = Math.max(5, Math.min(240, Math.round(data.durationMins || 45)));
      const hasMock = Boolean(
        data.includeMockNow &&
          typeof data.multipleChoiceScore === 'number' &&
          typeof data.hazardPerceptionScore === 'number'
      );
      const mc = hasMock ? Math.max(0, Math.min(50, Math.round(data.multipleChoiceScore!))) : undefined;
      const hp = hasMock ? Math.max(0, Math.min(75, Math.round(data.hazardPerceptionScore!))) : undefined;
      const isPass = hasMock
        ? typeof data.passed === 'boolean'
          ? data.passed
          : mc! >= 43 && hp! >= 44
        : undefined;

      const blockId = makeUniqueId('study-block');
      const cleanTitle = data.title?.trim() || 'DVSA Theory Study Block & Mock Practice';
      const newBlock: TheoryStudyBlock = {
        id: blockId,
        title: cleanTitle,
        date: targetDate,
        scheduledTime: data.scheduledTime || '19:30',
        durationMins: duration,
        studyCompleted: data.studyCompleted ?? true,
        mockCompleted: hasMock,
        multipleChoiceScore: mc,
        hazardPerceptionScore: hp,
        passed: isPass,
        notes: data.notes?.trim() || undefined,
        timestamp: new Date().toISOString(),
      };

      setState((prev) => {
        const nextBlocks = [newBlock, ...(prev.driving.theoryStudyBlocks || [])];
        const nextMocks = hasMock
          ? [
              {
                id: blockId,
                date: targetDate,
                multipleChoiceScore: mc!,
                hazardPerceptionScore: hp!,
                passed: Boolean(isPass),
                notes: newBlock.notes,
                studyBlockTitle: cleanTitle,
                durationMins: duration,
                timestamp: newBlock.timestamp,
              },
              ...(prev.driving.mockTheoryTests || []),
            ]
          : prev.driving.mockTheoryTests || [];

        const isDayShift = isShiftDayOfWeek(
          new Date(targetDate + 'T12:00:00'),
          prev.workDayOverride,
          prev.dayOverrides
        );
        const existingShift = prev.dailyShiftVectors?.[targetDate] || {
          dateKey: targetDate,
          dayLabel: new Date(targetDate + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' }),
          isShiftDay: isDayShift,
          v4_m1: targetDate === getTodayDateKey() ? prev.dietGates.m1 : false,
          v4_m2: targetDate === getTodayDateKey() ? prev.dietGates.m2 : false,
          v4_m3: targetDate === getTodayDateKey() ? prev.dietGates.m3 : false,
          v5_decomp: false,
          v5_vilpa: false,
          v5_micro: false,
          v2_study_mock: false,
        };

        const scheduledStudyTask: DailyWeeklyTaskItem = {
          id: `task-study-${blockId}`,
          title: `📚 Theory Study Block: ${cleanTitle}`,
          description: `${duration}m study block scheduled for ${targetDate} at ${newBlock.scheduledTime}. Complete study & log Multiple Choice (/50) + Hazard Perception (/75) mock scores.`,
          cadence: 'daily',
          dayScope: 'all',
          dueTime: newBlock.scheduledTime || '19:30',
          dueDayLabel: targetDate === getTodayDateKey() ? 'Today' : targetDate,
          targetDateKey: targetDate,
          category: 'driving',
          completed: Boolean(newBlock.studyCompleted && newBlock.mockCompleted),
          completedAt:
            newBlock.studyCompleted && newBlock.mockCompleted
              ? new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
              : undefined,
          linkedTab: 'driving',
          studyBlockId: blockId,
          sourceReportType: 'Driving Theory Study Block Tracker',
          geminiActionPrompt: `Quiz me on "${cleanTitle}" for my DVSA Theory Test and help me score 43+/50 on Multiple Choice and 44+/75 on Hazard Perception.`,
        };

        const updatedTasks = [
          scheduledStudyTask,
          ...(prev.scheduledTasks || []).map((t) =>
            t.id === 'task-theory-study-block' && (newBlock.studyCompleted || newBlock.mockCompleted)
              ? {
                  ...t,
                  completed: true,
                  completedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
                }
              : t
          ),
        ];

        return {
          ...prev,
          driving: {
            ...prev.driving,
            theoryStudyBlocks: nextBlocks,
            mockTheoryTests: nextMocks,
          },
          scheduledTasks: updatedTasks,
          dailyShiftVectors: {
            ...(prev.dailyShiftVectors || {}),
            [targetDate]: {
              ...existingShift,
              v2_study_mock: Boolean(newBlock.studyCompleted || newBlock.mockCompleted || existingShift.v2_study_mock),
              updatedAt: new Date().toISOString(),
            },
          },
          actionJournal: prependWithUniqueId(
            prev.actionJournal,
            {
              id: makeUniqueId('aj-study'),
              timestamp: new Date().toLocaleString('en-GB'),
              dateKey: getTodayDateKey(),
              vector: 'V02',
              category: hasMock ? 'Theory Study Block + Mock Result' : 'Theory Study Block Created',
              title: hasMock
                ? `${cleanTitle} (${isPass ? 'PASS' : 'FAIL'}: MC ${mc}/50 · HP ${hp}/75)`
                : `Study Block Created: ${cleanTitle} (${duration} mins)`,
              detail:
                newBlock.notes ||
                (hasMock
                  ? `Completed ${duration}m study block "${cleanTitle}" on ${targetDate} with mock result: MC ${mc}/50, HP ${hp}/75.`
                  : `Scheduled/logged ${duration}m theory study block "${cleanTitle}" on ${targetDate} (ready to update with mock test result).`),
              metricsSnapshot: hasMock
                ? `${duration}m Study | MC: ${mc}/50 | HP: ${hp}/75 | ${isPass ? 'PASSED' : 'FAILED'}`
                : `${duration}m Study Block | Pending Mock Result`,
            },
            150
          ),
        };
      });

      success(
        hasMock
          ? `Study Block & Mock Logged (${isPass ? 'PASS ✓' : 'FAIL ✗'})`
          : 'Theory Study Block Created ✓',
        hasMock
          ? `${cleanTitle}: MC ${mc}/50 · HP ${hp}/75 — Gate Adherence Sealed!`
          : `"${cleanTitle}" (${duration}m) created & tracked in notifications. Update it with your Mock Test Result anytime!`
      );
      setTimeout(() => addXP(hasMock ? (isPass ? 85 : 50) : 35, 'Theory Study Block'), 50);
    },
    [success, addXP]
  );

  const updateTheoryStudyBlockMockResult = useCallback(
    (
      blockId: string,
      data: {
        multipleChoiceScore: number;
        hazardPerceptionScore: number;
        passed?: boolean;
        notes?: string;
        date?: string;
      }
    ) => {
      mobileAudio.success();
      mobileHaptics.success();
      const mc = Math.max(0, Math.min(50, Math.round(data.multipleChoiceScore)));
      const hp = Math.max(0, Math.min(75, Math.round(data.hazardPerceptionScore)));
      const isPass = typeof data.passed === 'boolean' ? data.passed : mc >= 43 && hp >= 44;

      setState((prev) => {
        const blocks = prev.driving.theoryStudyBlocks || [];
        const targetBlock = blocks.find((b) => b.id === blockId);
        const targetDate = data.date || targetBlock?.date || getTodayDateKey();
        const blockTitle = targetBlock?.title || 'DVSA Theory Study Block & Mock Test';
        const blockDuration = targetBlock?.durationMins || 45;

        const nextBlocks = blocks.map((b) =>
          b.id === blockId
            ? {
                ...b,
                date: targetDate,
                studyCompleted: true,
                mockCompleted: true,
                multipleChoiceScore: mc,
                hazardPerceptionScore: hp,
                passed: isPass,
                notes: data.notes !== undefined ? data.notes.trim() || undefined : b.notes,
                timestamp: new Date().toISOString(),
              }
            : b
        );

        const existingMocks = prev.driving.mockTheoryTests || [];
        const mockExists = existingMocks.some((m) => m.id === blockId);
        const updatedMockEntry: TheoryMockTestResult = {
          id: blockId,
          date: targetDate,
          multipleChoiceScore: mc,
          hazardPerceptionScore: hp,
          passed: isPass,
          notes: data.notes !== undefined ? data.notes.trim() || undefined : targetBlock?.notes,
          studyBlockTitle: blockTitle,
          durationMins: blockDuration,
          timestamp: new Date().toISOString(),
        };
        const nextMocks = mockExists
          ? existingMocks.map((m) => (m.id === blockId ? updatedMockEntry : m))
          : [updatedMockEntry, ...existingMocks];

        const isDayShift = isShiftDayOfWeek(
          new Date(targetDate + 'T12:00:00'),
          prev.workDayOverride,
          prev.dayOverrides
        );
        const existingShift = prev.dailyShiftVectors?.[targetDate] || {
          dateKey: targetDate,
          dayLabel: new Date(targetDate + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' }),
          isShiftDay: isDayShift,
          v4_m1: targetDate === getTodayDateKey() ? prev.dietGates.m1 : false,
          v4_m2: targetDate === getTodayDateKey() ? prev.dietGates.m2 : false,
          v4_m3: targetDate === getTodayDateKey() ? prev.dietGates.m3 : false,
          v5_decomp: false,
          v5_vilpa: false,
          v5_micro: false,
          v2_study_mock: false,
        };

        const nowTimeStr = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
        const nextScheduledTasks = (prev.scheduledTasks || []).map((t) =>
          t.id === `task-study-${blockId}` ||
          t.studyBlockId === blockId ||
          t.id === 'task-theory-study-block'
            ? { ...t, completed: true, completedAt: nowTimeStr }
            : t
        );

        return {
          ...prev,
          driving: {
            ...prev.driving,
            theoryStudyBlocks: nextBlocks,
            mockTheoryTests: nextMocks,
          },
          scheduledTasks: nextScheduledTasks,
          dailyShiftVectors: {
            ...(prev.dailyShiftVectors || {}),
            [targetDate]: {
              ...existingShift,
              v2_study_mock: true,
              updatedAt: new Date().toISOString(),
            },
          },
          actionJournal: prependWithUniqueId(
            prev.actionJournal,
            {
              id: makeUniqueId('aj-study-mock'),
              timestamp: new Date().toLocaleString('en-GB'),
              dateKey: getTodayDateKey(),
              vector: 'V02',
              category: 'Study Block Updated with Mock Result',
              title: `Study Block Mock Updated: ${isPass ? 'PASS ✓' : 'FAIL ✗'} (MC ${mc}/50 · HP ${hp}/75)`,
              detail: `Updated "${blockTitle}" (${targetDate}) with Multiple Choice ${mc}/50 & Hazard Perception ${hp}/75.`,
              metricsSnapshot: `${blockTitle} | MC: ${mc}/50 | HP: ${hp}/75 | ${isPass ? 'PASSED' : 'FAILED'}`,
            },
            150
          ),
        };
      });

      success(
        isPass ? 'Study Block Mock: PASSED ✓' : 'Study Block Updated with Mock Result',
        `Multiple Choice: ${mc}/50 · Hazard Perception: ${hp}/75 (${isPass ? 'PASS' : 'FAIL'}) — Gate Adherence Sealed!`
      );
      setTimeout(() => addXP(isPass ? 75 : 40, 'Study Block Mock Result'), 50);
    },
    [success, addXP]
  );

  // Proactive Mock Theory Test Reminder Prompt Modal state
  const [mockReminderModal, setMockReminderModal] = useState<{
    isOpen: boolean;
    studyBlockId?: string;
    reason?: string;
  }>({ isOpen: false });

  const triggerMockTheoryReminder = useCallback(
    (studyBlockId?: string, reason?: string) => {
      mobileAudio.click();
      mobileHaptics.alert();
      setMockReminderModal({
        isOpen: true,
        studyBlockId,
        reason:
          reason ||
          'Time to complete and log your 50-question Multiple Choice & 75-point Hazard Perception mock theory test!',
      });
    },
    []
  );

  const closeMockTheoryReminder = useCallback((snoozeMins?: number) => {
    setMockReminderModal((prev) => ({ ...prev, isOpen: false }));
    if (snoozeMins && snoozeMins > 0) {
      localStorage.setItem(
        'synergy_mock_reminder_snooze_until',
        String(Date.now() + snoozeMins * 60000)
      );
    }
  }, []);

  // Listen for mock theory test reminder events from notification engine
  useEffect(() => {
    const handleMockReminderEvent = (e: Event) => {
      const snoozeUntil = Number(
        localStorage.getItem('synergy_mock_reminder_snooze_until') || '0'
      );
      if (Date.now() < snoozeUntil) return;
      const custom = e as CustomEvent<{ studyBlockId?: string; reason?: string }>;
      setMockReminderModal({
        isOpen: true,
        studyBlockId: custom.detail?.studyBlockId,
        reason: custom.detail?.reason,
      });
    };
    window.addEventListener('synergy-mock-theory-reminder', handleMockReminderEvent);
    return () =>
      window.removeEventListener('synergy-mock-theory-reminder', handleMockReminderEvent);
  }, []);

  // Intelligently generate DVSA Theory Study Blocks tailored to weak areas & shift schedule
  const generateIntelligentStudyBlocks = useCallback(
    (mode: 'today' | 'week-plan' = 'today', silent = false) => {
      if (!silent) {
        mobileAudio.success();
        mobileHaptics.success();
      }
      const count = mode === 'week-plan' ? 3 : 1;
      const smartItems = buildSmartMultiDayStudyBlocks(stateRef.current, count);
      if (smartItems.length === 0) return;

      smartItems.forEach((item) => {
        addTheoryStudyBlock({
          title: item.title,
          date: item.date,
          scheduledTime: item.scheduledTime,
          durationMins: item.durationMins,
          studyCompleted: false,
          includeMockNow: false,
          notes: item.notes,
        });
      });
    },
    [addTheoryStudyBlock]
  );

  // Auto-provision today's intelligent study block & prompt for pending mock tests once per day if Theory Test not passed
  useEffect(() => {
    if (!currentUser) return;
    if (state.driving?.theoryPassed || state.driving?.theoryTestResult === 'pass') return;

    const todayKey = getTodayDateKey();
    const autoSeedKey = `synergy_smart_study_seeded_${todayKey}`;
    if (localStorage.getItem(autoSeedKey) === '1') return;

    const timer = setTimeout(() => {
      const currentBlocks = stateRef.current.driving?.theoryStudyBlocks || [];
      const hasTodayBlock = currentBlocks.some((b) => b.date === todayKey);
      if (!hasTodayBlock) {
        const smartToday = buildSmartMultiDayStudyBlocks(stateRef.current, 1)[0];
        if (smartToday) {
          addTheoryStudyBlock({
            title: smartToday.title,
            date: smartToday.date,
            scheduledTime: smartToday.scheduledTime,
            durationMins: smartToday.durationMins,
            studyCompleted: false,
            includeMockNow: false,
            notes: smartToday.notes,
          });
        }
      }
      localStorage.setItem(autoSeedKey, '1');
    }, 3500);

    return () => clearTimeout(timer);
  }, [
    currentUser,
    state.driving?.theoryPassed,
    state.driving?.theoryTestResult,
    addTheoryStudyBlock,
  ]);

  const toggleTheoryStudyBlockCompleted = useCallback(
    (blockId: string) => {
      mobileAudio.click();
      mobileHaptics.tap();
      let shouldPromptMock = false;
      let completedBlockTitle = '';

      setState((prev) => {
        const blocks = prev.driving.theoryStudyBlocks || [];
        const target = blocks.find((b) => b.id === blockId);
        if (!target) return prev;
        const nextCompleted = !target.studyCompleted;
        if (nextCompleted && !target.mockCompleted) {
          shouldPromptMock = true;
          completedBlockTitle = target.title;
        }
        const nextBlocks = blocks.map((b) =>
          b.id === blockId ? { ...b, studyCompleted: nextCompleted } : b
        );
        const targetDate = target.date || getTodayDateKey();
        const existingShift = prev.dailyShiftVectors?.[targetDate];
        return {
          ...prev,
          driving: {
            ...prev.driving,
            theoryStudyBlocks: nextBlocks,
          },
          dailyShiftVectors: existingShift
            ? {
                ...(prev.dailyShiftVectors || {}),
                [targetDate]: {
                  ...existingShift,
                  v2_study_mock:
                    nextCompleted || target.mockCompleted || existingShift.v2_study_mock,
                  updatedAt: new Date().toISOString(),
                },
              }
            : prev.dailyShiftVectors,
        };
      });

      if (shouldPromptMock) {
        setTimeout(() => {
          setMockReminderModal({
            isOpen: true,
            studyBlockId: blockId,
            reason: `Great job completing "${completedBlockTitle}"! Complete and log your DVSA Mock Theory Test (Multiple Choice /50 & Hazard Perception /75) now to lock in your score.`,
          });
        }, 250);
      }
    },
    []
  );

  const deleteTheoryStudyBlock = useCallback((id: string) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({
      ...prev,
      driving: {
        ...prev.driving,
        theoryStudyBlocks: (prev.driving.theoryStudyBlocks || []).filter((b) => b.id !== id),
        mockTheoryTests: (prev.driving.mockTheoryTests || []).filter((m) => m.id !== id),
      },
    }));
  }, []);

  const addTheoryMockTest = useCallback(
    (data: {
      date: string;
      multipleChoiceScore: number;
      hazardPerceptionScore: number;
      passed?: boolean;
      notes?: string;
      studyBlockTitle?: string;
      durationMins?: number;
    }) => {
      addTheoryStudyBlock({
        title: data.studyBlockTitle || 'DVSA Theory Study Block & Mock Exam',
        date: data.date || getTodayDateKey(),
        durationMins: data.durationMins || 45,
        studyCompleted: true,
        includeMockNow: true,
        multipleChoiceScore: data.multipleChoiceScore,
        hazardPerceptionScore: data.hazardPerceptionScore,
        passed: data.passed,
        notes: data.notes,
      });
    },
    [addTheoryStudyBlock]
  );

  const deleteTheoryMockTest = useCallback(
    (id: string) => {
      deleteTheoryStudyBlock(id);
    },
    [deleteTheoryStudyBlock]
  );

  const updateHouseDepositBreakdown = useCallback(
    (myLifetimeIsa: number, husbandLifetimeIsa: number, myCashIsa: number) => {
      const cleanMyLisa = Math.max(0, Math.round((Number(myLifetimeIsa) || 0) * 100) / 100);
      const cleanHusbandLisa = Math.max(0, Math.round((Number(husbandLifetimeIsa) || 0) * 100) / 100);
      const cleanCashIsa = Math.max(0, Math.round((Number(myCashIsa) || 0) * 100) / 100);
      const newTotalDeposit = Math.round((cleanMyLisa + cleanHusbandLisa + cleanCashIsa) * 100) / 100;

      mobileAudio.click();
      mobileHaptics.tap();

      setState((prev) => ({
        ...prev,
        depositCapital: newTotalDeposit,
        houseDepositBreakdown: {
          myLifetimeIsa: cleanMyLisa,
          husbandLifetimeIsa: cleanHusbandLisa,
          myCashIsa: cleanCashIsa,
          lastUpdated: new Date().toISOString(),
        },
        actionJournal: prependWithUniqueId(
          prev.actionJournal,
          {
            id: makeUniqueId('aj-isa'),
            timestamp: new Date().toLocaleString('en-GB'),
            dateKey: getTodayDateKey(),
            vector: 'V01',
            category: 'House Deposit ISA Breakdown',
            title: `House Deposit Updated: £${newTotalDeposit.toLocaleString()}`,
            detail: `My LISA: £${cleanMyLisa.toLocaleString()} · Husband's LISA: £${cleanHusbandLisa.toLocaleString()} · My Cash ISA: £${cleanCashIsa.toLocaleString()}`,
            metricsSnapshot: `Total Deposit: £${newTotalDeposit.toLocaleString()} / £${(prev.depositTarget || 25000).toLocaleString()}`,
          },
          150
        ),
      }));
    },
    []
  );

  const updatePracticalTest = useCallback((data: { booked: boolean; passed: boolean; testDate?: string; testCentre?: string; result?: 'pass' | 'fail' | null; reflection?: string }) => {
    mobileAudio.success();
    mobileHaptics.tap();
    setState((prev) => {
      const nextStage = data.passed ? 'stage2_pre_house_with_car' : prev.currentLifecycleStage;
      return {
        ...prev,
        currentLifecycleStage: nextStage,
        driving: {
          ...prev.driving,
          practicalBooked: data.booked,
          practicalPassed: data.passed,
          practicalTestDate: data.testDate,
          practicalTestCentre: data.testCentre,
          practicalTestResult: data.result,
          practicalTestReflection: data.reflection,
        }
      };
    });
  }, []);

  const incrementVilpa = useCallback(
    (e?: React.MouseEvent) => {
      let rectX = 0.5;
      let rectY = 0.5;
      if (e?.currentTarget) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        rectX = (rect.left + rect.width / 2) / window.innerWidth;
        rectY = (rect.top + rect.height / 2) / window.innerHeight;
      }
      triggerCelebration(rectX, rectY, '#06b6d4');
      addXP(25, 'VILPA Altitude Gain');
      const todayKey = getTodayDateKey();
      setState((prev) => {
        const nextCount = prev.vilpaCount + 1;
        const existingShift = prev.dailyShiftVectors?.[todayKey] || {
          dateKey: todayKey,
          dayLabel: new Date().toLocaleDateString('en-GB', { weekday: 'short' }),
          isShiftDay: isShiftDayOfWeek(),
          v4_m1: prev.dietGates.m1,
          v4_m2: prev.dietGates.m2,
          v4_m3: prev.dietGates.m3,
          v5_decomp: false,
          v5_vilpa: false,
          v5_micro: false,
        };
        return {
          ...prev,
          vilpaCount: nextCount,
          dailyShiftVectors: {
            ...(prev.dailyShiftVectors || {}),
            [todayKey]: {
              ...existingShift,
              v5_vilpa: nextCount >= 10 || existingShift.v5_vilpa,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [triggerCelebration, addXP]
  );

  const logWater = useCallback((delta: number) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => {
      const nextGlasses = Math.max(0, Math.min(16, prev.waterGlasses + delta));
      if (delta > 0) {
        setTimeout(() => addXP(10, 'Hydration Intake'), 50);
      }
      return {
        ...prev,
        waterGlasses: nextGlasses,
      };
    });
  }, [addXP]);

  // Daily Shift Adherence Gates on Nutrition (logged daily!)
  const toggleDietGate = useCallback(
    (gate: 'm1' | 'm2' | 'm3', e?: React.MouseEvent) => {
      let rectX = 0.5;
      let rectY = 0.5;
      if (e?.currentTarget) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        rectX = (rect.left + rect.width / 2) / window.innerWidth;
        rectY = (rect.top + rect.height / 2) / window.innerHeight;
      }

      setState((prev) => {
        const todayKey = getTodayDateKey();
        const newVal = !prev.dietGates[gate];
        if (newVal) {
          triggerCelebration(rectX, rectY, '#10b981');
        } else {
          mobileAudio.click();
          mobileHaptics.tap();
        }

        const nextDietGates = {
          ...prev.dietGates,
          [gate]: newVal,
          lastCheckedDate: todayKey,
        };

        const existingShift = prev.dailyShiftVectors?.[todayKey] || {
          dateKey: todayKey,
          dayLabel: new Date().toLocaleDateString('en-GB', { weekday: 'short' }),
          isShiftDay: isShiftDayOfWeek(),
          v4_m1: prev.dietGates.m1,
          v4_m2: prev.dietGates.m2,
          v4_m3: prev.dietGates.m3,
          v5_decomp: false,
          v5_vilpa: false,
          v5_micro: false,
        };

        const updatedShift: DailyShiftVectorCheck = {
          ...existingShift,
          v4_m1: nextDietGates.m1,
          v4_m2: nextDietGates.m2,
          v4_m3: nextDietGates.m3,
          updatedAt: new Date().toISOString(),
        };

        const logs = [...(prev.dailyNutritionLogs || [])];
        const existingIdx = logs.findIndex((l) => l.dateKey === todayKey);
        const updatedLog: DailyNutritionGateLog = {
          id: existingIdx >= 0 ? logs[existingIdx].id : makeUniqueId('dnl'),
          dateKey: todayKey,
          dateLabel: new Date().toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
          dayType: isShiftDayOfWeek() ? 'shift-day' : 'day-off',
          m1: nextDietGates.m1,
          m2: nextDietGates.m2,
          m3: nextDietGates.m3,
          waterGlasses: prev.waterGlasses,
          notes:
            existingIdx >= 0
              ? logs[existingIdx].notes
              : 'Shift nutrition adherence gates logged for today.',
          timestamp: new Date().toISOString(),
        };

        if (existingIdx >= 0) {
          logs[existingIdx] = updatedLog;
        } else {
          logs.unshift(updatedLog);
        }

        return {
          ...prev,
          dietGates: nextDietGates,
          dailyNutritionLogs: logs.slice(0, 60),
          dailyShiftVectors: {
            ...(prev.dailyShiftVectors || {}),
            [todayKey]: updatedShift,
          },
          goalsChecklists: {
            ...prev.goalsChecklists,
            g4: {
              s1: nextDietGates.m1,
              s2: nextDietGates.m2,
              s3: nextDietGates.m3,
            },
          },
        };
      });
    },
    [triggerCelebration]
  );

  // Explicit Daily Nutrition Gate Check-In Logger with custom notes & dayType
  const logDailyNutritionGates = useCallback(
    (dayType: 'shift-day' | 'day-off', notes?: string, dateKey?: string) => {
      const todayKey = getTodayDateKey();
      const targetDateKey = dateKey || todayKey;
      triggerCelebration(0.5, 0.5, '#10b981');
      setState((prev) => {
        const logs = [...(prev.dailyNutritionLogs || [])];
        const existingIdx = logs.findIndex((l) => l.dateKey === targetDateKey);

        const targetShiftVec = prev.dailyShiftVectors?.[targetDateKey];
        const m1 = targetDateKey === todayKey ? prev.dietGates.m1 : targetShiftVec?.v4_m1 || false;
        const m2 = targetDateKey === todayKey ? prev.dietGates.m2 : targetShiftVec?.v4_m2 || false;
        const m3 = targetDateKey === todayKey ? prev.dietGates.m3 : targetShiftVec?.v4_m3 || false;

        const dateObj = new Date(targetDateKey + 'T12:00:00');
        const entry: DailyNutritionGateLog = {
          id: existingIdx >= 0 ? logs[existingIdx].id : makeUniqueId('dnl'),
          dateKey: targetDateKey,
          dateLabel: dateObj.toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
          dayType,
          m1,
          m2,
          m3,
          waterGlasses: targetDateKey === todayKey ? prev.waterGlasses : (targetShiftVec ? 8 : 0), // Default to 2L if not today but vec exists
          notes:
            notes?.trim() ||
            (existingIdx >= 0 ? logs[existingIdx].notes : 'Daily nutrition adherence verified.'),
          timestamp: new Date().toISOString(),
        };
        if (existingIdx >= 0) {
          logs[existingIdx] = entry;
        } else {
          logs.unshift(entry);
        }
        return {
          ...prev,
          dailyNutritionLogs: logs.slice(0, 60).sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
        };
      });
    },
    [triggerCelebration]
  );

  // Log Meal or Snack for both Standard Shift Days and Days Off
  const logMealEntry = useCallback(
    (
      entry: string,
      category: MealCategory = 'general',
      dayType: 'shift-day' | 'day-off' = isShiftDayOfWeek() ? 'shift-day' : 'day-off',
      macroTags: string[] = [],
      dateKey?: string
    ) => {
      if (!entry.trim()) return;
      mobileAudio.success();
      mobileHaptics.tap();
      const todayKey = getTodayDateKey();
      const targetDateKey = dateKey || todayKey;

      const dateObj = new Date(targetDateKey + 'T12:00:00');
      const timeStr = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      const dateStr = `${dateObj.toLocaleDateString('en-GB', { weekday: 'short', month: 'short', day: 'numeric' })}, ${timeStr}`;

      setState((prev) => ({
        ...prev,
        mealLogs: [
          {
            id: makeUniqueId('meal'),
            date: dateStr,
            dateKey: targetDateKey,
            entry: entry.trim(),
            dayType,
            category,
            macroTags,
          },
          ...prev.mealLogs.slice(0, 80),
        ].sort((a, b) => {
          if (a.dateKey && b.dateKey && a.dateKey !== b.dateKey) {
            return b.dateKey.localeCompare(a.dateKey);
          }
          return 0; // Keep relative order for same day
        }),
      }));
      addXP(50, 'Nutrition Sync');
    },
    [addXP]
  );

  const syncStepData = useCallback(
    (total: number, walking: number, brisk: number, running: number) => {
      const todayKey = getTodayDateKey();
      const cals = total * 0.045; // Baseline approx
      const dist = total * 0.00075; // Approx km based on 75cm stride

      setState((prev) => {
        let nextHistory = [...(prev.stepHistory || [])];
        const existingIdx = nextHistory.findIndex((h) => h.dateKey === todayKey);

        const entry: StepActivityLog = {
          id: existingIdx >= 0 ? nextHistory[existingIdx].id : makeUniqueId('step'),
          dateKey: todayKey,
          totalSteps: total,
          walkingSteps: walking,
          briskSteps: brisk,
          runningSteps: running,
          caloriesBurned: Math.round(cals * 10) / 10,
          distanceKm: Math.round(dist * 100) / 100,
          timestamp: new Date().toISOString(),
        };

        if (existingIdx >= 0) {
          nextHistory[existingIdx] = entry;
        } else {
          nextHistory.unshift(entry);
        }

        // AUTO-LOG EXERCISE: If total steps > 1000, ensure there's an exercise entry
        let nextMicro = [...(prev.microWorkouts || [])];
        if (total >= 1000) {
          const autoId = `auto-step-${todayKey}`;
          const existingAutoIdx = nextMicro.findIndex(m => m.id === autoId);
          
          const autoEntry: MicroWorkoutItem = {
            id: autoId,
            name: `Daily Activity Analysis (${total.toLocaleString()} steps)`,
            category: (running > brisk && running > walking) ? 'cardio' : 'mobility',
            durationMinutes: Math.round(total / 100), // Approx 100 steps per minute
            sets: 1,
            reps: total,
            calories: Math.round(cals),
            notes: `Automated gait classification: ${walking.toLocaleString()} walking, ${brisk.toLocaleString()} brisk, ${running.toLocaleString()} running.`,
            timestamp: new Date().toISOString(),
            dateFormatted: 'Live Daily Summary'
          };

          if (existingAutoIdx >= 0) {
            nextMicro[existingAutoIdx] = autoEntry;
          } else {
            nextMicro.unshift(autoEntry);
          }
        }

        return {
          ...prev,
          dailySteps: total,
          stepHistory: nextHistory.slice(0, 30),
          microWorkouts: nextMicro.slice(0, 50)
        };
      });
    },
    []
  );

  const syncGoogleFitSteps = useCallback(async (): Promise<number> => {
    const nowStr = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    try {
      mobileAudio.click();
      mobileHaptics.tap();
      const cloudOrBridgeSteps = await fetchGoogleFitStepsToday();
      const reconciled = Math.max(
        cloudOrBridgeSteps,
        state.dailySteps || 0,
        alwaysOnStepTracker.getSteps().total || 0,
        getGoogleFitBridgeSteps(true)
      );

      setGoogleFitBridgeSteps(reconciled);
      googleFitSyncService.saveBridgeStepsToWorker(reconciled).catch(() => {});
      alwaysOnStepTracker.setSteps(reconciled);
      syncStepData(
        reconciled,
        Math.round(reconciled * 0.7),
        Math.round(reconciled * 0.25),
        Math.round(reconciled * 0.05)
      );

      setState((prev) => ({
        ...prev,
        dailySteps: reconciled,
        lastGoogleFitSyncTime: nowStr,
      }));

      mobileAudio.success();
      mobileHaptics.success();
      success(
        'Google Fit Synced',
        `Successfully synced ${reconciled.toLocaleString()} steps from Google Fit.`
      );

      getAccessToken().then((tok) => {
        if (tok) googleFitSyncService.saveAuthTokenToWorker(tok, currentUser?.uid);
      });
      return reconciled;
    } catch (err: any) {
      const fallbackSteps = Math.max(
        state.dailySteps || 0,
        alwaysOnStepTracker.getSteps().total || 0,
        getGoogleFitBridgeSteps(true)
      );
      setGoogleFitBridgeSteps(fallbackSteps);
      googleFitSyncService.saveBridgeStepsToWorker(fallbackSteps).catch(() => {});
      alwaysOnStepTracker.setSteps(fallbackSteps);
      syncStepData(
        fallbackSteps,
        Math.round(fallbackSteps * 0.7),
        Math.round(fallbackSteps * 0.25),
        Math.round(fallbackSteps * 0.05)
      );
      setState((prev) => ({
        ...prev,
        dailySteps: fallbackSteps,
        lastGoogleFitSyncTime: nowStr,
      }));

      if (err?.name === 'GoogleFitApiDisabledError' || err?.enableUrl) {
        const url =
          err.enableUrl ||
          'https://console.developers.google.com/apis/api/fitness.googleapis.com/overview?project=99507870246';
        const proj = err.projectId || '99507870246';
        setGoogleFitActivationModal({
          isOpen: true,
          enableUrl: url,
          projectId: proj,
        });
        warning(
          'Fitness API Activation Needed',
          `Reconciled ${fallbackSteps.toLocaleString()} steps via Health Connect Bridge. Enable Cloud Fitness API once for direct cloud polling.`
        );
        return fallbackSteps;
      }

      success(
        'Google Fit Reconciled',
        `Synchronized ${fallbackSteps.toLocaleString()} steps via Google Fit Health Connect Bridge.`
      );
      return fallbackSteps;
    }
  }, [syncStepData, success, warning, state.dailySteps, currentUser]);

  const triggerGoogleFitBackgroundSync = useCallback(async () => {
    mobileAudio.click();
    mobileHaptics.tap();
    const res = await googleFitSyncService.triggerBackgroundSync();
    const reconciled = Math.max(res.steps || 0, state.dailySteps || 0, getGoogleFitBridgeSteps(true));
    if (reconciled > 0) {
      setGoogleFitBridgeSteps(reconciled);
      alwaysOnStepTracker.setSteps(reconciled);
      syncStepData(
        reconciled,
        Math.round(reconciled * 0.7),
        Math.round(reconciled * 0.25),
        Math.round(reconciled * 0.05)
      );
      success('Background Fit Synced', `Reconciled ${reconciled.toLocaleString()} steps via ${res.source}.`);
    }
    return { ...res, steps: reconciled, success: true };
  }, [success, syncStepData, state.dailySteps]);

  const reauthorizeGoogleFit = useCallback(async (): Promise<number> => {
    mobileAudio.click();
    mobileHaptics.tap();
    try {
      await ensureFitnessToken(true);
      success('Google Fit Re-Authorized', 'Fitness permissions granted. Syncing now...');
      return await syncGoogleFitSteps();
    } catch (err: any) {
      console.warn('Re-auth cancelled or failed:', err);
      return await syncGoogleFitSteps();
    }
  }, [syncGoogleFitSteps, success]);

  // Google Fit Background Sync Service: initialization & state reconciliation
  useEffect(() => {
    googleFitSyncService.init(
      () => stateRef.current.dailySteps,
      (reconciledSteps: number, timeStr: string, source: string) => {
        const currentSteps = stateRef.current.dailySteps;
        if (reconciledSteps > currentSteps) {
          alwaysOnStepTracker.setSteps(reconciledSteps);
          syncStepData(
            reconciledSteps,
            Math.round(reconciledSteps * 0.7),
            Math.round(reconciledSteps * 0.25),
            Math.round(reconciledSteps * 0.05)
          );
          setState((prev) => ({
            ...prev,
            dailySteps: reconciledSteps,
            lastGoogleFitSyncTime: timeStr,
          }));
          info(
            'Activity Reconciled',
            `Google Fit background sync reconciled daily steps to ${reconciledSteps.toLocaleString()} (${source}).`
          );
        } else {
          setState((prev) => ({
            ...prev,
            lastGoogleFitSyncTime: timeStr,
          }));
        }
      },
      15 // Periodic background poll every 15 minutes
    );

    return () => {
      googleFitSyncService.destroy();
    };
  }, [syncStepData, info]);

  const resetDailyActiveCounters = useCallback(() => {
    mobileAudio.click();
    mobileHaptics.alert();
    alwaysOnStepTracker.setSteps(0);
    setState((prev) => ({
      ...prev,
      dailySteps: 0,
      vilpaCount: 0,
      waterGlasses: 0,
      dietGates: { m1: false, m2: false, m3: false, lastCheckedDate: getTodayDateKey() },
    }));
    success('Counters Reset to 0', 'Daily steps, stair climbs, and water intake have been reset to 0 for today.');
  }, [success]);

  const deleteMealEntry = useCallback((id: string) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({
      ...prev,
      mealLogs: (prev.mealLogs || []).filter((m) => m.id !== id),
    }));
  }, []);

  const resetPropertyTab = useCallback((target: 'baseline' | 'aip' | 'offer' | 'complete') => {
    mobileAudio.click();
    mobileHaptics.alert();
    setState((prev) => {
      const nextSteps = { ...prev.houseBuyingSteps };
      const nextG1 = { ...prev.goalsChecklists.g1 };

      if (target === 'baseline') {
        nextSteps.hb1 = true;
        nextSteps.hb2 = nextSteps.hb3 = nextSteps.hb4 = nextSteps.hb5 = nextSteps.hb6 = false;
        nextG1.s1 = true; nextG1.s2 = nextG1.s3 = nextG1.s4 = nextG1.s5 = false;
      } else if (target === 'aip') {
        nextSteps.hb1 = nextSteps.hb2 = true;
        nextSteps.hb3 = nextSteps.hb4 = nextSteps.hb5 = nextSteps.hb6 = false;
        nextG1.s1 = nextG1.s2 = nextG1.s3 = true; nextG1.s4 = nextG1.s5 = false;
      } else if (target === 'offer') {
        nextSteps.hb1 = nextSteps.hb2 = nextSteps.hb3 = nextSteps.hb4 = true;
        nextSteps.hb5 = nextSteps.hb6 = false;
        nextG1.s1 = nextG1.s2 = nextG1.s3 = nextG1.s4 = true; nextG1.s5 = false;
      } else if (target === 'complete') {
        nextSteps.hb1 = nextSteps.hb2 = nextSteps.hb3 = nextSteps.hb4 = nextSteps.hb5 = nextSteps.hb6 = true;
        nextG1.s1 = nextG1.s2 = nextG1.s3 = nextG1.s4 = nextG1.s5 = true;
      }

      let nextLifecycle = prev.currentLifecycleStage;
      if (target === 'complete') {
        if (prev.driving.carAcquired) {
          nextLifecycle = 'stage3_house_with_car';
        } else {
          nextLifecycle = 'stage1_pre_house_pre_car';
        }
      } else {
        nextLifecycle = prev.driving.carAcquired ? 'stage2_pre_house_with_car' : 'stage1_pre_house_pre_car';
      }

      return {
        ...prev,
        currentLifecycleStage: nextLifecycle,
        houseBuyingSteps: nextSteps,
        goalsChecklists: {
          ...prev.goalsChecklists,
          g1: nextG1,
        }
      };
    });
  }, []);

  const resetMobilityTab = useCallback((target: 'baseline' | 'theory' | 'practical' | 'complete') => {
    mobileAudio.click();
    mobileHaptics.alert();
    setState((prev) => {
      const nextDriving = { ...prev.driving };
      const nextManoeuvres = { ...nextDriving.manoeuvres };
      const nextG2 = { ...prev.goalsChecklists.g2 };
      const nextG3 = { ...prev.goalsChecklists.g3 };

      if (target === 'baseline') {
        nextDriving.theoryBooked = nextDriving.theoryPassed = false;
        nextDriving.practicalBooked = nextDriving.practicalPassed = nextDriving.carAcquired = false;
        nextDriving.hoursLogged = 0;
        Object.keys(nextManoeuvres).forEach(k => (nextManoeuvres[k as keyof DrivingManoeuvres] = false));
        Object.keys(nextG2).forEach(k => (nextG2[k as keyof typeof nextG2] = false));
        Object.keys(nextG3).forEach(k => (nextG3[k as keyof typeof nextG3] = false));
      } else if (target === 'theory') {
        nextDriving.theoryBooked = nextDriving.theoryPassed = true;
        nextDriving.practicalBooked = nextDriving.practicalPassed = nextDriving.carAcquired = false;
        nextG2.s1 = true;
      } else if (target === 'practical') {
        nextDriving.theoryBooked = nextDriving.theoryPassed = true;
        nextDriving.practicalBooked = true;
        nextDriving.practicalPassed = nextDriving.carAcquired = false;
        nextDriving.hoursLogged = Math.max(nextDriving.hoursLogged, 30);
        nextG2.s1 = nextG2.s2 = nextG2.s3 = nextG2.s4 = true;
      } else if (target === 'complete') {
        nextDriving.theoryBooked = nextDriving.theoryPassed = true;
        nextDriving.practicalBooked = nextDriving.practicalPassed = nextDriving.carAcquired = true;
        nextDriving.hoursLogged = Math.max(nextDriving.hoursLogged, 30);
        Object.keys(nextManoeuvres).forEach(k => (nextManoeuvres[k as keyof DrivingManoeuvres] = true));
        Object.keys(nextG2).forEach(k => (nextG2[k as keyof typeof nextG2] = true));
        Object.keys(nextG3).forEach(k => (nextG3[k as keyof typeof nextG3] = true));
      }

      let nextLifecycle = prev.currentLifecycleStage;
      if (target === 'complete') {
        nextLifecycle = prev.houseBuyingSteps.hb6 ? 'stage3_house_with_car' : 'stage2_pre_house_with_car';
      } else {
        nextLifecycle = 'stage1_pre_house_pre_car';
      }

      return {
        ...prev,
        currentLifecycleStage: nextLifecycle,
        driving: {
          ...nextDriving,
          manoeuvres: nextManoeuvres,
        },
        goalsChecklists: {
          ...prev.goalsChecklists,
          g2: nextG2,
          g3: nextG3,
        }
      };
    });
  }, []);

  const deleteDailyNutritionLog = useCallback((id: string) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({
      ...prev,
      dailyNutritionLogs: (prev.dailyNutritionLogs || []).filter((l) => l.id !== id),
    }));
  }, []);

  const logWorkout = useCallback((decomp: boolean, baseline: boolean) => {
    if (!decomp && !baseline) return;
    mobileAudio.success();
    mobileHaptics.success();

    const cals = (decomp ? 30 : 0) + (baseline ? 120 : 0);
    const fat = (decomp ? 2 : 0) + (baseline ? 8 : 0);
    const hrs = (decomp ? 0.08 : 0) + (baseline ? 0.16 : 0);
    const protocols: string[] = [];
    if (decomp) protocols.push('5-Min Decompression Stretch');
    if (baseline) protocols.push('10-Min Beginner Baseline');

    setState((prev) => ({
      ...prev,
      workouts: { decomp: false, baseline: false },
      workoutHistory: [
        {
          id: `wh-${makeUniqueId('wh')}`,
          date: new Date().toLocaleString('en-GB', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          protocols: protocols.join(' + '),
          calories: cals,
          fat,
          hours: hrs,
        },
        ...prev.workoutHistory.slice(0, 50),
      ],
    }));
  }, []);

  // Executive Weekly & Monthly Submission Gate + Automatic Email Engine
  const [isDispatchingExecutiveEmail, setIsDispatchingExecutiveEmail] = useState(false);
  const [lastExecutiveDispatchMessage, setLastExecutiveDispatchMessage] = useState<string | null>(null);
  const [executiveReportStatus, setExecutiveReportStatus] = useState<{
    authenticatedEmail: string;
    resendConfigured: boolean;
    geminiConfigured: boolean;
    adminFirestoreReady: boolean;
    adminFirestoreError: string | null;
  } | null>(null);

  const refreshExecutiveReportStatus = useCallback(async () => {
    const idToken = await getFirebaseIdToken();
    if (!idToken) {
      setExecutiveReportStatus(null);
      return null;
    }
    try {
      const resp = await fetch('/api/reports/status', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (resp.ok) {
        const data = await resp.json();
        setExecutiveReportStatus(data);
        return data;
      }
    } catch {}
    return null;
  }, []);

  // Hydrate current week & month submissions from Firestore when signed in
  useEffect(() => {
    if (!currentUser) {
      setExecutiveReportStatus(null);
      return;
    }
    const now = new Date();
    const weekId = getIsoWeekId(now);
    const monthId = getMonthId(now);

    refreshExecutiveReportStatus();

    (async () => {
      try {
        const [cloudWeek, cloudMonth] = await Promise.all([
          fetchWeeklySubmissionFromCloud(currentUser.uid, weekId),
          fetchMonthlySubmissionFromCloud(currentUser.uid, monthId),
        ]);

        if (cloudWeek || cloudMonth) {
          setState((prev) => {
            const nextWeekly = { ...(prev.weeklySubmissionGates || {}) };
            const nextMonthly = { ...(prev.monthlySubmissionGates || {}) };

            if (cloudWeek) {
              let parsedCommentary: ExecutiveReportCommentary | undefined;
              if (cloudWeek.commentaryJson) {
                try {
                  parsedCommentary = JSON.parse(cloudWeek.commentaryJson);
                } catch {}
              }
              nextWeekly[weekId] = {
                weekId: cloudWeek.weekId,
                monthId: cloudWeek.monthId,
                weeklyInputsSubmitted: Boolean(cloudWeek.weeklyInputsSubmitted),
                weeklyAuditSubmitted: Boolean(cloudWeek.weeklyAuditSubmitted),
                weeklyReflectionSubmitted: Boolean(cloudWeek.weeklyReflectionSubmitted),
                status: cloudWeek.status,
                updatedAt: cloudWeek.updatedAt,
                sentAt: cloudWeek.sentAt,
                commentary: parsedCommentary || nextWeekly[weekId]?.commentary,
              };
            }

            if (cloudMonth) {
              let parsedCommentary: ExecutiveReportCommentary | undefined;
              if (cloudMonth.commentaryJson) {
                try {
                  parsedCommentary = JSON.parse(cloudMonth.commentaryJson);
                } catch {}
              }
              nextMonthly[monthId] = {
                monthId: cloudMonth.monthId,
                monthlyWealthSubmitted: Boolean(cloudMonth.monthlyWealthSubmitted),
                monthlyAuditSubmitted: Boolean(cloudMonth.monthlyAuditSubmitted),
                monthlyReportSubmitted: Boolean(cloudMonth.monthlyReportSubmitted),
                status: cloudMonth.status,
                updatedAt: cloudMonth.updatedAt,
                sentAt: cloudMonth.sentAt,
                commentary: parsedCommentary || nextMonthly[monthId]?.commentary,
              };
            }

            return {
              ...prev,
              weeklySubmissionGates: nextWeekly,
              monthlySubmissionGates: nextMonthly,
            };
          });
        }
      } catch (err) {
        console.warn('Could not hydrate cloud submission gates:', err);
      }
    })();
  }, [currentUser, refreshExecutiveReportStatus]);

  const dispatchExecutiveReportEmail = useCallback(
    async (
      periodType: 'weekly' | 'monthly',
      explicitPeriodId?: string,
      forceResend = false,
      stateOverride?: AppState
    ) => {
      const now = new Date();
      const periodId =
        explicitPeriodId || (periodType === 'weekly' ? getIsoWeekId(now) : getMonthId(now));
      const monthId = periodType === 'monthly' ? periodId : getMonthId(now);
      const idToken = await getFirebaseIdToken();

      if (!idToken || !auth.currentUser) {
        const msg = 'Sign in with Google first to automatically email your executive report & PDF.';
        setLastExecutiveDispatchMessage(msg);
        warning('Google Sign-In Required', msg);
        return { ok: false, error: msg };
      }

      setIsDispatchingExecutiveEmail(true);
      setLastExecutiveDispatchMessage(
        `Generating complete ${periodType} progress report, Gemini analysis & A4 PDF for ${periodId}...`
      );

      try {
        const activeState = stateOverride || stateRef.current;
        const resp = await fetch('/api/reports/dispatch-executive-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            periodType,
            periodId,
            appState: activeState,
            forceResend,
          }),
        });

        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          const errMsg = data?.error || `Dispatch failed (${resp.status})`;
          setLastExecutiveDispatchMessage(errMsg);
          error('Executive Email Error', errMsg);
          return { ok: false, error: errMsg };
        }

        if (data.alreadySent) {
          setLastExecutiveDispatchMessage(data.message || `Report ${periodId} already emailed.`);
          info('Already Sent', data.message || `Report ${periodId} was already emailed.`);
          return { ok: true, alreadySent: true };
        }

        const commentary: ExecutiveReportCommentary | undefined = data.commentary;
        const sentAt = data.sentAt || (data.emailed ? new Date().toISOString() : undefined);
        const nowIso = new Date().toISOString();
        const nextStatus: 'ready' | 'sent' = data.emailed ? 'sent' : 'ready';

        // Update local state gates with AI commentary & sent status
        setState((prev) => {
          if (periodType === 'weekly') {
            const existing = prev.weeklySubmissionGates?.[periodId] || {
              weekId: periodId,
              monthId,
              weeklyInputsSubmitted: true,
              weeklyAuditSubmitted: true,
              weeklyReflectionSubmitted: true,
              status: 'ready' as const,
              updatedAt: nowIso,
            };
            return {
              ...prev,
              weeklySubmissionGates: {
                ...(prev.weeklySubmissionGates || {}),
                [periodId]: {
                  ...existing,
                  status: nextStatus,
                  updatedAt: nowIso,
                  sentAt: sentAt || existing.sentAt,
                  recipientEmail: data.recipientEmail || existing.recipientEmail,
                  commentary: commentary || existing.commentary,
                },
              },
            };
          }

          const existing = prev.monthlySubmissionGates?.[periodId] || {
            monthId: periodId,
            monthlyWealthSubmitted: true,
            monthlyAuditSubmitted: true,
            monthlyReportSubmitted: true,
            status: 'ready' as const,
            updatedAt: nowIso,
          };
          return {
            ...prev,
            monthlySubmissionGates: {
              ...(prev.monthlySubmissionGates || {}),
              [periodId]: {
                ...existing,
                status: nextStatus,
                updatedAt: nowIso,
                sentAt: sentAt || existing.sentAt,
                recipientEmail: data.recipientEmail || existing.recipientEmail,
                commentary: commentary || existing.commentary,
              },
            },
          };
        });

        // Always persist submission status + full snapshot + commentary via Client Firestore SDK
        try {
          const snapshot = buildCompleteProgressSnapshot(activeState, periodType, periodId, monthId);
          if (periodType === 'weekly') {
            const cur = activeState.weeklySubmissionGates?.[periodId];
            await saveWeeklySubmissionToCloud(auth.currentUser.uid, {
              weekId: periodId,
              monthId,
              userId: auth.currentUser.uid,
              status: nextStatus,
              weeklyInputsSubmitted: cur?.weeklyInputsSubmitted ?? true,
              weeklyAuditSubmitted: cur?.weeklyAuditSubmitted ?? true,
              weeklyReflectionSubmitted: cur?.weeklyReflectionSubmitted ?? true,
              snapshotJson: JSON.stringify(snapshot),
              commentaryJson: commentary ? JSON.stringify(commentary) : undefined,
              updatedAt: nowIso,
              sentAt,
            });
          } else {
            const cur = activeState.monthlySubmissionGates?.[periodId];
            await saveMonthlySubmissionToCloud(auth.currentUser.uid, {
              monthId: periodId,
              userId: auth.currentUser.uid,
              status: nextStatus,
              monthlyWealthSubmitted: cur?.monthlyWealthSubmitted ?? true,
              monthlyAuditSubmitted: cur?.monthlyAuditSubmitted ?? true,
              monthlyReportSubmitted: cur?.monthlyReportSubmitted ?? true,
              snapshotJson: JSON.stringify(snapshot),
              commentaryJson: commentary ? JSON.stringify(commentary) : undefined,
              updatedAt: nowIso,
              sentAt,
            });
          }
        } catch (cloudErr) {
          console.warn('Client Firestore submission save warning:', cloudErr);
        }

        if (data.emailed) {
          const okMsg = `${periodType === 'monthly' ? 'Monthly' : 'Weekly'} Executive Report (${periodId}) emailed to ${data.recipientEmail} with complete A4 PDF attached.`;
          setLastExecutiveDispatchMessage(okMsg);
          mobileAudio.success();
          mobileHaptics.success();
          success('Executive Report Emailed ✓', okMsg);
          mobileNotifications.send(
            `📧 ${periodType === 'monthly' ? 'Monthly' : 'Weekly'} Report Sent (${periodId})`,
            `Delivered to ${data.recipientEmail} with full progress & A4 PDF. #1 Directive: ${commentary?.nextWeekDirective || 'Stay locked on target.'}`,
            '/icon-192.png',
            `report-sent-${periodType}-${periodId}`,
            { tab: 'audit', sectionId: 'executive-submission-center', label: 'Submission Center' }
          );
        } else if (data.missingResendKey) {
          const msg =
            data.message ||
            'AI commentary & A4 PDF generated! Add RESEND_API_KEY in Settings > Secrets to enable automatic inbox emailing.';
          setLastExecutiveDispatchMessage(msg);
          warning('Email Secret Needed (PDF Ready)', msg);
        }

        return { ok: true, ...data };
      } catch (err: any) {
        const errMsg = err?.message || 'Network error dispatching executive report email.';
        setLastExecutiveDispatchMessage(errMsg);
        error('Executive Email Error', errMsg);
        return { ok: false, error: errMsg };
      } finally {
        setIsDispatchingExecutiveEmail(false);
      }
    },
    [success, error, info, warning]
  );

  const submitWeeklyGate = useCallback(
    async (
      gate: 'inputs' | 'audit' | 'reflection',
      explicitValue?: boolean,
      stateOverride?: AppState
    ) => {
      const now = new Date();
      const weekId = getIsoWeekId(now);
      const monthId = getMonthId(now);
      const nowIso = now.toISOString();
      const baseState = stateOverride || stateRef.current;

      const existing: WeeklySubmissionGateState = baseState.weeklySubmissionGates?.[weekId] || {
        weekId,
        monthId,
        weeklyInputsSubmitted: false,
        weeklyAuditSubmitted: false,
        weeklyReflectionSubmitted: false,
        status: 'draft',
        updatedAt: nowIso,
      };

      const nextInputs =
        gate === 'inputs' ? (explicitValue ?? !existing.weeklyInputsSubmitted) : existing.weeklyInputsSubmitted;
      const nextAudit =
        gate === 'audit' ? (explicitValue ?? !existing.weeklyAuditSubmitted) : existing.weeklyAuditSubmitted;
      const nextReflection =
        gate === 'reflection'
          ? (explicitValue ?? !existing.weeklyReflectionSubmitted)
          : existing.weeklyReflectionSubmitted;

      const allThreeDone = nextInputs && nextAudit && nextReflection;
      const nextStatus: 'draft' | 'ready' | 'sent' =
        existing.status === 'sent' ? 'sent' : allThreeDone ? 'ready' : 'draft';

      const updatedGate: WeeklySubmissionGateState = {
        ...existing,
        weeklyInputsSubmitted: nextInputs,
        weeklyAuditSubmitted: nextAudit,
        weeklyReflectionSubmitted: nextReflection,
        status: nextStatus,
        updatedAt: nowIso,
      };

      const nextFullState: AppState = {
        ...baseState,
        weeklySubmissionGates: {
          ...(baseState.weeklySubmissionGates || {}),
          [weekId]: updatedGate,
        },
      };

      setState((prev) => ({
        ...prev,
        weeklySubmissionGates: {
          ...(prev.weeklySubmissionGates || {}),
          [weekId]: updatedGate,
        },
      }));

      // Persist full weekly progress snapshot to Firestore
      if (auth.currentUser) {
        try {
          const snapshot = buildCompleteProgressSnapshot(nextFullState, 'weekly', weekId, monthId);
          await saveWeeklySubmissionToCloud(auth.currentUser.uid, {
            weekId,
            monthId,
            userId: auth.currentUser.uid,
            status: nextStatus,
            weeklyInputsSubmitted: nextInputs,
            weeklyAuditSubmitted: nextAudit,
            weeklyReflectionSubmitted: nextReflection,
            snapshotJson: JSON.stringify(snapshot),
            commentaryJson: updatedGate.commentary ? JSON.stringify(updatedGate.commentary) : undefined,
            updatedAt: nowIso,
            sentAt: updatedGate.sentAt,
          });
        } catch (err) {
          console.warn('Weekly submission Firestore save warning:', err);
        }
      }

      // Auto-email the instant all 3 weekly gates are completed and not yet sent!
      if (allThreeDone && existing.status !== 'sent') {
        await dispatchExecutiveReportEmail('weekly', weekId, false, nextFullState);
      }
    },
    [dispatchExecutiveReportEmail]
  );

  const submitMonthlyGate = useCallback(
    async (
      gate: 'wealth' | 'audit' | 'report',
      explicitValue?: boolean,
      stateOverride?: AppState
    ) => {
      const now = new Date();
      const monthId = getMonthId(now);
      const nowIso = now.toISOString();
      const baseState = stateOverride || stateRef.current;

      const existing: MonthlySubmissionGateState = baseState.monthlySubmissionGates?.[monthId] || {
        monthId,
        monthlyWealthSubmitted: false,
        monthlyAuditSubmitted: false,
        monthlyReportSubmitted: false,
        status: 'draft',
        updatedAt: nowIso,
      };

      const nextWealth =
        gate === 'wealth' ? (explicitValue ?? !existing.monthlyWealthSubmitted) : existing.monthlyWealthSubmitted;
      const nextAudit =
        gate === 'audit' ? (explicitValue ?? !existing.monthlyAuditSubmitted) : existing.monthlyAuditSubmitted;
      const nextReport =
        gate === 'report' ? (explicitValue ?? !existing.monthlyReportSubmitted) : existing.monthlyReportSubmitted;

      const allThreeDone = nextWealth && nextAudit && nextReport;
      const nextStatus: 'draft' | 'ready' | 'sent' =
        existing.status === 'sent' ? 'sent' : allThreeDone ? 'ready' : 'draft';

      const updatedGate: MonthlySubmissionGateState = {
        ...existing,
        monthlyWealthSubmitted: nextWealth,
        monthlyAuditSubmitted: nextAudit,
        monthlyReportSubmitted: nextReport,
        status: nextStatus,
        updatedAt: nowIso,
      };

      const nextFullState: AppState = {
        ...baseState,
        monthlySubmissionGates: {
          ...(baseState.monthlySubmissionGates || {}),
          [monthId]: updatedGate,
        },
      };

      setState((prev) => ({
        ...prev,
        monthlySubmissionGates: {
          ...(prev.monthlySubmissionGates || {}),
          [monthId]: updatedGate,
        },
      }));

      // Persist full monthly progress snapshot to Firestore
      if (auth.currentUser) {
        try {
          const snapshot = buildCompleteProgressSnapshot(nextFullState, 'monthly', monthId, monthId);
          await saveMonthlySubmissionToCloud(auth.currentUser.uid, {
            monthId,
            userId: auth.currentUser.uid,
            status: nextStatus,
            monthlyWealthSubmitted: nextWealth,
            monthlyAuditSubmitted: nextAudit,
            monthlyReportSubmitted: nextReport,
            snapshotJson: JSON.stringify(snapshot),
            commentaryJson: updatedGate.commentary ? JSON.stringify(updatedGate.commentary) : undefined,
            updatedAt: nowIso,
            sentAt: updatedGate.sentAt,
          });
        } catch (err) {
          console.warn('Monthly submission Firestore save warning:', err);
        }
      }

      // Auto-email the instant all 3 monthly gates are completed and not yet sent!
      if (allThreeDone && existing.status !== 'sent') {
        await dispatchExecutiveReportEmail('monthly', monthId, false, nextFullState);
      }
    },
    [dispatchExecutiveReportEmail]
  );

  const downloadCompleteExecutivePdf = useCallback(
    (periodType: 'weekly' | 'monthly', explicitPeriodId?: string) => {
      const now = new Date();
      const periodId =
        explicitPeriodId || (periodType === 'weekly' ? getIsoWeekId(now) : getMonthId(now));
      const monthId = periodType === 'monthly' ? periodId : getMonthId(now);
      const currentState = stateRef.current;
      const snapshot = buildCompleteProgressSnapshot(currentState, periodType, periodId, monthId);
      const cachedCommentary =
        periodType === 'weekly'
          ? currentState.weeklySubmissionGates?.[periodId]?.commentary
          : currentState.monthlySubmissionGates?.[periodId]?.commentary;

      const commentary: ExecutiveReportCommentary = cachedCommentary || {
        topWin: `Deposit capital at £${snapshot.property.depositCapital.toLocaleString()} (${snapshot.property.depositPct}% of target) with £${snapshot.finance.weeklyJointSurplus.toFixed(2)}/wk surplus.`,
        primaryLeak: `Monitor remaining credit commitments (Loan £${snapshot.finance.loanMonthly}/mo, Flex £${snapshot.finance.monzoFlexMonthly}/mo, Credit Card £${snapshot.finance.creditCardMonthly}/mo).`,
        nextWeekDirective: `Submit all 3 ${periodType} gates to receive live Gemini AI executive commentary in your inbox.`,
      };

      const pdfBytes = buildExecutiveReportPdfBytes({
        snapshot,
        commentary,
      });
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `APEX-Report-${periodId}${periodType === 'monthly' ? '-MONTHLY' : ''}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      mobileAudio.success();
      success(
        'Complete A4 PDF Downloaded',
        `Saved APEX-Report-${periodId}${periodType === 'monthly' ? '-MONTHLY' : ''}.pdf with every single progress vector.`
      );
    },
    [success]
  );

  const saveReflectionReport = useCallback(
    (
      tag: string,
      wealth: string,
      health: string,
      driving: string,
      emotions: string,
      upkeep: string,
      stressLevel = 3,
      energyLevel = 7,
      fromStartup = false
    ) => {
      const currentWeekKey = getCurrentWeekKey();
      mobileAudio.success();
      mobileHaptics.success();
      const reportItem = {
        id: makeUniqueId('ref'),
        date: new Date().toLocaleString('en-GB', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        weekKey: currentWeekKey,
        tag: tag.trim() || `Report // ${new Date().toLocaleDateString('en-GB')}`,
        wealth: wealth.trim() || 'No wealth notes logged',
        health: health.trim() || 'No health notes logged',
        driving: driving.trim() || 'No driving notes logged',
        emotions: emotions.trim() || 'Emotional battery balanced. No adverse strain recorded.',
        upkeep: upkeep.trim() || 'Routine life upkeep completed.',
        stressLevel,
        energyLevel,
        reportType: 'weekly' as const,
      };

      setState((prev) => {
        // Strict Once-Per-Week Guard when sealed from Startup
        if (fromStartup) {
          const alreadySealed = (prev.reflectionReports || []).some(
            (r) =>
              r.reportType !== 'daily' &&
              (r.weekKey === currentWeekKey ||
                (() => {
                  const m = r.id?.match(/(\d{13})/);
                  if (!m) return false;
                  const now = new Date();
                  const day = now.getDay();
                  const diff = day === 0 ? 6 : day - 1;
                  const mon = new Date(now);
                  mon.setDate(now.getDate() - diff);
                  mon.setHours(0, 0, 0, 0);
                  return parseInt(m[1], 10) >= mon.getTime();
                })())
          );
          if (alreadySealed) return prev;
        }

        return {
          ...prev,
          reflectionReports: [reportItem, ...prev.reflectionReports.slice(0, 50)],
          scheduledTasks: (prev.scheduledTasks || []).map((t) =>
            t.id === 'task-weekly-reflection'
              ? {
                  ...t,
                  completed: true,
                  completedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
                }
              : t
          ),
        };
      });
      setTimeout(() => {
        addXP(250, 'Weekly Reflection Studio');
        submitWeeklyGate('reflection', true);
      }, 150);
      return reportItem;
    },
    [addXP, submitWeeklyGate]
  );

  const lockAudit = useCallback(
    (reflectionText: string, verifiedCount = 22, fromStartup = false) => {
      const currentWeekKey = getCurrentWeekKey();
      mobileAudio.success();
      mobileHaptics.alert();
      setState((prev) => {
        // Strict Once-Per-Week Guard when sealed from Startup
        if (fromStartup) {
          const alreadyLocked = (prev.auditHistory || []).some(
            (a) =>
              a.weekKey === currentWeekKey ||
              (() => {
                const m = a.id?.match(/(\d{13})/);
                if (!m) return false;
                const now = new Date();
                const day = now.getDay();
                const diff = day === 0 ? 6 : day - 1;
                const mon = new Date(now);
                mon.setDate(now.getDate() - diff);
                mon.setHours(0, 0, 0, 0);
                return parseInt(m[1], 10) >= mon.getTime();
              })()
          );
          if (alreadyLocked) return prev;
        }

        return {
          ...prev,
          auditHistory: [
            {
              id: makeUniqueId('audit'),
              date: new Date().toLocaleString('en-GB', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }),
              weekKey: currentWeekKey,
              status: 'LOCKED & VERIFIED',
              reflection: reflectionText.trim() || 'All vector pillars verified for this weekly cycle.',
              verifiedCount,
            },
            ...prev.auditHistory.slice(0, 50),
          ],
          scheduledTasks: (prev.scheduledTasks || []).map((t) =>
            t.id === 'task-weekly-audit'
              ? {
                  ...t,
                  completed: true,
                  completedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
                }
              : t
          ),
        };
      });
      setTimeout(() => {
        addXP(500, 'Master Audit Governance');
        submitWeeklyGate('audit', true);
      }, 150);
    },
    [addXP, submitWeeklyGate]
  );

  const setVaultDay = useCallback((day: number) => {
    mobileHaptics.slider();
    setState((prev) => ({ ...prev, vaultDay: day }));
  }, []);

  const setSystemVolume = useCallback((vol: number) => {
    setState((prev) => ({ ...prev, systemVolume: vol }));
  }, []);

  const setAODActive = useCallback((active: boolean) => {
    mobileHaptics.tap();
    setState((prev) => ({ ...prev, isAODActive: active }));
  }, []);

  const setRecentsOpen = useCallback((open: boolean) => {
    mobileHaptics.tap();
    setState((prev) => ({ ...prev, isRecentsOpen: open }));
  }, []);

  const setCoachPersona = useCallback((persona: 'drill' | 'executive' | 'medic') => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({ ...prev, coachPersona: persona }));
  }, []);

  const setCustomAppName = useCallback((name: string) => {
    setState((prev) => ({ ...prev, customAppName: name }));
  }, []);

  const setCustomCurrencySymbol = useCallback((symbol: string) => {
    setState((prev) => ({ ...prev, customCurrencySymbol: symbol }));
  }, []);

  const setCustomCoachPrompt = useCallback((prompt: string) => {
    setState((prev) => ({ ...prev, customCoachPrompt: prompt }));
  }, []);

  const initializeBlankWorkspace = useCallback((params: {
    appName: string;
    currencySymbol: string;
    monthlyIncome: number;
    coachPersona: 'drill' | 'executive' | 'medic';
    customCoachPrompt: string;
  }) => {
    mobileAudio.success();
    mobileHaptics.NotificationSuccess();
    
    // Calculate approximate gross from net monthly (rough estimate for initialization)
    const annualNet = params.monthlyIncome * 12;
    const estimatedGross = Math.round(annualNet * 1.35); // Very rough FTB level estimate

    setState((prev) => {
      return {
        ...prev,
        isUniversalBlankTemplate: true,
        customAppName: params.appName,
        customCurrencySymbol: params.currencySymbol,
        customCoachPrompt: params.customCoachPrompt,
        coachPersona: params.coachPersona,
        
        // Reset Vectors to Zero
        depositCapital: 0,
        emergencyFund: 0,
        furnitureStash: 0,
        vilpaCount: 0,
        waterGlasses: 0,
        userXP: 0,
        userLevel: 1,
        achievements: [],
        
        // Clear Lists
        mealLogs: [],
        stepHistory: [],
        reflectionReports: [],
        actionJournal: [],
        dailyProgressLogs: [],
        securedHouseViewings: [],
        carSearchShortlist: [],
        workoutHistory: [],
        microWorkouts: [],
        auditHistory: [],
        dailyNutritionLogs: [],
        matrixLogs: [{ id: makeUniqueId('init'), msg: 'UNIVERSAL KERNEL INITIALIZED', time: new Date().toLocaleTimeString(), type: 'success' }],
        
        // Financial Baseline
        yourGrossAnnualSalary: estimatedGross,
        husbandAnnualSalary: 0,
        oneIncomeMode: true,
        
        // Reset Life Stage
        currentLifecycleStage: 'stage1_pre_house_pre_car',
        
        // Reset Scheduled Tasks
        scheduledTasks: getScheduledTasksForToday(ALL_SCHEDULED_TASKS, { workDayOverride: 'auto' }),
      };
    });
  }, []);

  /**
   * FULL System PHASE RESET & STAGE SYNCHRONIZER
   * Resets all 6 pillars to that phase, unticks all goals (or sets exact phase baseline),
   * resets every tab (Property, Finance pots/bills, Mobility, Car Vault, Health daily checks),
   * and resets Telemetry & Data Analysis including Pension to the exact stage!
   */
  const resetToSystemPhase = useCallback(
    (stage: LifecycleStageId = 'stage1_pre_house_pre_car', untickAllInStage1 = true) => {
      mobileAudio.success();
      mobileHaptics.alert();
      triggerCelebration(0.5, 0.3, '#06b6d4');

      const todayKey = getTodayDateKey();
      const nowLabel = new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });

      setState((prev) => {
        // Canonical Stage 1 Reset (Main System Phase)
        if (stage === 'stage1_pre_house_pre_car') {
          const resetGoals: AppState['goalsChecklists'] = {
            g1: { s1: !untickAllInStage1, s2: !untickAllInStage1, s3: false, s4: false, s5: false },
            g2: { s1: false, s2: false, s3: false, s4: false },
            g3: { s1: false, s2: false, s3: false },
            g4: { s1: false, s2: false, s3: false },
            g5: { s1: false, s2: false, s3: false },
            g6: { s1: !untickAllInStage1, s2: false, s3: false },
          };

          return {
            ...prev,
            currentLifecycleStage: 'stage1_pre_house_pre_car',
            previewMortgageAssistant: false,
            vilpaCount: 0,
            waterGlasses: 0,
            depositCapital: 11900,
            depositTarget: 25000,
            emergencyFund: 1150,
            emergencyFundTarget: 3000,
            furnitureStash: 1250,
            furnitureTarget: 3000,
            monzoFlexClearedThisMonth: false,
            monzoFlexLastClearedDate: undefined,
            pots: {
              'Furniture Vault': 35,
              'Car Vault': 35,
              'Personal Bills Pot': 174,
              'Travel Pot': 58,
              'Driving Pot': 55,
              'Entertainment': 45,
            } as Record<string, number>,
            jointBills: {
              'Rent': 578,
              'Council Tax': 180,
              'Gas & Elec': 75,
              'Sky TV': 46,
              'Broadband': 23.99,
              'TV License': 12.5,
              'Water': 40,
              'Phones': 60,
              'Food Pot': 395,
            } as Record<string, number>,
            personalBills: {
              'Loan': 282,
              'Monzo Flex': 200,
              'Google Storage': 9.49,
              'Microsoft 365': 8.49,
              'HP Ink': 6.49,
              "0% Credit Card (Feb '27)": 150,
            } as Record<string, number>,
            pension: {
              ...initialPensionState,
              stocksIsaBalance: 908,
              stocksIsaWeekly: 25,
              stocksIsaTargetPostHouse: 100,
              workplacePensionBalance: 8642,
              workplacePensionWeekly: 82,
              workplaceContributionPct: 5,
              workplaceMatchPct: 5,
              workplaceTargetPctPostHouse: 10,
              workplaceEmployerPostHousePct: 5,
              workplacePostHouseWeekly: 123,
              history: [
                {
                  id: `pension-reset-s1-${Date.now()}`,
                  date: `${nowLabel} (Stage 1 Baseline)`,
                  stocksIsaBalance: 908,
                  workplacePensionBalance: 8642,
                  totalCombined: 9550,
                  notes: 'Reset to Stage 1 Main System Phase (£25/wk ISA + £82/wk 5%+5% Workplace).',
                },
              ],
              lastUpdated: nowLabel,
            },
            goalsChecklists: resetGoals,
            houseBuyingSteps: {
              hb1: !untickAllInStage1,
              hb2: false,
              hb3: false,
              hb4: false,
              hb5: false,
              hb6: false,
            },
            driving: {
              theoryBooked: false,
              theoryPassed: false,
              practicalBooked: false,
              practicalPassed: false,
              carAcquired: false,
              hoursLogged: untickAllInStage1 ? 0 : 4,
              manoeuvres: {
                parallelPark: false,
                bayParkForward: false,
                bayParkReverse: false,
                pullUpRight: false,
                emergencyStop: false,
                spiralRoundabouts: false,
                independentSatNav: false,
                showMeTellMe: false,
              },
            },
            vaultDay: 1,
            vaultCompletedDays: [],
            dietGates: { m1: false, m2: false, m3: false, lastCheckedDate: todayKey },
            dailyShiftVectors: {},
            scheduledTasks: initialScheduledTasks.map((t) => ({
              ...t,
              completed: false,
              completedAt: undefined,
            })),
          };
        }

        // Canonical Stage 2 Reset (Pre-House with Car Secured)
        if (stage === 'stage2_pre_house_with_car') {
          return {
            ...prev,
            currentLifecycleStage: 'stage2_pre_house_with_car',
            previewMortgageAssistant: false,
            vilpaCount: 0,
            waterGlasses: 0,
            depositCapital: 16500,
            depositTarget: 25000,
            emergencyFund: 1850,
            emergencyFundTarget: 3000,
            furnitureStash: 1500,
            furnitureTarget: 3000,
            monzoFlexClearedThisMonth: true,
            pots: {
              'Furniture Vault': 35,
              'Car Vault': 35,
              'Personal Bills Pot': 231,
              'Car Running Costs': 65,
              'Driving Pot': 0,
              'Entertainment': 45,
            } as Record<string, number>,
            jointBills: {
              'Rent': 578,
              'Council Tax': 180,
              'Gas & Elec': 75,
              'Sky TV': 46,
              'Broadband': 23.99,
              'TV License': 12.5,
              'Water': 40,
              'Phones': 60,
              'Food Pot': 395,
            } as Record<string, number>,
            personalBills: {
              'Loan': 282,
              'Monzo Flex': 0,
              'Google Storage': 9.49,
              'Microsoft 365': 8.49,
              'HP Ink': 6.49,
              "0% Credit Card (Feb '27)": 0,
            } as Record<string, number>,
            pension: {
              ...initialPensionState,
              stocksIsaBalance: 1450,
              stocksIsaWeekly: 25,
              stocksIsaTargetPostHouse: 100,
              workplacePensionBalance: 9850,
              workplacePensionWeekly: 82,
              workplaceContributionPct: 5,
              workplaceMatchPct: 5,
              workplaceTargetPctPostHouse: 10,
              workplaceEmployerPostHousePct: 5,
              workplacePostHouseWeekly: 123,
              history: [
                {
                  id: `pension-reset-s2-${Date.now()}`,
                  date: `${nowLabel} (Stage 2 Baseline)`,
                  stocksIsaBalance: 1450,
                  workplacePensionBalance: 9850,
                  totalCombined: 11300,
                  notes: 'Stage 2 active: Car secured, Pre-House pension baseline (£107/wk).',
                },
              ],
              lastUpdated: nowLabel,
            },
            goalsChecklists: {
              g1: { s1: true, s2: true, s3: false, s4: false, s5: false },
              g2: { s1: true, s2: true, s3: true, s4: true },
              g3: { s1: true, s2: true, s3: true },
              g4: { s1: false, s2: false, s3: false },
              g5: { s1: false, s2: false, s3: false },
              g6: { s1: true, s2: true, s3: false },
            },
            houseBuyingSteps: {
              hb1: true,
              hb2: false,
              hb3: false,
              hb4: false,
              hb5: false,
              hb6: false,
            },
            driving: {
              theoryBooked: true,
              theoryPassed: true,
              practicalBooked: true,
              practicalPassed: true,
              carAcquired: true,
              hoursLogged: 30,
              manoeuvres: {
                parallelPark: true,
                bayParkForward: true,
                bayParkReverse: true,
                pullUpRight: true,
                emergencyStop: true,
                spiralRoundabouts: true,
                independentSatNav: true,
                showMeTellMe: true,
              },
            },
            vaultDay: 365,
            vaultCompletedDays: Array.from({ length: 365 }, (_, i) => i + 1),
            dietGates: { m1: false, m2: false, m3: false, lastCheckedDate: todayKey },
            dailyShiftVectors: {},
            scheduledTasks: initialScheduledTasks.map((t) => ({
              ...t,
              completed: false,
              completedAt: undefined,
            })),
          };
        }

        // Canonical Stage 3 Reset (House & Car Secured — Pension Supercharge Starts!)
        if (stage === 'stage3_house_with_car') {
          return {
            ...prev,
            currentLifecycleStage: 'stage3_house_with_car',
            previewMortgageAssistant: true,
            vilpaCount: 0,
            waterGlasses: 0,
            depositCapital: 25000,
            depositTarget: 25000,
            emergencyFund: 3000,
            emergencyFundTarget: 3000,
            furnitureStash: 2200,
            furnitureTarget: 3000,
            monzoFlexClearedThisMonth: true,
            pots: {
              'Personal Bills Pot': 231,
              'Car Running Costs': 65,
              'Entertainment': 85,
              'Holiday Fund': 60,
              'Date Nights Pot': 40,
            } as Record<string, number>,
            jointBills: {
              'Mortgage': 895,
              'Council Tax': 180,
              'Gas & Elec': 75,
              'Sky TV': 46,
              'Broadband': 23.99,
              'TV License': 12.5,
              'Water': 40,
              'Phones': 60,
              'Food Pot': 395,
            } as Record<string, number>,
            personalBills: {
              'Loan': 282,
              'Monzo Flex': 0,
              'Google Storage': 9.49,
              'Microsoft 365': 8.49,
              'HP Ink': 6.49,
              "0% Credit Card (Feb '27)": 0,
            } as Record<string, number>,
            pension: {
              ...initialPensionState,
              stocksIsaBalance: 2400,
              stocksIsaWeekly: 100,
              stocksIsaTargetPostHouse: 100,
              workplacePensionBalance: 12500,
              workplacePensionWeekly: 123,
              workplaceContributionPct: 10,
              workplaceMatchPct: 5,
              workplaceTargetPctPostHouse: 10,
              workplaceEmployerPostHousePct: 5,
              workplacePostHouseWeekly: 123,
              history: [
                {
                  id: `pension-reset-s3-${Date.now()}`,
                  date: `${nowLabel} (Stage 3 Supercharged)`,
                  stocksIsaBalance: 2400,
                  workplacePensionBalance: 12500,
                  totalCombined: 14900,
                  notes: 'Stage 3 House Secured: Pension Supercharge active (£100/wk ISA + 10% You / 5% Employer Match = £223/wk).',
                },
              ],
              lastUpdated: nowLabel,
            },
            goalsChecklists: {
              g1: { s1: true, s2: true, s3: true, s4: true, s5: false },
              g2: { s1: true, s2: true, s3: true, s4: true },
              g3: { s1: true, s2: true, s3: true },
              g4: { s1: false, s2: false, s3: false },
              g5: { s1: false, s2: false, s3: false },
              g6: { s1: true, s2: true, s3: true },
            },
            houseBuyingSteps: {
              hb1: true,
              hb2: true,
              hb3: true,
              hb4: true,
              hb5: true,
              hb6: true,
            },
            driving: {
              theoryBooked: true,
              theoryPassed: true,
              practicalBooked: true,
              practicalPassed: true,
              carAcquired: true,
              hoursLogged: 30,
              manoeuvres: {
                parallelPark: true,
                bayParkForward: true,
                bayParkReverse: true,
                pullUpRight: true,
                emergencyStop: true,
                spiralRoundabouts: true,
                independentSatNav: true,
                showMeTellMe: true,
              },
            },
            vaultDay: 365,
            vaultCompletedDays: Array.from({ length: 365 }, (_, i) => i + 1),
            dietGates: { m1: false, m2: false, m3: false, lastCheckedDate: todayKey },
            dailyShiftVectors: {},
            scheduledTasks: initialScheduledTasks.map((t) => ({
              ...t,
              completed: false,
              completedAt: undefined,
            })),
          };
        }

        // Canonical Stage 4 Reset (Long-Term Wealth & Lifestyle)
        return {
          ...prev,
          currentLifecycleStage: 'stage4_long_term_wealth',
          previewMortgageAssistant: true,
          vilpaCount: 0,
          waterGlasses: 0,
          depositCapital: 25000,
          depositTarget: 25000,
          emergencyFund: 3000,
          emergencyFundTarget: 3000,
          furnitureStash: 3000,
          furnitureTarget: 3000,
          monzoFlexClearedThisMonth: true,
          pots: {
            'Personal Bills Pot': 231,
            'Car Running Costs': 65,
            'Entertainment': 85,
            'Holiday Fund': 60,
            'Date Nights Pot': 40,
          } as Record<string, number>,
          jointBills: {
            'Mortgage': 895,
            'Council Tax': 180,
            'Gas & Elec': 75,
            'Sky TV': 46,
            'Broadband': 23.99,
            'TV License': 12.5,
            'Water': 40,
            'Phones': 60,
            'Food Pot': 395,
          } as Record<string, number>,
          personalBills: {
            'Loan': 282,
            'Monzo Flex': 0,
            'Google Storage': 9.49,
            'Microsoft 365': 8.49,
            'HP Ink': 6.49,
            "0% Credit Card (Feb '27)": 0,
          } as Record<string, number>,
          pension: {
            ...initialPensionState,
            stocksIsaBalance: 5200,
            stocksIsaWeekly: 100,
            stocksIsaTargetPostHouse: 100,
            workplacePensionBalance: 18400,
            workplacePensionWeekly: 123,
            workplaceContributionPct: 10,
            workplaceMatchPct: 5,
            workplaceTargetPctPostHouse: 10,
            workplaceEmployerPostHousePct: 5,
            workplacePostHouseWeekly: 123,
            history: [
              {
                id: `pension-reset-s4-${Date.now()}`,
                date: `${nowLabel} (Stage 4 Compounding)`,
                stocksIsaBalance: 5200,
                workplacePensionBalance: 18400,
                totalCombined: 23600,
                notes: 'Stage 4 Long-Term Wealth & Lifestyle active (£223/wk supercharged inflows).',
              },
            ],
            lastUpdated: nowLabel,
          },
          goalsChecklists: {
            g1: { s1: true, s2: true, s3: true, s4: true, s5: true },
            g2: { s1: true, s2: true, s3: true, s4: true },
            g3: { s1: true, s2: true, s3: true },
            g4: { s1: false, s2: false, s3: false },
            g5: { s1: false, s2: false, s3: false },
            g6: { s1: true, s2: true, s3: true },
          },
          houseBuyingSteps: {
            hb1: true,
            hb2: true,
            hb3: true,
            hb4: true,
            hb5: true,
            hb6: true,
          },
          driving: {
            theoryBooked: true,
            theoryPassed: true,
            practicalBooked: true,
            practicalPassed: true,
            carAcquired: true,
            hoursLogged: 30,
            manoeuvres: {
              parallelPark: true,
              bayParkForward: true,
              bayParkReverse: true,
              pullUpRight: true,
              emergencyStop: true,
              spiralRoundabouts: true,
              independentSatNav: true,
              showMeTellMe: true,
            },
          },
          vaultDay: 365,
          vaultCompletedDays: Array.from({ length: 365 }, (_, i) => i + 1),
          dietGates: { m1: false, m2: false, m3: false, lastCheckedDate: todayKey },
          dailyShiftVectors: {},
          scheduledTasks: initialScheduledTasks.map((t) => ({
            ...t,
            completed: false,
            completedAt: undefined,
          })),
        };
      });
    },
    [triggerCelebration]
  );

  // Smart Stage Progression: Automatically syncs and resets/completes relevant pillar goals + evolves pots, bills & pension!
  const setLifecycleStage = useCallback(
    (stage: LifecycleStageId, autoSyncPillars = true) => {
      if (!autoSyncPillars) {
        mobileAudio.click();
        mobileHaptics.tap();
        setState((prev) => ({ ...prev, currentLifecycleStage: stage }));
        return;
      }
      // Delegate to full deterministic stage synchronizer so every pillar, tab, telemetry chart & pension resets to that stage
      resetToSystemPhase(stage, stage === 'stage1_pre_house_pre_car');
    },
    [resetToSystemPhase]
  );

  const applyStateUpdates = useCallback((updates: Record<string, unknown>) => {
    setState((prev) => {
      const next: Record<string, unknown> = { ...prev };
      for (const [key, val] of Object.entries(updates)) {
        if (key.includes('.')) {
          const [parent, child] = key.split('.');
          const parentObj = next[parent];
          if (parentObj && typeof parentObj === 'object') {
            (parentObj as Record<string, unknown>)[child] = val;
          }
        } else if (key in next) {
          next[key] = val;
        }
      }
      return next as unknown as AppState;
    });
  }, []);

  // Computed Financials
  const weeklyWage = 705.0;
  const totalPots = Object.values(state.pots).reduce((a, b) => a + b, 0);
  const youTransfer = Math.max(0, weeklyWage - totalPots);
  const husbandTransfer = state.transferHusband;
  const totalWeeklyJoint = youTransfer + husbandTransfer;
  const totalMonthlyJoint = totalWeeklyJoint * 4.333;

  const totalMonthlyJointBills = Object.values(state.jointBills).reduce((a, b) => a + b, 0);

  // Base Fixed Personal Bills (Loan, Monzo Flex, 0% Credit Card, Subscriptions)
  let baseMonthlyPersonalBills = 0;
  Object.entries(state.personalBills).forEach(([_, val]) => {
    baseMonthlyPersonalBills += val || 0;
  });
  const baseWeeklyPersonalBills = baseMonthlyPersonalBills / 4.333;

  // Personal Outgoings & Separate Pots: Furniture Vault (£3,000 Target) & Car Vault (£3,000 Target)
  // Both come 100% out of PERSONAL account money (independent of Joint Account)
  const furnitureVaultPersonalWeekly = state.furnitureVaultPersonalWeekly ?? state.furnitureVaultJointWeekly ?? 35;
  const furnitureVaultExcluded = Boolean(state.furnitureVaultExcluded);
  const activePersonalFurnitureVaultWeekly = furnitureVaultExcluded ? 0 : furnitureVaultPersonalWeekly;
  const activePersonalFurnitureVaultMonthly = activePersonalFurnitureVaultWeekly * 4.333;

  const carVaultPersonalWeekly = state.carVaultPersonalWeekly ?? 35;
  const carVaultExcluded = Boolean(state.carVaultExcluded);
  const activePersonalCarVaultWeekly = carVaultExcluded ? 0 : carVaultPersonalWeekly;
  const activePersonalCarVaultMonthly = activePersonalCarVaultWeekly * 4.333;

  const totalActivePersonalVaultsWeekly =
    activePersonalFurnitureVaultWeekly + activePersonalCarVaultWeekly;
  const totalActivePersonalVaultsMonthly = totalActivePersonalVaultsWeekly * 4.333;

  // Total Monthly Personal Bills (Debts, Loans, Credit Card & Subscriptions ONLY)
  // Furniture Vault and Car Vault are strictly handled in the Weekly Personal Pots section as pots!
  const totalMonthlyPersonalBills = baseMonthlyPersonalBills;
  const totalWeeklyPersonalBills = baseWeeklyPersonalBills;

  const weeklyJointBills = totalMonthlyJointBills / 4.333;
  const yourContributionRatio = totalWeeklyJoint > 0 ? youTransfer / totalWeeklyJoint : 0.677;
  const yourProportionalShareOfBills = weeklyJointBills * yourContributionRatio;
  const splitToJointBills = Math.min(youTransfer, yourProportionalShareOfBills);
  const netPersonalSavings = Math.max(0, youTransfer - splitToJointBills);

  // Net Personal Discretionary / Surplus:
  // Reflects personal cashflow (weekly pots are funded directly from weekly wage)
  const netPersonalDiscretionaryWeekly = netPersonalSavings;
  const netPersonalDiscretionaryMonthly = netPersonalDiscretionaryWeekly * 4.333;

  const monthlyJointSurplus = totalMonthlyJoint - totalMonthlyJointBills;
  const grossWeeklyJointSurplus = monthlyJointSurplus / 4.333;

  // Joint Account Secondary Allocation: ONLY Emergency Fund is tied to Joint Account (You + Husband)
  const emergencyFundJointWeekly = state.emergencyFundJointWeekly ?? 45;
  const emergencyFundExcluded = Boolean(state.emergencyFundExcluded);
  const activeJointEmergencyFundWeekly = emergencyFundExcluded ? 0 : emergencyFundJointWeekly;

  // Total secondary allocation deducted from Joint Account (Emergency Fund only)
  const totalActiveJointSecondaryWeekly = activeJointEmergencyFundWeekly;
  const totalActiveJointSecondaryMonthly = totalActiveJointSecondaryWeekly * 4.333;

  const emergencyFundUserWeekly =
    state.emergencyFundUserWeekly ??
    Math.round(emergencyFundJointWeekly * yourContributionRatio * 100) / 100;
  const emergencyFundHusbandWeekly =
    state.emergencyFundHusbandWeekly ??
    Math.round((emergencyFundJointWeekly - emergencyFundUserWeekly) * 100) / 100;

  // Net joint surplus flowing strictly into £25k House Deposit ISA
  // (When emergency fund is excluded, totalActiveJointSecondaryWeekly is 0, so 100% of joint surplus flows to house deposit sprint)
  const netHouseDepositWeeklySurplus = Math.max(
    0,
    grossWeeklyJointSurplus - totalActiveJointSecondaryWeekly
  );
  const netHouseDepositMonthlySurplus = netHouseDepositWeeklySurplus * 4.333;

  // weeklyJointSurplus reflects net flow into House Deposit ISA
  const weeklyJointSurplus = netHouseDepositWeeklySurplus;

  // Car Vault Balance and £3k Target
  const carVaultBalance = state.carVaultBalance ?? (state.pots['Car Vault (Active in Jan)'] || 0);
  const carVaultTarget = state.carVaultTarget || 3000;
  const carVaultPct = Math.min(100, Math.max(0, (carVaultBalance / carVaultTarget) * 100));

  // Deposit, £3k Emergency Fund, £3k Furniture Vault & £3k Car Vault projections
  const depositTarget = state.depositTarget || 25000;
  const depositPct = Math.min(100, Math.max(0, (state.depositCapital / depositTarget) * 100));
  const emergencyFundTarget = state.emergencyFundTarget || 3000;
  const emergencyFundPct = Math.min(
    100,
    Math.max(0, ((state.emergencyFund || 0) / emergencyFundTarget) * 100)
  );
  const furnitureTarget = state.furnitureTarget || 3000;
  const furniturePct = Math.min(100, Math.max(0, ((state.furnitureStash || 0) / furnitureTarget) * 100));

  const deficit = Math.max(0, depositTarget - state.depositCapital);
  const weeksRemaining = weeklyJointSurplus > 0 ? Math.ceil(deficit / weeklyJointSurplus) : 0;
  const projectedDate = new Date();
  projectedDate.setDate(projectedDate.getDate() + weeksRemaining * 7);

  // Pension & Retirement Age 63 Forecast Engine (Born 6th April 1997)
  const pensionState = state.pension || initialPensionState;
  const birthDate = new Date(pensionState.birthDate || '1997-04-06');
  const now = new Date();
  const currentAge = (now.getTime() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  const targetRetirementAge = pensionState.targetRetirementAge || 63;
  const yearsToRetirement = Math.max(1, targetRetirementAge - currentAge);

  // Is Car Secured? Strictly milestone-based (Vehicle Acquired or Stage 2+). Never active in Stage 1 unless carAcquired is true.
  const isCarSecured = Boolean(
    (state.driving.carAcquired || state.goalsChecklists.g3.s3) &&
      state.currentLifecycleStage !== 'stage1_pre_house_pre_car'
  );

  // Is House Secured? Strictly milestone-based.
  const isHouseSecured = Boolean(
    (state.houseBuyingSteps.hb6 || state.goalsChecklists.g1.s4) &&
      (state.currentLifecycleStage === 'stage3_house_with_car' ||
        state.currentLifecycleStage === 'stage4_long_term_wealth')
  );

  const isHouseAndCarSecured = isHouseSecured && isCarSecured;

  const totalPensionCurrent = (pensionState.stocksIsaBalance || 0) + (pensionState.workplacePensionBalance || 0);
  const weeklyPensionCurrent = (pensionState.stocksIsaWeekly ?? 25) + (pensionState.workplacePensionWeekly ?? 82);
  const monthlyPensionCurrent = weeklyPensionCurrent * 4.333;

  // Post-House Workplace Pension: 10% Employee + 5% Employer Max Match = 15% (£123/wk default, editable)
  const workplacePostHouseWeekly =
    pensionState.workplacePostHouseWeekly ??
    Math.round(
      ((pensionState.workplaceTargetPctPostHouse ?? 10) +
        Math.min(5, pensionState.workplaceEmployerPostHousePct ?? 5)) *
        8.2
    );
  const weeklyPensionPostHouse = (pensionState.stocksIsaTargetPostHouse ?? 100) + workplacePostHouseWeekly;
  const monthlyPensionPostHouse = weeklyPensionPostHouse * 4.333;

  const realRate = 0.06;
  const dynamicYearsToHouse = weeksRemaining > 0 ? weeksRemaining / 52 : 1.1;
  const phase1Years = isHouseSecured ? 0 : Math.min(yearsToRetirement, Math.max(0.05, dynamicYearsToHouse));
  const phase2Years = Math.max(0, yearsToRetirement - phase1Years);

  // 1. Workplace Pension Compounding (Subject to HMRC 25% Tax-Free Lump Sum, remaining 75% Taxable Income)
  const currentWorkplace = pensionState.workplacePensionBalance || 0;
  const phase1WorkplaceWeekly = pensionState.workplacePensionWeekly ?? 82;
  const phase2WorkplaceWeekly = workplacePostHouseWeekly;
  const phase1WorkplaceContrib = phase1WorkplaceWeekly * 52;
  const valWorkplaceEndOfPhase1 =
    phase1Years > 0
      ? currentWorkplace * Math.pow(1 + realRate, phase1Years) +
        phase1WorkplaceContrib * ((Math.pow(1 + realRate, phase1Years) - 1) / realRate)
      : currentWorkplace;
  const phase2WorkplaceContrib = phase2WorkplaceWeekly * 52;
  const projectedWorkplaceNestEgg =
    phase2Years > 0
      ? valWorkplaceEndOfPhase1 * Math.pow(1 + realRate, phase2Years) +
        phase2WorkplaceContrib * ((Math.pow(1 + realRate, phase2Years) - 1) / realRate)
      : valWorkplaceEndOfPhase1;

  // ONLY the Workplace Pension is eligible for the 25% tax-free lump sum; the remaining 75% is taxable income
  const workplaceTaxFreeLumpSum = projectedWorkplaceNestEgg * 0.25;
  const workplaceTaxableBalance = projectedWorkplaceNestEgg * 0.75;
  const workplaceTaxableAnnualDrawdown = workplaceTaxableBalance * 0.04;
  const workplaceTaxableMonthlyDrawdown = workplaceTaxableAnnualDrawdown / 12;

  // 2. Stocks & Shares ISA Compounding (100% Completely TAX FREE: Zero Income Tax, Zero CGT)
  const currentIsa = pensionState.stocksIsaBalance || 0;
  const phase1IsaWeekly = pensionState.stocksIsaWeekly ?? 25;
  const phase2IsaWeekly = pensionState.stocksIsaTargetPostHouse ?? 100;
  const phase1IsaContrib = phase1IsaWeekly * 52;
  const valIsaEndOfPhase1 =
    phase1Years > 0
      ? currentIsa * Math.pow(1 + realRate, phase1Years) +
        phase1IsaContrib * ((Math.pow(1 + realRate, phase1Years) - 1) / realRate)
      : currentIsa;
  const phase2IsaContrib = phase2IsaWeekly * 52;
  const projectedIsaNestEgg =
    phase2Years > 0
      ? valIsaEndOfPhase1 * Math.pow(1 + realRate, phase2Years) +
        phase2IsaContrib * ((Math.pow(1 + realRate, phase2Years) - 1) / realRate)
      : valIsaEndOfPhase1;

  // S&S ISA: Entire balance and drawdown are 100% tax free
  const isaTaxFreeLumpSum = projectedIsaNestEgg; // 100% tax free
  const isaTaxFreeAnnualDrawdown = projectedIsaNestEgg * 0.04; // 100% tax free
  const isaTaxFreeMonthlyDrawdown = isaTaxFreeAnnualDrawdown / 12; // 100% tax free

  // Combined Totals
  const projectedNestEgg = projectedWorkplaceNestEgg + projectedIsaNestEgg;
  const totalTaxFreeLumpSumPotential = workplaceTaxFreeLumpSum + isaTaxFreeLumpSum;
  const totalAnnualDrawdown = workplaceTaxableAnnualDrawdown + isaTaxFreeAnnualDrawdown;
  const totalMonthlyDrawdown = workplaceTaxableMonthlyDrawdown + isaTaxFreeMonthlyDrawdown;
  const taxFreeLumpSum25Pct = workplaceTaxFreeLumpSum; // Strictly 25% of Workplace Pension ONLY

  const isPensionSupercharged = isHouseSecured;
  const activeWeeklyInflow = isPensionSupercharged ? weeklyPensionPostHouse : weeklyPensionCurrent;
  const activeMonthlyInflow = activeWeeklyInflow * 4.333;
  const retirementYear = birthDate.getFullYear() + Math.round(targetRetirementAge);

  const pensionCalculations = {
    isCarSecured,
    isHouseSecured,
    isHouseAndCarSecured,
    isPensionSupercharged,
    currentAge: Number((currentAge || 0).toFixed(1)),
    targetRetirementAge,
    yearsToRetirement: Number((yearsToRetirement || 1).toFixed(1)),
    retirementYear,
    phase1Years: Number((phase1Years || 0).toFixed(1)),
    phase2Years: Number((phase2Years || 0).toFixed(1)),
    totalPensionCurrent: totalPensionCurrent || 0,
    weeklyPensionCurrent: weeklyPensionCurrent || 0,
    monthlyPensionCurrent: monthlyPensionCurrent || 0,
    workplacePostHouseWeekly: workplacePostHouseWeekly || 0,
    weeklyPensionPostHouse: weeklyPensionPostHouse || 0,
    monthlyPensionPostHouse: monthlyPensionPostHouse || 0,
    activeWeeklyInflow: activeWeeklyInflow || 0,
    activeMonthlyInflow: activeMonthlyInflow || 0,
    // Workplace Pension specific breakdown
    projectedWorkplaceNestEgg: Math.round(projectedWorkplaceNestEgg || 0),
    workplaceTaxFreeLumpSum: Math.round(workplaceTaxFreeLumpSum || 0),
    workplaceTaxableBalance: Math.round(workplaceTaxableBalance || 0),
    workplaceTaxableAnnualDrawdown: Math.round(workplaceTaxableAnnualDrawdown || 0),
    workplaceTaxableMonthlyDrawdown: Math.round(workplaceTaxableMonthlyDrawdown || 0),
    // S&S ISA specific breakdown (100% Tax Free)
    projectedIsaNestEgg: Math.round(projectedIsaNestEgg || 0),
    isaTaxFreeLumpSum: Math.round(isaTaxFreeLumpSum || 0),
    isaTaxFreeAnnualDrawdown: Math.round(isaTaxFreeAnnualDrawdown || 0),
    isaTaxFreeMonthlyDrawdown: Math.round(isaTaxFreeMonthlyDrawdown || 0),
    // Combined
    projectedNestEgg: Math.round(projectedNestEgg || 0),
    projectedAnnualDrawdown: Math.round(totalAnnualDrawdown || 0),
    projectedMonthlyDrawdown: Math.round(totalMonthlyDrawdown || 0),
    totalTaxFreeLumpSumPotential: Math.round(totalTaxFreeLumpSumPotential || 0),
    taxFreeLumpSum25Pct: Math.round(workplaceTaxFreeLumpSum || 0),
  };

  // ==========================================
  // DEBTS, LOANS & CREDIT CARD REALLOCATION ENGINE
  // ==========================================
  const paidOffDebtsMap = state.paidOffDebts || {};
  const activeDebtsList: { name: string; monthly: number; weekly: number }[] = [];
  const paidOffDebtsList: { name: string; monthly: number; weekly: number; paidOffAt: string }[] = [];

  let totalOriginalDebtsMonthly = 0;
  let activeDebtsMonthly = 0;
  let freedDebtsMonthly = 0;

  const baselineDebtAmounts: Record<string, number> = {
    'Loan': 282,
    'Monzo Flex': 200,
    "0% Credit Card (Feb '27)": 150,
  };

  Object.entries(state.personalBills || {}).forEach(([billName, amount]) => {
    const isDebt =
      billName.toLowerCase().includes('loan') ||
      billName.toLowerCase().includes('flex') ||
      billName.toLowerCase().includes('card') ||
      billName.toLowerCase().includes('debt');

    const isMarkedPaidOff = Boolean(paidOffDebtsMap[billName]);
    const originalMonthly =
      paidOffDebtsMap[billName]?.originalMonthly ??
      (amount > 0 ? amount : baselineDebtAmounts[billName] ?? 0);

    if (isDebt || originalMonthly > 0) {
      if (isMarkedPaidOff) {
        totalOriginalDebtsMonthly += originalMonthly;
        freedDebtsMonthly += originalMonthly;
        paidOffDebtsList.push({
          name: billName,
          monthly: originalMonthly,
          weekly: Math.round((originalMonthly / 4.333) * 100) / 100,
          paidOffAt: paidOffDebtsMap[billName]?.paidOffAt || 'Paid Off',
        });
      } else if (amount > 0) {
        totalOriginalDebtsMonthly += amount;
        activeDebtsMonthly += amount;
        activeDebtsList.push({
          name: billName,
          monthly: amount,
          weekly: Math.round((amount / 4.333) * 100) / 100,
        });
      }
    }
  });

  // Credit Card: ONLY counted as freed if user explicitly marked credit card cleared
  const isCreditCardCleared = Boolean(state.creditCardCleared) || Boolean(paidOffDebtsMap["0% Credit Card (Feb '27)"]) || Boolean(paidOffDebtsMap['0% Credit Card']);
  if (isCreditCardCleared && !paidOffDebtsList.some(d => d.name.toLowerCase().includes('credit card'))) {
    const ccSaved =
      paidOffDebtsMap["0% Credit Card (Feb '27)"]?.originalMonthly ||
      paidOffDebtsMap['0% Credit Card']?.originalMonthly ||
      (state.personalBills["0% Credit Card (Feb '27)"] > 0
        ? state.personalBills["0% Credit Card (Feb '27)"]
        : 150);
    freedDebtsMonthly += ccSaved;
    paidOffDebtsList.push({
      name: "0% Credit Card (£3,500)",
      monthly: ccSaved,
      weekly: Math.round((ccSaved / 4.333) * 100) / 100,
      paidOffAt: paidOffDebtsMap["0% Credit Card (Feb '27)"]?.paidOffAt || 'Cleared Milestone',
    });
  }

  const freedDebtsWeekly = Math.round((freedDebtsMonthly / 4.333) * 100) / 100;
  const reallocationFocus: 'house_savings' | 'discretionary_pots' = isHouseAndCarSecured
    ? 'discretionary_pots'
    : 'house_savings';

  const isaWeeklyRate = isHouseAndCarSecured
    ? Math.max(100, pensionState.stocksIsaWeekly ?? 100)
    : pensionState.stocksIsaWeekly ?? 25;
  const minimumIsaMaintained = !isHouseAndCarSecured || (pensionState.stocksIsaWeekly ?? 100) >= 100;

  const baselineWeeklySurplusWithoutDebtPayoff = 139.51;
  const weeksWithoutDebtPayoff =
    weeklyJointSurplus > 0 ? Math.ceil(deficit / baselineWeeklySurplusWithoutDebtPayoff) : 0;
  const weeksSavedOnHouseDeposit = Math.max(0, weeksWithoutDebtPayoff - weeksRemaining);

  const discretionaryPotsList = [
    {
      name: 'Holiday Fund',
      currentWeekly: state.pots['Holiday Fund'] || (isHouseAndCarSecured ? 60 : 0),
      potentialWeekly: (state.pots['Holiday Fund'] || 60) + Math.round(freedDebtsWeekly * 0.4),
    },
    {
      name: 'Date Nights Pot',
      currentWeekly: state.pots['Date Nights Pot'] || (isHouseAndCarSecured ? 40 : 0),
      potentialWeekly: (state.pots['Date Nights Pot'] || 40) + Math.round(freedDebtsWeekly * 0.3),
    },
    {
      name: 'Entertainment',
      currentWeekly: state.pots['Entertainment'] || 45,
      potentialWeekly:
        (state.pots['Entertainment'] || (isHouseAndCarSecured ? 85 : 45)) +
        Math.round(freedDebtsWeekly * 0.3),
    },
  ];

  const debtReallocationSummary: DebtReallocationSummary = {
    totalOriginalDebtsMonthly,
    activeDebtsMonthly,
    freedDebtsMonthly,
    freedDebtsWeekly,
    isHouseSecured,
    isCarSecured,
    isHouseAndCarSecured,
    reallocationFocus,
    minimumIsaMaintained,
    isaWeeklyRate,
    boostedDepositSurplusWeekly: weeklyJointSurplus,
    boostedDepositSurplusMonthly: monthlyJointSurplus,
    weeksSavedOnHouseDeposit,
    paidOffDebtsList,
    discretionaryPotsList,
  };

  const markDebtPaidOff = useCallback(
    (debtName: string, isPaid: boolean, customMonthly?: number) => {
      if (debtName === 'Monzo Flex') {
        handleMonzoFlexPayoff(isPaid, customMonthly);
        return;
      }
      mobileAudio.success();
      mobileHaptics.tap();
      const todayStr = new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

      setState((prev) => {
        const nextPaidOff = { ...(prev.paidOffDebts || {}) };
        const nextPersonalBills = { ...prev.personalBills };
        const nextPots = { ...prev.pots };

        const defaultAmounts: Record<string, number> = {
          'Loan': 282,
          'Monzo Flex': 200,
          "0% Credit Card (Feb '27)": 150,
        };

        const originalMonthly =
          customMonthly ??
          nextPaidOff[debtName]?.originalMonthly ??
          (nextPersonalBills[debtName] > 0
            ? nextPersonalBills[debtName]
            : defaultAmounts[debtName] ?? 200);

        const weeklyDebtAmount = originalMonthly / 4.333;

        const isHouseSec = Boolean(
          (prev.houseBuyingSteps.hb6 || prev.goalsChecklists.g1.s4) &&
            (prev.currentLifecycleStage === 'stage3_house_with_car' ||
              prev.currentLifecycleStage === 'stage4_long_term_wealth')
        );
        const isCarSec = Boolean(
          (prev.driving.carAcquired || prev.goalsChecklists.g3.s3) &&
            prev.currentLifecycleStage !== 'stage1_pre_house_pre_car'
        );
        const isBothSecured = isHouseSec && isCarSec;

        if (isPaid) {
          nextPaidOff[debtName] = {
            originalMonthly,
            paidOffAt: todayStr,
            category: debtName.toLowerCase().includes('loan')
              ? 'loan'
              : debtName.toLowerCase().includes('card')
              ? 'credit_card'
              : 'flex',
          };
          nextPersonalBills[debtName] = 0;
          if (debtName === 'Monzo Flex') {
            prev.monzoFlexClearedThisMonth = true;
          }

          // Automatic Reallocation
          if (!isHouseSec) {
            // PHASE 1: WHILST HOUSE IS NOT SECURED -> MAXIMISE HOUSE SAVINGS
            const currentPersonalBillsPot = nextPots['Personal Bills Pot'] ?? 174;
            const nextPersonalBillsPot = Math.max(15, Math.round(currentPersonalBillsPot - weeklyDebtAmount));
            nextPots['Personal Bills Pot'] = nextPersonalBillsPot;
          } else if (isBothSecured) {
            // PHASE 2: ONCE HOUSE AND CAR ARE SECURED -> INCREASE DISCRETIONARY POTS
            const holidayShare = Math.round(weeklyDebtAmount * 0.4);
            const dateNightShare = Math.round(weeklyDebtAmount * 0.3);
            const entertainmentShare = Math.round(weeklyDebtAmount * 0.3);

            nextPots['Holiday Fund'] = (nextPots['Holiday Fund'] || 60) + holidayShare;
            nextPots['Date Nights Pot'] = (nextPots['Date Nights Pot'] || 40) + dateNightShare;
            nextPots['Entertainment'] = (nextPots['Entertainment'] || 85) + entertainmentShare;
          }
        } else {
          // Revert to active
          delete nextPaidOff[debtName];
          nextPersonalBills[debtName] = originalMonthly;
          if (!isHouseSec) {
            const currentPersonalBillsPot = nextPots['Personal Bills Pot'] ?? 174;
            nextPots['Personal Bills Pot'] = Math.round(currentPersonalBillsPot + weeklyDebtAmount);
          }
        }

        // Maintain minimum of £100/week towards stocks & shares ISA for pension once house and car are secured
        const nextPension = { ...prev.pension };
        if (isBothSecured && nextPension.stocksIsaWeekly < 100) {
          nextPension.stocksIsaWeekly = 100;
          nextPension.stocksIsaTargetPostHouse = 100;
        }

        const actionEntry: ActionJournalItem = {
          id: makeUniqueId('act-debt'),
          timestamp: new Date().toLocaleString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }),
          dateKey: getTodayDateKey(),
          vector: 'V06',
          category: isPaid ? 'Debt Cleared & Reallocated' : 'Debt Status Reopened',
          title: `${isPaid ? 'Cleared & Reallocated' : 'Reopened'}: ${debtName} (£${originalMonthly}/mo)`,
          detail: isPaid
            ? !isHouseSec
              ? `Paid off ${debtName} (£${originalMonthly}/mo). Reallocated +£${weeklyDebtAmount.toFixed(2)}/wk straight into £25k House Deposit Surplus!`
              : `Paid off ${debtName} (£${originalMonthly}/mo). Reallocated +£${weeklyDebtAmount.toFixed(2)}/wk to Holiday & Date Nights while locking £100/wk ISA minimum for pension.`
            : `Reopened ${debtName} (£${originalMonthly}/mo). Restored to monthly bills.`,
          metricsSnapshot: `Freed: £${weeklyDebtAmount.toFixed(2)}/wk`,
        };

        return {
          ...prev,
          personalBills: nextPersonalBills,
          paidOffDebts: nextPaidOff,
          pots: nextPots,
          pension: nextPension,
          actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
        };
      });
    },
    []
  );

  const markCreditCardPaidOff = useCallback(
    (isPaid: boolean, customMonthly?: number) => {
      const activeMonthly = state.personalBills["0% Credit Card (Feb '27)"];
      const savedMonthly = state.paidOffDebts?.["0% Credit Card (Feb '27)"]?.originalMonthly;
      const monthlyToUse =
        customMonthly ?? (activeMonthly > 0 ? activeMonthly : savedMonthly ?? 150);
      markDebtPaidOff("0% Credit Card (Feb '27)", isPaid, monthlyToUse);
      setState((prev) => ({
        ...prev,
        creditCardCleared: isPaid,
        creditCardBalance: isPaid ? 0 : 3500,
      }));
    },
    [markDebtPaidOff, state.personalBills, state.paidOffDebts]
  );

  const reallocateDebtSurplusToDeposit = useCallback(
    (weeksToAdd = 1) => {
      mobileAudio.success();
      mobileHaptics.tap();
      setState((prev) => {
        const freedWeekly = debtReallocationSummary.freedDebtsWeekly;
        const amount = Math.round(freedWeekly * weeksToAdd);
        if (amount <= 0) return prev;
        const actionEntry: ActionJournalItem = {
          id: makeUniqueId('act-debt-realloc'),
          timestamp: new Date().toLocaleString('en-GB'),
          dateKey: getTodayDateKey(),
          vector: 'V01',
          category: 'Debt Surplus Reallocated to Deposit',
          title: `Deposited +£${amount.toLocaleString()} from Debt Savings`,
          detail: `Channeled ${weeksToAdd} week(s) of paid-off debt surplus (£${freedWeekly}/wk) straight into House Deposit capital.`,
          metricsSnapshot: `Deposit: £${(prev.depositCapital + amount).toLocaleString()}`,
        };
        return {
          ...prev,
          depositCapital: prev.depositCapital + amount,
          actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
        };
      });
    },
    [debtReallocationSummary.freedDebtsWeekly]
  );

  const distributeDebtSavingsToDiscretionary = useCallback(
    (shares?: { holidayPct?: number; dateNightsPct?: number; entertainmentPct?: number }) => {
      mobileAudio.success();
      mobileHaptics.success();
      setState((prev) => {
        const nextPots = { ...prev.pots };
        if (!('Holiday Fund' in nextPots)) nextPots['Holiday Fund'] = 60;
        if (!('Date Nights Pot' in nextPots)) nextPots['Date Nights Pot'] = 40;
        if (!('Entertainment' in nextPots)) nextPots['Entertainment'] = 85;

        const freedWeekly = debtReallocationSummary.freedDebtsWeekly || 65;
        const hPct = shares?.holidayPct ?? 0.4;
        const dPct = shares?.dateNightsPct ?? 0.3;
        const ePct = shares?.entertainmentPct ?? 0.3;

        const hAdd = Math.round(freedWeekly * hPct);
        const dAdd = Math.round(freedWeekly * dPct);
        const eAdd = Math.round(freedWeekly * ePct);

        nextPots['Holiday Fund'] += hAdd;
        nextPots['Date Nights Pot'] += dAdd;
        nextPots['Entertainment'] += eAdd;

        const nextPension = { ...prev.pension };
        if (nextPension.stocksIsaWeekly < 100) {
          nextPension.stocksIsaWeekly = 100;
          nextPension.stocksIsaTargetPostHouse = 100;
        }

        const actionEntry: ActionJournalItem = {
          id: makeUniqueId('act-discretionary-boost'),
          timestamp: new Date().toLocaleString('en-GB'),
          dateKey: getTodayDateKey(),
          vector: 'V06',
          category: 'Discretionary Pots Supercharged',
          title: `Boosted Discretionary Pots (+£${freedWeekly.toFixed(2)}/wk)`,
          detail: `Holiday Fund +£${hAdd}/wk · Date Nights +£${dAdd}/wk · Entertainment +£${eAdd}/wk (Maintaining £100/wk S&S ISA for pension).`,
        };

        return {
          ...prev,
          pots: nextPots,
          pension: nextPension,
          actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
        };
      });
    },
    [debtReallocationSummary.freedDebtsWeekly]
  );

  // Car Vault Buying Power
  const pounds1p = (state.vaultDay * (state.vaultDay + 1)) / 2 / 100;
  const vaultBuyingPower = pounds1p * 5;
  const actualVaultSaved = state.vaultCompletedDays.reduce((acc, d) => acc + d * 0.05, 0);

  // DVSA Readiness
  const hoursScore = Math.min(35, (state.driving.hoursLogged / 30) * 35);
  const theoryScore = state.driving.theoryPassed ? 25 : state.driving.theoryBooked ? 10 : 0;
  const manoeuvresList = Object.values(state.driving.manoeuvres || {});
  const manoeuvresScore = manoeuvresList.filter(Boolean).length * 5;
  const dvsaReadinessScore = Math.min(100, Math.round(hoursScore + theoryScore + manoeuvresScore));

  const vilpaElevationMeters = state.vilpaCount * 3.2;

  // SLA breach checks
  const isPropertySearchUnlocked = Boolean(
    state.testingUnlockMode || state.depositCapital >= (state.depositTarget || 25000)
  );
  const isAipOverdue =
    isPropertySearchUnlocked &&
    (now.getFullYear() > 2027 || (now.getFullYear() === 2027 && now.getMonth() >= 4)) &&
    !state.goalsChecklists.g1.s3;
  const isMonzoOverdue = now.getDate() > 25 && !state.goalsChecklists.g6.s2 && !state.monzoFlexClearedThisMonth;

  // Universal Action Journal Recorder (Logs any action across the app for AI examination)
  const recordAction = useCallback(
    (
      vector: VectorFilterId,
      category: string,
      title: string,
      detail: string,
      metricsSnapshot?: string
    ) => {
      const now = new Date();
      const entry: ActionJournalItem = {
        id: makeUniqueId('act'),
        timestamp: now.toLocaleString('en-GB', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        dateKey: getTodayDateKey(),
        vector,
        category,
        title,
        detail,
        metricsSnapshot,
      };
      setState((prev) => ({
        ...prev,
        actionJournal: [entry, ...(prev.actionJournal || []).slice(0, 149)],
      }));
    },
    []
  );

  // Step-by-Step Startup Execution Gate Completion
  const completeStartupStep = useCallback(
    (stepNum: 1 | 2 | 3 | 4) => {
      const todayKey = getTodayDateKey();
      const currentWeekKey = getCurrentWeekKey();
      mobileAudio.success();
      mobileHaptics.tap();
      setState((prev) => {
        const current =
          prev.startupChecklist && prev.startupChecklist.dateKey === todayKey
            ? prev.startupChecklist
            : {
                dateKey: todayKey,
                step1ScheduleConfirmed: false,
                step2FinancialPacingVerified: false,
                step3DailyWinLogged: false,
                step4WeeklyGovernanceVerified: false,
                weeklySealedWeekKey: prev.startupChecklist?.weeklySealedWeekKey,
              };
        const updated = {
          ...current,
          step1ScheduleConfirmed: stepNum === 1 ? true : current.step1ScheduleConfirmed,
          step2FinancialPacingVerified: stepNum === 2 ? true : current.step2FinancialPacingVerified,
          step3DailyWinLogged: stepNum === 3 ? true : current.step3DailyWinLogged,
          step4WeeklyGovernanceVerified: stepNum === 4 ? true : current.step4WeeklyGovernanceVerified,
          weeklySealedWeekKey: stepNum === 4 ? currentWeekKey : current.weeklySealedWeekKey,
          completedAt: stepNum === 4 ? new Date().toISOString() : current.completedAt,
        };
        const actionEntry: ActionJournalItem = {
          id: makeUniqueId('act-startup'),
          timestamp: new Date().toLocaleString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }),
          dateKey: todayKey,
          vector: stepNum === 2 ? 'V06' : stepNum === 4 ? 'AUDIT' : 'TASKS',
          category: 'Startup Execution Gate',
          title: `Startup Gate Step ${stepNum} of 4 Verified`,
          detail:
            stepNum === 1
              ? 'Confirmed today schedule mode, wake-up hydration & energy readiness.'
              : stepNum === 2
              ? 'Verified Joint Deposit pacing, Car Vault day & Monzo Flex status.'
              : stepNum === 3
              ? 'Logged Daily Focus Vectors & Daily Win entry.'
              : 'Verified Weekly 5-Pillar Report & Master Audit governance lock.',
        };
        return {
          ...prev,
          startupChecklist: updated,
          actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
        };
      });
    },
    []
  );

  // House Viewing Secured Toggle & Update with Address Details
  const toggleHouseViewingSecured = useCallback(
    (
      houseId: string,
      viewingDetails?: {
        viewingDate?: string;
        viewingTime?: string;
        viewingNotes?: string;
        address?: string;
        postcode?: string;
        agentName?: string;
        agentPhone?: string;
        price?: number;
        forceSecured?: boolean;
      }
    ) => {
      mobileAudio.success();
      mobileHaptics.success();
      setState((prev) => {
        const list = prev.securedHouseViewings?.length
          ? [...prev.securedHouseViewings]
          : [...DEFAULT_HOUSE_SEARCH_RESULTS];
        const idx = list.findIndex((h) => h.id === houseId);
        if (idx === -1) return prev;
        const target = list[idx];
        const nextSecured =
          viewingDetails?.forceSecured !== undefined
            ? viewingDetails.forceSecured
            : !target.viewingSecured;
        const updatedHouse: HouseViewingItem = {
          ...target,
          viewingSecured: nextSecured,
          viewingDate: viewingDetails?.viewingDate ?? target.viewingDate ?? new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
          viewingTime: viewingDetails?.viewingTime ?? target.viewingTime ?? '14:30',
          viewingNotes: viewingDetails?.viewingNotes ?? target.viewingNotes,
          address: viewingDetails?.address ?? target.address,
          postcode: viewingDetails?.postcode ?? target.postcode,
          agentName: viewingDetails?.agentName ?? target.agentName,
          agentPhone: viewingDetails?.agentPhone ?? target.agentPhone,
          price: viewingDetails?.price ?? target.price,
        };
        list[idx] = updatedHouse;
        const anySecured = list.some((h) => h.viewingSecured);
        const actionEntry: ActionJournalItem = {
          id: makeUniqueId('act-house'),
          timestamp: new Date().toLocaleString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }),
          dateKey: getTodayDateKey(),
          vector: 'V01',
          category: nextSecured ? 'House Viewing Secured ✓' : 'House Viewing Updated',
          title: `${nextSecured ? 'Viewing Secured' : 'Viewing Unchecked'}: ${updatedHouse.address}, ${updatedHouse.postcode}`,
          detail: `£${updatedHouse.price.toLocaleString()} (${updatedHouse.bedrooms} Bed) via ${updatedHouse.agentName} (${updatedHouse.agentPhone}). Viewing slot: ${updatedHouse.viewingDate || 'TBD'} @ ${updatedHouse.viewingTime || 'TBD'}. ${updatedHouse.viewingNotes || ''}`,
          metricsSnapshot: `Price: £${updatedHouse.price.toLocaleString()} · Deposit: £${prev.depositCapital.toLocaleString()}`,
        };
        return {
          ...prev,
          securedHouseViewings: list,
          houseBuyingSteps: {
            ...prev.houseBuyingSteps,
            hb3: anySecured ? true : prev.houseBuyingSteps.hb3,
          },
          actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
        };
      });
    },
    []
  );

  // Add Custom House Listing / Viewing with Address Details
  const addCustomHouseViewing = useCallback(
    (houseInput: {
      title: string;
      address: string;
      postcode: string;
      price: number;
      bedrooms: number;
      bathrooms?: number;
      propertyType?: string;
      ukHouseCategory?: UkHouseCategory;
      gardenDetails?: string;
      parkingDetails?: string;
      agentName: string;
      agentPhone: string;
      viewingDate?: string;
      viewingTime?: string;
      viewingNotes?: string;
      viewingSecured?: boolean;
    }) => {
      mobileAudio.success();
      mobileHaptics.success();
      const validBeds = houseInput.bedrooms === 2 ? 2 : 3;
      const cat: UkHouseCategory =
        houseInput.ukHouseCategory ||
        (houseInput.propertyType?.includes('Detached') && !houseInput.propertyType?.includes('Semi')
          ? 'Detached'
          : houseInput.propertyType?.includes('Semi')
          ? 'Semi-Detached'
          : 'Terraced');
      const priceVal = houseInput.price || 195000;
      const gardenText = houseInput.gardenDetails || 'Enclosed private rear lawn garden & patio area';
      const parkingText = houseInput.parkingDetails || 'Private off-road driveway / allocated parking';
      const houseId = makeUniqueId('house-custom');
      const mCalc = calculateUk30YearMortgage(priceVal, 25000);
      const gallery = buildHouseGallery({
        houseId,
        category: cat,
        brickTone: cat === 'Detached' ? 'warm-stone' : cat === 'Semi-Detached' ? 'buff-brick' : 'red-brick',
        bedrooms: validBeds,
        addressLabel: `${houseInput.address}, ${houseInput.postcode.toUpperCase()}`,
        gardenSummary: gardenText,
        parkingSummary: parkingText,
        priceLabel: `£${priceVal.toLocaleString()}`,
      });
      const newHouse: HouseViewingItem = {
        id: houseId,
        title: houseInput.title || `${validBeds}-Bed ${cat} House · ${houseInput.address}`,
        address: houseInput.address,
        postcode: houseInput.postcode.toUpperCase(),
        price: priceVal,
        bedrooms: validBeds,
        bathrooms: houseInput.bathrooms || 1,
        propertyType: `${cat} (Freehold — Outright Purchase Only)`,
        ukHouseCategory: cat,
        tenure: 'Freehold',
        purchaseOnly: true,
        gardenDetails: gardenText,
        parkingDetails: parkingText,
        predictedMonthlyMortgage30Yr: mCalc.monthlyRepayment,
        mortgageRatePct: mCalc.annualInterestRatePct,
        mortgageLoanAmount: mCalc.loanAmount,
        councilTaxBand: 'Band B (£168/mo)',
        floorAreaSqFt: validBeds === 3 ? 945 : 795,
        epc: 'C',
        portal: 'Custom',
        imageUrl: gallery[0].imageUrl,
        gallery,
        description:
          houseInput.viewingNotes ||
          `Established ${validBeds}-bedroom ${cat.toLowerCase()} freehold house for outright purchase at ${houseInput.address}, ${houseInput.postcode.toUpperCase()}. Features ${gardenText.toLowerCase()} and ${parkingText.toLowerCase()}.`,
        agentName: houseInput.agentName || 'Local Estate Agent',
        agentPhone: houseInput.agentPhone || '01933 418917',
        agentEmail: 'viewings@estateagent.co.uk',
        portalUrl:
          'https://www.rightmove.co.uk/property-for-sale/find.html?searchLocation=Rushden&minPrice=180000&maxPrice=210000&radius=5.0',
        viewingSecured: houseInput.viewingSecured ?? true,
        viewingDate: houseInput.viewingDate || new Date().toISOString().slice(0, 10),
        viewingTime: houseInput.viewingTime || '15:00',
        viewingNotes: houseInput.viewingNotes || 'Viewing secured with address details confirmed.',
        addedAt: 'Added Just Now',
      };
      setState((prev) => {
        const actionEntry: ActionJournalItem = {
          id: makeUniqueId('act-custom-house'),
          timestamp: new Date().toLocaleString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }),
          dateKey: getTodayDateKey(),
          vector: 'V01',
          category: 'Custom House Viewing Logged',
          title: `Added Property Viewing: ${newHouse.address}, ${newHouse.postcode}`,
          detail: `£${newHouse.price.toLocaleString()} · Agent: ${newHouse.agentName} · Date: ${newHouse.viewingDate} ${newHouse.viewingTime}. ${newHouse.viewingNotes}`,
        };
        return {
          ...prev,
          securedHouseViewings: [newHouse, ...(prev.securedHouseViewings || [])],
          houseBuyingSteps: {
            ...prev.houseBuyingSteps,
            hb3: newHouse.viewingSecured ? true : prev.houseBuyingSteps.hb3,
          },
          actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
        };
      });
    },
    []
  );

  // Toggle Car Inspection / Test Drive Secured
  const toggleCarInspectionSecured = useCallback(
    (carId: string, inspectionDate?: string, notes?: string) => {
      mobileAudio.success();
      mobileHaptics.success();
      setState((prev) => {
        const list = prev.carSearchShortlist?.length
          ? [...prev.carSearchShortlist]
          : [...DEFAULT_CAR_SEARCH_RESULTS];
        const idx = list.findIndex((c) => c.id === carId);
        if (idx === -1) return prev;
        const target = list[idx];
        const nextSecured = !target.inspectionSecured;
        const updatedCar: CarListingItem = {
          ...target,
          inspectionSecured: nextSecured,
          inspectionDate:
            inspectionDate ||
            target.inspectionDate ||
            new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
          notes: notes ?? target.notes,
        };
        list[idx] = updatedCar;
        const actionEntry: ActionJournalItem = {
          id: makeUniqueId('act-car'),
          timestamp: new Date().toLocaleString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }),
          dateKey: getTodayDateKey(),
          vector: 'V02',
          category: nextSecured ? 'Car Test Drive / Inspection Secured ✓' : 'Car Shortlist Updated',
          title: `${nextSecured ? 'Test Drive Secured' : 'Shortlist Unchecked'}: ${updatedCar.year} ${updatedCar.title}`,
          detail: `£${updatedCar.price.toLocaleString()} (${updatedCar.mileage.toLocaleString()} mi) at ${updatedCar.sellerName} (${updatedCar.sellerLocation}). Date: ${updatedCar.inspectionDate}.`,
        };
        return {
          ...prev,
          carSearchShortlist: list,
          actionJournal: [actionEntry, ...(prev.actionJournal || []).slice(0, 149)],
        };
      });
    },
    []
  );

  // Register Biometric Credential / Passkey
  const registerBiometricCredential = useCallback((credentialId: string, pin?: string) => {
    setState((prev) => ({
      ...prev,
      biometricCredentialId: credentialId,
      biometricPin: pin || prev.biometricPin || '2027',
    }));
  }, []);

  // Reversible Testing Unlock Mode Toggle:
  // When turned ON: saves exact snapshot and unlocks all gates/stages/features/searches for previewing.
  // When turned OFF: restores exact normal state as if nothing happened.
  const toggleTestingUnlockMode = useCallback(() => {
    mobileAudio.success();
    mobileHaptics.alert();
    setState((prev) => {
      const nextMode = !prev.testingUnlockMode;
      const todayKey = getTodayDateKey();

      if (nextMode) {
        const snapshotObj = {
          currentLifecycleStage: prev.currentLifecycleStage,
          previewMortgageAssistant: prev.previewMortgageAssistant,
          depositCapital: prev.depositCapital,
          depositTarget: prev.depositTarget,
          emergencyFund: prev.emergencyFund,
          emergencyFundTarget: prev.emergencyFundTarget,
          furnitureStash: prev.furnitureStash,
          furnitureTarget: prev.furnitureTarget,
          monzoFlexClearedThisMonth: prev.monzoFlexClearedThisMonth,
          pots: prev.pots,
          jointBills: prev.jointBills,
          personalBills: prev.personalBills,
          pension: prev.pension,
          goalsChecklists: prev.goalsChecklists,
          houseBuyingSteps: prev.houseBuyingSteps,
          driving: prev.driving,
          vaultDay: prev.vaultDay,
          vaultCompletedDays: prev.vaultCompletedDays,
          startupChecklist: prev.startupChecklist,
        };

        return {
          ...prev,
          testingUnlockMode: true,
          preTestingSnapshot: JSON.stringify(snapshotObj),
          currentLifecycleStage: 'stage4_long_term_wealth',
          previewMortgageAssistant: true,
          depositCapital: Math.max(prev.depositCapital, prev.depositTarget || 25000),
          emergencyFund: Math.max(prev.emergencyFund || 0, prev.emergencyFundTarget || 3000),
          furnitureStash: Math.max(prev.furnitureStash || 0, prev.furnitureTarget || 3000),
          monzoFlexClearedThisMonth: true,
          goalsChecklists: {
            g1: { s1: true, s2: true, s3: true, s4: true, s5: true },
            g2: { s1: true, s2: true, s3: true, s4: true },
            g3: { s1: true, s2: true, s3: true },
            g4: { s1: true, s2: true, s3: true },
            g5: { s1: true, s2: true, s3: true },
            g6: { s1: true, s2: true, s3: true },
          },
          houseBuyingSteps: {
            hb1: true,
            hb2: true,
            hb3: true,
            hb4: true,
            hb5: true,
            hb6: true,
          },
          driving: {
            ...prev.driving,
            theoryBooked: true,
            theoryPassed: true,
            practicalBooked: true,
            practicalPassed: true,
            carAcquired: true,
            hoursLogged: Math.max(prev.driving.hoursLogged, 30),
            manoeuvres: {
              parallelPark: true,
              bayParkForward: true,
              bayParkReverse: true,
              pullUpRight: true,
              emergencyStop: true,
              spiralRoundabouts: true,
              independentSatNav: true,
              showMeTellMe: true,
            },
          },
          vaultDay: 365,
          vaultCompletedDays: Array.from({ length: 365 }, (_, i) => i + 1),
          startupChecklist: {
            dateKey: todayKey,
            step1ScheduleConfirmed: true,
            step2FinancialPacingVerified: true,
            step3DailyWinLogged: true,
            step4WeeklyGovernanceVerified: true,
            completedAt: new Date().toISOString(),
          },
        };
      } else {
        // Restore normal state from preTestingSnapshot
        if (prev.preTestingSnapshot) {
          try {
            const restored = JSON.parse(prev.preTestingSnapshot);
            return {
              ...prev,
              ...restored,
              testingUnlockMode: false,
              preTestingSnapshot: null,
            };
          } catch {}
        }
        return {
          ...prev,
          testingUnlockMode: false,
          preTestingSnapshot: null,
        };
      }
    });
  }, []);

  // Dismiss a Scheduled Report Popup for its current cycle
  const dismissReportCycle = useCallback((cadence: ReportCadence) => {
    mobileAudio.click();
    mobileHaptics.tap();
    const cycleKey = getCycleKeyForCadence(cadence);
    setState((prev) => ({
      ...prev,
      dismissedReportCycles: {
        ...(prev.dismissedReportCycles || {}),
        [cadence]: cycleKey,
      },
    }));
  }, []);

  // Strict Prerequisite Locks for House Searching & Car Searching
  const applyMatrixPatch = useCallback((patch: Omit<SystemPatch, 'id' | 'timestamp' | 'applied'>) => {
    setState((prev) => {
      const id = makeUniqueId('patch');
      const newPatch: SystemPatch = {
        ...patch,
        id,
        timestamp: new Date().toISOString(),
        applied: true,
      };
      return {
        ...prev,
        systemPatches: [...(prev.systemPatches || []), newPatch],
      };
    });
    success('System Protocol Updated', patch.description);
    mobileAudio.success();
    mobileHaptics.alert();
  }, [success]);

  // Inject CSS patches dynamically
  useEffect(() => {
    const patches = state.systemPatches || [];
    const cssPatches = patches.filter(p => p.type === 'css' && p.applied);
    
    // Remove existing dynamic styles
    const existing = document.getElementById('synergy-dynamic-styles');
    if (existing) existing.remove();
    
    if (cssPatches.length > 0) {
      const styleEl = document.createElement('style');
      styleEl.id = 'synergy-dynamic-styles';
      styleEl.innerHTML = cssPatches.map(p => p.value).join('\n');
      document.head.appendChild(styleEl);
    }
  }, [state.systemPatches]);

  const isHouseSearchUnlocked = Boolean(
    state.testingUnlockMode || state.depositCapital >= (state.depositTarget || 25000)
  );
  const isCarSearchUnlocked = Boolean(
    state.testingUnlockMode || state.driving.practicalPassed
  );

  return {
    state,
    setState,
    activeTab,
    setActiveTab,
    focusedTarget,
    navigateToNotificationTarget,
    clearFocusedTarget,
    recordAction,
    completeStartupStep,
    startupCompletion: getStartupCompletionStatus(state),
    toggleHouseViewingSecured,
    addCustomHouseViewing,
    toggleCarInspectionSecured,
    registerBiometricCredential,
    toggleTestingUnlockMode,
    dismissReportCycle,
    isHouseSearchUnlocked,
    isCarSearchUnlocked,
    // Google Cloud Sync & Auth
    currentUser,
    isCloudSyncing,
    lastCloudSync,
    handleGoogleLogin,
    handleGoogleLogout,
    syncToCloudNow,
    forceHardSync,
    importStateFromJson,
    // Coach Interaction
    pendingCoachPrompt,
    sendToCoach,
    consumePendingCoachPrompt,
    // Work-Day vs Day-Off & Alarm Clock + Scheduled Tasks
    isWorkingToday,
    setWorkDayOverride,
    setAnnualLeaveRange,
    clearAllDayOverrides,
    activeAlarmModal,
    triggerWorkDayAlarm,
    dismissWorkDayAlarm,
    snoozeWorkDayAlarm,
    triggerManualNotificationCheck,
    testPushNotification,
    isPullingCalendar,
    pullAndAnalyzeGoogleCalendar,
    reconcileAndAdjustSchedule,
    isGeneratingAiReport,
    generateLiveAiReportOpinion,
    downloadReportAsPdf,
    saveReportPdfToGoogleDrive,
    toggleScheduledTask,
    updateScheduledTaskTime,
    addCustomScheduledTask,
    deleteScheduledTask,
    resetScheduledTasks,
    // Full System Phase Reset
    resetToSystemPhase,
    // Financial updates & Quick Hub
    markMonzoFlexCleared,
    updateEmergencyFund,
    adjustEmergencyFundDelta,
    // Joint Account Secondary Allocations (Emergency Fund & Furniture Vault)
    toggleJointEmergencyFund,
    updateJointEmergencyFundWeekly,
    bankJointEmergencyFundWeekly,
    togglePersonalFurnitureVault,
    toggleJointFurnitureVault: togglePersonalFurnitureVault,
    togglePersonalCarVault,
    toggleJointCarVault: togglePersonalCarVault,
    updatePersonalCarVaultWeekly,
    bankPersonalCarVaultWeekly,
    updateCarVaultBalance,
    adjustCarVaultDelta,
    updatePersonalFurnitureVaultWeekly,
    bankPersonalFurnitureVaultWeekly,
    updateFurnitureStash,
    adjustFurnitureStashDelta,
    updatePotAmount,
    adjustPotDelta,
    updateStocksIsaWeekly,
    updatePensionContributions,
    // Debts & Reallocation Engine
    debtReallocation: debtReallocationSummary,
    markDebtPaidOff,
    markCreditCardPaidOff,
    reallocateDebtSurplusToDeposit,
    distributeDebtSavingsToDiscretionary,
    // Pension Tracking & Retirement Age 63 Simulator
    setTargetRetirementAge,
    updatePensionMonthly,
    pensionCalculations: {
      ...pensionCalculations,
      birthDateStr: '6th April 1997',
      minimumIsaMaintained: isHouseAndCarSecured ? (state.pension?.stocksIsaWeekly ?? 100) >= 100 : true,
    },
    // Daily progress logging & Shift Vector Daily Checks
    logDailyGoalProgress,
    deleteDailyGoalProgress,
    toggleDailyShiftVector,
    logDailyNutritionGates,
    // Micro-Workouts & Notifications
    logMicroWorkout,
    deleteMicroWorkout,
    runNotificationEvaluation,
    updateNotificationSettings,
    // Actions
    toggleGoalSubstep,
    toggleHouseBuyingStep,
    toggleDrivingStage,
    toggleDrivingManoeuvre,
    toggleVaultCompletedDay,
    updateDrivingHours,
    addDrivingLesson,
    completeDrivingLesson,
    deleteDrivingLesson,
    updateTheoryTest,
    addTheoryStudyBlock,
    updateTheoryStudyBlockMockResult,
    toggleTheoryStudyBlockCompleted,
    deleteTheoryStudyBlock,
    generateIntelligentStudyBlocks,
    mockReminderModal,
    triggerMockTheoryReminder,
    closeMockTheoryReminder,
    addTheoryMockTest,
    deleteTheoryMockTest,
    updateHouseDepositBreakdown,
    updatePracticalTest,
    incrementVilpa,
    logWater,
    toggleDietGate,
    logMealEntry,
    syncStepData,
    syncGoogleFitSteps,
    triggerGoogleFitBackgroundSync,
    reauthorizeGoogleFit,
    runGoogleFitDiagnostics,
    resetDailyActiveCounters,
    googleFitActivationModal,
    setGoogleFitActivationModal,
    forceLoadFromLocalStorage,
    applyMatrixPatch,
    deleteMealEntry,
    deleteDailyNutritionLog,
    logWorkout,
    saveReflectionReport,
    lockAudit,
    // Executive Weekly & Monthly Submission Gates & Auto-Email Engine
    isDispatchingExecutiveEmail,
    lastExecutiveDispatchMessage,
    executiveReportStatus,
    refreshExecutiveReportStatus,
    submitWeeklyGate,
    submitMonthlyGate,
    dispatchExecutiveReportEmail,
    downloadCompleteExecutivePdf,
    lockRecommendationToTask,
    promoteNeuralTask,
    pinTask,
    unpinTask,
    setVaultDay,
    setSystemVolume,
    setAODActive,
    setRecentsOpen,
    setCoachPersona,
    setCustomAppName,
    setCustomCurrencySymbol,
    setCustomCoachPrompt,
    initializeBlankWorkspace,
    setLifecycleStage,
    resetPropertyTab,
    resetMobilityTab,
    applyStateUpdates,
    triggerCelebration,
    addXP,
    // Financial computations
    finances: {
      weeklyWage,
      totalPots,
      youTransfer,
      husbandTransfer,
      totalWeeklyJoint,
      totalMonthlyJoint,
      weeklyJointBills,
      totalMonthlyJointBills,
      baseMonthlyPersonalBills,
      baseWeeklyPersonalBills,
      totalMonthlyPersonalBills,
      totalWeeklyPersonalBills,
      yourContributionRatio,
      yourProportionalShareOfBills,
      splitToJointBills,
      netPersonalSavings,
      netPersonalDiscretionaryWeekly,
      netPersonalDiscretionaryMonthly,
      weeklyJointSurplus,
      monthlyJointSurplus,
      grossWeeklyJointSurplus,
      netHouseDepositWeeklySurplus,
      netHouseDepositMonthlySurplus,
      // Joint Account Secondary Allocations (Emergency Fund ONLY)
      emergencyFundJointWeekly,
      emergencyFundExcluded,
      activeJointEmergencyFundWeekly,
      emergencyFundUserWeekly,
      emergencyFundHusbandWeekly,
      totalActiveJointSecondaryWeekly,
      totalActiveJointSecondaryMonthly,
      // Personal Account Secondary Allocations (Furniture Vault & Car Vault)
      furnitureVaultPersonalWeekly,
      furnitureVaultJointWeekly: furnitureVaultPersonalWeekly,
      furnitureVaultExcluded,
      activePersonalFurnitureVaultWeekly,
      activePersonalFurnitureVaultMonthly,
      furnitureVaultUserWeekly: furnitureVaultPersonalWeekly,
      furnitureVaultHusbandWeekly: 0,
      activeJointFurnitureVaultWeekly: 0,
      carVaultPersonalWeekly,
      carVaultExcluded,
      activePersonalCarVaultWeekly,
      activePersonalCarVaultMonthly,
      totalActivePersonalVaultsWeekly,
      totalActivePersonalVaultsMonthly,
      carVaultBalance,
      carVaultTarget,
      carVaultPct,
    },
    property: {
      depositTarget,
      depositPct,
      emergencyFundTarget,
      emergencyFundPct,
      furnitureTarget,
      furniturePct,
      weeksRemaining,
      isPropertySearchUnlocked,
      projectedDate: projectedDate.toLocaleDateString('en-GB', {
        month: 'short',
        year: 'numeric',
      }),
    },
    vault: {
      carVaultBalance,
      carVaultTarget,
      carVaultPct,
      vaultBuyingPower,
      actualVaultSaved,
    },
    sla: {
      isAipOverdue,
      isMonzoOverdue,
    },
    advanced: {
      dvsaReadinessScore,
      vilpaElevationMeters,
      waterLiters: (state.waterGlasses * 0.25).toFixed(2),
    },
  };
}

export type AppStateHook = ReturnType<typeof useAppState>;
