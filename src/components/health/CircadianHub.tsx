import React, { useMemo } from 'react';
import { Moon, Sun, Clock, Zap, Activity } from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { mobileNotifications } from '../../services/mobileNotifications';

interface Props {
  hook: AppStateHook;
}

export const CircadianHub: React.FC<Props> = ({ hook }) => {
  const { state } = hook;
  const isWorkingToday = mobileNotifications.isTodayWorkDay(state);
  
  // Logic to determine "Biological Peak" vs "Biological Trough" based on shift
  const schedule = useMemo(() => {
    if (isWorkingToday) {
      return [
        { hour: 0, label: 'Pre-Shift Peak', type: 'peak' },
        { hour: 4, label: 'Shift Maintenance', type: 'active' },
        { hour: 11, label: 'Recovery Window', type: 'recovery' },
        { hour: 14, label: 'Primary Sleep', type: 'sleep' },
        { hour: 20, label: 'Waking Window', type: 'active' },
      ];
    } else {
      return [
        { hour: 0, label: 'Deep Rest', type: 'sleep' },
        { hour: 8, label: 'Circadian Peak', type: 'peak' },
        { hour: 13, label: 'Active System', type: 'active' },
        { hour: 18, label: 'Recovery/Dinner', type: 'recovery' },
        { hour: 22, label: 'Wind-Down', type: 'sleep' },
      ];
    }
  }, [isWorkingToday]);

  const currentHour = new Date().getHours();
  
  return (
    <div className="hud-panel rounded-2xl p-6 border-t-4 border-t-purple-500 space-y-6 relative overflow-hidden font-mono">
      <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
        <Clock className="w-32 h-32 text-purple-400" />
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-white text-sm uppercase tracking-wider">Circadian Phase Map</h3>
            <p className="text-[10px] text-slate-400">Metabolic alignment for {isWorkingToday ? 'Night Shift Cycle' : 'Standard Recovery'}.</p>
          </div>
        </div>
        <div className="px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[10px] font-bold text-slate-300">
          SYSTEM CLOCK: {currentHour}:00
        </div>
      </div>

      {/* 24h Timeline Heatmap */}
      <div className="relative pt-6 pb-2">
        <div className="h-4 bg-slate-950 rounded-full flex border border-slate-800 shadow-inner overflow-hidden">
          {Array.from({ length: 24 }).map((_, i) => {
            const phase = schedule.find(s => i >= s.hour && (!schedule.find(s2 => s2.hour > s.hour) || i < schedule.find(s2 => s2.hour > s.hour)!.hour));
            const color = phase?.type === 'peak' ? 'bg-emerald-500' : 
                          phase?.type === 'active' ? 'bg-cyan-500' :
                          phase?.type === 'recovery' ? 'bg-amber-500' :
                          phase?.type === 'sleep' ? 'bg-purple-900' : 'bg-slate-900';
            const isCurrent = i === currentHour;
            
            return (
              <div 
                key={i} 
                className={`flex-1 ${color} ${isCurrent ? 'ring-2 ring-white z-10 scale-y-125' : 'opacity-60'} transition-all`}
                title={`${i}:00 - ${phase?.label || 'Transition'}`}
              />
            );
          })}
        </div>
        
        {/* Indicators */}
        <div className="flex justify-between mt-3 text-[8px] text-slate-500 uppercase tracking-widest px-1">
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
          <span>18:00</span>
          <span>23:59</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 bg-slate-950/50 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-emerald-400">
            <Zap className="w-4 h-4" />
            <span className="text-[10px] font-black uppercase">Current Operational Status</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-white">
              {schedule.find(s => currentHour >= s.hour && (!schedule.find(s2 => s2.hour > s.hour) || currentHour < schedule.find(s2 => s2.hour > s.hour)!.hour))?.label || 'System Reset'}
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
              OPTIMAL
            </span>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            {isWorkingToday 
              ? 'Your biological clock is shifted to logistics mode. Prioritize high-protein intake and blue-light exposure to maintain peak cognitive function.' 
              : 'Standard circadian rhythm active. Align hydration and micronutrient density with natural daylight windows.'}
          </p>
        </div>

        <div className="p-4 bg-slate-950/50 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-purple-400">
            <Moon className="w-4 h-4" />
            <span className="text-[10px] font-black uppercase">Metabolic Window</span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-[10px] font-mono">
              <span className="text-slate-500">NEXT PEAK:</span>
              <span className="text-white">{schedule.find(s => s.type === 'peak')?.hour}:00</span>
            </div>
            <div className="flex justify-between text-[10px] font-mono">
              <span className="text-slate-500">SLEEP ONSET:</span>
              <span className="text-white">{schedule.find(s => s.type === 'sleep')?.hour}:00</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
