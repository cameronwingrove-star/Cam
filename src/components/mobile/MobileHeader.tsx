import React from 'react';
import {
  Bell,
  Sliders,
  Compass,
  Award,
  FileText,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  hook: AppStateHook;
  onOpenQuickSettings: () => void;
  onOpenStartupCheckIn?: () => void;
  onOpenQuickNav?: () => void;
  onLockApp?: () => void;
  onOpenGoogleExportHub?: () => void;
  onOpenScheduledReports?: () => void;
  onOpenTabletInstall?: () => void;
  onOpenBlankTemplateSetup?: () => void;
}

export const MobileHeader: React.FC<Props> = ({
  hook,
  onOpenQuickSettings,
  onOpenStartupCheckIn,
  onOpenQuickNav,
  onLockApp,
  onOpenGoogleExportHub,
  onOpenScheduledReports,
  onOpenTabletInstall,
  onOpenBlankTemplateSetup,
}) => {
  const { state, startupCompletion, sla, toggleTestingUnlockMode } = hook;
  const completedSteps = startupCompletion.completedSteps;
  const totalSteps = startupCompletion.totalSteps;
  const allStartupDone = startupCompletion.allStartupStepsDone;
  const hasAlert = sla.isAipOverdue || sla.isMonzoOverdue;
  
  // Use custom name if provided, otherwise default to Synergy
  const appBrand = state.customAppName ? state.customAppName.toUpperCase().split(' ') : ['Synergy', 'OS'];
  const brandStart = appBrand[0];
  const brandEnd = appBrand.slice(1).join(' ') || '-OS';

  const currentStageLabel =
    state.currentLifecycleStage === 'stage4_long_term_wealth'
      ? 'Stage 4 · Wealth'
      : state.currentLifecycleStage === 'stage3_house_with_car'
      ? 'Stage 3 · House'
      : state.currentLifecycleStage === 'stage2_pre_house_with_car'
      ? 'Stage 2 · Car'
      : 'Stage 1 · Pre-House & Car';

  return (
    <header className="w-full bg-[#050811]/90 backdrop-blur-xl border-b border-slate-800/80 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-3 z-30 select-none">
      {/* Left: Brand, Level Badge & Current Focus Stage */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-emerald-500/40 shadow-[0_0_12px_rgba(57,255,20,0.12)] shrink-0">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-mono font-black text-xs sm:text-sm text-white tracking-wider">
            {brandStart}<span className="text-emerald-400">{brandEnd}</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono text-[10px] font-bold border border-emerald-500/30">
            <Award className="w-3 h-3" /> L{state.userLevel} · {state.userXP} XP
          </span>
        </div>

        {/* Current Active Focus Stage Badge */}
        <div className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold uppercase tracking-wider truncate">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
          <span className="truncate">{currentStageLabel}</span>
        </div>
      </div>

      {/* Right: Streamlined Quick Nav, Reports, Alert Bell & Unified System Menu */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Universal Quick Navigator Trigger */}
        {onOpenQuickNav && (
          <button
            onClick={() => {
              mobileHaptics.tap();
              mobileAudio.click();
              onOpenQuickNav();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-[10px] sm:text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer shadow-[0_0_12px_rgba(0,242,255,0.12)]"
            title="Open Universal Quick Navigator (Ctrl+K)"
          >
            <Compass className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Quick Nav</span>
          </button>
        )}

        {/* Template Mode Trigger (Wipe & Customize) */}
        {onOpenBlankTemplateSetup && (
          <button
            onClick={() => {
              mobileHaptics.tap();
              mobileAudio.click();
              onOpenBlankTemplateSetup();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-300 text-[10px] sm:text-xs font-mono font-bold uppercase transition-all cursor-pointer"
            title="Setup Pristine Blank Workspace / Export Backup"
          >
            <Award className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">Template</span>
          </button>
        )}

        {/* Scheduled Reports Popup Trigger */}
        {onOpenScheduledReports && (
          <button
            onClick={() => {
              mobileHaptics.tap();
              mobileAudio.click();
              onOpenScheduledReports();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[10px] sm:text-xs font-mono font-bold uppercase transition-all cursor-pointer"
            title="Open Due Reports Popup (Daily, Weekly, Monthly, Quarterly & Yearly)"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Reports</span>
          </button>
        )}

        {/* System Notifications Bell */}
        <button
          onClick={() => {
            mobileHaptics.tap();
            mobileAudio.click();
            onOpenQuickSettings();
          }}
          title="System Tray Notifications & Alerts"
          className="relative p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 transition-colors cursor-pointer"
        >
          <Bell className="w-4 h-4 text-cyan-400" />
          {hasAlert && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
          )}
        </button>

        {/* Unified System Menu & Controls Button */}
        <button
          onClick={() => {
            mobileHaptics.tap();
            mobileAudio.click();
            onOpenQuickSettings();
          }}
          title="Open System Menu (Testing Unlock, Google Export, Tablet App, Audio & Settings)"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 transition-colors cursor-pointer text-[10px] sm:text-xs font-mono font-bold"
        >
          <Sliders className="w-4 h-4 text-emerald-400" />
          <span className="hidden md:inline">Menu</span>
        </button>
      </div>
    </header>
  );
};
