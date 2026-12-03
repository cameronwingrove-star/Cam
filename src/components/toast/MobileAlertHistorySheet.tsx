import React, { useState } from 'react';
import {
  History,
  X,
  Trash2,
  RotateCcw,
  Search,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  Info,
  Sparkles,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { useToast, ToastHistoryItem, ToastType } from './ToastContext';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import {
  mobileNotifications,
  resolveNotificationTarget,
} from '../../services/mobileNotifications';

export const MobileAlertHistorySheet: React.FC = () => {
  const { isHistoryOpen, closeHistory, history, clearHistory, showToast } = useToast();
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  if (!isHistoryOpen) return null;

  const filteredHistory = history.filter((item) => {
    if (filterType !== 'ALL' && item.type !== filterType.toLowerCase()) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchMsg = item.message?.toLowerCase().includes(q) || false;
      const matchCat = item.category?.toLowerCase().includes(q) || false;
      return matchTitle || matchMsg || matchCat;
    }
    return true;
  });

  const getIcon = (type: ToastType) => {
    switch (type) {
      case 'alert':
        return <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />;
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />;
      case 'ongoing':
      case 'system':
        return <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />;
      case 'info':
      default:
        return <Info className="w-4 h-4 text-cyan-400 shrink-0" />;
    }
  };

  const reDispatch = (item: ToastHistoryItem) => {
    mobileAudio.click();
    mobileHaptics.tap();
    showToast({
      title: item.title,
      message: item.message,
      type: item.type,
      priority: item.priority,
      category: item.category,
      duration: item.duration || 4500,
      details: item.details,
      action: item.action,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex flex-col justify-center items-center p-3 sm:p-5 animate-fade-in select-none">
      <div className="max-w-lg w-full max-h-[88vh] flex flex-col bg-slate-950/95 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden ring-1 ring-white/10">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-300">
              <History className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-white text-base">Alert &amp; Toast History</h3>
                <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">
                  {history.length} Logged
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">
                Mobile System Event Notification Log
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                onClick={() => {
                  mobileAudio.click();
                  mobileHaptics.tap();
                  clearHistory();
                }}
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-rose-400 hover:text-white hover:border-rose-500/50 transition-colors"
                title="Clear all history"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => {
                mobileHaptics.tap();
                closeHistory();
              }}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="p-3 sm:p-4 border-b border-slate-800/80 bg-slate-900/30 space-y-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search past alerts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900/80 border border-slate-700/80 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono placeholder:text-slate-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1 text-[10px] font-mono font-bold">
            {['ALL', 'ALERT', 'WARNING', 'SUCCESS', 'INFO'].map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  mobileAudio.click();
                  mobileHaptics.tap();
                  setFilterType(cat);
                }}
                className={`px-2.5 py-1 rounded-full whitespace-nowrap transition-all ${
                  filterType === cat
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Log Entries */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 custom-scrollbar">
          {filteredHistory.length === 0 ? (
            <div className="py-12 text-center text-slate-500 font-mono text-xs">
              No alerts found in history log.
            </div>
          ) : (
            filteredHistory.map((item) => {
              const target = resolveNotificationTarget(item.id, item.title, item.category, item.target, item.message);
              return (
                <div
                  key={item.id + (item.dismissedAt || '')}
                  onClick={() => {
                    mobileAudio.click();
                    mobileHaptics.tap();
                    mobileNotifications.dispatchDeepLink(target);
                    closeHistory();
                  }}
                  className="bg-slate-900/50 hover:bg-slate-900/90 border border-slate-800/80 hover:border-cyan-500/50 rounded-2xl p-3 text-left transition-colors flex items-start gap-3 group cursor-pointer"
                >
                  <div className="pt-0.5 flex flex-col items-center gap-1">
                    <span className="w-5 h-5 rounded bg-slate-950 border border-emerald-400/70 flex items-center justify-center text-emerald-400 font-mono font-black text-[9px]">
                      AX
                    </span>
                    {getIcon(item.type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] font-mono font-bold text-cyan-400 px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20">
                        {item.category || item.type.toUpperCase()}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {item.timestamp}
                        {item.dismissReason && (
                          <span className="ml-1 text-slate-600">({item.dismissReason})</span>
                        )}
                      </span>
                    </div>

                    <h5 className="text-xs font-bold text-white mt-1 leading-snug group-hover:text-cyan-300 transition-colors">
                      {item.title}
                    </h5>

                    {item.message && (
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed break-words">
                        {item.message}
                      </p>
                    )}

                    {target.label && (
                      <div className="mt-1.5 flex items-center gap-1 text-[10px] font-mono text-cyan-400">
                        <ArrowRight className="w-3 h-3" />
                        <span>Direct to: {target.label}</span>
                      </div>
                    )}

                    {item.details && (
                      <div className="mt-1.5 p-1.5 bg-black/50 border border-slate-800/80 rounded-lg text-[9px] font-mono text-slate-400 truncate">
                        {item.details}
                      </div>
                    )}
                  </div>

                  {/* Re-dispatch button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      reDispatch(item);
                    }}
                    className="p-1.5 rounded-xl bg-slate-800/60 hover:bg-cyan-500/20 text-slate-400 hover:text-cyan-300 transition-colors self-center shrink-0"
                    title="Re-dispatch alert"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
