import React, { useState, useEffect } from 'react';
import { Bot, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { AppState } from '../../types';
import { analyzeDriftWithFallback, DriftAnalysisResult } from '../../services/driftDetection';

interface Props {
  appState: AppState;
}

export const DriftIndicatorWidget: React.FC<Props> = ({ appState }) => {
  const [drift, setDrift] = useState<DriftAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchDrift = async () => {
      setLoading(true);
      try {
        const result = await analyzeDriftWithFallback(appState);
        if (isMounted) setDrift(result);
      } catch {
        // Fallback already handled
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchDrift();
    const interval = setInterval(fetchDrift, 300000); // 5 minutes
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [appState]);

  // Aggregate progress calculation (House deposit >= £11,900 is 100% on planned trajectory = full 20/20 score)
  const depositScore = appState.depositCapital >= 11900 ? 20 : (appState.depositCapital / 11900) * 20;
  const progress = Math.min(
    100,
    Math.min(40, (appState.vilpaCount / 12) * 40) +
    Math.min(40, (appState.waterGlasses / 10) * 40) +
    depositScore
  );

  return (
    <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl flex items-center gap-4 font-mono">
      <div className="relative w-16 h-16 shrink-0">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="15.915" fill="none" stroke="#1e293b" strokeWidth="3" />
          <circle
            cx="18"
            cy="18"
            r="15.915"
            fill="none"
            stroke={drift?.driftDetected ? "#f43f5e" : "#10b981"}
            strokeWidth="3"
            strokeDasharray={`${progress} 100`}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white">
          {Math.round(progress)}%
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          {loading ? (
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Analyzing...</span>
          ) : drift?.driftDetected ? (
            <span className="text-[10px] text-rose-400 uppercase tracking-widest font-bold flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Drift Detected
            </span>
          ) : (
            <span className="text-[10px] text-emerald-400 uppercase tracking-widest font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Nominal State
            </span>
          )}
        </div>
        <h4 className="text-xs font-bold text-white truncate">{drift?.title || 'System Baseline Check'}</h4>
        <p className="text-[10px] text-slate-400 mt-0.5 truncate">{drift?.message || 'Telemetry within nominal operating bounds.'}</p>
      </div>
    </div>
  );
};
