import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  Info,
  X,
  Loader2,
  Terminal,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
  Sparkles,
  Pause,
} from 'lucide-react';
import { useToast, ToastItem } from './ToastContext';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import {
  mobileNotifications,
  resolveNotificationTarget,
} from '../../services/mobileNotifications';

export const MobileToastContainer: React.FC = () => {
  const {
    toasts,
    queuedCount,
    position,
    dismissToast,
    pausedToastId,
    setPausedToastId,
    openHistory,
    clearAll,
  } = useToast();

  if (toasts.length === 0 && queuedCount === 0) return null;

  const isTop = position === 'top';

  return (
    <div
      className={`absolute left-0 right-0 z-50 pointer-events-none px-3 sm:px-4 flex flex-col items-center max-w-md mx-auto w-full transition-all duration-300 ${
        isTop ? 'top-14 space-y-2.5' : 'bottom-20 space-y-2.5'
      }`}
      aria-live="polite"
    >
      {/* Queued Alerts Badge (if any) */}
      {queuedCount > 0 && (
        <button
          onClick={() => {
            mobileAudio.click();
            mobileHaptics.tap();
            openHistory();
          }}
          className="pointer-events-auto flex items-center gap-2 bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 rounded-full px-3 py-1 shadow-lg text-[10px] font-mono font-bold tracking-wide transition-all transform hover:scale-105 active:scale-95 animate-pulse"
        >
          <Layers className="w-3 h-3 text-cyan-400" />
          <span>+{queuedCount} MORE SYSTEM ALERTS QUEUED</span>
          <span className="text-[9px] text-cyan-400 underline">VIEW ALL</span>
        </button>
      )}

      {/* Visible Toasts Stack */}
      {toasts.map((toast, index) => (
        <Material3ToastItem
          key={toast.id}
          toast={toast}
          index={index}
          isTop={isTop}
          isPaused={pausedToastId === toast.id}
          onPause={() => setPausedToastId(toast.id)}
          onResume={() => setPausedToastId(null)}
          onDismiss={(reason) => dismissToast(toast.id, reason)}
        />
      ))}
    </div>
  );
};

interface Material3ToastItemProps {
  toast: ToastItem;
  index: number;
  isTop: boolean;
  isPaused: boolean;
  onPause: () => void;
  onResume: () => void;
  onDismiss: (reason: 'swiped' | 'dismiss-button') => void;
}

