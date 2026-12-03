import React, { useState, useRef } from 'react';
import {
  Bell,
  Sparkles,
  AlertOctagon,
  CheckCircle2,
  AlertTriangle,
  Info,
  Loader2,
  X,
  Sliders,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  Layers,
  ArrowDownCircle,
  ArrowUpCircle,
  Terminal,
  Zap,
  RotateCcw,
  History,
} from 'lucide-react';
import { useToast, ToastType, ToastPriority } from './ToastContext';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

export const MobileSystemAlertStudio: React.FC = () => {
  const toast = useToast();
  const {
    isStudioOpen,
    closeStudio,
    position,
    setPosition,
    toasts,
    queuedCount,
    clearAll,
    openHistory,
  } = toast;

  // Custom alert builder state
  const [title, setTitle] = useState<string>('SLA Threshold Warning');
  const [message, setMessage] = useState<string>(
    'Mortgage AIP Milestone requires review before May 2027 window closes.'
  );
  const [type, setType] = useState<ToastType>('warning');
  const [priority, setPriority] = useState<ToastPriority>('high');
  const [category, setCategory] = useState<string>('PROPERTY.SLA');
  const [duration, setDuration] = useState<number>(5000);
  const [isPersistent, setIsPersistent] = useState<boolean>(false);
  const [actionLabel, setActionLabel] = useState<string>('REVIEW');
  const [includeDetails, setIncludeDetails] = useState<boolean>(true);
  const [detailsText, setDetailsText] = useState<string>(
    JSON.stringify(
      {
        vector: '01_PROPERTY',
        currentDeposit: 11900,
        targetDeposit: 25000,
        jointISAWeekly: 139.51,
        slaStatus: 'ATTENTION_REQUIRED',
        projectedReadiness: 'OCT_2026',
      },
      null,
      2
    )
  );

  const ongoingIntervalRef = useRef<any>(null);

  if (!isStudioOpen) return null;

  // Presets
  const triggerCriticalSlaPreset = () => {
    toast.alert(
      'CRITICAL: Mortgage AIP Overdue',
      'Vector 01 Agreement In Principle has breached the critical SLA timeline limit.',
      {
        label: 'FIX SLA',
        onClick: () => {
          toast.success('SLA Protocol Re-Engaged', 'Mortgage AIP task flagged for high-priority dispatch.');
        },
      },
      {
        priority: 'critical',
        category: 'SYS.CRITICAL',
        duration: 7500,
        details:
          'DIAGNOSTIC REPORT:\nStatus: OVERDUE\nTarget: May 2027\nLender API: Inactive\nRequired: Hard document review and broker engagement.',
      }
    );
  };

  const triggerSuccessWithUndoPreset = () => {
    toast.undoable(
      '£139.51 Allocated to Joint ISA',
      'Weekly automated transfer scheduled to Hargreaves Lansdown Stocks & Shares account.',
      () => {
        toast.warning('Transaction Reversed', '£139.51 transfer undone and returned to master pool.');
      },
      6500
    );
  };

  const triggerOngoingProgressPreset = () => {
    if (ongoingIntervalRef.current) clearInterval(ongoingIntervalRef.current);

    let currentProgress = 10;
    const toastId = toast.ongoing(
      'Neural Telemetry Scan In Progress',
      'Auditing Monzo Flex burndown and Bedford DVSA milestones...',
      currentProgress,
      {
        label: 'CANCEL',
        onClick: () => {
          clearInterval(ongoingIntervalRef.current);
          toast.warning('Neural Scan Terminated', 'Manual user abort signal received.');
        },
      }
    );

    ongoingIntervalRef.current = setInterval(() => {
      currentProgress += 20;
      if (currentProgress < 100) {
        toast.updateToast(toastId, {
          progress: currentProgress,
          message: `Processing node System chunk ${currentProgress}% / 100%...`,
        });
      } else {
        clearInterval(ongoingIntervalRef.current);
        toast.updateToast(toastId, {
          title: 'Neural Telemetry Scan Complete',
          message: 'All 6 life vectors verified. Overall system score: 94.2%',
          type: 'success',
          priority: 'normal',
          progress: 100,
          duration: 4500,
          action: {
            label: 'VIEW REPORT',
            onClick: () => {
              toast.info('Opening System Report', 'Telemetry report rendered in Executive view.');
            },
          },
        });
      }
    }, 800);
  };

  const triggerRapidBurstTest = () => {
    // Dispatch 5 toasts rapidly to demonstrate priority sorting and the queue counter
    toast.info('Telemetry Service Online', 'Connected to Synergy System Core Node 01.', undefined, {
      category: 'NET.SYS',
    });
    setTimeout(() => {
      toast.warning('Shift Adherence Gate', 'Hydration target 750ml below optimal night shift line.', undefined, {
        category: 'HEALTH.GATE',
      });
    }, 100);
    setTimeout(() => {
      toast.success('Car Vault Inflow Verified', '£100 added to 1p/4p Bedford Vault.', undefined, {
        category: 'FINANCE.CAR',
      });
    }, 200);
    setTimeout(() => {
      toast.alert('Monzo Flex Due in 3 Days', 'Next monthly balance payment window approaching.', undefined, {
        category: 'MONZO.FLEX',
        priority: 'high',
      });
    }, 300);
    setTimeout(() => {
      toast.system('Battery Optimization Activated', 'Mobile power consumption dialed down.', 'POWER.OPT');
    }, 400);
  };

  const handleCustomDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    toast.showToast({
      title,
      message: message.trim() || undefined,
      type,
      priority,
      category: category.trim() || undefined,
      duration: isPersistent ? 0 : duration,
      action: actionLabel.trim()
        ? {
            label: actionLabel.trim(),
            onClick: () => {
              toast.info(`Action "${actionLabel}" Executed`, 'Simulated action callback completed.');
            },
          }
        : undefined,
      details: includeDetails && detailsText.trim() ? detailsText : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex flex-col justify-center items-center p-3 sm:p-5 animate-fade-in select-none">
      <div className="max-w-lg w-full max-h-[92vh] flex flex-col bg-slate-950/95 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden ring-1 ring-white/10">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-400/40 flex items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
              <Bell className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-white text-base tracking-tight">
                  System Alert & Toast Studio
                </h3>
                <span className="text-[9px] font-mono bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded-full border border-cyan-500/40">
                  MATERIAL 3
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">
                Interactive Mobile Notification Engine
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                mobileAudio.click();
                mobileHaptics.tap();
                openHistory();
              }}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-colors"
              title="View Alert History"
            >
              <History className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                mobileHaptics.tap();
                closeStudio();
              }}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6 custom-scrollbar">
          {/* Status & Position Bar */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Position Mode:</span>
              <div className="flex items-center bg-black/60 rounded-xl p-1 border border-slate-800">
                <button
                  onClick={() => {
                    mobileAudio.click();
                    mobileHaptics.tap();
                    setPosition('bottom');
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                    position === 'bottom'
                      ? 'bg-cyan-500 text-slate-950 shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ArrowDownCircle className="w-3.5 h-3.5" />
                  Bottom Snackbar
                </button>
                <button
                  onClick={() => {
                    mobileAudio.click();
                    mobileHaptics.tap();
                    setPosition('top');
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                    position === 'top'
                      ? 'bg-cyan-500 text-slate-950 shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ArrowUpCircle className="w-3.5 h-3.5" />
                  Top Heads-Up
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-[11px] text-slate-400">
                Active: <span className="text-emerald-400 font-bold">{toasts.length}</span>
                {queuedCount > 0 && (
                  <span className="text-cyan-400 ml-1 font-bold">({queuedCount} queued)</span>
                )}
              </div>
              {toasts.length > 0 && (
                <button
                  onClick={() => {
                    mobileAudio.click();
                    mobileHaptics.tap();
                    clearAll();
                  }}
                  className="flex items-center gap-1 text-[10px] text-rose-400 hover:text-rose-300 font-bold underline"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Preset Demonstrations */}
          <div className="space-y-2">
            <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Quick Material 3 Test Presets
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Critical Alert */}
              <button
                onClick={() => {
                  mobileAudio.click();
                  triggerCriticalSlaPreset();
                }}
                className="p-3 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-2xl flex items-center gap-2.5 text-left transition-all active:scale-95 group"
              >
                <AlertOctagon className="w-5 h-5 text-rose-400 shrink-0 group-hover:animate-pulse" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-rose-300">Critical SLA Alert</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    High priority + Sound + Urgent Action
                  </div>
                </div>
              </button>

              {/* Success + Undo */}
              <button
                onClick={() => {
                  mobileAudio.click();
                  triggerSuccessWithUndoPreset();
                }}
                className="p-3 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-2xl flex items-center gap-2.5 text-left transition-all active:scale-95 group"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-emerald-300">Success + Undo Action</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    M3 Snack with interactive UNDO chip
                  </div>
                </div>
              </button>

              {/* Ongoing Progress */}
              <button
                onClick={() => {
                  mobileAudio.click();
                  triggerOngoingProgressPreset();
                }}
                className="p-3 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 rounded-2xl flex items-center gap-2.5 text-left transition-all active:scale-95 group"
              >
                <Loader2 className="w-5 h-5 text-purple-400 shrink-0 group-hover:animate-spin" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-purple-300">Live Progress Bar</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Simulates ongoing scan &gt; success
                  </div>
                </div>
              </button>

              {/* Rapid Burst Test */}
              <button
                onClick={() => {
                  mobileAudio.click();
                  triggerRapidBurstTest();
                }}
                className="p-3 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-2xl flex items-center gap-2.5 text-left transition-all active:scale-95 group"
              >
                <Layers className="w-5 h-5 text-cyan-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-cyan-300">Rapid Queue Stress Test</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Fires 5 alerts to test queue badge
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Interactive Custom Dispatcher */}
          <form onSubmit={handleCustomDispatch} className="space-y-4 pt-2">
            <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              Custom Alert Dispatcher
            </h4>

            {/* Type & Priority Row */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono text-slate-400 mb-1 block">
                  Alert Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as ToastType)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="info">Info / Telemetry</option>
                  <option value="success">Success / Milestone</option>
                  <option value="warning">Warning / Near SLA</option>
                  <option value="alert">Alert / SLA Breach</option>
                  <option value="ongoing">Ongoing / Progress</option>
                  <option value="system">System Broadcast</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-mono text-slate-400 mb-1 block">
                  Priority Rank
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as ToastPriority)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="low">Low (Silent)</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="critical">Critical (Preempts queue)</option>
                </select>
              </div>
            </div>

            {/* Title & Category Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="text-[10px] font-mono text-slate-400 mb-1 block">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. SLA Threshold Alert"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-mono text-slate-400 mb-1 block">
                  Category Tag
                </label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g. PROPERTY.SLA"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            {/* Message */}
            <div>
              <label className="text-[10px] font-mono text-slate-400 mb-1 block">
                Notification Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={2}
                placeholder="Detailed explanation of the system condition..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 resize-none"
              />
            </div>

            {/* Action Chip & Duration */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono text-slate-400 mb-1 block">
                  Action Chip Label
                </label>
                <input
                  type="text"
                  value={actionLabel}
                  onChange={(e) => setActionLabel(e.target.value)}
                  placeholder="e.g. UNDO, VIEW, RETRY (optional)"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono text-slate-400 mb-1 block flex justify-between">
                  <span>Display Duration</span>
                  <span>{isPersistent ? 'PERSISTENT' : `${duration / 1000}s`}</span>
                </label>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="range"
                    min="2000"
                    max="12000"
                    step="1000"
                    disabled={isPersistent}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="flex-1 accent-cyan-400 cursor-pointer disabled:opacity-30"
                  />
                  <label className="text-[9px] font-mono text-slate-400 flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPersistent}
                      onChange={(e) => setIsPersistent(e.target.checked)}
                      className="rounded bg-slate-900 border-slate-700 accent-cyan-400"
                    />
                    Keep Open
                  </label>
                </div>
              </div>
            </div>

            {/* Technical Diagnostics Box Toggle */}
            <div className="border border-slate-800 rounded-2xl p-3 bg-slate-900/40 space-y-2">
              <label className="text-xs font-mono text-slate-300 flex items-center justify-between cursor-pointer">
                <span className="flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                  Attach Diagnostic Telemetry Payload
                </span>
                <input
                  type="checkbox"
                  checked={includeDetails}
                  onChange={(e) => setIncludeDetails(e.target.checked)}
                  className="rounded bg-slate-900 border-slate-700 accent-cyan-400"
                />
              </label>

              {includeDetails && (
                <textarea
                  value={detailsText}
                  onChange={(e) => setDetailsText(e.target.value)}
                  rows={3}
                  className="w-full bg-black/70 border border-slate-800 rounded-xl p-2 font-mono text-[10px] text-emerald-400 focus:outline-none focus:border-cyan-400 resize-none"
                />
              )}
            </div>

            {/* Dispatch Submit Button */}
            <button
              type="submit"
              className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black font-mono rounded-2xl flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all transform active:scale-98"
            >
              <Send className="w-4 h-4" />
              DISPATCH MATERIAL 3 SYSTEM ALERT
            </button>
          </form>

          {/* Mobile Gesture Guide */}
          <div className="border border-slate-800/80 bg-slate-900/40 rounded-2xl p-3.5 text-[11px] font-mono space-y-2">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              Standard Mobile M3 Gestures Supported:
            </span>
            <ul className="text-slate-400 space-y-1 list-disc list-inside">
              <li>
                <strong className="text-white">Swipe Left / Right:</strong> Fling any toast
                horizontally to dismiss it with realistic physics.
              </li>
              <li>
                <strong className="text-white">Press &amp; Hold / Hover:</strong> Freezes the
                auto-dismiss timer so you can comfortably read or interact with actions.
              </li>
              <li>
                <strong className="text-white">Action Chips:</strong> Execute inline triggers (e.g.{' '}
                <em>UNDO</em>, <em>FIX SLA</em>) directly from the floating snackbar.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
