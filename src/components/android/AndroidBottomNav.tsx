import React, { useState } from 'react';
import {
  LayoutGrid,
  BarChart3,
  Home,
  CreditCard,
  Car,
  Heart,
  BookOpen,
  CheckSquare,
  Bot,
  Compass,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { TabId } from '../../types';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  hook: AppStateHook;
  onOpenQuickNav?: () => void;
}

export const NAV_ITEMS: {
  id: TabId;
  label: string;
  shortLabel: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  badge?: string;
}[] = [
  {
    id: 'dashboard',
    label: 'Command Matrix',
    shortLabel: 'Matrix',
    desc: '6 Core Vectors, Scheduled Tasks, Alarms & Daily Check-In',
    icon: LayoutGrid,
  },
  {
    id: 'property',
    label: 'House Search & ISA',
    shortLabel: 'House',
    desc: 'Initiate Rushden Search, Secured Viewings & £25k ISA',
    icon: Home,
    badge: 'SEARCH',
  },
  {
    id: 'driving',
    label: 'Car Search & DVSA',
    shortLabel: 'Car/DVSA',
    desc: 'Initiate Bedford Auto Search, Car Vault & Practical Logs',
    icon: Car,
    badge: 'AUTO',
  },
  {
    id: 'health',
    label: 'Shift & Conditioning',
    shortLabel: 'Shift/Bio',
    desc: 'AMXL Night Shift Meals, Hydration, VILPA & Workouts',
    icon: Heart,
  },
  {
    id: 'finance',
    label: 'Wealth & Pension',
    shortLabel: 'Finance',
    desc: 'Proportional Joint Split, Monzo Flex & Pension Engine',
    icon: CreditCard,
  },
  {
    id: 'coach',
    label: 'Forensic AI Coach',
    shortLabel: 'AI Audit',
    desc: 'Examine Every Log, Vector, Report, Audit & Completed Task',
    icon: Bot,
    badge: 'AI',
  },
  {
    id: 'reflections',
    label: 'Reports & Journals',
    shortLabel: 'Reports',
    desc: 'Daily/Weekly/Monthly Reflections, Stress & Life Upkeep',
    icon: BookOpen,
  },
  {
    id: 'audit',
    label: 'Governance Audit',
    shortLabel: 'Audit',
    desc: 'Sprint Locks, 6-Vector Checklist & SLA Verification',
    icon: CheckSquare,
  },
  {
    id: 'analytics',
    label: 'Telemetry Charts',
    shortLabel: 'Charts',
    desc: 'Trajectory Projections, Lifecycle Stages & Velocity',
    icon: BarChart3,
  },
];

