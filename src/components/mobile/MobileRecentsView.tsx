import React from 'react';
import {
  Grid,
  BarChart2,
  Home,
  CreditCard,
  Car,
  Heart,
  Bot,
  CheckSquare,
  X,
  Trash2,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { TabId } from '../../types';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  hook: AppStateHook;
}

export const MobileRecentsView: React.FC<Props> = ({ hook }) => {
  const { state, setRecentsOpen, setActiveTab } = hook;

  if (!state.isRecentsOpen) return null;

  const cards: {
    id: TabId;
    title: string;
    snippet: string;
    icon: React.ReactNode;
    color: string;
  }[] = [
    {
      id: 'dashboard',
      title: 'System Dashboard',
      snippet: '6 Core Vectors · Live SLA Status',
      icon: <Grid className="w-5 h-5 text-emerald-400" />,
      color: 'border-emerald-500/40',
    },
    {
      id: 'property',
      title: 'Property Core',
      snippet: `Deposit: £${state.depositCapital.toLocaleString()} / £${state.depositTarget.toLocaleString()}`,
      icon: <Home className="w-5 h-5 text-purple-400" />,
      color: 'border-purple-500/40',
    },
    {
      id: 'finance',
      title: 'Financial Engine',
      snippet: 'Proportional Split · Monzo Flex burndown',
      icon: <CreditCard className="w-5 h-5 text-amber-400" />,
      color: 'border-amber-500/40',
    },
    {
      id: 'driving',
      title: 'Mobility System',
      snippet: `${state.driving.hoursLogged} Practical Hrs · DVSA Automatic`,
      icon: <Car className="w-5 h-5 text-cyan-400" />,
      color: 'border-cyan-500/40',
    },
    {
      id: 'health',
      title: 'Physiology & Nutrition',
      snippet: `${state.vilpaCount} VILPA Flights · 01:00 Shift Architecture`,
      icon: <Heart className="w-5 h-5 text-emerald-400" />,
      color: 'border-emerald-500/40',
    },
    {
      id: 'coach',
      title: 'Synergy Sentient AI',
      snippet: 'Gemini 3.8 Neural Advisor · Live Telemetry',
      icon: <Bot className="w-5 h-5 text-emerald-400" />,
      color: 'border-emerald-500/40',
    },
    {
      id: 'analytics',
      title: 'Telemetry Analytics',
      snippet: 'Radar Symmetry · Trajectory Projections',
      icon: <BarChart2 className="w-5 h-5 text-cyan-400" />,
      color: 'border-cyan-500/40',
    },
    {
      id: 'audit',
      title: 'Master Audit',
      snippet: `${state.auditHistory.length} Locked Cycles Archived`,
      icon: <CheckSquare className="w-5 h-5 text-amber-400" />,
      color: 'border-amber-500/40',
    },
  ];

  const handleSelectTab = (tab: TabId) => {
    mobileAudio.click();
    mobileHaptics.tap();
    setActiveTab(tab);
    setRecentsOpen(false);
  };

  const handleClearAll = () => {
    mobileAudio.success();
    mobileHaptics.tap();
    setActiveTab('dashboard');
    setRecentsOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-6 animate-fade-in select-none">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 max-w-lg mx-auto w-full">
        <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-widest">
          Active Background Tasks ({cards.length})
        </span>
        <button
          onClick={() => {
            mobileHaptics.tap();
            setRecentsOpen(false);
          }}
          className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Card Carousel (Horizontal multi-tasker) */}
      <div className="flex items-center gap-4 overflow-x-auto custom-scrollbar py-6 max-w-lg mx-auto w-full px-2 snap-x">
        {cards.map((card) => (
          <div
            key={card.id}
            onClick={() => handleSelectTab(card.id)}
            className={`flex-shrink-0 w-64 h-80 bg-slate-900/90 rounded-3xl border ${card.color} p-5 flex flex-col justify-between cursor-pointer shadow-2xl hover:scale-105 transition-all snap-center group relative overflow-hidden`}
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-slate-950 rounded-xl border border-slate-800">
                {card.icon}
              </div>
              <div>
                <h4 className="font-bold text-white text-xs font-mono tracking-tight group-hover:text-cyan-300">
                  {card.title}
                </h4>
                <span className="text-[10px] text-slate-500 font-mono block">RUNNING</span>
              </div>
            </div>

            <div className="p-4 bg-slate-950/80 rounded-2xl border border-slate-800/80 font-mono text-[11px] text-slate-300 leading-relaxed shadow-inner">
              {card.snippet}
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSelectTab(card.id);
              }}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white font-mono text-[10px] font-bold rounded-xl uppercase tracking-wider"
            >
              RESUME TASK ➔
            </button>
          </div>
        ))}
      </div>

      {/* Bottom Clear All Bar */}
      <div className="max-w-lg mx-auto w-full flex items-center justify-center pt-2">
        <button
          onClick={handleClearAll}
          className="px-6 py-2.5 bg-slate-900 hover:bg-slate-850 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white text-xs font-mono font-bold rounded-full transition-all flex items-center gap-2 shadow-lg"
        >
          <Trash2 className="w-3.5 h-3.5 text-rose-400" />
          <span>CLEAR ALL TASKS</span>
        </button>
      </div>
    </div>
  );
};
