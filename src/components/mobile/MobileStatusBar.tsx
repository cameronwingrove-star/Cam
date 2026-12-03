import React, { useState, useEffect } from 'react';
import { Wifi, BatteryMedium, Bell, Volume2, VolumeX, Smartphone } from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { mobileHaptics } from '../../services/mobileHaptics';
import { mobileAudio } from '../../services/mobileAudio';

interface Props {
  hook: AppStateHook;
  onOpenQuickSettings: () => void;
}

export const MobileStatusBar: React.FC<Props> = ({ hook, onOpenQuickSettings }) => {
  const [time, setTime] = useState<string>('00:00');
  const { state, sla } = hook;

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const hasAlert = sla.isAipOverdue || sla.isMonzoOverdue;

  return (
    <div
      onClick={() => {
        mobileHaptics.tap();
        mobileAudio.click();
        onOpenQuickSettings();
      }}
      className="w-full h-8 bg-black/80 backdrop-blur-md px-4 flex items-center justify-between text-xs font-mono select-none z-40 border-b border-slate-800/60 cursor-pointer hover:bg-slate-900/80 transition-colors"
      title="Tap to pull down Mobile Quick Settings & Notifications"
    >
      {/* Left: Clock & AX System Tray Notification Icon */}
      <div className="flex items-center gap-2">
        <span className="font-bold text-white tracking-wide">{time}</span>
        <div
          className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 text-[9px] font-black text-slate-950 tracking-tighter shadow-[0_0_10px_rgba(57,255,20,0.5)]"
          title="Synergy System AX System Tray Notification Active"
        >
          AX
        </div>
        {hasAlert && (
          <span className="flex items-center gap-1 text-[10px] text-rose-400 bg-rose-500/20 px-1.5 py-0.2 rounded-full border border-rose-500/40 animate-pulse">
            <span className="font-black text-[9px] text-rose-300">AX</span>
            ALERT
          </span>
        )}
      </div>

      {/* Center: Punch-hole camera / Pull bar handle */}
      <div className="flex items-center gap-1">
        <div className="w-12 h-1 bg-slate-700/80 rounded-full hover:bg-emerald-400 transition-colors" />
      </div>

      {/* Right: Mobile Status Icons */}
      <div className="flex items-center gap-2 text-slate-300">
        {state.audioEnabled ? (
          <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
        ) : (
          <VolumeX className="w-3.5 h-3.5 text-slate-500" />
        )}
        <Wifi className="w-3.5 h-3.5 text-cyan-400" />
        <span className="text-[10px] font-bold text-emerald-400">5G</span>
        <div className="flex items-center gap-0.5">
          <span className="text-[10px] text-slate-300">88%</span>
          <BatteryMedium className="w-3.5 h-3.5 text-emerald-400" />
        </div>
      </div>
    </div>
  );
};