export const AndroidBottomNav: React.FC<Props> = ({ hook, onOpenQuickNav }) => {
  const { state, activeTab, setActiveTab, sla, property, pensionCalculations } = hook;
  const [showMoreMenu, setShowMoreMenu] = useState<boolean>(false);

  const isDepositSecured = Boolean(
    state.testingUnlockMode ||
      (state.depositCapital && state.depositCapital >= property.depositTarget) ||
      state.currentLifecycleStage === 'stage3_house_with_car' ||
      state.currentLifecycleStage === 'stage4_long_term_wealth'
  );
  const isHouseSecured = Boolean(
    pensionCalculations.isHouseSecured ||
      state.currentLifecycleStage === 'stage3_house_with_car' ||
      state.currentLifecycleStage === 'stage4_long_term_wealth'
  );
  const isPracticalPassed = Boolean(
    state.testingUnlockMode ||
      state.driving.practicalPassed ||
      state.currentLifecycleStage !== 'stage1_pre_house_pre_car'
  );
  const isCarAcquired = Boolean(
    state.driving.carAcquired ||
      state.currentLifecycleStage !== 'stage1_pre_house_pre_car'
  );

  const handleSelect = (id: TabId) => {
    if (id !== activeTab) {
      mobileHaptics.tap();
      mobileAudio.click();
      setActiveTab(id);
      setShowMoreMenu(false);
    }
  };

  // Stage-aware dynamic labels
  const propertyLabel = isHouseSecured
    ? 'Home'
    : isDepositSecured
    ? 'House'
    : 'Deposit';

  const mobilityLabel = isCarAcquired
    ? 'Commute'
    : isPracticalPassed
    ? 'Car Search'
    : 'DVSA';

  const isSecondaryActive = ['coach', 'reflections', 'audit', 'analytics'].includes(activeTab);

  // Secondary tools list
  const secondaryTabs: { id: TabId; label: string; icon: React.FC<{ className?: string }>; desc: string }[] = [
    { id: 'coach', label: 'AI Coach', icon: Bot, desc: 'Forensic System Coach & Goal Audits' },
    { id: 'reflections', label: 'Reports', icon: BookOpen, desc: 'Life Journals, Daily/Monthly Reviews' },
    { id: 'audit', label: 'Audit', icon: CheckSquare, desc: 'Governance SLA Verification & Locks' },
    { id: 'analytics', label: 'Charts', icon: BarChart3, desc: 'Telemetry & Amortization Projections' },
  ];

  const primaryItems = [
    {
      id: 'dashboard' as TabId,
      shortLabel: 'Matrix',
      icon: LayoutGrid,
      hasDot: false,
    },
    {
      id: 'property' as TabId,
      shortLabel: propertyLabel,
      icon: Home,
      hasDot: sla.isAipOverdue,
    },
    {
      id: 'driving' as TabId,
      shortLabel: mobilityLabel,
      icon: Car,
      hasDot: false,
    },
    {
      id: 'health' as TabId,
      shortLabel: 'Health',
      icon: Heart,
      hasDot: false,
    },
    {
      id: 'finance' as TabId,
      shortLabel: 'Finance',
      icon: CreditCard,
      hasDot: sla.isMonzoOverdue,
    },
  ];

  return (
    <nav
      aria-label="Primary Bottom Navigation"
      className="w-full bg-[#050811]/95 backdrop-blur-xl border-t border-slate-800/80 px-2 sm:px-4 py-1.5 z-40 select-none relative"
    >
      {/* Pop-up sheet for Secondary Tabs (AI Coach, Reports, Audit, Charts) */}
      {showMoreMenu && (
        <div
          className="absolute bottom-full left-0 right-0 p-3 bg-slate-950/95 backdrop-blur-2xl border-t border-slate-800 shadow-[0_-15px_30px_rgba(0,0,0,0.6)] animate-in slide-in-from-bottom-2 duration-200 z-50"
        >
          <div className="max-w-md mx-auto space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                System Intelligence & Analytics
              </span>
              <button
                type="button"
                onClick={() => setShowMoreMenu(false)}
                className="text-slate-400 hover:text-white text-xs font-mono px-2 py-0.5 rounded cursor-pointer"
              >
                ✕ Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono">
              {secondaryTabs.map((sec) => {
                const SecIcon = sec.icon;
                const isSecActive = activeTab === sec.id;
                return (
                  <button
                    key={sec.id}
                    onClick={() => handleSelect(sec.id)}
                    className={`p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                      isSecActive
                        ? 'bg-purple-500/20 border-purple-400 text-white shadow-[0_0_12px_rgba(168,85,247,0.25)]'
                        : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <SecIcon className={`w-4 h-4 shrink-0 mt-0.5 ${isSecActive ? 'text-purple-400' : 'text-slate-400'}`} />
                    <div>
                      <strong className="text-xs font-bold block">{sec.label}</strong>
                      <span className="text-[9px] text-slate-400 block truncate">{sec.desc}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto flex items-center justify-between gap-1">
        <div className="grid grid-cols-6 gap-1 flex-1">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 shadow-[0_0_12px_rgba(57,255,20,0.18)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
                }`}
              >
                <div className="relative">
                  <Icon
                    className={`w-5 h-5 transition-transform ${
                      isActive ? 'scale-110 text-emerald-400' : ''
                    }`}
                  />
                  {item.hasDot && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  )}
                </div>
                <span
                  className={`text-[10px] font-mono tracking-tight mt-1 truncate max-w-full ${
                    isActive ? 'font-black text-emerald-300' : 'font-medium text-slate-400'
                  }`}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}

          {/* 6th Slot: More / Intelligence Switcher */}
          <button
            onClick={() => {
              mobileHaptics.tap();
              mobileAudio.click();
              setShowMoreMenu((prev) => !prev);
            }}
            className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-all cursor-pointer ${
              isSecondaryActive || showMoreMenu
                ? 'bg-purple-500/20 text-purple-200 border border-purple-400/50 shadow-[0_0_12px_rgba(168,85,247,0.2)]'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
            }`}
          >
            <div className="relative">
              <Compass
                className={`w-5 h-5 transition-transform ${
                  isSecondaryActive || showMoreMenu ? 'scale-110 text-purple-400' : ''
                }`}
              />
            </div>
            <span
              className={`text-[10px] font-mono tracking-tight mt-1 truncate max-w-full ${
                isSecondaryActive ? 'font-black text-purple-300' : 'font-medium text-slate-400'
              }`}
            >
              {activeTab === 'coach'
                ? 'AI Coach'
                : activeTab === 'reflections'
                ? 'Reports'
                : activeTab === 'audit'
                ? 'Audit'
                : activeTab === 'analytics'
                ? 'Charts'
                : 'More...'}
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
};
