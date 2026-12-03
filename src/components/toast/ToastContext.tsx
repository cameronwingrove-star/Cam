import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  ReactNode,
} from 'react';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import { NotificationTarget, resolveNotificationTarget } from '../../services/mobileNotifications';

export type ToastType =
  | 'success'
  | 'alert'
  | 'warning'
  | 'info'
  | 'ongoing'
  | 'system';

export type ToastPriority = 'low' | 'normal' | 'high' | 'critical';

export interface ToastAction {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'tonal' | 'destructive' | 'outline';
}

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  type: ToastType;
  priority: ToastPriority;
  category?: string;
  duration: number; // in ms (0 = persistent until manually dismissed)
  remainingTime: number; // in ms for accurate pause/resume
  action?: ToastAction;
  secondaryAction?: ToastAction;
  details?: string;
  progress?: number; // 0-100 or undefined (indeterminate if ongoing)
  timestamp: string;
  isoTimestamp: string;
  createdAt: number;
  sound?: boolean;
  vibrate?: boolean;
  copyable?: boolean;
  target?: NotificationTarget;
}

export interface ToastOptions {
  title: string;
  message?: string;
  type?: ToastType;
  priority?: ToastPriority;
  category?: string;
  duration?: number;
  action?: ToastAction;
  secondaryAction?: ToastAction;
  details?: string;
  progress?: number;
  sound?: boolean;
  vibrate?: boolean;
  copyable?: boolean;
  target?: NotificationTarget;
}

export interface ToastHistoryItem extends ToastItem {
  dismissedAt?: string;
  dismissReason?:
    | 'auto'
    | 'swiped'
    | 'dismiss-button'
    | 'action-click'
    | 'clear-all'
    | 'replaced';
}

export interface ToastContextValue {
  toasts: ToastItem[];
  queuedCount: number;
  history: ToastHistoryItem[];
  position: 'bottom' | 'top';
  setPosition: (pos: 'bottom' | 'top') => void;
  isPaused: boolean;
  pausedToastId: string | null;
  setPausedToastId: (id: string | null) => void;
  isStudioOpen: boolean;
  openStudio: () => void;
  closeStudio: () => void;
  toggleStudio: () => void;
  isHistoryOpen: boolean;
  openHistory: () => void;
  closeHistory: () => void;
  toggleHistory: () => void;
  showToast: (options: ToastOptions) => string;
  updateToast: (id: string, updates: Partial<ToastOptions>) => void;
  dismissToast: (
    id: string,
    reason?: 'auto' | 'swiped' | 'dismiss-button' | 'action-click' | 'clear-all'
  ) => void;
  success: (
    title: string,
    message?: string,
    action?: ToastAction,
    options?: Partial<ToastOptions>
  ) => string;
  alert: (
    title: string,
    message?: string,
    action?: ToastAction,
    options?: Partial<ToastOptions>
  ) => string;
  error: (
    title: string,
    message?: string,
    action?: ToastAction,
    options?: Partial<ToastOptions>
  ) => string;
  warning: (
    title: string,
    message?: string,
    action?: ToastAction,
    options?: Partial<ToastOptions>
  ) => string;
  info: (
    title: string,
    message?: string,
    action?: ToastAction,
    options?: Partial<ToastOptions>
  ) => string;
  ongoing: (
    title: string,
    message?: string,
    progress?: number,
    cancelAction?: ToastAction,
    options?: Partial<ToastOptions>
  ) => string;
  system: (
    title: string,
    message?: string,
    category?: string,
    priority?: ToastPriority,
    options?: Partial<ToastOptions>
  ) => string;
  undoable: (
    title: string,
    message: string,
    onUndo: () => void,
    duration?: number
  ) => string;
  clearAll: () => void;
  clearHistory: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const HISTORY_STORAGE_KEY = 'synergy_toast_history';
const POSITION_STORAGE_KEY = 'synergy_toast_position';
const MAX_VISIBLE_TOASTS = 3;

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [queue, setQueue] = useState<ToastItem[]>([]);
  const [history, setHistory] = useState<ToastHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [position, setPositionState] = useState<'bottom' | 'top'>(() => {
    try {
      const saved = localStorage.getItem(POSITION_STORAGE_KEY);
      return saved === 'top' ? 'top' : 'bottom';
    } catch {
      return 'bottom';
    }
  });

