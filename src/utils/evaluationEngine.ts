import { AppState, DailyWeeklyTaskItem, ReportCadence } from '../types';

export interface MobileNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  type: 'alert' | 'info' | 'success' | 'warning';
  category: 'goals' | 'nutrition' | 'audit' | 'exercise' | 'alarm' | 'isa-pension';
  isAlarm?: boolean;
  geminiPrompt?: string;
  tag?: string;
}

export function parseTimeMinutes(timeStr: string): number {
  const parts = (timeStr || '00:00').split(':');
  const h = parseInt(parts[0] || '0', 10);
  const m = parseInt(parts[1] || '0', 10);
  return (isNaN(h) ? 0 : h) * 60 + (isNaN(m) ? 0 : m);
}

export function getMinutesUntilDue(dueTimeStr: string, now = new Date()): number {
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const dueMins = parseTimeMinutes(dueTimeStr);
  let diff = dueMins - nowMins;
  if (diff < -720) diff += 1440; // wrap forward across midnight
  if (diff > 720) diff -= 1440; // wrap backward across midnight
  return diff;
}

export function isTodayWorkDay(state: AppState, now = new Date()): boolean {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const dateKey = `${y}-${m}-${d}`;
  
  const dayOverride = state.dayOverrides?.[dateKey];
  if (dayOverride === 'work-day') return true;
  if (dayOverride === 'day-off') return false;

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  if (dateKey === todayKey) {
    if (state.workDayOverride === 'work-day') return true;
    if (state.workDayOverride === 'day-off') return false;
  }

  const day = now.getDay(); // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  return day >= 1 && day <= 4; 
}

export function getDesignatedDueReports(
  state: AppState,
  now = new Date()
): ReportCadence[] {
  const due: ReportCadence[] = [];
  const hour = now.getHours();
  const date = now.getDate();
  const month = now.getMonth(); 
  const daysInMonth = new Date(now.getFullYear(), month + 1, 0).getDate();
  const isLastDayOfMonth = date === daysInMonth;
  const isQuarterEndMonth = month === 2 || month === 5 || month === 8 || month === 11;
  const isYearEnd = month === 11 && date === 31;

  if (isYearEnd && hour >= 17) due.push('yearly');
  if (isLastDayOfMonth && isQuarterEndMonth && hour >= 17) due.push('quarterly');
  if (isLastDayOfMonth && hour >= 17) due.push('monthly');
  if (now.getDay() === 0 && hour >= 17) due.push('weekly');
  
  // Daily check
  const isShiftToday = isTodayWorkDay(state, now);
  if (isShiftToday && hour >= 13) due.push('daily');
  else if (!isShiftToday && hour >= 20) due.push('daily');

  return due;
}

export function evaluateBackgroundTriggers(state: AppState, now = new Date()): MobileNotification[] {
  const triggered: MobileNotification[] = [];
  const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const isShiftToday = isTodayWorkDay(state, now);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const isShiftTomorrow = isTodayWorkDay(state, tomorrow);
  const settings = state.notificationSettings;
  const currentDay = now.getDay();
  const currentDate = now.getDate();

  // 1. Alarms & Work Prep
  if (isShiftTomorrow) {
    const alarmDiff = Math.abs(getMinutesUntilDue(settings?.workDayAlarmTime || '23:15', now));
    if (settings?.workDayAlarmEnabled !== false && alarmDiff <= 15) {
      triggered.push({
        id: `alarm-workday-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        tag: 'workday-alarm',
        title: `⏰ WORK-DAY ALARM CLOCK (${settings?.workDayAlarmTime || '23:15'})`,
        body: 'Wake-up protocol active for your 01:00 shift! Hydrate and begin pre-shift preparation.',
        time: timeStr,
        type: 'alert',
        category: 'alarm',
        isAlarm: true,
      });
    }

    const dinnerDiff = Math.abs(getMinutesUntilDue(settings?.dinnerCookTimeWork || '23:45', now));
    if (dinnerDiff <= 20 && !state.dietGates.m1) {
      triggered.push({
        id: `work-dinner-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        tag: 'work-dinner',
        title: `🍳 Cook Pre-Shift Dinner (${settings?.dinnerCookTimeWork || '23:45'})`,
        body: 'Ensure your high-protein pre-shift meal is being cooked and snacks are packed.',
        time: timeStr,
        type: 'warning',
        category: 'nutrition',
      });
    }
  }

  if (isShiftToday) {
    const readyDiff = Math.abs(getMinutesUntilDue(settings?.workReadyCheckTime || '00:30', now));
    if (readyDiff <= 20) {
      triggered.push({
        id: `work-ready-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        tag: 'work-ready',
        title: `🎒 Ready for Work Check (${settings?.workReadyCheckTime || '00:30'})`,
        body: 'ID pass, 2.5L water bottle, snacks, keys & route check.',
        time: timeStr,
        type: 'info',
        category: 'goals',
      });
    }

    const midShiftDiff = Math.abs(getMinutesUntilDue(settings?.midShiftCheckTime || '05:00', now));
    if (midShiftDiff <= 30) {
      triggered.push({
        id: `mid-shift-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        tag: 'mid-shift',
        title: `⚡ Mid-Shift Check-In (${settings?.midShiftCheckTime || '05:00'})`,
        body: 'Log your snack, water intake, and stair flights climbed.',
        time: timeStr,
        type: 'info',
        category: 'exercise',
      });
    }

    const postShiftDiff = Math.abs(getMinutesUntilDue(settings?.postShiftLogTime || '12:45', now));
    if (postShiftDiff <= 30) {
      triggered.push({
        id: `post-shift-log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        tag: 'post-shift-log',
        title: `🏋️ Post-Shift Exercise, Stairs & Meal Log (${settings?.postShiftLogTime || '12:45'})`,
        body: 'Log total stairs, workouts, and your recovery meal.',
        time: timeStr,
        type: 'warning',
        category: 'exercise',
      });
    }
  }

  // 2. Scheduled Tasks
  if (settings?.dueProximityAlertsEnabled !== false && Array.isArray(state.scheduledTasks)) {
    state.scheduledTasks.forEach((task) => {
      if (task.completed) return;
      if (task.requiredStage && task.requiredStage !== state.currentLifecycleStage) return;

      const minsToDue = getMinutesUntilDue(task.dueTime, now);
      if (minsToDue >= -10 && minsToDue <= 20) {
        triggered.push({
          id: `task-due-${task.id}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          tag: `task-${task.id}`,
          title: `🔔 Task Due: ${task.title}`,
          body: `${task.description}`,
          time: task.dueTime,
          type: task.isAlarmClock ? 'alert' : 'warning',
          category: task.isAlarmClock ? 'alarm' : 'goals',
          isAlarm: task.isAlarmClock,
        });
      }
    });
  }

  return triggered;
}