const Material3ToastItem: React.FC<Material3ToastItemProps> = ({
  toast,
  index,
  isTop,
  isPaused,
  onPause,
  onResume,
  onDismiss,
}) => {
  const [dragX, setDragX] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const itemRef = useRef<HTMLDivElement | null>(null);

  // Swipe gesture handlers using Pointer Events (support touch, mouse, stylus)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Ignore clicks on buttons or links
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) return;

    setIsDragging(true);
    dragStartXRef.current = e.clientX;
    onPause();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const currentX = e.clientX;
    const deltaX = currentX - dragStartXRef.current;
    if (Math.abs(deltaX) > 8) {
      try {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      } catch {}
    }
    setDragX(deltaX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    onResume();

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}

    // Check swipe threshold (80px swipe left or right)
    if (Math.abs(dragX) > 80) {
      const flingDirection = dragX > 0 ? 350 : -350;
      setDragX(flingDirection);
      mobileAudio.click();
      mobileHaptics.tap();
      setTimeout(() => {
        onDismiss('swiped');
      }, 150);
    } else if (Math.abs(dragX) < 8) {
      // Tap without drag -> navigate directly to target section
      setDragX(0);
      const clickedEl = e.target as HTMLElement;
      if (!clickedEl.closest('button') && !clickedEl.closest('a')) {
        const target = resolveNotificationTarget(
          toast.id,
          toast.title,
          toast.category,
          toast.target,
          toast.message
        );
        mobileAudio.click();
        mobileHaptics.tap();
        mobileNotifications.dispatchDeepLink(target);
        onDismiss('dismiss-button');
      }
    } else {
      // Snap back smoothly
      setDragX(0);
    }
  };

  const handlePointerCancel = () => {
    setIsDragging(false);
    setDragX(0);
    onResume();
  };

  // Copy details/message
  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    mobileAudio.click();
    mobileHaptics.tap();
    const payload = `[${toast.category || 'Synergy System'}] ${toast.title}\n${toast.message || ''}${
      toast.details ? `\nDetails:\n${toast.details}` : ''
    }`;
    navigator.clipboard.writeText(payload);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Visual styling variants
  const getTheme = () => {
    switch (toast.type) {
      case 'alert':
        return {
          border: 'border-rose-500/50',
          shadow: 'shadow-[0_12px_36px_rgba(244,63,94,0.3)]',
          iconBg: 'bg-rose-500/20 border-rose-500/40 text-rose-400',
          badgeBg: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
          progressBar: 'bg-rose-400',
          actionBtn:
            'bg-rose-500 hover:bg-rose-600 text-white shadow-[0_0_12px_rgba(244,63,94,0.4)]',
          icon: <AlertOctagon className="w-5 h-5 text-rose-400 animate-pulse" />,
        };
      case 'warning':
        return {
          border: 'border-amber-500/50',
          shadow: 'shadow-[0_12px_36px_rgba(245,158,11,0.25)]',
          iconBg: 'bg-amber-500/20 border-amber-500/40 text-amber-400',
          badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
          progressBar: 'bg-amber-400',
          actionBtn: 'bg-amber-500 hover:bg-amber-600 text-slate-950 font-black',
          icon: <AlertTriangle className="w-5 h-5 text-amber-400" />,
        };
      case 'success':
        return {
          border: 'border-emerald-500/50',
          shadow: 'shadow-[0_12px_36px_rgba(57,255,20,0.25)]',
          iconBg: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400',
          badgeBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
          progressBar: 'bg-emerald-400',
          actionBtn: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black',
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-400" />,
        };
      case 'ongoing':
        return {
          border: 'border-purple-500/50',
          shadow: 'shadow-[0_12px_36px_rgba(168,85,247,0.25)]',
          iconBg: 'bg-purple-500/20 border-purple-500/40 text-purple-400',
          badgeBg: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
          progressBar: 'bg-purple-400',
          actionBtn: 'bg-purple-500 hover:bg-purple-600 text-white',
          icon: <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />,
        };
      case 'system':
        return {
          border: 'border-blue-500/50',
          shadow: 'shadow-[0_12px_36px_rgba(59,130,246,0.25)]',
          iconBg: 'bg-blue-500/20 border-blue-500/40 text-blue-400',
          badgeBg: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
          progressBar: 'bg-blue-400',
          actionBtn: 'bg-blue-500 hover:bg-blue-600 text-white',
          icon: <Sparkles className="w-5 h-5 text-blue-400" />,
        };
      case 'info':
      default:
        return {
          border: 'border-cyan-500/40',
          shadow: 'shadow-[0_12px_36px_rgba(6,182,212,0.2)]',
          iconBg: 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400',
          badgeBg: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
          progressBar: 'bg-cyan-400',
          actionBtn: 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black',
          icon: <Info className="w-5 h-5 text-cyan-400" />,
        };
    }
  };

  const theme = getTheme();
  const duration = toast.duration;
  const isCritical = toast.priority === 'critical';

  // Smooth drag transform with dynamic opacity
  const dragOpacity = Math.max(0.15, 1 - Math.abs(dragX) / 180);
  const dragTransform = `translateX(${dragX}px) rotate(${dragX * 0.03}deg)`;

  return (
    <div
      ref={itemRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onMouseEnter={onPause}
      onMouseLeave={onResume}
      style={{
        transform: dragTransform,
        opacity: dragOpacity,
        transition: isDragging ? 'none' : 'transform 0.28s cubic-bezier(0.1, 0.9, 0.2, 1), opacity 0.2s ease',
      }}
      className={`pointer-events-auto w-full bg-[#111625]/95 backdrop-blur-2xl border ${theme.border} ${theme.shadow} rounded-[22px] ring-1 ring-white/10 p-3.5 text-white select-none transition-all relative overflow-hidden group touch-pan-y ${
        isTop ? 'm3-slide-in-down' : 'm3-slide-in-up'
      } ${isCritical ? 'ring-2 ring-rose-500/70' : ''}`}
      role="alert"
    >
      {/* Top Meta Header: Category Badge + Timestamp + Pause Indicator */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <span
            className={`text-[9px] font-mono font-bold tracking-wider px-2 py-0.5 rounded-full border ${theme.badgeBg}`}
          >
            {toast.category || 'SYS.ALERT'}
          </span>

          {isCritical && (
            <span className="flex items-center gap-1 text-[9px] font-mono font-extrabold text-rose-400 animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              CRITICAL
            </span>
          )}

          {isPaused && (
            <span className="flex items-center gap-1 text-[9px] font-mono font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-full border border-amber-500/30">
              <Pause className="w-2.5 h-2.5 animate-pulse" />
              PAUSED
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
          <span>{toast.timestamp}</span>

          {/* Swipe indicator hint on hover/drag */}
          {Math.abs(dragX) > 15 && (
            <span className="text-[9px] text-cyan-400 animate-pulse">
              {dragX > 0 ? 'SWIPING RIGHT →' : '← SWIPING LEFT'}
            </span>
          )}
        </div>
      </div>

      {/* Main Content Row */}
      <div
        onClick={() => {
          if (Math.abs(dragX) < 8) {
            const target = resolveNotificationTarget(
              toast.id,
              toast.title,
              toast.category,
              toast.target,
              toast.message
            );
            mobileNotifications.dispatchDeepLink(target);
            onDismiss('dismiss-button');
          }
        }}
        className="flex items-start gap-3 cursor-pointer"
        title="Tap notification to open this exact section in the app"
      >
        {/* Leading AX System Icon Squircle */}
        <div
          className={`w-9 h-9 rounded-2xl flex flex-col items-center justify-center shrink-0 border shadow-inner ${theme.iconBg}`}
        >
          <span className="text-[9px] font-mono font-black text-emerald-400 leading-none mb-0.5">
            AX
          </span>
          {theme.icon}
        </div>

        {/* Text Details */}
        <div className="flex-1 min-w-0 pr-1">
          <h4 className="text-xs sm:text-sm font-bold tracking-tight text-white leading-tight break-words group-hover:text-cyan-300 transition-colors">
            {toast.title}
          </h4>
          {toast.message && (
            <p className="text-[11px] sm:text-xs text-slate-300 font-sans mt-0.5 leading-relaxed break-words">
              {toast.message}
            </p>
          )}
          <span className="text-[9px] font-mono text-cyan-400 mt-1 inline-block">
            ➔ {resolveNotificationTarget(toast.id, toast.title, toast.category, toast.target, toast.message).label}
          </span>

          {/* Ongoing determinate progress bar if specified */}
          {toast.type === 'ongoing' && typeof toast.progress === 'number' && (
            <div className="mt-2 space-y-1">
              <div className="flex justify-between text-[10px] font-mono text-purple-300">
                <span>PROGRESS</span>
                <span>{Math.round(toast.progress)}%</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-purple-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, toast.progress))}%` }}
                />
              </div>
            </div>
          )}

          {/* Ongoing indeterminate progress bar */}
          {toast.type === 'ongoing' && typeof toast.progress !== 'number' && (
            <div className="mt-2 w-full bg-slate-800 rounded-full h-1.5 overflow-hidden relative">
              <div className="absolute inset-y-0 w-1/3 bg-purple-400 rounded-full animate-indeterminate" />
            </div>
          )}
        </div>

        {/* Action Controls & Dismiss Button */}
        <div className="flex items-center gap-1.5 shrink-0 self-start">
          {/* Copy payload button */}
          {toast.copyable && (
            <button
              onClick={handleCopy}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-xl transition-all"
              title="Copy alert text"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          {/* Details toggle button if diagnostic info is available */}
          {toast.details && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                mobileAudio.click();
                mobileHaptics.tap();
                setIsExpanded((prev) => !prev);
              }}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-xl transition-all"
              title="View diagnostic details"
            >
              {isExpanded ? (
                <ChevronUp className="w-3.5 h-3.5 text-cyan-400" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          {/* Close button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              mobileAudio.click();
              mobileHaptics.tap();
              onDismiss('dismiss-button');
            }}
            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 rounded-xl transition-all"
            title="Dismiss system alert"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expanded Diagnostic Log Accordion */}
      {isExpanded && toast.details && (
        <div className="mt-3 pt-2.5 border-t border-slate-800/80 animate-fade-in">
          <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400 mb-1">
            <span className="flex items-center gap-1">
              <Terminal className="w-3 h-3" />
              SYSTEM DIAGNOSTICS & TELEMETRY
            </span>
          </div>
          <pre className="bg-black/60 rounded-xl p-2.5 font-mono text-[10px] text-slate-300 border border-slate-800 overflow-x-auto custom-scrollbar max-h-32 whitespace-pre-wrap select-text">
            {toast.details}
          </pre>
        </div>
      )}

      {/* Action Chips Footer (Material 3 standard actions) */}
      {(toast.action || toast.secondaryAction) && (
        <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center justify-end gap-2">
          {toast.secondaryAction && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                mobileAudio.click();
                mobileHaptics.tap();
                toast.secondaryAction?.onClick();
              }}
              className="px-3 py-1 rounded-full text-[11px] font-mono font-bold text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
            >
              {toast.secondaryAction.label}
            </button>
          )}

          {toast.action && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                mobileAudio.click();
                mobileHaptics.tap();
                toast.action?.onClick();
                onDismiss('dismiss-button');
              }}
              className={`px-4 py-1.5 rounded-full text-[11px] font-mono tracking-wider transition-all transform active:scale-95 ${theme.actionBtn}`}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}

      {/* Material 3 Linear Progress Bar for auto-dismiss */}
      {duration > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-800/70 overflow-hidden">
          <div
            className={`h-full ${theme.progressBar} ${isPaused ? 'animation-paused' : ''}`}
            style={{
              animation: `toastProgress ${duration}ms linear forwards`,
            }}
          />
        </div>
      )}
    </div>
  );
};
