import React, { useState, useEffect } from 'react';
import { Fingerprint, BatteryMedium, Wifi, Bell } from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  hook: AppStateHook;
}

export const MobileAODScreen: React.FC<Props> = ({ hook }) => {
  const { state, setAODActive, sla } = hook;
  const [time, setTime] = useState<string>('00:00');
  const [date, setDate] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
      setDate(
        now.toLocaleDateString([], {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        })
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!state.isAODActive) return null;

  const handleUnlock = () => {
    mobileHaptics.success();
    mobileAudio.boot();
    setAODActive(false);
  };

  return (
    <div
      onClick={handleUnlock}
      className="fixed inset-0 z-[1000] bg-black text-white flex flex-col items-center justify-between p-8 select-none font-mono cursor-pointer animate-fade-in"
      title="Touch anywhere or scan fingerprint to wake Mobile screen"
    >
      {/* Top minimal status */}
      <div className="w-full flex items-center justify-between text-xs text-slate-600">
        <span className="tracking-widest">Synergy System AOD</span>
        <div className="flex items-center gap-1.5 text-slate-500">
          <Wifi className="w-3.5 h-3.5" />
          <span>88%</span>
          <BatteryMedium className="w-4 h-4" />
        </div>
      </div>

      {/* Center Ambient Digital Clock */}
      <div className="text-center space-y-2 my-auto">
        <div className="text-7xl font-extralight tracking-tighter text-slate-200">
          {time}
        </div>
        <div className="text-xs text-slate-500 tracking-widest uppercase">
          {date}
        </div>

        {/* Ambient notification chips */}
        <div className="pt-6 flex items-center justify-center gap-3 text-slate-600">
          {(sla.isAipOverdue || sla.isMonzoOverdue) && (
            <span className="p-2 rounded-full border border-rose-500/30 text-rose-400 animate-pulse">
              <Bell className="w-4 h-4" />
            </span>
          )}
          <span className="text-[11px] text-emerald-500/70 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
            SHIFT ADHERENCE READY
          </span>
        </div>
      </div>

      {/* Bottom Biometric Sensor */}
      <div className="flex flex-col items-center gap-2 text-slate-600 mb-6">
        <div className="w-16 h-16 rounded-full border border-emerald-500/30 flex items-center justify-center relative hover:scale-105 transition-transform">
          <div className="absolute inset-0 rounded-full border border-emerald-400 animate-ping opacity-20" />
          <Fingerprint className="w-9 h-9 text-emerald-400/80" />
        </div>
        <span className="text-[10px] text-slate-600 uppercase tracking-widest">
          TAP SENSOR TO WAKE
        </span>
      </div>
    </div>
  );
};
