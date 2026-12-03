import { AppState, DailyWeeklyTaskItem, TabId } from '../types';
import { mobileAudio } from './mobileAudio';
import { mobileHaptics } from './mobileHaptics';
import { db, auth } from './firebase';
import { collection, addDoc, doc, updateDoc } from 'firebase/firestore';
import { getIsoWeekId, getMonthId } from './executiveReportEngine';

export interface NotificationTarget {
  tab: TabId;
  sectionId?: string;
  subTab?: 'workouts' | 'nutrition' | 'vilpa' | 'steps' | 'alerts' | 'weekly' | 'daily';
  openDashboardPanel?: 'tasks-alarms' | 'daily-logger' | 'stage-hub' | 'alarm-modal';
  taskId?: string;
  studyBlockId?: string;
  taskTitle?: string;
  label?: string;
  geminiPrompt?: string;
}

export interface MobileNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  type: 'alert' | 'info' | 'success' | 'warning';
  category: 'goals' | 'nutrition' | 'audit' | 'exercise' | 'alarm' | 'isa-pension';
  isAlarm?: boolean;
  geminiPrompt?: string;
  target?: NotificationTarget;
}

export interface TriggerEvaluationResult {
  triggeredAlerts: MobileNotification[];
  dueSoonTasks: DailyWeeklyTaskItem[];
  alarmTriggered?: MobileNotification;
  summary: string;
}