  const [pausedToastId, setPausedToastIdState] = useState<string | null>(null);
  const [isStudioOpen, setIsStudioOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);

  // References for active timeouts and intervals
  const timersRef = useRef<
    Map<
      string,
      {
        timerId: ReturnType<typeof setTimeout> | null;
        startTime: number;
        remainingMs: number;
      }
    >
  >(new Map());

  const setPosition = useCallback((pos: 'bottom' | 'top') => {
    setPositionState(pos);
    try {
      localStorage.setItem(POSITION_STORAGE_KEY, pos);
    } catch {}
  }, []);

  // Dismiss a toast (stable, doesn't depend on history)
  const dismissToast = useCallback(
    (
      id: string,
      reason:
        | 'auto'
        | 'swiped'
        | 'dismiss-button'
        | 'action-click'
        | 'clear-all' = 'dismiss-button'
    ) => {
      // Clear timeout
      const activeTimer = timersRef.current.get(id);
      if (activeTimer?.timerId) {
        clearTimeout(activeTimer.timerId);
      }
      timersRef.current.delete(id);

      setToasts((prev) => {
        const target = prev.find((t) => t.id === id);
        if (target) {
          // Record in history safely using functional updater
          const histItem: ToastHistoryItem = {
            ...target,
            dismissedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            dismissReason: reason,
          };
          setHistory((prevHist) => {
            const nextHist = [histItem, ...prevHist.slice(0, 79)];
            try {
              localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(nextHist));
            } catch {}
            return nextHist;
          });
        }
        return prev.filter((t) => t.id !== id);
      });

      // Also remove from paused state if paused
      setPausedToastIdState((current) => (current === id ? null : current));

      // Promote next item from queue if available
      setQueue((prevQueue) => {
        if (prevQueue.length === 0) return prevQueue;
        const [nextItem, ...remainingQueue] = prevQueue;
        setToasts((prevToasts) => {
          if (prevToasts.length < MAX_VISIBLE_TOASTS) {
            // Schedule timer for the newly promoted item
            if (nextItem.duration && nextItem.duration > 0) {
              const timerId = setTimeout(() => {
                dismissToast(nextItem.id, 'auto');
              }, nextItem.remainingTime);
              timersRef.current.set(nextItem.id, {
                timerId,
                startTime: Date.now(),
                remainingMs: nextItem.remainingTime,
              });
            }
            return [...prevToasts, nextItem];
          }
          return prevToasts;
        });
        return remainingQueue;
      });
    },
    []
  );

  // Internal helper to start auto-dismiss timer
  const startTimerForToast = useCallback(
    (item: ToastItem) => {
      if (!item.duration || item.duration <= 0) return; // persistent toast

      const existing = timersRef.current.get(item.id);
      if (existing?.timerId) {
        clearTimeout(existing.timerId);
      }

      const timerId = setTimeout(() => {
        dismissToast(item.id, 'auto');
      }, item.remainingTime);

      timersRef.current.set(item.id, {
        timerId,
        startTime: Date.now(),
        remainingMs: item.remainingTime,
      });
    },
    [dismissToast]
  );

  // Stable setPausedToastId that cleanly pauses / resumes timers without causing re-render loops
  const setPausedToastId = useCallback(
    (id: string | null) => {
      setPausedToastIdState((prev) => {
        if (prev === id) return prev;
        if (id) {
          // Pause timer for this toast
          const timerData = timersRef.current.get(id);
          if (timerData && timerData.timerId) {
            clearTimeout(timerData.timerId);
            const elapsed = Date.now() - timerData.startTime;
            const newRemaining = Math.max(500, timerData.remainingMs - elapsed);
            timersRef.current.set(id, {
              timerId: null,
              startTime: Date.now(),
              remainingMs: newRemaining,
            });
          }
        } else if (prev) {
          // Resume previously paused toast
          const timerData = timersRef.current.get(prev);
          if (timerData && !timerData.timerId && timerData.remainingMs > 0) {
            const timerId = setTimeout(() => {
              dismissToast(prev, 'auto');
            }, timerData.remainingMs);
            timersRef.current.set(prev, {
              timerId,
              startTime: Date.now(),
              remainingMs: timerData.remainingMs,
            });
          }
        }
        return id;
      });
    },
    [dismissToast]
  );

  // Show Toast Implementation
  const showToast = useCallback(
    ({
      title,
      message,
      type = 'info',
      priority = 'normal',
      category,
      duration = 4500,
      action,
      secondaryAction,
      details,
      progress,
      sound = true,
      vibrate = true,
      copyable = true,
      target,
    }: ToastOptions): string => {
      const id = Math.random().toString(36).substring(2, 9);
      const now = new Date();
      const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const isoTimestamp = now.toISOString();

      // Audio & Haptic Feedback triggers
      if (sound) {
        if (type === 'alert' || priority === 'critical') {
          mobileAudio.alert();
        } else if (type === 'success') {
          mobileAudio.success();
        } else if (type === 'warning' || priority === 'high') {
          mobileAudio.hover();
        } else {
          mobileAudio.click();
        }
      }

      if (vibrate) {
        if (type === 'alert' || priority === 'critical') {
          mobileHaptics.alert();
        } else if (type === 'success') {
          mobileHaptics.success();
        } else {
          mobileHaptics.tap();
        }
      }

      const effectiveCategory =
        category ||
        (type === 'alert'
          ? 'SYS.ALERT'
          : type === 'warning'
          ? 'SYS.WARN'
          : type === 'success'
          ? 'SYS.OK'
          : type === 'ongoing'
          ? 'PROGRESS'
          : 'TELEMETRY');

      const resolvedTarget =
        target || resolveNotificationTarget(id, title, effectiveCategory, undefined, message);

      const newToast: ToastItem = {
        id,
        title,
        message,
        type,
        priority,
        category: effectiveCategory,
        duration: type === 'ongoing' ? 0 : duration,
        remainingTime: type === 'ongoing' ? 0 : duration,
        action,
        secondaryAction,
        details,
        progress,
        timestamp,
        isoTimestamp,
        createdAt: Date.now(),
        sound,
        vibrate,
        copyable,
        target: resolvedTarget,
      };

      setToasts((prev) => {
        // Prevent duplicate active toasts with the exact same title
        const normNewTitle = title.toLowerCase().trim();
        if (prev.some((t) => t.title.toLowerCase().trim() === normNewTitle)) {
          return prev;
        }
        if (prev.length < MAX_VISIBLE_TOASTS) {
          if (priority === 'critical') {
            startTimerForToast(newToast);
            return [newToast, ...prev];
          }
          startTimerForToast(newToast);
          return [...prev, newToast];
        } else {
          // Push to queue if not already queued
          setQueue((q) => {
            if (q.some((t) => t.title.toLowerCase().trim() === normNewTitle)) return q;
            return priority === 'critical' ? [newToast, ...q] : [...q, newToast];
          });
          return prev;
        }
      });

      return id;
    },
    [startTimerForToast]
  );

  // Listen for in-app push notifications so every notification displays a clickable deep-link toast
  useEffect(() => {
    const handleInAppAlert = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail || !detail.title) return;
      showToast({
        title: detail.title,
        message: detail.body,
        type: 'info',
        sound: false, // localDisplay already played notification sound
        vibrate: false,
        target: detail.target,
      });
    };
    window.addEventListener('synergy-inapp-alert', handleInAppAlert);
    return () => window.removeEventListener('synergy-inapp-alert', handleInAppAlert);
  }, [showToast]);

  // Update an existing toast (e.g. For progress, status transitions)
  const updateToast = useCallback(
    (id: string, updates: Partial<ToastOptions>) => {
      setToasts((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const updated: ToastItem = {
            ...t,
            ...updates,
            duration: updates.duration !== undefined ? updates.duration : t.duration,
            remainingTime: updates.duration !== undefined ? updates.duration : t.remainingTime,
          };

          // If changed from ongoing to success/alert, reset timer
          if (updates.type && updates.type !== 'ongoing' && t.type === 'ongoing') {
            const timerId = setTimeout(() => {
              dismissToast(id, 'auto');
            }, updated.duration || 4500);

            timersRef.current.set(id, {
              timerId,
              startTime: Date.now(),
              remainingMs: updated.duration || 4500,
            });
          }

          return updated;
        })
      );
    },
    [dismissToast]
  );

  // Shortcut helpers
  const success = useCallback(
    (title: string, message?: string, action?: ToastAction, options?: Partial<ToastOptions>) =>
      showToast({ title, message, type: 'success', action, ...options }),
    [showToast]
  );

  const alert = useCallback(
    (title: string, message?: string, action?: ToastAction, options?: Partial<ToastOptions>) =>
      showToast({
        title,
        message,
        type: 'alert',
        priority: 'high',
        duration: 6500,
        action,
        ...options,
      }),
    [showToast]
  );

  const warning = useCallback(
    (title: string, message?: string, action?: ToastAction, options?: Partial<ToastOptions>) =>
      showToast({
        title,
        message,
        type: 'warning',
        duration: 5000,
        action,
        ...options,
      }),
    [showToast]
  );

  const info = useCallback(
    (title: string, message?: string, action?: ToastAction, options?: Partial<ToastOptions>) =>
      showToast({ title, message, type: 'info', action, ...options }),
    [showToast]
  );

  const ongoing = useCallback(
    (
      title: string,
      message?: string,
      progress?: number,
      cancelAction?: ToastAction,
      options?: Partial<ToastOptions>
    ) =>
      showToast({
        title,
        message,
        type: 'ongoing',
        progress,
        duration: 0, // persistent
        action: cancelAction,
        ...options,
      }),
    [showToast]
  );

  const system = useCallback(
    (
      title: string,
      message?: string,
      category = 'SYSTEM',
      priority: ToastPriority = 'normal',
      options?: Partial<ToastOptions>
    ) =>
      showToast({
        title,
        message,
        type: 'system',
        category,
        priority,
        duration: 5500,
        ...options,
      }),
    [showToast]
  );

  const undoable = useCallback(
    (title: string, message: string, onUndo: () => void, duration = 6000) => {
      let undone = false;
      return showToast({
        title,
        message,
        type: 'info',
        duration,
        action: {
          label: 'UNDO',
          onClick: () => {
            if (!undone) {
              undone = true;
              onUndo();
              mobileAudio.click();
              mobileHaptics.tap();
            }
          },
        },
      });
    },
    [showToast]
  );

  const clearAll = useCallback(() => {
    timersRef.current.forEach(({ timerId }) => {
      if (timerId) clearTimeout(timerId);
    });
    timersRef.current.clear();
    setToasts([]);
    setQueue([]);
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {}
  }, []);

  return (
    <ToastContext.Provider
      value={{
        toasts,
        queuedCount: queue.length,
        history,
        position,
        setPosition,
        isPaused: Boolean(pausedToastId),
        pausedToastId,
        setPausedToastId,
        isStudioOpen,
        openStudio: () => setIsStudioOpen(true),
        closeStudio: () => setIsStudioOpen(false),
        toggleStudio: () => setIsStudioOpen((prev) => !prev),
        isHistoryOpen,
        openHistory: () => setIsHistoryOpen(true),
        closeHistory: () => setIsHistoryOpen(false),
        toggleHistory: () => setIsHistoryOpen((prev) => !prev),
        showToast,
        updateToast,
        dismissToast,
        success,
        alert,
        error: alert,
        warning,
        info,
        ongoing,
        system,
        undoable,
        clearAll,
        clearHistory,
      }}
    >
      {children}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
