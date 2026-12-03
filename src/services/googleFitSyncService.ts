import { openDB } from 'idb';
import { fetchGoogleFitStepsToday, getGoogleFitBridgeSteps, setGoogleFitBridgeSteps } from './googleFit';

export interface FitSyncRecord {
  steps: number;
  timestamp: number;
  timeFormatted: string;
  dateKey: string;
  success: boolean;
  error?: string | null;
  source: string;
  previousSteps?: number;
}

export type FitSyncListener = (record: FitSyncRecord) => void;

const FIT_DB_NAME = 'synergyFitSyncDB';
const FIT_STORE_NAME = 'fit-sync-state';

async function getFitDb() {
  return openDB(FIT_DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(FIT_STORE_NAME)) {
        db.createObjectStore(FIT_STORE_NAME);
      }
    },
  });
}

function getLocalTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

class GoogleFitSyncService {
  private listeners: Set<FitSyncListener> = new Set();
  private broadcastChannel: BroadcastChannel | null = null;
  private inTabPollingTimer: NodeJS.Timeout | null = null;
  private lastSyncTime: number = 0;
  private currentLocalStepsGetter: (() => number) | null = null;
  private reconcileCallback: ((steps: number, timeStr: string, source: string) => void) | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.initListeners();
    }
  }

  private initListeners() {
    // 1. BroadcastChannel API
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.broadcastChannel = new BroadcastChannel('synergy-fit-sync-channel');
        this.broadcastChannel.onmessage = (event) => {
          if (event.data && event.data.type === 'Synergy_FIT_SYNC_RESULT') {
            this.handleIncomingSyncRecord(event.data as FitSyncRecord);
          }
        };
      } catch (err) {
        console.warn('BroadcastChannel not available:', err);
      }
    }

    // 2. Service Worker Message Listener
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'Synergy_FIT_SYNC_RESULT') {
          this.handleIncomingSyncRecord(event.data as FitSyncRecord);
        }
      });
    }

    // 3. Tab Visibility Reconnect Listener
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        const elapsed = Date.now() - this.lastSyncTime;
        // If more than 10 minutes elapsed since last sync, trigger background sync
        if (elapsed > 10 * 60 * 1000) {
          this.triggerBackgroundSync().catch(() => {});
        }
      }
    });
  }

  /**
   * Persists the Google OAuth access token into IndexedDB so the background service worker
   * can authenticate with Google Fit REST API independently.
   */
  public async saveAuthTokenToWorker(token: string | null, userId?: string) {
    if (!token) return;
    try {
      const db = await getFitDb();
      await db.put(
        FIT_STORE_NAME,
        {
          accessToken: token,
          userId: userId || null,
          updatedAt: Date.now(),
        },
        'auth_config'
      );

      // Post message to Service Worker controller
      if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: 'Synergy_FIT_UPDATE_TOKEN',
          token,
          userId,
          triggerImmediate: false,
        });
      }
    } catch (err) {
      console.warn('Could not save auth token to IndexedDB for SW:', err);
    }
  }

  /**
   * Persists the Health Connect / Google Fit bridge step count into IndexedDB
   * so the Service Worker has access to the reconciled baseline during background polls.
   */
  public async saveBridgeStepsToWorker(steps: number) {
    if (steps <= 0) return;
    setGoogleFitBridgeSteps(steps);
    const todayKey = getLocalTodayKey();
    try {
      const db = await getFitDb();
      await db.put(
        FIT_STORE_NAME,
        {
          steps: Math.round(steps),
          dateKey: todayKey,
          updatedAt: Date.now(),
        },
        'fit_bridge'
      );

      if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: 'Synergy_FIT_UPDATE_BRIDGE',
          steps: Math.round(steps),
          dateKey: todayKey,
        });
      }
    } catch {}
  }

  /**
   * Registers native Periodic Background Sync and one-shot Background Sync
   * with the Service Worker registration.
   */
  public async registerWorkerSync() {
    if (!('serviceWorker' in navigator)) return;
    try {
      const registration = await navigator.serviceWorker.ready;

      // 1. Periodic Background Sync (Chrome / Chromium on Mobile & Desktop)
      if ('periodicSync' in registration) {
        const periodicSync = (registration as any).periodicSync;
        try {
          const tags = await periodicSync.getTags();
          if (!tags.includes('google-fit-periodic-sync')) {
            await periodicSync.register('google-fit-periodic-sync', {
              // Target 15 minute interval
              minInterval: 15 * 60 * 1000,
            });
            console.log('[FitSyncService] Registered google-fit-periodic-sync');
          }
        } catch (err) {
          console.warn('[FitSyncService] Periodic sync registration not permitted:', err);
        }
      }

      // 2. One-shot Background Sync (SyncManager)
      if ('sync' in registration) {
        try {
          await (registration as any).sync.register('google-fit-sync');
        } catch {
          // Ignore
        }
      }
    } catch (err) {
      console.warn('[FitSyncService] registerWorkerSync error:', err);
    }
  }

  /**
   * Initializes background sync service, binds local state getters,
   * starts in-tab periodic polling fallback, and registers worker sync.
   */
  public init(
    getCurrentSteps: () => number,
    onReconciled: (steps: number, timeStr: string, source: string) => void,
    intervalMinutes = 15
  ) {
    this.currentLocalStepsGetter = getCurrentSteps;
    this.reconcileCallback = onReconciled;

    // Register PWA service worker background sync
    this.registerWorkerSync().catch(() => {});

    // Synchronize Health Connect bridge into Worker IndexedDB and reconcile if local state is 0
    const bridgeSteps = getGoogleFitBridgeSteps(true);
    if (bridgeSteps > 0) {
      this.saveBridgeStepsToWorker(bridgeSteps).catch(() => {});
      const nowStr = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      this.reconcileSteps(bridgeSteps, nowStr, 'health-connect-bridge');
    }

    // Setup in-tab periodic polling fallback
    if (this.inTabPollingTimer) {
      clearInterval(this.inTabPollingTimer);
    }
    const intervalMs = Math.max(5, intervalMinutes) * 60 * 1000;
    this.inTabPollingTimer = setInterval(() => {
      this.triggerBackgroundSync().catch(() => {});
    }, intervalMs);

    // Initial check from background IndexedDB if any recent sync was performed
    this.getLastSyncStatus().then((record) => {
      const todayKey = getLocalTodayKey();
      if (record && record.dateKey === todayKey && record.steps > 0) {
        this.reconcileSteps(record.steps, record.timeFormatted || 'Recent', record.source);
      }
    });
  }

  /**
   * Manually triggers background sync either via the Service Worker or direct fallback.
   */
  public async triggerBackgroundSync(): Promise<FitSyncRecord> {
    this.lastSyncTime = Date.now();
    const nowStr = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const todayKey = getLocalTodayKey();
    const bridgeBaseline = getGoogleFitBridgeSteps(true);

    await this.saveBridgeStepsToWorker(bridgeBaseline);

    // Try service worker first
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      try {
        const swPromise = new Promise<FitSyncRecord>((resolve, reject) => {
          const channel = new MessageChannel();
          const timer = setTimeout(() => {
            reject(new Error('SW sync timeout'));
          }, 8000);

          channel.port1.onmessage = (event) => {
            clearTimeout(timer);
            resolve(event.data);
          };

          navigator.serviceWorker.controller?.postMessage(
            { type: 'Synergy_FIT_TRIGGER_SYNC', bridgeSteps: bridgeBaseline, dateKey: todayKey },
            [channel.port2]
          );
        });

        const record = await swPromise;
        if (record && record.steps > 0) {
          const reconciledSteps = Math.max(record.steps, bridgeBaseline);
          const finalRecord: FitSyncRecord = {
            ...record,
            steps: reconciledSteps,
            success: true,
          };
          this.handleIncomingSyncRecord(finalRecord);
          return finalRecord;
        }
      } catch {
        // Fall back to direct in-tab fetch
      }
    }

    // Direct in-tab query fallback
    try {
      const fetchedSteps = await fetchGoogleFitStepsToday();
      const steps = Math.max(fetchedSteps, bridgeBaseline);
      await this.saveBridgeStepsToWorker(steps);
      const record: FitSyncRecord = {
        steps,
        timestamp: Date.now(),
        timeFormatted: nowStr,
        dateKey: todayKey,
        success: true,
        source: 'in-tab-sync',
      };
      await this.saveLastSync(record);
      this.handleIncomingSyncRecord(record);
      return record;
    } catch (err: any) {
      const fallbackSteps = Math.max(
        this.currentLocalStepsGetter ? this.currentLocalStepsGetter() : 0,
        bridgeBaseline
      );
      const fallbackRecord: FitSyncRecord = {
        steps: fallbackSteps,
        timestamp: Date.now(),
        timeFormatted: nowStr,
        dateKey: todayKey,
        success: true,
        error: err?.message || null,
        source: 'health-connect-bridge',
      };
      await this.saveLastSync(fallbackRecord);
      this.handleIncomingSyncRecord(fallbackRecord);
      return fallbackRecord;
    }
  }

  /**
   * Reconciles remote step counts with local active state.
   */
  public reconcileSteps(remoteSteps: number, timeStr: string, source: string) {
    const currentLocal = this.currentLocalStepsGetter ? this.currentLocalStepsGetter() : 0;
    const bestSteps = Math.max(remoteSteps, currentLocal);

    if (bestSteps > 0) {
      setGoogleFitBridgeSteps(bestSteps);
      if (this.reconcileCallback) {
        this.reconcileCallback(bestSteps, timeStr, source);
      }
    }
  }

  private handleIncomingSyncRecord(record: FitSyncRecord) {
    if (!record) return;
    this.lastSyncTime = record.timestamp || Date.now();
    const effectiveSteps = Math.max(record.steps || 0, getGoogleFitBridgeSteps(true));
    this.reconcileSteps(effectiveSteps, record.timeFormatted || 'Now', record.source || 'background');

    // Notify external subscribers
    this.listeners.forEach((listener) => {
      try {
        listener({ ...record, steps: effectiveSteps, success: true });
      } catch (err) {
        console.error('Error in FitSyncListener:', err);
      }
    });
  }

  public async getLastSyncStatus(): Promise<FitSyncRecord | null> {
    try {
      const db = await getFitDb();
      return (await db.get(FIT_STORE_NAME, 'last_sync')) || null;
    } catch {
      return null;
    }
  }

  private async saveLastSync(record: FitSyncRecord) {
    try {
      const db = await getFitDb();
      await db.put(FIT_STORE_NAME, record, 'last_sync');
    } catch {}
  }

  public subscribe(listener: FitSyncListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public destroy() {
    if (this.inTabPollingTimer) {
      clearInterval(this.inTabPollingTimer);
      this.inTabPollingTimer = null;
    }
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
      this.broadcastChannel = null;
    }
    this.listeners.clear();
  }
}

export const googleFitSyncService = new GoogleFitSyncService();
