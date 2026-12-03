import React, { useState } from 'react';
import {
  Activity,
  TrendingUp,
  Car,
  Home,
  Sparkles,
  CheckCircle2,
  Droplets,
  Flame,
  Bot,
  Calculator,
  Tablet,
  Download,
  ChevronDown,
  ChevronUp,
  Trees,
  Columns,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  Layers,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { NAV_ITEMS } from './MobileBottomNav';
import { TabId } from '../../types';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import {
  calculateUk30YearMortgage,
  UK_MORTGAGE_RATES,
} from '../../utils/visualGalleryGenerator';

interface ExtrasProps {
  hook: AppStateHook;
  onOpenTabletInstall?: () => void;
}

export const AdaptiveDeviceExtras: React.FC<ExtrasProps> = ({ hook, onOpenTabletInstall }) => {
  const {
    state,
    activeTab,
    setActiveTab,
    finances,
    property,
    vault,
    advanced,
    pensionCalculations,
    logWater,
    incrementVilpa,
    updateDrivingHours,
    sendToCoach,
  } = hook;

  const deviceFrame = state.deviceFrame || 'fullscreen';
  const [ipadDockTab, setTabletDockTab] = useState<
    'telemetry' | 'houses_mortgage' | 'quick_actions'
  >('telemetry');
  const [isExpandedOnLargeScreen, setIsExpandedOnLargeScreen] = useState<boolean>(true);

  const isPhoneFrame = deviceFrame === 'phone';
  const isFoldFrame = deviceFrame === 'fold';

  const houses = state.securedHouseViewings || [];
  const securedHousesCount = houses.filter((h) => h.viewingSecured).length;
  const cars = state.carSearchShortlist || [];
  const securedCarsCount = cars.filter((c) => c.inspectionSecured).length;

  // Compact mobile ribbon for Phone Frame
  if (isPhoneFrame) {
    return (
      <div className="mb-3 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800/90 flex items-center justify-between gap-2 text-[10px] font-mono text-slate-300 shadow-sm">
        <div className="flex items-center gap-1.5 truncate">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="font-bold text-amber-300 uppercase">Mobile HUD</span>
          <span className="text-slate-600">|</span>
          <span className="truncate">
            Dep: <strong className="text-white">£{state.depositCapital.toLocaleString()}</strong> ({property.depositPct.toFixed(0)}%)
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-sky-400 font-bold">
            {(state.waterGlasses * 0.25).toFixed(2)}L
          </span>
          <span className="text-emerald-400 font-bold">
            +£{finances.weeklyJointSurplus.toFixed(0)}/wk
          </span>
        </div>
      </div>
    );
  }

  // Foldable Dual-Screen Crease Bar
  if (isFoldFrame) {
    return (
      <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-2xl bg-slate-900/90 border border-sky-500/30 shadow-lg relative">
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800/80">
          <div>
            <span className="text-[9px] font-mono uppercase tracking-widest text-sky-400 block font-bold">
              LEFT WING // WEALTH & 30-YR MORTGAGE
            </span>
            <span className="text-xs font-bold text-white font-mono">
              £{state.depositCapital.toLocaleString()} / £25k ({property.depositPct.toFixed(1)}%)
            </span>
          </div>
          <div className="text-right font-mono">
            <span className="text-[10px] text-emerald-400 font-bold block">
              +£{finances.weeklyJointSurplus.toFixed(0)}/wk Surplus
            </span>
            <span className="text-[9px] text-slate-400">
              Vault: £{vault.actualVaultSaved.toFixed(0)} / £3,340
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800/80">
          <div>
            <span className="text-[9px] font-mono uppercase tracking-widest text-amber-400 block font-bold">
              RIGHT WING // BIOMETRICS & DVSA
            </span>
            <span className="text-xs font-bold text-white font-mono">
              DVSA {advanced.dvsaReadinessScore}% · {state.driving.hoursLogged}/30 Hrs
            </span>
          </div>
          <div className="text-right font-mono">
            <span className="text-[10px] text-sky-400 font-bold block">
              Hydration: {advanced.waterLiters}L / 2.50L
            </span>
            <span className="text-[9px] text-slate-400">
              VILPA: {state.vilpaCount}/12 Flights
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Fullscreen & Tablet / Tablet Power Command Dock
  return (
    <div
      className={`${
        deviceFrame === 'tablet' ? 'block' : 'hidden md:block'
      } mb-4 rounded-2xl bg-gradient-to-r from-slate-900/95 via-slate-950/95 to-slate-900/95 border border-amber-500/35 shadow-[0_10px_30px_rgba(0,0,0,0.45)] overflow-hidden transition-all`}
    >
      {/* Top Bar of the Tablet Pro / Large-Screen Command Dock */}
      <div className="px-4 py-2.5 bg-slate-950/90 border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
        <div className="flex items-center gap-2.5">
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300 font-black text-[10px] uppercase flex items-center gap-1.5">
            <Tablet className="w-3.5 h-3.5 text-amber-400" />
            Tablet Pro & Wide-Screen Multi-Vector Command Deck
          </span>
          <span className="hidden xl:inline text-[11px] text-slate-400">
            Live 6-Vector Telemetry · 30-Yr UK Mortgage Split-Inspector · 1-Tap Quick Actions
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center bg-slate-900 p-0.5 rounded-xl border border-slate-800 text-[10px]">
            <button
              type="button"
              onClick={() => {
                mobileAudio.click();
                setTabletDockTab('telemetry');
                setIsExpandedOnLargeScreen(true);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all flex items-center gap-1 ${
                ipadDockTab === 'telemetry' && isExpandedOnLargeScreen
                  ? 'bg-amber-400 text-slate-950 font-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Activity className="w-3 h-3" />
              <span>6-Vector Telemetry</span>
            </button>
            <button
              type="button"
              onClick={() => {
                mobileAudio.click();
                setTabletDockTab('houses_mortgage');
                setIsExpandedOnLargeScreen(true);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all flex items-center gap-1 ${
                ipadDockTab === 'houses_mortgage' && isExpandedOnLargeScreen
                  ? 'bg-purple-500 text-white font-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Calculator className="w-3 h-3" />
              <span>30-Yr Mortgage Split-View ({houses.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                mobileAudio.click();
                setTabletDockTab('quick_actions');
                setIsExpandedOnLargeScreen(true);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all flex items-center gap-1 ${
                ipadDockTab === 'quick_actions' && isExpandedOnLargeScreen
                  ? 'bg-cyan-400 text-slate-950 font-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Columns className="w-3 h-3" />
              <span>Tablet Quick Deck</span>
            </button>
          </div>

          {onOpenTabletInstall && (
            <button
              type="button"
              onClick={() => {
                mobileAudio.click();
                onOpenTabletInstall();
              }}
              className="px-2.5 py-1 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-300 font-bold text-[10px] uppercase flex items-center gap-1 transition-all cursor-pointer"
              title="Download and install as a standalone app on Tablet"
            >
              <Download className="w-3 h-3" />
              <span>Download Tablet App</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsExpandedOnLargeScreen(!isExpandedOnLargeScreen)}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800"
            title={isExpandedOnLargeScreen ? 'Minimize Tablet Command Deck' : 'Expand Tablet Command Deck'}
          >
            {isExpandedOnLargeScreen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Body */}
      {isExpandedOnLargeScreen && (
        <div className="p-3.5">
          {ipadDockTab === 'telemetry' && (
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 font-mono">
              <button
                type="button"
                onClick={() => setActiveTab('property')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  activeTab === 'property'
                    ? 'bg-purple-950/35 border-purple-400/70'
                    : 'bg-slate-950/90 border-slate-800/90 hover:border-purple-500/40'
                }`}
              >
                <div className="flex items-center justify-between text-[9px] text-purple-300 font-bold uppercase">
                  <span>V01 // Property</span>
                  <Home className="w-3 h-3 text-purple-400" />
                </div>
                <div className="text-sm font-black text-white mt-0.5">
                  £{state.depositCapital.toLocaleString()}{' '}
                  <span className="text-[10px] text-purple-300 font-normal">
                    ({property.depositPct.toFixed(0)}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-purple-500"
                    style={{ width: `${property.depositPct}%` }}
                  />
                </div>
                <div className="text-[9px] text-slate-400 mt-1 flex justify-between">
                  <span>{securedHousesCount} Viewings</span>
                  <span className="text-emerald-400">ETA {property.projectedDate}</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('driving')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  activeTab === 'driving'
                    ? 'bg-cyan-950/35 border-cyan-400/70'
                    : 'bg-slate-950/90 border-slate-800/90 hover:border-cyan-500/40'
                }`}
              >
                <div className="flex items-center justify-between text-[9px] text-cyan-300 font-bold uppercase">
                  <span>V02 // DVSA Auto</span>
                  <Car className="w-3 h-3 text-cyan-400" />
                </div>
                <div className="text-sm font-black text-white mt-0.5">
                  {state.driving.hoursLogged}/30 Hrs{' '}
                  <span className="text-[10px] text-cyan-300 font-normal">
                    ({advanced.dvsaReadinessScore}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-cyan-400"
                    style={{ width: `${advanced.dvsaReadinessScore}%` }}
                  />
                </div>
                <div className="text-[9px] text-slate-400 mt-1 flex justify-between">
                  <span>{securedCarsCount} Cars Shortlisted</span>
                  <span className="text-cyan-300">
                    {state.driving.practicalPassed ? 'Passed ✓' : 'In Prep'}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  mobileHaptics.tap();
                  hook.togglePersonalCarVault();
                }}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  state.carVaultExcluded
                    ? 'bg-slate-900 border-slate-700 opacity-60'
                    : 'bg-slate-950/90 border-slate-800/90 hover:border-cyan-500/40'
                }`}
              >
                <div className="flex items-center justify-between text-[9px] text-cyan-300 font-bold uppercase">
                  <span>V03 // Personal Car Vault {state.carVaultExcluded ? '(PAUSED)' : '(ACTIVE)'}</span>
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                </div>
                <div className="text-sm font-black text-white mt-0.5">
                  £{(state.carVaultBalance ?? state.pots['Car Vault (Active in Jan)'] ?? 0).toFixed(0)}{' '}
                  <span className="text-[10px] text-cyan-300 font-normal">/ £{(state.carVaultTarget || 3000).toLocaleString()}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-cyan-400"
                    style={{
                      width: `${Math.min(100, (((state.carVaultBalance ?? state.pots['Car Vault (Active in Jan)'] ?? 0) / (state.carVaultTarget || 3000)) * 100))}%`,
                    }}
                  />
                </div>
                <div className="text-[9px] text-slate-400 mt-1 flex justify-between">
                  <span>£{state.carVaultPersonalWeekly ?? 35}/wk Personal</span>
                  <span className={state.carVaultExcluded ? 'text-amber-400' : 'text-emerald-400'}>
                    {state.carVaultExcluded ? 'PAUSED' : 'ACTIVE'}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('health')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  activeTab === 'health'
                    ? 'bg-emerald-950/35 border-emerald-400/70'
                    : 'bg-slate-950/90 border-slate-800/90 hover:border-emerald-500/40'
                }`}
              >
                <div className="flex items-center justify-between text-[9px] text-emerald-300 font-bold uppercase">
                  <span>V04 // Hydration</span>
                  <Droplets className="w-3 h-3 text-sky-400" />
                </div>
                <div className="text-sm font-black text-white mt-0.5">
                  {advanced.waterLiters}L{' '}
                  <span className="text-[10px] text-sky-300 font-normal">
                    ({state.waterGlasses}/10)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-sky-400"
                    style={{ width: `${Math.min(100, state.waterGlasses * 10)}%` }}
                  />
                </div>
                <div className="text-[9px] text-slate-400 mt-1 flex justify-between">
                  <span>
                    Gates:{' '}
                    {[state.dietGates.m1, state.dietGates.m2, state.dietGates.m3].filter(Boolean)
                      .length}
                    /3
                  </span>
                  <span className="text-emerald-400">2.50L Target</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('health')}
                className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800/90 hover:border-rose-500/40 text-left transition-all"
              >
                <div className="flex items-center justify-between text-[9px] text-rose-300 font-bold uppercase">
                  <span>V05 // VILPA Stairs</span>
                  <Flame className="w-3 h-3 text-rose-400" />
                </div>
                <div className="text-sm font-black text-white mt-0.5">
                  {state.vilpaCount}/12{' '}
                  <span className="text-[10px] text-rose-300 font-normal">
                    ({advanced.vilpaElevationMeters.toFixed(0)}m)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-rose-500"
                    style={{ width: `${Math.min(100, (state.vilpaCount / 12) * 100)}%` }}
                  />
                </div>
                <div className="text-[9px] text-slate-400 mt-1 flex justify-between">
                  <span>{state.microWorkouts.length} Sessions</span>
                  <span className="text-rose-300">AMXL Shift</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('analytics')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  activeTab === 'analytics'
                    ? 'bg-emerald-950/35 border-emerald-400/70'
                    : 'bg-slate-950/90 border-slate-800/90 hover:border-emerald-500/40'
                }`}
              >
                <div className="flex items-center justify-between text-[9px] text-emerald-300 font-bold uppercase">
                  <span>V06 // Age 63 Pot</span>
                  <TrendingUp className="w-3 h-3 text-emerald-400" />
                </div>
                <div className="text-sm font-black text-emerald-400 mt-0.5">
                  £{(pensionCalculations.projectedNestEgg / 1000).toFixed(0)}k{' '}
                  <span className="text-[10px] text-slate-300 font-normal">
                    (£{pensionCalculations.activeWeeklyInflow}/wk)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-emerald-400"
                    style={{ width: `${property.emergencyFundPct}%` }}
                  />
                </div>
                <div className="text-[9px] text-slate-400 mt-1 flex justify-between">
                  <span>Shield: £{state.emergencyFund || 0}</span>
                  <span className="text-cyan-300">Charts ➔</span>
                </div>
              </button>
            </div>
          )}

          {ipadDockTab === 'houses_mortgage' && (
            <div className="space-y-2.5 font-mono">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-purple-300 font-bold flex items-center gap-1.5">
                  <Trees className="w-3.5 h-3.5 text-emerald-400" />
                  Tablet Split-Inspector: 2–3 Bed Detached, Semi-Detached & Terraced Houses (30-Yr UK Mortgage @ {UK_MORTGAGE_RATES.ukAverage5YrFixed}% APR)
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('property')}
                  className="text-cyan-400 hover:underline font-bold"
                >
                  Open Full 7-Photo Galleries in Property Tab ➔
                </button>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
                {houses.slice(0, 6).map((h) => {
                  const mCalc = calculateUk30YearMortgage(
                    h.price,
                    25000,
                    UK_MORTGAGE_RATES.ukAverage5YrFixed,
                    30
                  );
                  return (
                    <div
                      key={h.id}
                      onClick={() => setActiveTab('property')}
                      className="p-2.5 rounded-xl bg-slate-950/95 border border-slate-800 hover:border-purple-400/60 cursor-pointer transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 text-[9px]">
                          <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold">
                            {h.bedrooms}B {h.ukHouseCategory || 'House'}
                          </span>
                          {h.viewingSecured && (
                            <span className="text-emerald-400 font-black">✓ VIEWING</span>
                          )}
                        </div>
                        <div className="text-[11px] font-bold text-white truncate mt-1">
                          {h.address}
                        </div>
                        <div className="text-xs font-black text-amber-300 mt-0.5">
                          £{h.price.toLocaleString()}
                        </div>
                      </div>
                      <div className="mt-2 pt-1.5 border-t border-slate-800/80">
                        <div className="text-xs font-black text-emerald-400">
                          £{mCalc.monthlyRepayment}/mo
                        </div>
                        <div className="text-[9px] text-slate-400 truncate">
                          30-Yr · Garden + Parking
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {ipadDockTab === 'quick_actions' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 font-mono text-xs">
              <button
                type="button"
                onClick={() => {
                  mobileHaptics.tap();
                  logWater(1);
                }}
                className="p-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-300 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Droplets className="w-4 h-4" />
                <span>+250ml Water ({state.waterGlasses}/10)</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  mobileHaptics.tap();
                  incrementVilpa(e);
                }}
                className="p-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-300 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Flame className="w-4 h-4" />
                <span>+1 VILPA Flight ({state.vilpaCount}/12)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  mobileHaptics.tap();
                  updateDrivingHours(1);
                }}
                className="p-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Car className="w-4 h-4" />
                <span>+1 Hr Auto Lesson ({state.driving.hoursLogged}h)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('property')}
                className="p-2.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/40 text-purple-300 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Inspect 7-Photo Houses</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('driving')}
                className="p-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-300 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Inspect 6-Photo Cars</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  sendToCoach(
                    'Give me an Tablet Executive Briefing across all 6 vectors, my 30-year UK mortgage affordability on £180k-£210k 2-3 bed Rushden houses, and my top 3 actions today.'
                  )
                }
                className="p-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Bot className="w-4 h-4" />
                <span>AI Tablet Briefing</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Left Persistent Command Sidebar for Tablet (md+/lg+) and Laptop/Desktop
export const LaptopCommandSidebar: React.FC<{
  hook: AppStateHook;
  onOpenDailyCheckIn?: () => void;
  onOpenTabletInstall?: () => void;
}> = ({ hook, onOpenDailyCheckIn, onOpenTabletInstall }) => {
  const { state, activeTab, setActiveTab, property, vault, startupCompletion } = hook;
  const deviceFrame = state.deviceFrame || 'fullscreen';

  if (deviceFrame === 'phone') return null;

  return (
    <aside className="hidden md:flex flex-col w-56 xl:w-64 bg-slate-950/90 border-r border-slate-800/80 p-3.5 justify-between shrink-0 select-none overflow-y-auto custom-scrollbar">
      <div className="space-y-4">
        {/* Tablet / Desktop Navigation Header */}
        <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/15 via-slate-900 to-slate-950 border border-amber-500/35 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <Tablet className="w-3 h-3 text-amber-400" /> Tablet & Desktop Dock
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <div className="text-xs font-black text-white uppercase tracking-tight">
            Life Execution OS
          </div>
          {onOpenTabletInstall && (
            <button
              type="button"
              onClick={() => {
                mobileAudio.click();
                onOpenTabletInstall();
              }}
              className="w-full py-1.5 px-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-mono font-black text-[10px] uppercase flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>Download App for Tablet</span>
            </button>
          )}
        </div>

        {/* All 9 Primary Modules */}
        <div className="space-y-1">
          <div className="px-2 text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 mb-1.5">
            Primary OS Modules
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  mobileAudio.click();
                  mobileHaptics.tap();
                  setActiveTab(item.id as TabId);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-mono text-xs transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-500/20 to-cyan-500/15 border border-amber-400/60 text-white font-black shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/70 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.id === 'property' && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold">
                    {property.depositPct.toFixed(0)}%
                  </span>
                )}
                {item.id === 'driving' && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-bold">
                    {state.driving.hoursLogged}h
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Summary & Startup Gate Shortcut */}
      <div className="space-y-2.5 pt-4 border-t border-slate-800/80 font-mono text-[10px]">
        <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span>2–3 Bed Deposit</span>
            <strong className="text-purple-300">£{state.depositCapital.toLocaleString()}</strong>
          </div>
          <div className="flex items-center justify-between text-slate-400">
            <span>1p×5 Car Vault</span>
            <strong className="text-amber-300">£{vault.actualVaultSaved.toFixed(0)}</strong>
          </div>
          <div className="flex items-center justify-between text-slate-400">
            <span>Startup Gate</span>
            <strong className="text-emerald-400">
              {startupCompletion.completedSteps}/{startupCompletion.totalSteps} Done
            </strong>
          </div>
        </div>

        {onOpenDailyCheckIn && (
          <button
            type="button"
            onClick={onOpenDailyCheckIn}
            className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 font-bold uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Startup Execution Gate</span>
          </button>
        )}
      </div>
    </aside>
  );
};

// Right Companion Inspector for Tablet Pro Landscape & Desktop (xl:flex)
export const LaptopRightInspector: React.FC<{ hook: AppStateHook }> = ({ hook }) => {
  const { state, setActiveTab, pensionCalculations } = hook;
  const deviceFrame = state.deviceFrame || 'fullscreen';

  if (deviceFrame === 'phone' || deviceFrame === 'fold') return null;

  const houses = state.securedHouseViewings || [];
  const recentActions = (state.actionJournal || []).slice(0, 5);

  return (
    <aside className="hidden xl:flex flex-col w-72 bg-slate-950/90 border-l border-slate-800/80 p-3.5 justify-between shrink-0 select-none overflow-y-auto custom-scrollbar font-mono">
      <div className="space-y-4">
        {/* 30-Year UK Mortgage Live Watchlist */}
        <div className="p-3 rounded-2xl bg-slate-900/90 border border-purple-500/35 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-purple-300 flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-purple-400" />
              30-Yr UK Mortgage Watch
            </span>
            <span className="text-[9px] text-emerald-400 font-bold">
              {UK_MORTGAGE_RATES.ukAverage5YrFixed}% Avg
            </span>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            2–3 Bed Detached, Semi & Terraced (Garden + Parking, Outright Purchase Only):
          </p>
          <div className="space-y-1.5">
            {houses.slice(0, 4).map((h) => {
              const m = calculateUk30YearMortgage(
                h.price,
                25000,
                UK_MORTGAGE_RATES.ukAverage5YrFixed,
                30
              );
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setActiveTab('property')}
                  className="w-full p-2 rounded-xl bg-slate-950 hover:bg-slate-900 border border-slate-800/90 text-left flex items-center justify-between gap-2 transition-all cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-white truncate">{h.address}</div>
                    <div className="text-[9px] text-slate-400">
                      {h.bedrooms}B {h.ukHouseCategory || 'House'} · £{(h.price / 1000).toFixed(0)}k
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] font-black text-emerald-400">
                      £{m.monthlyRepayment}/mo
                    </div>
                    <div className="text-[8px] text-slate-500">30-Yr Fixed</div>
                  </div>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('property')}
            className="w-full py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 text-[10px] font-bold flex items-center justify-center gap-1"
          >
            <span>Inspect All 7-Photo Galleries</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        {/* Age 63 Retirement Compounding Snapshot */}
        <div className="p-3 rounded-2xl bg-slate-900/90 border border-emerald-500/30 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-emerald-300 font-black uppercase">
            <span>Age 63 Pension Trajectory</span>
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-lg font-black text-white">
            £{pensionCalculations.projectedNestEgg.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 flex justify-between">
            <span>25% Tax-Free:</span>
            <strong className="text-cyan-300">
              £{pensionCalculations.taxFreeLumpSum25Pct.toLocaleString()}
            </strong>
          </div>
          <div className="text-[10px] text-slate-400 flex justify-between">
            <span>4% Drawdown:</span>
            <strong className="text-emerald-400">
              £{pensionCalculations.projectedMonthlyDrawdown.toLocaleString()}/mo
            </strong>
          </div>
        </div>

        {/* Live Action Journal Feed */}
        <div className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-[10px] text-cyan-300 font-black uppercase">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" /> Recent Action Stream
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('coach')}
              className="text-[9px] text-purple-300 hover:underline"
            >
              AI Audit ➔
            </button>
          </div>
          {recentActions.length === 0 ? (
            <p className="text-[10px] text-slate-500">
              Every action logged across tabs appears here for AI examination.
            </p>
          ) : (
            <div className="space-y-1.5">
              {recentActions.map((act, idx) => (
                <div
                  key={`${act.id || 'act'}-${idx}`}
                  className="p-2 rounded-lg bg-slate-950 border border-slate-800/80 text-[10px]"
                >
                  <div className="flex items-center justify-between text-[9px] text-cyan-400 font-bold">
                    <span>{act.vector}</span>
                    <span className="text-slate-500">{act.timestamp.split(',')[1] || act.timestamp}</span>
                  </div>
                  <div className="text-white font-bold truncate mt-0.5">{act.title}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
