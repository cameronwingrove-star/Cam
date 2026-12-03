import React from 'react';
import {
  Sparkles,
  ShieldCheck,
  Zap,
  Footprints,
  Layers,
  DollarSign,
  Car,
  FileText,
  Activity,
  Bot,
  Calendar,
  CheckCircle2,
  TrendingUp,
  Cpu,
  Smartphone,
  Maximize2
} from 'lucide-react';
import { SpatialLifeMatrix } from './SpatialLifeMatrix';
import { AppStateHook } from '../../state/useAppState';
import { useToast } from '../toast/ToastContext';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  hook: AppStateHook;
}

export const IpadProExecutiveSuite: React.FC<Props> = ({ hook }) => {
  const { state, sendToCoach, runNotificationEvaluation } = hook;
  const toast = useToast();

  const totalSteps = state.dailySteps || 0;
  const stepGoal = 10000;
  const stepPct = Math.min(100, Math.round((totalSteps / stepGoal) * 100));
  const vilpaCount = state.vilpaCount || 0;
  const vilpaGoal = 12;
  const vilpaPct = Math.min(100, Math.round((vilpaCount / vilpaGoal) * 100));

  const depositCurrent = state.depositCapital || 0;
  const depositTarget = state.depositTarget || 25000;
  const depositPct = Math.min(100, Math.round((depositCurrent / depositTarget) * 100));

  return (
    <div className="hidden md:flex flex-col gap-5 p-6 bg-slate-950/95 border-2 border-cyan-500/30 rounded-3xl shadow-[0_0_30px_rgba(6,182,212,0.15)] font-mono text-white relative overflow-hidden animate-fade-in my-4">
      {/* Background Cyber Grid Glow */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* iPad Pro Header Bar */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 relative z-10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300">
            <Cpu className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black tracking-wider text-white uppercase">
                iPad Pro Executive Matrix Suite
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 rounded-full">
                TABLET POWER MODE ACTIVE
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Multi-Window Bento Intelligence & Real-Time Matrix Telemetry Hub
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              mobileHaptics.tap();
              mobileAudio.success();
              runNotificationEvaluation();
              toast.success('Matrix Push Triggers Evaluated', 'All deadlines and notification triggers re-armed.');
            }}
            className="px-3.5 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2"
          >
            <Zap className="w-4 h-4 text-emerald-400" />
            <span>Arm All Deadlines</span>
          </button>

          <button
            type="button"
            onClick={() => {
              mobileHaptics.tap();
              mobileAudio.click();
              sendToCoach('Conduct an executive review of my iPad Pro split-pane telemetry metrics, deposit velocity, and shift endurance.');
            }}
            className="px-3.5 py-2 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2"
          >
            <Bot className="w-4 h-4 text-cyan-400" />
            <span>AI Executive Brief</span>
          </button>
        </div>
      </div>

      {/* 4-Column Bento Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 relative z-10">
        <div className="lg:col-span-4">
          <SpatialLifeMatrix />
        </div>
        {/* Pane 1: Shift & Motion Telemetry (Steps & Stairs Unified) */}
        <div className="hud-panel p-4 rounded-2xl border border-emerald-500/30 space-y-3 bg-slate-900/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <Footprints className="w-4 h-4 text-emerald-400" />
              Motion & VILPA Altitude
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded border border-emerald-500/30">
              {stepPct}%
            </span>
          </div>

          <div className="space-y-2">
            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Daily Steps</span>
                <span className="font-bold text-emerald-300">{totalSteps.toLocaleString()} / 10k</span>
              </div>
              <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                <div className="bg-emerald-400 h-full transition-all" style={{ width: `${stepPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Stairs Climbed (VILPA)</span>
                <span className="font-bold text-rose-300">{vilpaCount} / {vilpaGoal}</span>
              </div>
              <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                <div className="bg-rose-500 h-full transition-all" style={{ width: `${vilpaPct}%` }} />
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 leading-tight border-t border-slate-800/80 pt-2">
            Automatically logs step activity into exercise log at end-of-day.
          </p>
        </div>

        {/* Pane 2: Wealth & Property Deposit Velocity */}
        <div className="hud-panel p-4 rounded-2xl border border-blue-500/30 space-y-3 bg-slate-900/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-blue-400" />
              Wealth & £25k Deposit
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-500/20 text-blue-300 rounded border border-blue-500/30">
              {depositPct}%
            </span>
          </div>

          <div className="space-y-2">
            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Deposit Capital</span>
                <span className="font-bold text-blue-300">£{depositCurrent.toLocaleString()} / £25k</span>
              </div>
              <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                <div className="bg-blue-500 h-full transition-all" style={{ width: `${depositPct}%` }} />
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>S&S ISA: £{(state.pension?.stocksIsaBalance || 0).toLocaleString()}</span>
              <span>Monzo Flex: {state.monzoFlexClearedThisMonth ? 'CLEARED' : `ACTIVE (£${state.personalBills['Monzo Flex'] ?? 200}/mo)`}</span>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 leading-tight border-t border-slate-800/80 pt-2">
            Weekly Friday allocation active (+£139.51 surplus).
          </p>
        </div>

        {/* Pane 3: Driving & DVSA Pipeline */}
        <div className="hud-panel p-4 rounded-2xl border border-purple-500/30 space-y-3 bg-slate-900/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
              <Car className="w-4 h-4 text-purple-400" />
              DVSA & Car Vault
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-500/20 text-purple-300 rounded border border-purple-500/30">
              {state.driving?.hoursLogged || 0}/30 hrs
            </span>
          </div>

          <div className="space-y-1.5 text-xs text-slate-300">
            <div className="flex justify-between">
              <span>Upcoming Lessons:</span>
              <span className="font-bold text-purple-300">
                {(state.driving?.lessons || []).filter(l => !l.completed).length} scheduled
              </span>
            </div>
            <div className="flex justify-between">
              <span>Saturday Booking:</span>
              <span className="font-bold text-emerald-300">ARMED (Midnight)</span>
            </div>
            <div className="flex justify-between">
              <span>1P / 4P Vault:</span>
              <span className="font-bold text-cyan-300">Day {state.vaultDay || 1}/365</span>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 leading-tight border-t border-slate-800/80 pt-2">
            Strict push deadline armed for Saturday bookings.
          </p>
        </div>

        {/* Pane 4: AI Coaching & Deadlines Matrix */}
        <div className="hud-panel p-4 rounded-2xl border border-cyan-500/30 space-y-3 bg-slate-900/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              Deadlines & Synthesis
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-cyan-500/20 text-cyan-300 rounded border border-cyan-500/30">
              SYNCED
            </span>
          </div>

          <div className="space-y-1 text-[11px] text-slate-300">
            <div className="flex items-center justify-between">
              <span>Daily Tasks:</span>
              <span className="text-cyan-300 font-bold">Timed & Armed</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Weekly Audit:</span>
              <span className="text-amber-300 font-bold">Sun 18:00</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Meal Synthesis:</span>
              <span className="text-emerald-300 font-bold">Active</span>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 leading-tight border-t border-slate-800/80 pt-2">
            All calendar pulled events & reports linked with push triggers.
          </p>
        </div>
      </div>
    </div>
  );
};