export function resolveNotificationTarget(
  tagOrId?: string,
  title?: string,
  category?: string,
  explicitTarget?: NotificationTarget,
  bodyText?: string
): NotificationTarget {
  // If explicitTarget already has a specific sectionId and studyBlockId/taskId, return it directly
  if (explicitTarget && explicitTarget.sectionId && (explicitTarget.studyBlockId || explicitTarget.taskId)) {
    return explicitTarget;
  }

  const rawTag = tagOrId || '';
  const key = `${rawTag} ${title || ''} ${category || ''} ${bodyText || ''} ${explicitTarget?.label || ''}`.toLowerCase();

  // Extract task ID if present in tagOrId
  let extractedTaskId = explicitTarget?.taskId;
  if (!extractedTaskId && rawTag) {
    const cleaned = rawTag
      .replace(/^task-due-/, '')
      .replace(/^manual-task-/, '')
      .replace(/^trig-/, 'task-')
      .replace(/-\d{13}$/, '');
    if (
      cleaned.startsWith('task-') || 
      cleaned.startsWith('sug-') || 
      cleaned.startsWith('ai-sug-') ||
      cleaned === 'workday-alarm' ||
      cleaned === 'work-alarm' ||
      cleaned === 'work-dinner' ||
      cleaned === 'work-ready' ||
      cleaned === 'mid-shift' ||
      cleaned === 'post-shift-log' ||
      cleaned === 'sleep-window' ||
      cleaned === 'dayoff-wake' ||
      cleaned === 'dayoff-exercise' ||
      cleaned === 'dayoff-dinner'
    ) {
      extractedTaskId = cleaned;
    }
  }

  // Extract studyBlockId if present in tagOrId or text
  let extractedStudyBlockId = explicitTarget?.studyBlockId;
  if (!extractedStudyBlockId) {
    const sbMatch = `${rawTag} ${bodyText || ''}`.match(/study-block-([a-zA-Z0-9_-]+)/);
    if (sbMatch) {
      extractedStudyBlockId = sbMatch[1];
    }
  }

  const attachTaskMeta = (base: NotificationTarget): NotificationTarget => ({
    ...base,
    taskId: base.taskId || extractedTaskId,
    studyBlockId: base.studyBlockId || extractedStudyBlockId,
    taskTitle: base.taskTitle || title,
    geminiPrompt: base.geminiPrompt || explicitTarget?.geminiPrompt,
  });

  // 0. DRIVING THEORY TEST PREP, STUDY BLOCKS & MOCK TESTS -> Point straight to a Study Block!
  if (
    key.includes('theory') ||
    key.includes('study block') ||
    key.includes('study-block') ||
    key.includes('mock test') ||
    key.includes('mock result') ||
    key.includes('mock exam') ||
    key.includes('hazard perception') ||
    key.includes('multiple choice') ||
    key.includes('highway code') ||
    extractedStudyBlockId
  ) {
    const targetBlockId = extractedStudyBlockId || 'first-active';
    return attachTaskMeta({
      tab: 'driving',
      sectionId:
        targetBlockId !== 'first-active'
          ? `study-block-${targetBlockId}`
          : 'mobility-mock-theory-logger',
      studyBlockId: targetBlockId,
      label: explicitTarget?.label || 'Driving · Theory Study Block & Mock Test Hub',
    });
  }

  // 1. Alarm Clock, Wake-Up & Sleep Window
  if (
    key.includes('workday-alarm') ||
    key.includes('work-alarm') ||
    key.includes('alarm clock') ||
    key.includes('sleep-window') ||
    key.includes('sleep window') ||
    key.includes('wake-up')
  ) {
    return attachTaskMeta({
      tab: 'dashboard',
      openDashboardPanel: 'tasks-alarms',
      sectionId: extractedTaskId ? `scheduled-task-${extractedTaskId}` : 'dashboard-tasks-alarms-hub',
      label: 'Dashboard · Work-Day Alarm & Schedule Hub',
    });
  }

  // 2. Step Count & Google Fit
  if (key.includes('step') || key.includes('google fit') || key.includes('pedometer')) {
    return attachTaskMeta({
      tab: 'health',
      subTab: 'steps',
      sectionId: 'health-step-tracker',
      label: 'Health · Step Tracker & Google Fit',
    });
  }

  // 3. Hydration checks
  if (key.includes('hydration') || key.includes('water') || key.includes('2.5l') || key.includes('500ml')) {
    return attachTaskMeta({
      tab: 'health',
      subTab: 'vilpa',
      sectionId: 'health-hydration-tracker',
      label: 'Health · Shift Hydration Tracker',
    });
  }

  // 4. VILPA & Mid-shift stairs
  if (key.includes('vilpa') || key.includes('mid-shift') || key.includes('stair')) {
    return attachTaskMeta({
      tab: 'health',
      subTab: 'vilpa',
      sectionId: 'health-vilpa-tracker',
      label: 'Health · VILPA Stair Climbing Engine',
    });
  }

  // 5. Nutrition gates
  if (key.includes('gate-sync') || key.includes('nutrition gate') || key.includes('adherence gate')) {
    return attachTaskMeta({
      tab: 'health',
      subTab: 'nutrition',
      sectionId: 'health-diet-gates',
      label: 'Health · Daily Shift Adherence Gates',
    });
  }

  // 6. Meals, Dinner cooking, Brunch, Snacks
  if (
    key.includes('dinner') ||
    key.includes('meal') ||
    key.includes('brunch') ||
    key.includes('nutrition') ||
    key.includes('snack') ||
    key.includes('return') ||
    key.includes('takeaway')
  ) {
    return attachTaskMeta({
      tab: 'health',
      subTab: 'nutrition',
      sectionId: 'health-meal-logger',
      label: 'Health · Meals & Snacks Logger',
    });
  }

  // 7. Exercise, Workouts, Decompression
  if (
    key.includes('post-shift-log') ||
    key.includes('workout') ||
    key.includes('exercise') ||
    key.includes('decompression') ||
    key.includes('conditioning')
  ) {
    return attachTaskMeta({
      tab: 'health',
      subTab: 'workouts',
      sectionId: 'health-workouts-hub',
      label: 'Health · Micro-Workouts & Conditioning',
    });
  }

  // 8. Car Vault
  if (key.includes('car-vault') || key.includes('car vault') || key.includes('1p')) {
    return attachTaskMeta({
      tab: 'driving',
      sectionId: 'mobility-car-vault',
      label: 'Mobility · 1p & 4p Car Vault Simulator',
    });
  }

  // 9. Driving, DVSA, Lessons & Practical
  if (
    key.includes('driving') ||
    key.includes('dvsa') ||
    key.includes('practical') ||
    key.includes('lesson') ||
    key.includes('bedford') ||
    key.includes('roundabout') ||
    key.includes('mobility')
  ) {
    return attachTaskMeta({
      tab: 'driving',
      sectionId: 'mobility-dvsa-pipeline',
      label: 'Mobility · DVSA License Pipeline',
    });
  }

  // 10. Property, House Deposit, Emergency Fund, Viewings
  if (
    key.includes('property') ||
    key.includes('house') ||
    key.includes('deposit') ||
    key.includes('emergency fund') ||
    key.includes('aip') ||
    key.includes('mortgage') ||
    key.includes('rushden') ||
    key.includes('viewing')
  ) {
    return attachTaskMeta({
      tab: 'property',
      sectionId: 'property-deposit-cards',
      label: 'Property · £25k Deposit & Milestones',
    });
  }

  // 11. Monzo Flex & Personal Bills
  if (key.includes('monzo') || key.includes('debt')) {
    return attachTaskMeta({
      tab: 'finance',
      sectionId: 'finance-monzo-flex',
      label: 'Finance · Monzo Flex Clearance',
    });
  }

  // 12. Car Running Costs / Lifestyle Pots
  if (key.includes('running costs') || key.includes('holiday') || key.includes('date night') || key.includes('pot')) {
    return attachTaskMeta({
      tab: 'finance',
      sectionId: 'finance-pots-engine',
      label: 'Finance · Weekly Staged Pots',
    });
  }

  // 13. Pension & S&S ISA
  if (key.includes('pension') || key.includes('isa')) {
    return attachTaskMeta({
      tab: 'finance',
      sectionId: 'finance-pension-forecast',
      label: 'Finance · Pension & S&S ISA Forecast',
    });
  }

  // 14. Weekly Reflections
  if (key.includes('reflection') || key.includes('5-pillar') || key.includes('upkeep')) {
    return attachTaskMeta({
      tab: 'reflections',
      subTab: 'weekly',
      sectionId: 'reflections-weekly-studio',
      label: 'Reflections · 5-Pillar Weekly Report',
    });
  }

  // 15. Master Weekly Audit
  if (key.includes('audit') || key.includes('report-due')) {
    return attachTaskMeta({
      tab: 'audit',
      sectionId: 'audit-master-checklist',
      label: 'Audit · Master Weekly Checklist',
    });
  }

  // 16. Daily Wins
  if (key.includes('daily-wins') || key.includes('daily wins')) {
    return attachTaskMeta({
      tab: 'dashboard',
      openDashboardPanel: 'daily-logger',
      sectionId: 'dashboard-daily-logger-hub',
      label: 'Dashboard · Daily Wins & Progress Logger',
    });
  }

  // 17. Work Ready / Departure / Day-Off Wake / Calendar / Tasks & Alarms
  if (
    key.includes('work-ready') ||
    key.includes('ready') ||
    key.includes('dayoff-wake') ||
    key.includes('gcal') ||
    key.includes('calendar') ||
    key.includes('schedule') ||
    key.includes('ai-suggested-tasks') ||
    key.includes('ai-tasks-added') ||
    key.includes('task-')
  ) {
    return attachTaskMeta({
      tab: 'dashboard',
      openDashboardPanel: 'tasks-alarms',
      sectionId: extractedTaskId ? `scheduled-task-${extractedTaskId}` : 'dashboard-tasks-alarms-hub',
      label: 'Dashboard · Scheduled Tasks & Alarms Hub',
    });
  }

  // 18. Drift / AI Insights / Analytics
  if (key.includes('drift') || key.includes('insight') || key.includes('analytics')) {
    return attachTaskMeta({
      tab: 'analytics',
      label: 'Analytics · AI Telemetry & Drift System',
    });
  }

  // 19. Achievements / Level up
  if (key.includes('achievement') || key.includes('level')) {
    return attachTaskMeta({
      tab: 'dashboard',
      sectionId: 'dashboard-achievements-hub',
      label: 'Dashboard · Rank & Achievements',
    });
  }

  // 20. Goal / Vector advancement
  if (key.includes('goal') || key.includes('vector')) {
    return attachTaskMeta({
      tab: 'dashboard',
      sectionId: 'dashboard-core-vectors-grid',
      label: 'Dashboard · 6 Core Life Vectors',
    });
  }

  // 21. System Sync
  if (key.includes('System-sync') || key.includes('synchronisation')) {
    return attachTaskMeta({
      tab: 'dashboard',
      sectionId: 'dashboard-System-sync-hub',
      label: 'Dashboard · Daily System Synchronisation',
    });
  }

  if (explicitTarget) {
    return attachTaskMeta({
      ...explicitTarget,
      sectionId:
        explicitTarget.sectionId ||
        (extractedTaskId ? `scheduled-task-${extractedTaskId}` : 'dashboard-tasks-alarms-hub'),
    });
  }

  return attachTaskMeta({
    tab: 'dashboard',
    openDashboardPanel: 'tasks-alarms',
    sectionId: extractedTaskId ? `scheduled-task-${extractedTaskId}` : 'dashboard-tasks-alarms-hub',
    label: 'Dashboard · Scheduled Tasks & Alarms Hub',
  });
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

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

class MobileNotificationsEngine {
  private recentDispatches = new Map<string, number>();

  public canDispatch(tag: string, cooldownMs = 1800000): boolean {
    const now = Date.now();
    const lastSent = this.recentDispatches.get(tag);
    if (lastSent && now - lastSent < cooldownMs) {
      return false;
    }
    return true;
  }

  public recordDispatch(tag: string, timestamp = Date.now()): void {
    this.recentDispatches.set(tag, timestamp);
  }

  public clearDispatchCache(tag?: string): void {
    if (tag) {
      this.recentDispatches.delete(tag);
    } else {
      this.recentDispatches.clear();
    }
  }

  public async requestPermission(): Promise<boolean> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        await this.subscribeToWebPush();
      }
      return permission === 'granted';
    } catch {
      return false;
    }
  }

  public isPermissionGranted(): boolean {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false;
    }
    return Notification.permission === 'granted';
  }

  public async subscribeToWebPush(): Promise<boolean> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      return false;
    }
    try {
      const reg = await navigator.serviceWorker.ready;
      const res = await fetch('/api/push/vapid-public-key');
      if (!res.ok) return false;
      const { publicKey } = await res.json();
      if (!publicKey) return false;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
        });
      }

      if (sub) {
        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscription: sub,
            userId: auth.currentUser?.uid || null,
          }),
        });
        return true;
      }
    } catch (err) {
      console.warn('Web push subscription failed:', err);
    }
    return false;
  }

  public async registerBackgroundSync() {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      // Periodic Sync (Experimental)
      if ('periodicSync' in reg) {
        // @ts-ignore
        const status = await navigator.permissions.query({ name: 'periodic-background-sync' });
        if (status.state === 'granted') {
          // @ts-ignore
          await reg.periodicSync.register('synergy-periodic-check', {
            minInterval: 15 * 60 * 1000, // 15 mins
          });
        }
      }
      // Also register Web Push subscription
      await this.subscribeToWebPush();
    } catch (err) {
      console.warn('Background sync registration failed:', err);
    }
  }

  public async sendHeartbeat() {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg.active) {
        reg.active.postMessage({ type: 'Synergy_HEARTBEAT' });
      }
    } catch {}
  }

  public dispatchDeepLink(target: NotificationTarget) {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent<NotificationTarget>('synergy-notification-click', { detail: target })
    );
  }

  public async send(
    title: string,
    body: string,
    icon = '/icon-192.png',
    tag?: string,
    explicitTarget?: NotificationTarget,
    force = false
  ): Promise<string | undefined> {
    if (typeof window === 'undefined') return;

    // 1. Always display locally immediately on current device without network delay
    await this.localDisplay(title, body, icon, tag, explicitTarget, undefined, force);

    // 2. Persist to Firestore for cross-device sync & history if authenticated
    if (auth.currentUser) {
      try {
        const notificationRef = collection(db, 'users', auth.currentUser.uid, 'notifications');
        const docRef = await addDoc(notificationRef, {
          title,
          body,
          tag: tag || 'synergy-system-notification',
          createdAt: new Date().toISOString(),
          status: 'unread'
        });
        return docRef.id;
      } catch (err) {
        console.warn('Failed to sync notification to Firestore (offline fallback active):', err);
      }
    }
  }

  public async updateNotificationStatus(notificationId: string, status: 'unread' | 'read' | 'dismissed') {
    if (!auth.currentUser) return;
    try {
      const docRef = doc(db, 'users', auth.currentUser.uid, 'notifications', notificationId);
      await updateDoc(docRef, { status });
    } catch (err) {
      console.warn('Failed to update notification status:', err);
    }
  }

  public async localDisplay(
    title: string,
    body: string,
    icon = '/icon-192.png',
    tag?: string,
    explicitTarget?: NotificationTarget,
    notificationId?: string,
    force = false
  ) {
    if (typeof window === 'undefined') return;

    const cacheKey = `${tag || title}`.toLowerCase().trim();
    const titleKey = `title:${title.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    const now = Date.now();
    const isTest = force || (tag && tag.startsWith('test-'));

    if (!isTest) {
      const lastSentTag = this.recentDispatches.get(cacheKey);
      const lastSentTitle = this.recentDispatches.get(titleKey);
      if (
        (lastSentTag && now - lastSentTag < 1800000) ||
        (lastSentTitle && now - lastSentTitle < 1800000)
      ) {
        return; // Suppress duplicate notification within 30 minutes
      }
      this.recentDispatches.set(cacheKey, now);
      this.recentDispatches.set(titleKey, now);
    }

    // Always use PNG AX icon so OS/Mobile system tray displays AX instead of generic bell
    const resolvedIcon = !icon || icon === '/icon.svg' ? '/icon-192.png' : icon;
    const target = resolveNotificationTarget(tag, title, undefined, explicitTarget, body);
    const params = new URLSearchParams();
    params.set('tab', target.tab);
    if (target.sectionId) params.set('section', target.sectionId);
    if (target.subTab) params.set('subTab', target.subTab);
    if (target.openDashboardPanel) params.set('panel', target.openDashboardPanel);
    const deepLinkUrl = `/?${params.toString()}`;

    // Sound and vibration feedback for all alerts
    mobileAudio.notification();
    mobileHaptics.notification();

    // Broadcast in-app event so open views and toasts react immediately
    window.dispatchEvent(
      new CustomEvent('synergy-inapp-alert', {
        detail: { title, body, tag, target, notificationId },
      })
    );

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready;
          if (reg && reg.showNotification) {
            await reg.showNotification(title, {
              body,
              icon: resolvedIcon === '/icon-192.png' ? '/icon-maskable.png' : resolvedIcon,
              badge: '/badge.svg',
              tag: tag || 'synergy-system-notification',
              vibrate: [200, 100, 200],
              requireInteraction: true,
              data: {
                url: deepLinkUrl,
                click_action: deepLinkUrl,
                target,
                notificationId,
              },
            } as any);
            return;
          }
        }
        const n = new Notification(title, {
          body,
          icon: resolvedIcon === '/icon-192.png' ? '/icon-maskable.png' : resolvedIcon,
          badge: '/badge.svg',
          tag: tag || 'synergy-system-notification',
          data: {
            url: deepLinkUrl,
            click_action: deepLinkUrl,
            target,
            notificationId,
          },
        });
        n.onclick = (e) => {
          e.preventDefault();
          window.focus();
          this.dispatchDeepLink(target);
          if (notificationId) {
            this.updateNotificationStatus(notificationId, 'read');
          }
          n.close();
        };
      } catch {
        // Fallback when Notification constructor is restricted in embedded webviews
      }
    }
  }

  public async testPushNotification(
    title = '⚡ Synergy System Push Alert Test',
    body = 'Notification pipeline verified! Audio, haptics, and system tray alerts active.',
    explicitTarget?: NotificationTarget
  ): Promise<void> {
    await this.send(
      title,
      body,
      '/icon-192.png',
      `test-alert-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      explicitTarget,
      true
    );
  }

  public isTodayWorkDay(state: AppState, now = new Date()): boolean {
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

  /**
   * Strictly limited notification evaluator:
   * Silences all daily, shift, hydration, calendar, and micro-action notification spam.
   * Fires ONLY end-of-week (Sunday 17:00+) and end-of-month (last day of month 17:00+)
   * notifications for Weekly Inputs, Master Audit, and Weekly/Monthly Report Submissions.
   */
  public evaluateAndTriggerAlerts(
    state: AppState,
    onAlertDispatched?: (notif: MobileNotification) => void
  ): TriggerEvaluationResult {
    const triggered: MobileNotification[] = [];
    const dueSoonTasks: DailyWeeklyTaskItem[] = [];

    const now = new Date();
    const currentHour = now.getHours();
    const currentDay = now.getDay(); // 0 = Sunday
    const currentDate = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const isLastDayOfMonth = currentDate === daysInMonth;
    const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

    const currentWeekId = getIsoWeekId(now);
    const currentMonthId = getMonthId(now);

    const weekGate = state.weeklySubmissionGates?.[currentWeekId];
    const monthGate = state.monthlySubmissionGates?.[currentMonthId];

    const isWeeklySent = weekGate?.status === 'sent';
    const isMonthlySent = monthGate?.status === 'sent';

    // 1. END-OF-WEEK SUBMISSION NOTIFICATION (Sunday 17:00+ only, if not yet submitted & emailed)
    if (
      currentDay === 0 &&
      currentHour >= 17 &&
      !isWeeklySent &&
      this.canDispatch(`weekly-submission-due-${currentWeekId}`, 12 * 3600000)
    ) {
      this.recordDispatch(`weekly-submission-due-${currentWeekId}`);
      const missingParts: string[] = [];
      if (!weekGate?.weeklyInputsSubmitted) missingParts.push('Weekly Inputs');
      if (!weekGate?.weeklyAuditSubmitted) missingParts.push('Master Weekly Audit');
      if (!weekGate?.weeklyReflectionSubmitted) missingParts.push('5-Pillar Weekly Reflection');

      const target: NotificationTarget = {
        tab: 'audit',
        sectionId: 'executive-submission-center',
        label: `Weekly Report Submission (${currentWeekId})`,
      };
      const notif: MobileNotification = {
        id: `weekly-submission-${currentWeekId}-${Date.now()}`,
        title: `📋 End-of-Week Submission Due (${currentWeekId})`,
        body:
          missingParts.length > 0
            ? `Pending: ${missingParts.join(', ')}. Complete all 3 weekly submissions to trigger your automatic Weekly Executive Email & A4 PDF.`
            : `All weekly inputs & audits ready — open the Audit tab to dispatch your Weekly Executive Email.`,
        time: timeStr,
        type: 'alert',
        category: 'audit',
        target,
      };
      triggered.push(notif);
      this.send(notif.title, notif.body, '/icon-192.png', `weekly-submission-due-${currentWeekId}`, target);
      onAlertDispatched?.(notif);
    }

    // 2. END-OF-MONTH SUBMISSION NOTIFICATION (Last day of month 17:00+ only, if not yet submitted & emailed)
    if (
      isLastDayOfMonth &&
      currentHour >= 17 &&
      !isMonthlySent &&
      this.canDispatch(`monthly-submission-due-${currentMonthId}`, 12 * 3600000)
    ) {
      this.recordDispatch(`monthly-submission-due-${currentMonthId}`);
      const missingParts: string[] = [];
      if (!monthGate?.monthlyWealthSubmitted) missingParts.push('Monthly Pension/ISA & Wealth Inputs');
      if (!monthGate?.monthlyAuditSubmitted) missingParts.push('Monthly Audit');
      if (!monthGate?.monthlyReportSubmitted) missingParts.push('Monthly Executive Rollup');

      const target: NotificationTarget = {
        tab: 'audit',
        sectionId: 'executive-submission-center',
        label: `Monthly Report Submission (${currentMonthId})`,
      };
      const notif: MobileNotification = {
        id: `monthly-submission-${currentMonthId}-${Date.now()}`,
        title: `📊 End-of-Month Report Submission Due (${currentMonthId})`,
        body:
          missingParts.length > 0
            ? `Pending: ${missingParts.join(', ')}. Complete all 3 monthly submissions to automatically email your Monthly Executive Report & A4 PDF.`
            : `All monthly inputs verified — open the Audit tab to send your Monthly Executive Report.`,
        time: timeStr,
        type: 'alert',
        category: 'isa-pension',
        target,
      };
      triggered.push(notif);
      this.send(notif.title, notif.body, '/icon-192.png', `monthly-submission-due-${currentMonthId}`, target);
      onAlertDispatched?.(notif);
    }

    const summary =
      triggered.length > 0
        ? `Dispatched ${triggered.length} end-of-period submission reminder(s).`
        : `Quiet Mode Active: Notifications strictly limited to End-of-Week (Sun 17:00) & End-of-Month submissions (${currentWeekId} / ${currentMonthId}).`;

    return { triggeredAlerts: triggered, dueSoonTasks, alarmTriggered: undefined, summary };
  }

  /**
   * Clean trigger schedule listing ONLY Weekly & Monthly submission triggers.
   */
  public getCompleteTriggerSchedule(
    state: AppState,
    now = new Date()
  ): Array<{
    id: string;
    title: string;
    dueTime: string;
    cycleScope: string;
    category: 'alarm' | 'nutrition' | 'exercise' | 'goals' | 'audit' | 'isa-pension';
    status: 'ARMED' | 'COMPLETED' | 'DUE NOW' | 'STANDBY';
    description: string;
    isAlarm?: boolean;
  }> {
    const currentWeekId = getIsoWeekId(now);
    const currentMonthId = getMonthId(now);
    const weekGate = state.weeklySubmissionGates?.[currentWeekId];
    const monthGate = state.monthlySubmissionGates?.[currentMonthId];
    const isSundayEvening = now.getDay() === 0 && now.getHours() >= 17;
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const isMonthEndEvening = now.getDate() === daysInMonth && now.getHours() >= 17;

    return [
      {
        id: 'trig-weekly-submission',
        title: `Weekly Inputs, Audit & Reflection Submission (${currentWeekId})`,
        dueTime: 'Sun 17:00',
        cycleScope: 'End of Every Week (Sunday)',
        category: 'audit',
        status:
          weekGate?.status === 'sent'
            ? 'COMPLETED'
            : isSundayEvening
            ? 'DUE NOW'
            : 'ARMED',
        description:
          'Complete Weekly Inputs, Master Weekly Audit & 5-Pillar Reflection to auto-email your complete Weekly Executive Report + A4 PDF.',
      },
      {
        id: 'trig-monthly-submission',
        title: `Monthly Wealth, Audit & Executive Report Submission (${currentMonthId})`,
        dueTime: 'Month End 17:00',
        cycleScope: 'End of Every Month',
        category: 'isa-pension',
        status:
          monthGate?.status === 'sent'
            ? 'COMPLETED'
            : isMonthEndEvening
            ? 'DUE NOW'
            : 'ARMED',
        description:
          'Confirm Monthly Pension/ISA balances, Monthly Audit & Executive Rollup to auto-email your complete Monthly Executive Report + A4 PDF.',
      },
    ];
  }

  /**
   * Evaluates whether Weekly or Monthly report submissions are due strictly at end-of-week or end-of-month.
   */
  public getDesignatedDueReports(
    state: AppState,
    now = new Date()
  ): ('daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly')[] {
    const due: ('daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly')[] = [];
    const hour = now.getHours();
    const dayOfWeek = now.getDay(); // 0 = Sunday
    const date = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const isLastDayOfMonth = date === daysInMonth;

    const currentWeekId = getIsoWeekId(now);
    const currentMonthId = getMonthId(now);
    const isWeeklySent = state.weeklySubmissionGates?.[currentWeekId]?.status === 'sent';
    const isMonthlySent = state.monthlySubmissionGates?.[currentMonthId]?.status === 'sent';

    // 1. Monthly report at end of month (Last calendar day, 17:00+)
    if (isLastDayOfMonth && hour >= 17 && !isMonthlySent) {
      due.push('monthly');
    }

    // 2. Weekly report at end of week (Sunday 17:00+)
    if (dayOfWeek === 0 && hour >= 17 && !isWeeklySent) {
      due.push('weekly');
    }

    return due;
  }

  public getPresetReminders(_isWorkingToday = true): MobileNotification[] {
    return [
      {
        id: 'weekly-submission-gate',
        title: '📋 End-of-Week Inputs, Audit & Report Submission [Sun 17:00]',
        body: 'Submit weekly inputs, Master Audit & 5-pillar Reflection to automatically email your complete Weekly Report & A4 PDF.',
        time: 'Sun 17:00',
        type: 'alert',
        category: 'audit',
      },
      {
        id: 'monthly-submission-gate',
        title: '📊 End-of-Month Wealth, Audit & Report Submission [Month End 17:00]',
        body: 'Confirm Monthly Pension/ISA balances & Monthly Audit to automatically email your complete Monthly Executive Report & A4 PDF.',
        time: 'Last Day 17:00',
        type: 'info',
        category: 'isa-pension',
      },
    ];
  }
}

export const mobileNotifications = new MobileNotificationsEngine();
