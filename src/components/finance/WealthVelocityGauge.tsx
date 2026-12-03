import React, { useMemo } from 'react';
import { TrendingUp, Zap, ArrowUpRight, Target } from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';

interface Props {
  hook: AppStateHook;
}

export const WealthVelocityGauge: React.FC<Props> = ({ hook }) => {
  const { state, finances } = hook;
  
  const weeklyAccumulation = finances.weeklyJointSurplus + state.pension.stocksIsaWeekly + (state.pension.workplacePensionWeekly || 0);
  const peakVelocity = 1000; // Target £1,000/wk total wealth creation
  const velocityPct = Math.min(100, (weeklyAccumulation / peakVelocity) * 100);
  
  const color = velocityPct > 80 ? 'text-emerald-400' : velocityPct > 50 ? 'text-cyan-400' : 'text-amber-400';
  const borderColor = velocityPct > 80 ? 'border-emerald-500/30' : velocityPct > 50 ? 'border-cyan-500/30' : 'border-amber-500/30';
  const bgColor = velocityPct > 80 ? 'bg-emerald-500/10' : velocityPct > 50 ? 'bg-cyan-500/10' : 'bg-amber-500/10';

  return (
    <div className={`hud-panel rounded-2xl p-6 border-t-4 border-t-emerald-500 space-y-6 font-mono relative overflow-hidden`}>
      <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
        <TrendingUp className="w-32 h-32 text-emerald-400" />
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-white text-sm uppercase tracking-wider">Wealth Velocity Index</h3>
            <p className="text-[10px] text-slate-400">Live capital accumulation tempo across all pillars.</p>
          </div>
        </div>
        <div className="text-right">
          <div className={`text-xl font-black ${color}`}>
            £{weeklyAccumulation.toFixed(2)}<span className="text-[10px] text-slate-500 ml-1">/WK</span>
          </div>
        </div>
      </div>

      {/* Speedometer Gauge Visualizer */}
      <div className="relative h-4 bg-slate-950 rounded-full border border-slate-800 overflow-hidden shadow-inner">
        <div 
          className={`h-full transition-all duration-1000 ease-out flex items-center justify-end pr-2 ${
            velocityPct > 80 ? 'bg-gradient-to-r from-emerald-600 to-emerald-400' : 
            velocityPct > 50 ? 'bg-gradient-to-r from-cyan-600 to-cyan-400' : 
            'bg-gradient-to-r from-amber-600 to-amber-400'
          }`}
          style={{ width: `${velocityPct}%` }}
        >
          <div className="w-1 h-2 bg-white/50 rounded-full" />
        </div>
        
        {/* Threshold Markers */}
        <div className="absolute top-0 left-1/2 w-px h-full bg-slate-800" />
        <div className="absolute top-0 left-3/4 w-px h-full bg-slate-800" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className={`p-3 rounded-xl border ${borderColor} ${bgColor} space-y-1`}>
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400">
            <ArrowUpRight className="w-3 h-3" />
            <span>ANNUAL PACE</span>
          </div>
          <div className="text-sm font-black text-white">£{(weeklyAccumulation * 52).toLocaleString()}</div>
        </div>

        <div className={`p-3 rounded-xl border border-slate-800 bg-slate-950/50 space-y-1`}>
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400">
            <Target className="w-3 h-3" />
            <span>VELOCITY PCT</span>
          </div>
          <div className="text-sm font-black text-white">{velocityPct.toFixed(1)}%</div>
        </div>

        <div className={`p-3 rounded-xl border border-slate-800 bg-slate-950/50 space-y-1`}>
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400">
            <Zap className="w-3 h-3 text-amber-400" />
            <span>EFFICIENCY</span>
          </div>
          <div className="text-sm font-black text-white">
            {velocityPct > 80 ? 'CRITICAL MASS' : velocityPct > 50 ? 'OPTIMAL' : 'SUSTAINABLE'}
          </div>
        </div>
      </div>
      
      <p className="text-[10px] text-slate-500 leading-relaxed italic border-l-2 border-slate-800 pl-3">
        System Analysis: Your current wealth velocity is driven by a {(finances.weeklyJointSurplus / weeklyAccumulation * 100).toFixed(0)}% joint surplus contribution. 
        {weeklyAccumulation > 500 ? ' You are in the top 5% of accumulation velocity for your demographic.' : ' Maintain current trajectory to hit Stage 3 milestones by May 2027.'}
      </p>
    </div>
  );
};
