import React, { useState, useEffect } from 'react';
import {
  Clock,
  Droplet,
  Flame,
  Plus,
  Coins,
  Mountain,
  Moon,
  Sun,
  ShieldCheck,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { useToast } from '../toast/ToastContext';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  hook: AppStateHook;
}

export const MobileWidgets: React.FC<Props> = ({ hook }) => {
  const { state, incrementVilpa, logWater, advanced, vault } = hook;
  const toast = useToast();

  const [shiftCountdown, setShiftCountdown] = useState<string>('00h 00m');
  const [currentPhase, setCurrentPhase] = useState<string>('Pre-Shift Window');

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();

      // Estimate time to 01:00 AM
      let target = new Date();
      if (currentHour >= 1) {
        target.setDate(target.getDate() + 1);
      }
      target.setHours(1, 0, 0, 0);

      const diff = Math.max(0, target.getTime() - now.getTime());
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      setShiftCountdown(`${hours}h ${mins}m`);

      if (currentHour >= 1 && currentHour < 12) {
        setCurrentPhase('⚡ Active Shift [01:00 - 11:30]');
      } else if (currentHour >= 12 && currentHour < 20) {
        setCurrentPhase('🌙 Recovery Sleep [12:00 - 19:30]');
      } else {
        setCurrentPhase('🍗 Pre-Shift Meal Window [22:30 - 00:30]');
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000 * 30);
    return () => clearInterval(interval);
  }, []);

  // Elevation landmark calculator
  const getElevationLandmark = (meters: number) => {
    if (meters < 96) return { name: 'Big Ben (96m)', target: 96 };
    if (meters < 300) return { name: 'The Shard (310m)', target: 310 };
    if (meters < 978) return { name: 'Scafell Pike (978m)', target: 978 };
    return { name: 'Ben Nevis (1,345m)', target: 1345 };
  };

  const landmark = getElevationLandmark(advanced.vilpaElevationMeters);
  const elevationPct = Math.min(
    100,
    Math.round((advanced.vilpaElevationMeters / landmark.target) * 100)
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 select-none">
      {/* Widget 1: Next Shift Countdown & Phase Clock */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col justify-between shadow-xl relative overflow-hidden group hover:border-emerald-500/40 transition-colors">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
            <Clock className="w-3.5 h-3.5" />
            01:00 AM Shift
          </span>
          <span className="text-[10px] text-slate-500">MON-THU</span>
        </div>

        <div className="my-2">
          <span className="text-3xl font-black font-mono text-white tracking-tight digital-text-neon">
            {shiftCountdown}
          </span>
          <span className="text-[10px] text-slate-400 font-mono block mt-0.5 truncate">
            {currentPhase}
          </span>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span>Zero Takeaway Rule</span>
          <span className="text-emerald-400 font-bold">LOCKED</span>
        </div>
      </div>

      {/* Widget 2: VILPA Vertical Elevation Gain */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col justify-between shadow-xl relative overflow-hidden group hover:border-cyan-500/40 transition-colors">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="flex items-center gap-1.5 text-cyan-400 font-bold">
            <Mountain className="w-3.5 h-3.5" />
            Elevation Gain
          </span>
          <span className="text-[10px] text-cyan-300 font-bold">{state.vilpaCount} FLIGHTS</span>
        </div>

        <div className="my-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-black font-mono text-white digital-text-cyan">
              {advanced.vilpaElevationMeters.toFixed(0)}m
            </span>
            <span className="text-xs text-slate-400 font-mono">vert</span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono block truncate">
            Target: {landmark.name} ({elevationPct}%)
          </span>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex items-center gap-2">
          <button
            onClick={(e) => {
              incrementVilpa(e);
              toast.info('VILPA +1 Flight', '+3.2m elevation climbed.');
            }}
            className="flex-1 py-1 bg-cyan-500/20 hover:bg-cyan-500 hover:text-black border border-cyan-500/40 text-cyan-300 rounded-lg text-[10px] font-mono font-bold transition-all text-center"
          >
            +1 FLIGHT
          </button>
          <button
            onClick={(e) => {
              incrementVilpa(e);
              incrementVilpa();
              incrementVilpa();
              toast.success('VILPA +3 Flights', '+9.6m elevation climbed.');
            }}
            className="flex-1 py-1 bg-cyan-500/20 hover:bg-cyan-500 hover:text-black border border-cyan-500/40 text-cyan-300 rounded-lg text-[10px] font-mono font-bold transition-all text-center"
          >
            +3 FLIGHTS
          </button>
        </div>
      </div>

      {/* Widget 3: Shift Hydration Tracker (2.5L Target) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col justify-between shadow-xl relative overflow-hidden group hover:border-blue-500/40 transition-colors">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="flex items-center gap-1.5 text-blue-400 font-bold">
            <Droplet className="w-3.5 h-3.5" />
            Hydration System
          </span>
          <span className="text-[10px] text-blue-300 font-bold">2.5L TARGET</span>
        </div>

        <div className="my-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-black font-mono text-white">
              {advanced.waterLiters}L
            </span>
            <span className="text-xs text-slate-400 font-mono">
              ({state.waterGlasses}/10)
            </span>
          </div>
          {/* Visual glass bar */}
          <div className="flex items-center gap-1 mt-1.5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                onClick={() => {
                  logWater(i < state.waterGlasses ? -1 : 1);
                }}
                className={`h-2 flex-1 rounded-sm cursor-pointer transition-colors ${
                  i < state.waterGlasses ? 'bg-blue-400 shadow-sm' : 'bg-slate-800'
                }`}
                title={`Glass ${i + 1} (250ml)`}
              />
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono">
          <button
            onClick={() => {
              logWater(-1);
              toast.info('Hydration Updated', 'Removed 250ml glass.');
            }}
            className="text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-800"
          >
            -250ml
          </button>
          <button
            onClick={() => {
              logWater(1);
              toast.success('Hydration Logged', `+250ml logged (Total: ${advanced.waterLiters}L).`);
            }}
            className="text-blue-400 hover:text-white px-2 py-0.5 rounded bg-blue-500/20 border border-blue-500/40 font-bold"
          >
            +250ml Glass
          </button>
        </div>
      </div>

      {/* Widget 4: Car Vault 1p/4p Challenge Ticker */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col justify-between shadow-xl relative overflow-hidden group hover:border-amber-500/40 transition-colors">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="flex items-center gap-1.5 text-amber-400 font-bold">
            <Coins className="w-3.5 h-3.5" />
            Car Vault Ticker
          </span>
          <span className="text-[10px] text-amber-300 font-bold">1P & 4P CHALLENGE</span>
        </div>

        <div className="my-2">
          <span className="text-3xl font-black font-mono text-amber-400 digital-text-gold">
            £{vault.vaultBuyingPower.toFixed(2)}
          </span>
          <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
            Target: £3,339 cash vehicle purchase
          </span>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span>Day {state.vaultDay} / 365</span>
          <span className="text-amber-400 font-bold">0% DEBT GOAL</span>
        </div>
      </div>
    </div>
  );
};
