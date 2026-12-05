import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutGrid,
  Home,
  Car,
  Wallet,
  Bot,
  MoreHorizontal,
  BookOpen,
  CheckSquare,
  BarChart3,
  Heart,
  Settings,
  X,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { TabId } from '../../types';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

export interface NavItemDef {
  id: TabId;
  label: string;
  icon: React.FC<{ className?: string }>;
}

export const PRIMARY_NAV_ITEMS: NavItemDef[] = [
  { id: 'dashboard', label: 'Today', icon: LayoutGrid },
  { id: 'property', label: 'House', icon: Home },
  { id: 'driving', label: 'Car', icon: Car },
  { id: 'finance', label: 'Money', icon: Wallet },
  { id: 'coach', label: 'Coach', icon: Bot },
];

export const MORE_NAV_ITEMS: NavItemDef[] = [
  { id: 'reflections', label: 'Reports', icon: BookOpen },
  { id: 'audit', label: 'Audit', icon: CheckSquare },
  { id: 'analytics', label: 'Charts', icon: BarChart3 },
  { id: 'health', label: 'Health', icon: Heart },
];

const ALL_NAV_ITEMS: NavItemDef[] = [...PRIMARY_NAV_ITEMS, ...MORE_NAV_ITEMS];

interface Props {
  hook: AppStateHook;
  onOpenSettings: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<Props> = ({ hook, onOpenSettings, children }) => {
  const { activeTab, setActiveTab, currentUser, isCloudSyncing } = hook;
  const [moreOpen, setMoreOpen] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);

  // Automatic scroll-to-top whenever the user switches tabs
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  const handleSelectTab = (id: TabId) => {
    if (id !== activeTab) {
      mobileHaptics.tap();
      mobileAudio.click();
      setActiveTab(id);
    }
    setMoreOpen(false);
  };

  const activeNav = ALL_NAV_ITEMS.find((item) => item.id === activeTab) || PRIMARY_NAV_ITEMS[0];
  const isMoreActive = MORE_NAV_ITEMS.some((item) => item.id === activeTab);

  return (
    <div className="min-h-screen md:h-screen w-full bg-[#060913] text-slate-100 flex flex-col md:flex-row md:overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 lg:w-64 shrink-0 flex-col bg-slate-950/95 border-r border-slate-800/80 select-none">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-mono font-bold text-xs shrink-0">
              AX
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">Synergy</div>
              <div className="text-[11px] text-slate-400 truncate">
                {isCloudSyncing ? 'Syncing...' : 'Cloud Connected'}
              </div>
            </div>
          </div>
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isCloudSyncing ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
            }`}
            title={isCloudSyncing ? 'Syncing to Firestore' : 'Synced'}
          />
        </div>

        <nav aria-label="Sidebar Navigation" className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-5">
          <div className="space-y-1">
            <div className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Core
            </div>
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <div className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              More
            </div>
            {MORE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="p-3 border-t border-slate-800/80">
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-medium cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Settings className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">{currentUser?.displayName || 'Settings'}</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-mono font-bold text-[11px] shrink-0">
            AX
          </div>
          <span className="text-sm font-bold text-white truncate">{activeNav.label}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`w-2 h-2 rounded-full ${
              isCloudSyncing ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
            }`}
            title={isCloudSyncing ? 'Syncing' : 'Synced'}
          />
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main
        ref={mainRef}
        className="flex-1 md:overflow-y-auto custom-scrollbar px-3 sm:px-6 py-4 sm:py-6 pb-24 md:pb-8"
      >
        <div className="max-w-6xl mx-auto w-full">{children}</div>
      </main>

      {/* Mobile "More" Popover Sheet */}
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full bg-slate-950 border-t border-slate-800 rounded-t-2xl p-4 pb-20 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                More Sections
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {MORE_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-sm font-medium cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (Today, House, Car, Money, Coach, More) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 px-1.5 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-6 gap-0.5 max-w-lg mx-auto">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-emerald-400' : ''}`} />
                <span className="text-[10px] font-medium mt-0.5 truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              mobileHaptics.tap();
              mobileAudio.click();
              setMoreOpen((prev) => !prev);
            }}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-colors cursor-pointer ${
              isMoreActive || moreOpen
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MoreHorizontal className={`w-5 h-5 shrink-0 ${isMoreActive || moreOpen ? 'text-emerald-400' : ''}`} />
            <span className="text-[10px] font-medium mt-0.5 truncate max-w-full">
              {isMoreActive ? activeNav.label : 'More'}
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
};
