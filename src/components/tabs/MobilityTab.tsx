import React, { useState } from 'react';
import {
  Car,
  CheckCircle2,
  Layers,
  Lock,
  Unlock,
  Zap,
  ShieldCheck,
  Navigation,
  ExternalLink,
  Search,
  Phone,
  Mail,
  Bot,
  Sparkles,
  MapPin,
  Gauge,
  Calendar,
  CheckSquare,
  Plus,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AppStateHook, getTodayDateKey } from '../../state/useAppState';
import { useToast } from '../toast/ToastContext';
import { CarListingItem } from '../../types';
import { InteractivePhotoCarousel } from '../common/InteractivePhotoCarousel';
import { mobileNotifications } from '../../services/mobileNotifications';
import { analyzeTheoryStudyIntelligence } from '../../services/theoryStudyIntelligence';

interface Props {
  hook: AppStateHook;
}

export const MobilityTab: React.FC<Props> = ({ hook }) => {
  const [showDrivingLessons, setShowDrivingLessons] = useState<boolean>(false);
  const {
    state,
    toggleDrivingStage,
    updateDrivingHours,
    addDrivingLesson,
    completeDrivingLesson,
    deleteDrivingLesson,
    updateTheoryTest,
    addTheoryMockTest,
    deleteTheoryMockTest,
    addTheoryStudyBlock,
    updateTheoryStudyBlockMockResult,
    toggleTheoryStudyBlockCompleted,
    deleteTheoryStudyBlock,
    generateIntelligentStudyBlocks,
    triggerMockTheoryReminder,
    toggleDailyShiftVector,
    updatePracticalTest,
    setVaultDay,
    vault,
    setLifecycleStage,
    toggleCarInspectionSecured,
    sendToCoach,
    recordAction,
    isCarSearchUnlocked,
    toggleTestingUnlockMode,
    finances,
    togglePersonalCarVault,
    updatePersonalCarVaultWeekly,
    bankPersonalCarVaultWeekly,
    updateCarVaultBalance,
    adjustCarVaultDelta,
  } = hook;
  const toast = useToast();

  const [carSearchOpen, setCarSearchOpen] = useState<boolean>(true);
  const [isScanningCars, setIsScanningCars] = useState<boolean>(false);
  const [carFilter, setCarFilter] = useState<'all' | 'shortlisted' | 'under2800' | 'lowins'>('all');
  const [newLessonTitle, setNewLessonTitle] = useState<string>('Bedford Automatic Lesson (Manoeuvres & Roundabouts)');
  const [newLessonDate, setNewLessonDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [newLessonTime, setNewLessonTime] = useState<string>('14:00');
  const [newLessonHours, setNewLessonHours] = useState<number>(2);
  const [reflectingLessonId, setReflectingLessonId] = useState<string | null>(null);
  const [reflectionInput, setReflectionInput] = useState<string>('');

  const [theoryModalOpen, setTheoryModalOpen] = useState<boolean>(false);
  const [practicalModalOpen, setPracticalModalOpen] = useState<boolean>(false);

  const [theoryDate, setTheoryDate] = useState<string>(state.driving.theoryTestDate || new Date().toISOString().slice(0, 10));
  const [theoryCentre, setTheoryCentre] = useState<string>(state.driving.theoryTestCentre || 'Bedford DVSA Centre');
  const [theoryResult, setTheoryResult] = useState<'pass' | 'fail' | 'pending'>(
    state.driving.theoryPassed ? 'pass' : state.driving.theoryTestResult || 'pending'
  );
  const [theoryReflection, setTheoryReflection] = useState<string>(state.driving.theoryTestReflection || '');

  const [practicalDate, setPracticalDate] = useState<string>(state.driving.practicalTestDate || new Date().toISOString().slice(0, 10));
  const [practicalCentre, setPracticalCentre] = useState<string>(state.driving.practicalTestCentre || 'Bedford DVSA Centre');
  const [practicalResult, setPracticalResult] = useState<'pass' | 'fail' | 'pending'>(
    state.driving.practicalPassed ? 'pass' : state.driving.practicalTestResult || 'pending'
  );
  const [practicalReflection, setPracticalReflection] = useState<string>(state.driving.practicalTestReflection || '');

  // Theory Study Blocks & DVSA Mock Theory Test Hub state
  const [studyBlockTitle, setStudyBlockTitle] = useState<string>('Highway Code Signs, Stopping Distances & Hazard Clips');
  const [mockDate, setMockDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [studyBlockTime, setStudyBlockTime] = useState<string>('19:30');
  const [studyBlockDuration, setStudyBlockDuration] = useState<number>(45);
  const [includeMockOnCreate, setIncludeMockOnCreate] = useState<boolean>(false);
  const [mockMcScore, setMockMcScore] = useState<number>(45);
  const [mockHpScore, setMockHpScore] = useState<number>(52);
  const [mockOverridePass, setMockOverridePass] = useState<'auto' | 'pass' | 'fail'>('auto');
  const [mockNotes, setMockNotes] = useState<string>('');

  // Inline Update Study Block with Mock Result state
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [editMcScore, setEditMcScore] = useState<number>(46);
  const [editHpScore, setEditHpScore] = useState<number>(54);
  const [editPassOverride, setEditPassOverride] = useState<'auto' | 'pass' | 'fail'>('auto');
  const [editNotes, setEditNotes] = useState<string>('');

  // Auto-focus and expand targeted Theory Study Block when deep-linked from a notification
  React.useEffect(() => {
    const focusedBlockId = hook.focusedTarget?.studyBlockId;
    const focusedSection = hook.focusedTarget?.sectionId;
    const blocks = state.driving.theoryStudyBlocks || [];
    if (!focusedBlockId && (!focusedSection || !focusedSection.startsWith('study-block-'))) {
      return;
    }

    const resolvedBlock =
      focusedBlockId && focusedBlockId !== 'first-active'
        ? blocks.find((b) => b.id === focusedBlockId)
        : focusedSection?.startsWith('study-block-')
        ? blocks.find((b) => `study-block-${b.id}` === focusedSection)
        : blocks.find((b) => !b.mockCompleted) || blocks[0];

    if (resolvedBlock) {
      setEditingBlockId(resolvedBlock.id);
      setEditMcScore(resolvedBlock.multipleChoiceScore ?? 45);
      setEditHpScore(resolvedBlock.hazardPerceptionScore ?? 52);
      setEditPassOverride('auto');
      setEditNotes(resolvedBlock.notes || '');
      setTimeout(() => {
        const el =
          document.getElementById(`study-block-${resolvedBlock.id}`) ||
          document.getElementById('mobility-mock-theory-logger');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 140);
    }
  }, [hook.focusedTarget, state.driving.theoryStudyBlocks]);

  // Keep local form state in sync when state.driving hydrates from cloud or updates
  React.useEffect(() => {
    if (state.driving.theoryTestDate) setTheoryDate(state.driving.theoryTestDate);
    if (state.driving.theoryTestCentre) setTheoryCentre(state.driving.theoryTestCentre);
    setTheoryResult(
      state.driving.theoryPassed ? 'pass' : state.driving.theoryTestResult || 'pending'
    );
    if (state.driving.theoryTestReflection !== undefined) {
      setTheoryReflection(state.driving.theoryTestReflection || '');
    }
    if (state.driving.practicalTestDate) setPracticalDate(state.driving.practicalTestDate);
    if (state.driving.practicalTestCentre) setPracticalCentre(state.driving.practicalTestCentre);
    setPracticalResult(
      state.driving.practicalPassed ? 'pass' : state.driving.practicalTestResult || 'pending'
    );
    if (state.driving.practicalTestReflection !== undefined) {
      setPracticalReflection(state.driving.practicalTestReflection || '');
    }
  }, [
    state.driving.theoryTestDate,
    state.driving.theoryTestCentre,
    state.driving.theoryPassed,
    state.driving.theoryTestResult,
    state.driving.theoryTestReflection,
    state.driving.practicalTestDate,
    state.driving.practicalTestCentre,
    state.driving.practicalPassed,
    state.driving.practicalTestResult,
    state.driving.practicalTestReflection,
  ]);

  const isCarSorted =
    state.driving.carAcquired ||
    state.currentLifecycleStage === 'stage2_pre_house_with_car' ||
    state.currentLifecycleStage === 'stage3_house_with_car' ||
    state.currentLifecycleStage === 'stage4_long_term_wealth';

  const [previewMaintenance, setPreviewMaintenance] = useState<boolean>(false);
  const showMaintenanceHub = isCarSorted || previewMaintenance;

  const isPracticalPassed = Boolean(state.driving.practicalPassed || state.testingUnlockMode);
  const isCarAcquired = Boolean(state.driving.carAcquired || isCarSorted || showMaintenanceHub);

  const handleStageToggle = (
    stageId: keyof Omit<typeof state.driving, 'hoursLogged' | 'manoeuvres'>,
    title: string,
    e: React.MouseEvent
  ) => {
    const current = state.driving[stageId];
    toggleDrivingStage(stageId, e);
    if (!current) {
      if (stageId === 'carAcquired') {
        toast.success(
          'Car & License Sorted! Stage 2 Unlocked',
          'Automatically completed all Mobility (V02) & Car Vault (V03) goals across tabs and promoted to Stage 2!'
        );
      } else {
        toast.success('DVSA Milestone Reached', `${title} completed & synced with Life System.`);
      }
    } else {
      toast.info('Milestone Pending', `${title} set to pending.`);
    }
  };

  const handleHours = (delta: number) => {
    updateDrivingHours(delta);
    const newTotal = Math.max(0, state.driving.hoursLogged + delta);
    recordAction(
      'V02',
      'Driving Lesson Hours',
      `Logged ${delta > 0 ? `+${delta}` : delta} Automatic Driving Lesson Hour(s)`,
      `Total Bedford automatic hours logged: ${newTotal} / 30 hrs.`
    );
    toast.info(
      'Practical Driving Logged',
      `${delta > 0 ? `+${delta}` : delta} Hr recorded (Total: ${newTotal} Hrs).`
    );
  };

  const handleInitiateCarSearch = () => {
    if (!isCarSearchUnlocked) {
      toast.warning(
        'Car Searching Fully Locked 🔒',
        'DVSA Practical Driving Test must be passed first before Car Searching unlocks. Toggle "Test Unlock: ON" to preview.'
      );
      document
        .getElementById('mobility-car-search-hub')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setIsScanningCars(true);
    setCarSearchOpen(true);
    recordAction(
      'V02',
      'Car Search Initiated',
      `Initiated Bedford Automatic Used Car Search (Under £${(state.carVaultTarget || 3000).toLocaleString()} Vault Cap)`,
      `Imported ${state.carSearchShortlist?.length || 5} top automatic vehicles with photos, MOT specs & direct dealer contact.`
    );
    setTimeout(() => {
      setIsScanningCars(false);
      toast.success(
        'Top Bedford Automatic Cars Imported!',
        `Showing 5 low-insurance automatic vehicles under £${(state.carVaultTarget || 3000).toLocaleString()} with photos, specs & direct contact.`
      );
      document
        .getElementById('mobility-car-search-hub')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 350);
  };

  const handleExamineCarWithAI = (car: CarListingItem) => {
    const target = finances.carVaultTarget || 3000;
    const bufferRemaining = (target - car.price).toFixed(2);
    const prompt = `Gemini, please conduct a deep forensic Vector 02 / Vector 03 Vehicle & Car Vault analysis using **Google Search Grounding** for this car:
• Vehicle: ${car.year} ${car.title}
• Price: £${car.price.toLocaleString()} (Target: £${target.toLocaleString()} Personal Car Vault Pot; Current Balance: £${finances.carVaultBalance.toLocaleString()}; Buffer: £${bufferRemaining})
• Mileage & Specs: ${car.mileage.toLocaleString()} miles, ${car.engineSize}, ${car.insuranceGroup}, ${car.motExpiry}
• Seller: ${car.sellerName} (${car.sellerLocation}, ${car.sellerPhone})

**Search Grounding Directives**:
1. Search for current Bedford/Bedfordshire used car listings for this specific model to verify if £${car.price.toLocaleString()} is a "Good Price".
2. Use grounding to check common MOT failure points or "Watch Items" for the ${car.year} ${car.title} to inform my test drive.
3. Evaluate the gearbox reliability for my 00:30 AMXL night shift commute based on real-world forum/reliability data.
4. Estimate first-year insurance premiums in MK40 (Bedford) for a driver at my stage.
5. Suggest 5 high-precision mechanical checks for my physical inspection.`;
    sendToCoach(prompt);
  };

  const allCars = state.carSearchShortlist || [];
  const securedInspectionsCount = allCars.filter((c) => c.inspectionSecured).length;

  const filteredCars = allCars.filter((c) => {
    if (carFilter === 'shortlisted') return c.inspectionSecured;
    if (carFilter === 'under2800') return c.price <= 2800;
    if (carFilter === 'lowins')
      return c.insuranceGroup.includes('8E') || c.insuranceGroup.includes('9E') || c.insuranceGroup.includes('10E');
    return true;
  });

  const stages: {
    id: keyof Omit<typeof state.driving, 'hoursLogged' | 'manoeuvres'>;
    title: string;
    desc: string;
  }[] = [
    {
      id: 'theoryBooked',
      title: 'Stage 01: Theory Test Booked',
      desc: 'Lock in official DVSA theory test date at the Bedford test centre.',
    },
    {
      id: 'theoryPassed',
      title: 'Stage 02: Theory Test Passed (95%+)',
      desc: 'Achieve minimum 95% pass rate on multiple choice and hazard perception clips.',
    },
    {
      id: 'practicalBooked',
      title: 'Stage 03: Practical Test Booked',
      desc: 'Secure Bedford automatic transmission practical driving test slot.',
    },
    {
      id: 'practicalPassed',
      title: 'Stage 04: DVSA Practical Test Passed',
      desc: 'Full UK Automatic Driving License successfully acquired.',
    },
    {
      id: 'carAcquired',
      title: 'Stage 05: Cash Car Acquisition (Unlocks Stage 2)',
      desc: `Deploy £${(state.carVaultTarget || 3000).toLocaleString()} Car Vault capital for 100% outright cash purchase (0% finance).`,
    },
  ];

  return (
    <div className="flex-1 space-y-6 pb-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase flex items-center gap-2">
            <Car className="w-6 h-6 text-cyan-400 shrink-0" />
            <span>Car, DVSA & £{(state.carVaultTarget || 3000).toLocaleString()} Vault</span>
          </h2>
          <p className="text-xs text-slate-400 font-mono mt-1">
            DVSA Automatic License pipeline, £{(state.carVaultTarget || 3000).toLocaleString()} Car Vault, and Bedford automatic car search.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {!isPracticalPassed && (
            <div className="px-3.5 py-2 rounded-xl bg-slate-900 border border-cyan-500/40 text-cyan-300 font-mono text-xs flex items-center gap-1.5 font-bold">
              <span>DVSA Lesson Pipeline: {state.driving.hoursLogged}/30 Hrs</span>
            </div>
          )}
          {isPracticalPassed && !isCarAcquired && (
            <button
              type="button"
              onClick={handleInitiateCarSearch}
              className="px-3.5 py-2 font-black rounded-xl flex items-center gap-1.5 transition-all cursor-pointer bg-gradient-to-r from-cyan-500 to-emerald-400 hover:from-cyan-400 hover:to-emerald-300 text-slate-950"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span>INITIATE CAR SEARCH ({allCars.length} AUTOS)</span>
            </button>
          )}
          {isCarAcquired && (
            <span className="px-3.5 py-1.5 bg-emerald-500/15 rounded-xl border border-emerald-500/40 text-emerald-300 font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>CAR & LICENSE SORTED · STAGE 2 UNLOCKED</span>
            </span>
          )}

          <select
            onChange={(e) => {
              const val = e.target.value as 'baseline' | 'theory' | 'practical' | 'complete' | '';
              if (val) hook.resetMobilityTab(val);
              e.target.value = '';
            }}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-[10px] font-mono text-slate-400 uppercase focus:outline-none hover:border-cyan-500/50 transition-all cursor-pointer"
          >
            <option value="">RESET ROADMAP TO PHASE...</option>
            <option value="baseline">Baseline (Untick All ➔ Zero Hrs)</option>
            <option value="theory">Theory Passed (Tick Step 2)</option>
            <option value="practical">Practical Ready (Tick Step 3 ➔ 30 Hrs)</option>
            <option value="complete">License & Car (Tick All 5 Steps)</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setPreviewMaintenance(!previewMaintenance);
              toast.info(
                !previewMaintenance ? 'Car Maintenance Hub Preview ON' : 'Car Maintenance Hub Preview OFF',
                !previewMaintenance ? 'Viewing car maintenance, fuel tracker & insurance.' : 'Restored normal car search state.'
              );
            }}
            className={`px-3.5 py-2 rounded-xl font-mono text-xs font-bold border transition-all cursor-pointer ${
              showMaintenanceHub
                ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-black'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            {showMaintenanceHub ? '🚗 Car Maintenance Hub (Active)' : 'Preview Car Maintenance Hub'}
          </button>

          {!isCarSorted && (
            <button
              type="button"
              onClick={() => {
                setLifecycleStage('stage2_pre_house_with_car', true);
                toast.success(
                  'Car & License Sorted! Pillar Goals Auto-Completed',
                  'All Theory, Practical, 30 Hrs, and Car Vault goals marked complete across all tabs. Stage 2 unlocked!'
                );
              }}
              className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-black rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>MARK CAR SORTED (UNLOCK STAGE 2)</span>
            </button>
          )}
        </div>
      </div>

      {/* Saturday Driving Lesson Booking Deadline Banner */}
      {!isPracticalPassed && (
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/20 via-slate-900 to-slate-950 border border-amber-500/40 font-mono text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/40">
              <Calendar className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <strong className="text-amber-300 uppercase block">
                🗓️ Saturday Booking Deadline: Next Lesson Must Be Booked Every Saturday by Midnight
              </strong>
              <span className="text-[10px] text-slate-300 block mt-0.5">
                {state.driving.lessons?.some(l => !l.completed)
                  ? '✓ Future driving lesson is successfully booked and queued.'
                  : '⚠️ No future driving lesson currently booked! Ensure your next lesson is scheduled before Saturday midnight.'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Car Maintenance & Upkeep Hub (When Car is Fully Secured or Previewed) */}
      {showMaintenanceHub && (
        <div className="hud-panel rounded-2xl p-6 border-t-4 border-t-emerald-500 space-y-5 bg-gradient-to-br from-emerald-950/20 via-slate-950 to-slate-950 font-mono">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                <Car className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-white uppercase tracking-tight">
                  Car Maintenance & Upkeep Hub (Secured Asset Mode)
                </h3>
                <p className="text-xs text-slate-400">
                  Average fuel tracking, cheapest fuel price locator, insurance, DVLA registration, and MOT/servicing countdown.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold rounded-xl">
              ✓ VEHICLE SECURED
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
              <span className="text-slate-400 uppercase text-[10px] block">Average Fuel Costs & Commute</span>
              <div className="text-xl font-black text-emerald-400">£1.42 / Litre</div>
              <p className="text-[11px] text-slate-300">
                Estimated Bedford ➔ AMXL night shift weekly fuel consumption: <strong className="text-white">£22.00 / wk</strong> (~150 miles).
              </p>
            </div>

            <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
              <span className="text-slate-400 uppercase text-[10px] block">Cheapest Fuel Price Tracker (Bedford)</span>
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between"><span className="text-slate-300">1. Asda Bedford Superstore:</span><strong className="text-emerald-400">£1.37 / L</strong></div>
                <div className="flex justify-between"><span className="text-slate-300">2. Tesco Extra Bedford:</span><strong className="text-emerald-400">£1.38 / L</strong></div>
                <div className="flex justify-between"><span className="text-slate-300">3. Shell Bypass Station:</span><strong className="text-amber-300">£1.39 / L</strong></div>
              </div>
            </div>

            <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
              <span className="text-slate-400 uppercase text-[10px] block">Insurance & Registration Info</span>
              <div className="space-y-1 text-[11px] font-mono">
                <div className="flex justify-between"><span className="text-slate-400">VRM / Plate:</span><strong className="text-white">AX27 APX</strong></div>
                <div className="flex justify-between"><span className="text-slate-400">Make & Model:</span><strong className="text-cyan-300">Toyota Yaris Hybrid Auto</strong></div>
                <div className="flex justify-between"><span className="text-slate-400">Insurance:</span><strong className="text-emerald-300">£380/yr (Comp, Policy #APX-9948)</strong></div>
                <div className="flex justify-between"><span className="text-slate-400">Tax Status:</span><strong className="text-emerald-300">Valid / SORN Exempt</strong></div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-900 rounded-xl border border-amber-500/30 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-amber-400 font-bold uppercase block">MOT Due Date</span>
                <strong className="text-white text-sm">14 October 2027</strong>
                <span className="text-[10px] text-slate-400 block mt-0.5">Bedford DVSA Test Centre</span>
              </div>
              <span className="px-3 py-1 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                360 Days Remaining
              </span>
            </div>

            <div className="p-4 bg-slate-900 rounded-xl border border-emerald-500/30 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-emerald-400 font-bold uppercase block">Full Service Schedule</span>
                <strong className="text-white text-sm">28 February 2027</strong>
                <span className="text-[10px] text-slate-400 block mt-0.5">Hybrid Oil & Brake Fluid Check</span>
              </div>
              <span className="px-3 py-1 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                On Schedule ✓
              </span>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => {
                sendToCoach(`Gemini, please conduct a comprehensive forensic audit of my car maintenance System:
1. Analyse my running costs (Fuel estimated at £22/wk for AMXL commute).
2. Use **Google Search Grounding** to verify the latest fuel prices at Asda/Tesco/Shell in Bedford (MK40).
3. Evaluate my insurance premium vs current UK market averages for MK40.
4. Review my MOT (14 Oct 2027) and Service (28 Feb 2027) schedule for any timing risks.`);
                toast.success('Initiating Gemini Maintenance Audit', 'Opening AI Chat...');
              }}
              className="px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400 text-emerald-200 font-bold flex items-center gap-2 cursor-pointer"
            >
              <Bot className="w-4 h-4 text-emerald-300" />
              <span>Analyse with Gemini Chatbot</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================== IMPORTED AUTOMATIC CAR SEARCH HUB ==================== */}
      {/* Hidden until practical test has been passed, and hidden once car is acquired */}
      {isPracticalPassed && !isCarAcquired && !showMaintenanceHub && (
        <div
          id="mobility-car-search-hub"
          className="hud-panel rounded-2xl p-5 sm:p-6 border-t-4 border-t-cyan-500 space-y-5 bg-gradient-to-br from-cyan-950/20 via-slate-950 to-slate-950"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/40">
                  BEDFORD & A6 CORRIDOR // AUTOMATIC TRANSMISSION ONLY · MAX £3,000
                </span>
                <span className="text-[10px] font-mono font-bold text-emerald-400">
                  ✓ {securedInspectionsCount} TEST DRIVE{securedInspectionsCount === 1 ? '' : 'S'} / INSPECTION{securedInspectionsCount === 1 ? '' : 'S'} SECURED
                </span>
                  {state.testingUnlockMode && (
                    <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40">
                      TESTING UNLOCK PREVIEW ACTIVE
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-black text-white uppercase tracking-tight mt-1 flex items-center gap-2">
                  <Car className="w-5 h-5 text-cyan-400" />
                  Top & Latest Automatic Car Search Results (100% Cash Car Vault Compatible)
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  Imported low-mileage automatic vehicles around Bedford with photos, MOT/insurance specs, direct dealer contact & test-drive booking checklist.
                </p>
              </div>

              <button
                type="button"
                onClick={handleInitiateCarSearch}
                disabled={isScanningCars}
                className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-black text-xs uppercase flex items-center gap-1.5 shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all cursor-pointer shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isScanningCars ? 'Importing Autos...' : 'Refresh / Initiate Car Search'}</span>
              </button>
            </div>

        {/* Filter Bar & External Portal Shortcuts */}
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
            {[
              { id: 'all' as const, label: `All Automatic Cars (${allCars.length})` },
              { id: 'shortlisted' as const, label: `Test Drive Secured ✓ (${securedInspectionsCount})` },
              { id: 'under2800' as const, label: 'Under £2,800' },
              { id: 'lowins' as const, label: 'Lowest Insurance (Group 8E–10E)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCarFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  carFilter === tab.id
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-[10px]">
            <a
              href="https://www.autotrader.co.uk/car-search?postcode=MK401AA&radius=20&price-to=3000&transmission=Automatic&sort=mileage"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 font-bold flex items-center gap-1"
            >
              <span>Autotrader Bedford Live</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://www.gumtree.com/search?search_category=cars&search_location=Bedford&max_price=3000&transmission=automatic"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 font-bold flex items-center gap-1"
            >
              <span>Gumtree Bedford Live</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Imported Car Cards Grid (Responsive 1-col on Phone, 2-col on Tablet/Desktop) */}
        {carSearchOpen && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredCars.map((car) => {
              const carVaultTarget = finances.carVaultTarget || 3000;
              const vaultBuffer = (carVaultTarget - car.price).toFixed(0);
              const isUnderVault = car.price <= carVaultTarget;
              return (
                <div
                  key={car.id}
                  className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                    car.inspectionSecured
                      ? 'bg-emerald-950/20 border-2 border-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.2)]'
                      : 'bg-slate-900/95 border-slate-800 hover:border-cyan-500/50'
                  }`}
                >
                  <div>
                    {/* 6-Photo Interactive Vehicle Carousel */}
                    <InteractivePhotoCarousel
                      gallery={car.gallery || []}
                      fallbackImageUrl={car.imageUrl}
                      title={`${car.year} ${car.title}`}
                      subtitle={`${car.sellerName} (${car.sellerLocation}) · ${car.motExpiry}`}
                      priceBadge={`£${car.price.toLocaleString()}`}
                      secondaryBadge={
                        isUnderVault
                          ? `£${vaultBuffer} under £3k Vault`
                          : `£${Math.abs(Number(vaultBuffer))} over £3k Vault`
                      }
                      accentColor="sky"
                      extraSpecs={[
                        {
                          label: 'Transmission',
                          value: car.transmissionDetail || 'Automatic (2-Pedal)',
                        },
                        {
                          label: 'Verified Mileage',
                          value: `${car.mileage.toLocaleString()} miles (HPI Clear)`,
                        },
                        {
                          label: 'Insurance Group',
                          value: car.insuranceGroup,
                        },
                        {
                          label: 'Fuel Economy & Engine',
                          value: `${car.fuelEconomyMpg || '50+ MPG'} · ${car.engineSize || '1.3L Petrol'}`,
                        },
                        {
                          label: 'Annual UK Road Tax',
                          value: car.roadTaxAnnual || '£165/yr',
                        },
                        {
                          label: 'MOT & Service Status',
                          value: car.motExpiry,
                        },
                      ]}
                    />

                    {/* Car Details, Specs Grid & Description */}
                    <div className="p-4 sm:p-5 space-y-3.5">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                            <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 font-black">
                              {car.year} · AUTOMATIC
                            </span>
                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 font-bold">
                              {car.insuranceGroup}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800 font-bold">
                              {car.mileage.toLocaleString()} mi
                            </span>
                          </div>
                          <span className="text-[10px] font-mono text-amber-300 font-bold">
                            +£{vaultBuffer} Cash Buffer
                          </span>
                        </div>

                        <h4 className="text-sm sm:text-base font-black text-white leading-snug">
                          {car.title}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-cyan-300 mt-1">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                            {car.sellerName} ({car.sellerLocation})
                          </span>
                          <span>·</span>
                          <span className="text-emerald-400">{car.motExpiry}</span>
                        </div>
                      </div>

                      {/* Detailed Mechanical & Running Costs Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[10px]">
                        <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800">
                          <span className="text-slate-400 block text-[9px] uppercase">Gearbox</span>
                          <strong className="text-cyan-300 truncate block">
                            {car.transmissionDetail || 'Automatic'}
                          </strong>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800">
                          <span className="text-slate-400 block text-[9px] uppercase">Economy</span>
                          <strong className="text-emerald-300 truncate block">
                            {car.fuelEconomyMpg || '51.4 MPG'}
                          </strong>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800">
                          <span className="text-slate-400 block text-[9px] uppercase">Road Tax</span>
                          <strong className="text-white truncate block">
                            {car.roadTaxAnnual || '£165/yr'}
                          </strong>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800">
                          <span className="text-slate-400 block text-[9px] uppercase">Body / Doors</span>
                          <strong className="text-amber-300 truncate block">
                            {car.doorsAndSeats || '5-Door · 5 Seats'}
                          </strong>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">{car.description}</p>

                      {/* Tick Off Test Drive / Inspection Secured */}
                      <div
                        className={`p-3 rounded-xl border font-mono text-xs transition-all ${
                          car.inspectionSecured
                            ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                            : 'bg-slate-950/90 border-slate-800 text-slate-300'
                        }`}
                      >
                        <label className="flex items-center gap-2.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={car.inspectionSecured}
                            onChange={() => {
                              toggleCarInspectionSecured(car.id);
                              if (!car.inspectionSecured) {
                                toast.success(
                                  'Test Drive / Inspection Secured! ✓',
                                  `Shortlisted ${car.year} ${car.title} at ${car.sellerName}.`
                                );
                              }
                            }}
                            className="digital-check text-emerald-400"
                          />
                          <div>
                            <strong className="text-white block text-xs uppercase">
                              {car.inspectionSecured
                                ? '✓ TEST DRIVE / VIEWING SECURED'
                                : 'Tick Off When Viewing / Test Drive Secured'}
                            </strong>
                            <span className="text-[10px] text-slate-400 block">
                              {car.sellerName} · {car.sellerLocation} · {car.sellerPhone}
                            </span>
                          </div>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Direct Contact Seller & AI Vehicle Audit Footer */}
                  <div className="p-3.5 bg-slate-950/90 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[10px]">
                    <a
                      href={`tel:${car.sellerPhone.replace(/\s+/g, '')}`}
                      onClick={() => {
                        recordAction(
                          'V02',
                          'Contacted Car Dealer',
                          `Called ${car.sellerName} (${car.sellerPhone})`,
                          `Vehicle Inquiry: ${car.year} ${car.title} (£${car.price.toLocaleString()})`
                        );
                        toast.info(
                          `Calling ${car.sellerName}`,
                          `Dialing ${car.sellerPhone} for ${car.title}...`
                        );
                      }}
                      className="py-2 px-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-300 font-bold flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span className="truncate">Call {car.sellerPhone}</span>
                    </a>

                    <a
                      href={`mailto:${car.sellerEmail}?subject=${encodeURIComponent(
                        `Test Drive & Cash Purchase Inquiry: ${car.year} ${car.title} (£${car.price.toLocaleString()})`
                      )}&body=${encodeURIComponent(
                        `Hello ${car.sellerName},\n\nI would like to arrange a viewing and test drive for the ${car.year} ${car.title} (${car.mileage.toLocaleString()} miles, £${car.price.toLocaleString()}).\n\nI am a cash buyer located near Bedford/Rushden.\n\nBest regards,\nCameron Wingrove`
                      )}`}
                      onClick={() => {
                        recordAction(
                          'V02',
                          'Car Viewing Inquiry Sent',
                          `Emailed Test Drive Request for ${car.year} ${car.title}`,
                          `Dealer: ${car.sellerName} (${car.sellerLocation})`
                        );
                      }}
                      className="py-2 px-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 font-bold flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Book Test Drive</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleExamineCarWithAI(car)}
                      className="col-span-2 sm:col-span-1 py-2 px-2.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-200 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5 text-purple-300" />
                      <span>Analyse with Gemini Bot</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    )}

      {/* Autonomous Fleet Hub - Only shown once Car is sorted (Stage 2+) */}
      {isCarSorted && (
        <div className="p-4 bg-slate-900/90 border border-emerald-500/40 rounded-2xl space-y-3.5 font-mono text-xs animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <Navigation className="w-4 h-4 text-emerald-400" />
              <strong className="text-xs text-emerald-300 uppercase">
                ★ Active Stage: Autonomous Fleet & Shift Commute Optimizer
              </strong>
            </div>
            <span className="text-[10px] text-emerald-400 font-bold">
              0% AUTO DEBT · £55/WK LESSON POT REALLOCATED
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase block mb-0.5">
                Night Shift Commute Time Saved
              </span>
              <span className="text-lg font-black text-white">~8.5 Hrs / Week</span>
              <span className="text-[10px] text-emerald-400 block">
                Direct door-to-AMXL transit · Recovery sleep window extended
              </span>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase block mb-0.5">
                Driving Pot Reallocation (£55/wk)
              </span>
              <span className="text-lg font-black text-cyan-300">£30 Fuel · £25 Ins/Maint</span>
              <span className="text-[10px] text-slate-400 block">
                Zero extra strain on joint house deposit surplus
              </span>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase block mb-0.5">
                Property Viewing Readiness
              </span>
              <span className="text-lg font-black text-purple-300">100% Mobile</span>
              <span className="text-[10px] text-slate-400 block">
                Ready for Bedfordshire property inspections & solicitor visits
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Roadmap & Logger Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* If Practical Test NOT Passed: Show Dedicated Theory & Practical Test Booking & Result Cards */}
        {!isPracticalPassed ? (
          <div
            id="mobility-dvsa-pipeline"
            className="hud-panel rounded-2xl p-5 border-t-4 border-t-cyan-500 space-y-5 font-mono"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-sm uppercase tracking-wider">
                  DVSA Test Pipeline & Official Booking
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Manage theory and practical test bookings, reflections, and pass/fail results. Directly links to System progression.
                </p>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/40">
                ACTIVE PIPELINE
              </span>
            </div>

            {/* Theory Test Management Card */}
            <div className={`p-4 rounded-xl border space-y-3 ${
              state.driving.theoryPassed || state.driving.theoryTestResult === 'pass'
                ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-200' 
                : state.driving.theoryBooked || Boolean(state.driving.theoryTestDate)
                ? 'bg-cyan-950/25 border-cyan-500/40 text-cyan-200' 
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-cyan-400 block">Stage 01 & 02</span>
                  <h4 className="text-sm font-black text-white">DVSA Theory Test (Bedford Centre)</h4>
                  <span className="text-[11px] font-bold block mt-0.5">
                    {state.driving.theoryPassed || state.driving.theoryTestResult === 'pass' ? (
                      <span className="text-emerald-300">
                        ✓ PASSED (95%+){state.driving.theoryTestDate ? ` · ${state.driving.theoryTestDate}` : ''}
                      </span>
                    ) : state.driving.theoryBooked || Boolean(state.driving.theoryTestDate) ? (
                      <span className="text-cyan-300">
                        📅 BOOKED: {state.driving.theoryTestDate || 'Confirmed'} at {state.driving.theoryTestCentre || 'Bedford DVSA Centre'}
                      </span>
                    ) : (
                      <span className="text-slate-400">Not Booked Yet</span>
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {(state.driving.theoryBooked || Boolean(state.driving.theoryTestDate)) &&
                    !state.driving.theoryPassed &&
                    state.driving.theoryTestResult !== 'pass' && (
                      <button
                        type="button"
                        onClick={() => {
                          updateTheoryTest({
                            booked: true,
                            passed: true,
                            testDate: state.driving.theoryTestDate || theoryDate,
                            testCentre: state.driving.theoryTestCentre || theoryCentre,
                            result: 'pass',
                            reflection: state.driving.theoryTestReflection || theoryReflection,
                          });
                          toast.success('Theory Test Passed! ✓', 'Stage 01 & 02 synced across the Execution System.');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase transition-all cursor-pointer"
                      >
                        ✓ Mark Passed
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => setTheoryModalOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs uppercase transition-all cursor-pointer"
                  >
                    {state.driving.theoryBooked || Boolean(state.driving.theoryTestDate) || state.driving.theoryPassed
                      ? 'Edit Date / Details'
                      : 'Book Theory Test'}
                  </button>
                </div>
              </div>

              {state.driving.theoryTestReflection && (
                <div className="p-2.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300">
                  <strong>Theory Notes ✓:</strong> {state.driving.theoryTestReflection}
                </div>
              )}
            </div>

            {/* Combined Theory Study Blocks & DVSA Mock Results Hub + Gate Adherence */}
            {(() => {
              const studyBlocks = state.driving.theoryStudyBlocks || [];
              const completedStudyBlocks = studyBlocks.filter((b) => b.studyCompleted).length;
              const blocksWithMocks = studyBlocks.filter((b) => b.mockCompleted);
              const totalMocks = blocksWithMocks.length;
              const passedMocks = blocksWithMocks.filter((m) => m.passed).length;
              const passRate = totalMocks > 0 ? Math.round((passedMocks / totalMocks) * 100) : 0;
              const avgMc =
                totalMocks > 0
                  ? Math.round(
                      blocksWithMocks.reduce((acc, m) => acc + (m.multipleChoiceScore || 0), 0) /
                        totalMocks
                    )
                  : 0;
              const avgHp =
                totalMocks > 0
                  ? Math.round(
                      blocksWithMocks.reduce((acc, m) => acc + (m.hazardPerceptionScore || 0), 0) /
                        totalMocks
                    )
                  : 0;
              const computedPass =
                mockOverridePass === 'auto'
                  ? mockMcScore >= 43 && mockHpScore >= 44
                  : mockOverridePass === 'pass';

              const todayKey = getTodayDateKey();
              const todayGateDone = Boolean(state.dailyShiftVectors?.[todayKey]?.v2_study_mock);

              return (
                <div
                  id="mobility-mock-theory-logger"
                  className="p-4 rounded-xl bg-slate-950/90 border border-cyan-500/40 space-y-4"
                >
                  {/* Header & Stats */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <span className="text-[10px] font-black text-cyan-400 uppercase tracking-wider block">
                        📚 Theory Study Blocks & DVSA Mock Test Results Hub
                      </span>
                      <h4 className="text-xs font-black text-white mt-0.5">
                        Create Study Blocks · Update Blocks with Multiple Choice (/50) & Hazard Perception (/75) Mock Results
                      </h4>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 font-bold">
                        {completedStudyBlocks}/{studyBlocks.length} Study Blocks Done
                      </span>
                      {totalMocks > 0 && (
                        <>
                          <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold">
                            {passedMocks}/{totalMocks} Mocks Passed ({passRate}%)
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800 font-bold">
                            Avg: {avgMc}/50 MC · {avgHp}/75 HP
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Daily Gate Adherence Banner for Theory Study Block & Mock Test */}
                  <div
                    className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 transition-all ${
                      todayGateDone
                        ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                        : 'bg-slate-900/90 border-cyan-500/30 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <CheckSquare
                        className={`w-4 h-4 shrink-0 ${
                          todayGateDone ? 'text-emerald-400' : 'text-cyan-400'
                        }`}
                      />
                      <div>
                        <span className="text-[11px] font-black uppercase block">
                          Gate Adherence (Vector 02): Today&apos;s Theory Study Block & Mock Test Gate ({todayKey})
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          Synced directly with Gate Adherence & Startup Screen. Creating or updating a study block with mock results auto-seals today&apos;s gate.
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        toggleDailyShiftVector(todayKey, 'v2_study_mock', e);
                        toast.info(
                          'Theory Study & Mock Gate Updated',
                          !todayGateDone
                            ? 'Today’s Theory Study Block & Mock Gate marked as SEALED.'
                            : 'Today’s Theory Study Block & Mock Gate unmarked.'
                        );
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer border transition-all ${
                        todayGateDone
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/30'
                          : 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/30'
                      }`}
                    >
                      {todayGateDone ? '✓ Gate Sealed Today' : 'Tap to Seal Today’s Study Gate'}
                    </button>
                  </div>

                  {/* Intelligent DVSA Study Block Generator & Proactive Mock Theory Test Reminder Hub */}
                  {(() => {
                    const intel = analyzeTheoryStudyIntelligence(state);
                    const nextPendingMock = intel.pendingMockBlocks[0];
                    return (
                      <div className="p-3.5 rounded-xl bg-gradient-to-r from-purple-950/45 via-slate-900/95 to-cyan-950/45 border border-purple-500/40 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2.5">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/50 text-purple-200 text-[9px] font-black uppercase">
                                🧠 INTELLIGENT STUDY BLOCK ENGINE
                              </span>
                              <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-[9px] font-bold">
                                {intel.isShiftDayToday
                                  ? 'Mon–Thu Shift Slot: 21:45 (30m Pre-Shift)'
                                  : 'Fri–Sun Day-Off Slot: 11:30 (45m Deep Block)'}
                              </span>
                            </div>
                            <div className="text-xs font-black text-white">
                              {intel.diagnosisTitle}
                            </div>
                            <p className="text-[11px] text-slate-300 leading-relaxed">
                              {intel.diagnosisDetail}
                            </p>
                            <div className="text-[10px] text-cyan-300 font-bold pt-0.5">
                              Recommended Next Block:{' '}
                              <span className="text-white">{intel.recommendedModule.title}</span> (
                              {intel.recommendedDurationMins}m @ {intel.recommendedTime})
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setStudyBlockTitle(intel.recommendedModule.title);
                                setStudyBlockTime(intel.recommendedTime);
                                setStudyBlockDuration(intel.recommendedDurationMins);
                                setMockNotes(intel.recommendedModule.defaultNotes);
                                toast.info(
                                  'Smart Study Block Filled',
                                  `Pre-filled "${intel.recommendedModule.title}" (${intel.recommendedDurationMins}m @ ${intel.recommendedTime}).`
                                );
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 font-bold text-[10px] uppercase cursor-pointer"
                            >
                              Fill Form
                            </button>
                            <button
                              type="button"
                              onClick={() => generateIntelligentStudyBlocks('today')}
                              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-[10px] uppercase cursor-pointer shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                            >
                              ⚡ Auto-Create Today&apos;s Block
                            </button>
                            <button
                              type="button"
                              onClick={() => generateIntelligentStudyBlocks('week-plan')}
                              className="px-3 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-white font-black text-[10px] uppercase cursor-pointer shadow-[0_0_12px_rgba(168,85,247,0.3)]"
                            >
                              📅 +3-Day Smart Plan
                            </button>
                          </div>
                        </div>

                        {/* Active Mock Theory Test Reminder Prompt Bar when any Study Block is awaiting a Mock Result */}
                        {nextPendingMock && (
                          <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2.5">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-black text-amber-300 uppercase block">
                                📝 REMINDER: {intel.pendingMockBlocks.length} Study Block
                                {intel.pendingMockBlocks.length === 1 ? '' : 's'} Awaiting Mock Theory Test Result
                              </span>
                              <span className="text-[11px] text-white font-bold block">
                                Next Up: &ldquo;{nextPendingMock.title}&rdquo; ({nextPendingMock.date} @{' '}
                                {nextPendingMock.scheduledTime || '21:45'}) — Complete 50 MC + 14 Hazard Clips
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  triggerMockTheoryReminder(
                                    nextPendingMock.id,
                                    `Reminder: Complete & log your DVSA Mock Theory Test (Multiple Choice /50 & Hazard Perception /75) for "${nextPendingMock.title}".`
                                  )
                                }
                                className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] uppercase cursor-pointer"
                              >
                                📝 Open Mock Test Prompt & Log Score
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  mobileNotifications.send(
                                    `📝 Reminder: Complete Mock Theory Test (${nextPendingMock.title})`,
                                    `Tap to log your Multiple Choice (/50) & Hazard Perception (/75) mock test scores for "${nextPendingMock.title}".`,
                                    '/icon-192.png',
                                    `mock-remind-${nextPendingMock.id}`,
                                    {
                                      tab: 'driving',
                                      sectionId: `study-block-${nextPendingMock.id}`,
                                      studyBlockId: nextPendingMock.id,
                                      taskId: `task-study-${nextPendingMock.id}`,
                                      taskTitle: nextPendingMock.title,
                                      label: `Mock Theory Test: ${nextPendingMock.title}`,
                                    },
                                    true
                                  );
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 font-bold text-[10px] cursor-pointer"
                              >
                                🔔 Send Push Reminder
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Create Study Block (with optional immediate Mock Test Result) */}
                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-cyan-300 uppercase">
                        1. Schedule / Create Theory Study Block
                      </span>
                      <label className="flex items-center gap-2 text-[11px] text-purple-300 font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeMockOnCreate}
                          onChange={(e) => setIncludeMockOnCreate(e.target.checked)}
                          className="accent-purple-500 cursor-pointer"
                        />
                        <span>Also include DVSA Mock Test Result now</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                          Study Block Topic / Focus
                        </label>
                        <input
                          type="text"
                          value={studyBlockTitle}
                          onChange={(e) => setStudyBlockTitle(e.target.value)}
                          placeholder="e.g., Motorway Rules, Hazard Clips 1-10 & Road Signs..."
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold text-xs focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                          Date & Time
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="date"
                            value={mockDate}
                            onChange={(e) => setMockDate(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-bold text-xs focus:border-cyan-400 focus:outline-none"
                          />
                          <input
                            type="time"
                            value={studyBlockTime}
                            onChange={(e) => setStudyBlockTime(e.target.value)}
                            className="w-24 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-bold text-xs focus:border-cyan-400 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                          Duration (Mins)
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={240}
                          step={5}
                          value={studyBlockDuration}
                          onChange={(e) =>
                            setStudyBlockDuration(
                              Math.max(5, Math.min(240, parseInt(e.target.value, 10) || 30))
                            )
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-cyan-300 font-black text-xs focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Optional Mock Test Scores on Creation */}
                    {includeMockOnCreate && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-800 text-xs">
                        <div>
                          <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                            Multiple Choice (/50) <span className="text-cyan-400">(Pass: 43+)</span>
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={50}
                            value={mockMcScore}
                            onChange={(e) =>
                              setMockMcScore(
                                Math.max(0, Math.min(50, parseInt(e.target.value, 10) || 0))
                              )
                            }
                            className={`w-full bg-slate-950 border rounded-lg px-2.5 py-1.5 font-black text-xs focus:outline-none ${
                              mockMcScore >= 43
                                ? 'border-emerald-500/50 text-emerald-300'
                                : 'border-rose-500/50 text-rose-300'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                            Hazard Perception (/75) <span className="text-cyan-400">(Pass: 44+)</span>
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={75}
                            value={mockHpScore}
                            onChange={(e) =>
                              setMockHpScore(
                                Math.max(0, Math.min(75, parseInt(e.target.value, 10) || 0))
                              )
                            }
                            className={`w-full bg-slate-950 border rounded-lg px-2.5 py-1.5 font-black text-xs focus:outline-none ${
                              mockHpScore >= 44
                                ? 'border-emerald-500/50 text-emerald-300'
                                : 'border-rose-500/50 text-rose-300'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                            Result (Pass / Failed)
                          </label>
                          <select
                            value={mockOverridePass}
                            onChange={(e) =>
                              setMockOverridePass(e.target.value as 'auto' | 'pass' | 'fail')
                            }
                            className={`w-full bg-slate-950 border rounded-lg px-2.5 py-1.5 font-bold text-xs focus:outline-none ${
                              computedPass
                                ? 'border-emerald-500/50 text-emerald-300'
                                : 'border-rose-500/50 text-rose-300'
                            }`}
                          >
                            <option value="auto">
                              Auto ({mockMcScore >= 43 && mockHpScore >= 44 ? 'PASS ✓' : 'FAILED ✗'})
                            </option>
                            <option value="pass">PASSED ✓</option>
                            <option value="fail">FAILED ✗</option>
                          </select>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={mockNotes}
                        onChange={(e) => setMockNotes(e.target.value)}
                        placeholder="Study block notes or weak areas to review (e.g., Stopping distances in rain, clip #4)..."
                        className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs focus:border-cyan-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          addTheoryStudyBlock({
                            title: studyBlockTitle.trim() || 'DVSA Theory Study & Mock Block',
                            date: mockDate,
                            scheduledTime: studyBlockTime,
                            durationMins: studyBlockDuration,
                            studyCompleted: true,
                            includeMockNow: includeMockOnCreate,
                            multipleChoiceScore: includeMockOnCreate ? mockMcScore : undefined,
                            hazardPerceptionScore: includeMockOnCreate ? mockHpScore : undefined,
                            passed: includeMockOnCreate ? computedPass : undefined,
                            notes: mockNotes,
                          });
                          toast.success(
                            includeMockOnCreate
                              ? 'Study Block + Mock Result Logged'
                              : 'Theory Study Block Created',
                            includeMockOnCreate
                              ? `${studyBlockTitle}: ${mockMcScore}/50 MC · ${mockHpScore}/75 HP (${computedPass ? 'PASS' : 'FAIL'})`
                              : `Created "${studyBlockTitle}" (${studyBlockDuration} mins). Click "Update with Mock Result" anytime to attach scores.`
                          );
                          setMockNotes('');
                        }}
                        className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all cursor-pointer shrink-0"
                      >
                        {includeMockOnCreate
                          ? '+ Create Study Block & Log Mock'
                          : '+ Create Study Block'}
                      </button>
                    </div>
                  </div>

                  {/* Study Blocks & Combined Mock Results List */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        2. Logged Study Blocks & Mock Results (Click any Study Block to Update with Mock Result)
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {studyBlocks.length} Total Block{studyBlocks.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    {studyBlocks.length > 0 ? (
                      <div className="space-y-2 max-h-80 overflow-y-auto pr-1 pt-1">
                        {studyBlocks.map((block, idx) => {
                          const isEditingThis = editingBlockId === block.id;
                          const isFocusedBlock =
                            hook.focusedTarget?.studyBlockId === block.id ||
                            hook.focusedTarget?.sectionId === `study-block-${block.id}` ||
                            (hook.focusedTarget?.studyBlockId === 'first-active' &&
                              studyBlocks[0]?.id === block.id);
                          const editComputedPass =
                            editPassOverride === 'auto'
                              ? editMcScore >= 43 && editHpScore >= 44
                              : editPassOverride === 'pass';

                          return (
                            <div
                              key={`${block.id}-${idx}`}
                              id={`study-block-${block.id}`}
                              className={`p-3 rounded-xl border transition-all space-y-2 text-[11px] ${
                                isFocusedBlock
                                  ? 'bg-cyan-950/40 border-cyan-400 ring-2 ring-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.4)]'
                                  : block.mockCompleted
                                  ? block.passed
                                    ? 'bg-emerald-950/20 border-emerald-500/35'
                                    : 'bg-rose-950/20 border-rose-500/35'
                                  : 'bg-slate-900/90 border-cyan-500/30'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => toggleTheoryStudyBlockCompleted(block.id)}
                                    className={`px-2 py-0.5 rounded font-black text-[10px] uppercase cursor-pointer border ${
                                      block.studyCompleted
                                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                                        : 'bg-slate-800 text-slate-400 border-slate-700'
                                    }`}
                                    title="Toggle study block completion"
                                  >
                                    {block.studyCompleted ? '✓ Study Done' : '○ Study Pending'}
                                  </button>

                                  {block.mockCompleted ? (
                                    <span
                                      className={`px-2 py-0.5 rounded font-black text-[10px] uppercase ${
                                        block.passed
                                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                      }`}
                                    >
                                      {block.passed ? '✓ MOCK PASSED' : '✗ MOCK FAILED'}
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded font-bold text-[10px] uppercase bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                      ⏳ Awaiting Mock Result
                                    </span>
                                  )}

                                  <span className="text-white font-black">{block.title}</span>
                                  <span className="text-slate-400 font-mono text-[10px]">
                                    {block.date}
                                    {block.scheduledTime ? ` @ ${block.scheduledTime}` : ''} ·{' '}
                                    {block.durationMins}m
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      mobileNotifications.send(
                                        `📚 Theory Study Block: ${block.title} [${block.scheduledTime || '19:30'}]`,
                                        `Tap this notification to jump straight to "${block.title}" (${block.durationMins}m) and log your Multiple Choice (/50) & Hazard Perception (/75) mock score.`,
                                        '/icon-192.png',
                                        `study-block-alert-${block.id}`,
                                        {
                                          tab: 'driving',
                                          sectionId: `study-block-${block.id}`,
                                          studyBlockId: block.id,
                                          taskId: `task-study-${block.id}`,
                                          taskTitle: block.title,
                                          label: `Theory Study Block: ${block.title}`,
                                        },
                                        true
                                      );
                                    }}
                                    className="px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold cursor-pointer"
                                    title="Send push alert deep-linked directly to this study block"
                                  >
                                    🔔 Push Alert
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isEditingThis) {
                                        setEditingBlockId(null);
                                      } else {
                                        setEditingBlockId(block.id);
                                        setEditMcScore(block.multipleChoiceScore ?? 45);
                                        setEditHpScore(block.hazardPerceptionScore ?? 52);
                                        setEditPassOverride('auto');
                                        setEditNotes(block.notes || '');
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 text-[10px] font-black uppercase cursor-pointer"
                                  >
                                    {isEditingThis
                                      ? 'Cancel'
                                      : block.mockCompleted
                                      ? 'Edit Mock Result'
                                      : '+ Update with Mock Result'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteTheoryStudyBlock(block.id)}
                                    className="text-[10px] text-slate-500 hover:text-rose-400 px-1.5 py-0.5 rounded cursor-pointer"
                                    title="Delete study block & mock entry"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>

                              {/* Mock Score Breakdown Row if Mock Completed */}
                              {block.mockCompleted && (
                                <div className="flex flex-wrap items-center gap-3 text-[11px] pt-1 border-t border-slate-800/60">
                                  <span className="text-slate-300">
                                    Multiple Choice:{' '}
                                    <strong
                                      className={
                                        (block.multipleChoiceScore || 0) >= 43
                                          ? 'text-emerald-300'
                                          : 'text-rose-300'
                                      }
                                    >
                                      {block.multipleChoiceScore}/50
                                    </strong>
                                  </span>
                                  <span className="text-slate-300">
                                    Hazard Perception:{' '}
                                    <strong
                                      className={
                                        (block.hazardPerceptionScore || 0) >= 44
                                          ? 'text-emerald-300'
                                          : 'text-rose-300'
                                      }
                                    >
                                      {block.hazardPerceptionScore}/75
                                    </strong>
                                  </span>
                                  {block.notes && (
                                    <span className="text-slate-400 italic">
                                      — {block.notes}
                                    </span>
                                  )}
                                </div>
                              )}

                              {!block.mockCompleted && block.notes && (
                                <div className="text-[10px] text-slate-400 italic">
                                  Notes: {block.notes}
                                </div>
                              )}

                              {/* Inline Editor to Update Study Block with Mock Result */}
                              {isEditingThis && (
                                <div className="p-3 rounded-xl bg-slate-950 border border-purple-500/50 space-y-2.5 mt-2">
                                  <div className="text-[10px] font-black text-purple-300 uppercase">
                                    Update &quot;{block.title}&quot; with DVSA Mock Test Result
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                                    <div>
                                      <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                                        Multiple Choice (/50)
                                      </label>
                                      <input
                                        type="number"
                                        min={0}
                                        max={50}
                                        value={editMcScore}
                                        onChange={(e) =>
                                          setEditMcScore(
                                            Math.max(
                                              0,
                                              Math.min(50, parseInt(e.target.value, 10) || 0)
                                            )
                                          )
                                        }
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-black text-xs"
                                      />
                                    </div>
                                    <div>
                                      <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                                        Hazard Perception (/75)
                                      </label>
                                      <input
                                        type="number"
                                        min={0}
                                        max={75}
                                        value={editHpScore}
                                        onChange={(e) =>
                                          setEditHpScore(
                                            Math.max(
                                              0,
                                              Math.min(75, parseInt(e.target.value, 10) || 0)
                                            )
                                          )
                                        }
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-black text-xs"
                                      />
                                    </div>
                                    <div>
                                      <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                                        Pass / Failed
                                      </label>
                                      <select
                                        value={editPassOverride}
                                        onChange={(e) =>
                                          setEditPassOverride(
                                            e.target.value as 'auto' | 'pass' | 'fail'
                                          )
                                        }
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold text-xs"
                                      >
                                        <option value="auto">
                                          Auto (
                                          {editMcScore >= 43 && editHpScore >= 44
                                            ? 'PASS ✓'
                                            : 'FAILED ✗'}
                                          )
                                        </option>
                                        <option value="pass">PASSED ✓</option>
                                        <option value="fail">FAILED ✗</option>
                                      </select>
                                    </div>
                                  </div>
                                  <div className="flex flex-col sm:flex-row gap-2">
                                    <input
                                      type="text"
                                      value={editNotes}
                                      onChange={(e) => setEditNotes(e.target.value)}
                                      placeholder="Notes on mock performance..."
                                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateTheoryStudyBlockMockResult(block.id, {
                                          multipleChoiceScore: editMcScore,
                                          hazardPerceptionScore: editHpScore,
                                          passed: editComputedPass,
                                          notes: editNotes,
                                        });
                                        toast.success(
                                          'Study Block Updated with Mock Result',
                                          `${block.title}: ${editMcScore}/50 MC · ${editHpScore}/75 HP (${editComputedPass ? 'PASSED' : 'FAILED'})`
                                        );
                                        setEditingBlockId(null);
                                      }}
                                      className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase cursor-pointer shrink-0"
                                    >
                                      Save Mock Result & Seal Gate
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400 italic pt-1">
                        No study blocks logged yet. Create a Theory Study Block above and update it with your Multiple Choice (/50) and Hazard Perception (/75) mock results!
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Practical Test Management Card */}
            <div className={`p-4 rounded-xl border space-y-3 ${
              state.driving.practicalPassed 
                ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-200' 
                : state.driving.practicalBooked 
                ? 'bg-purple-950/25 border-purple-500/40 text-purple-200' 
                : 'bg-slate-900 border-slate-800 text-slate-300'
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-purple-400 block">Stage 03 & 04</span>
                  <h4 className="text-sm font-black text-white">DVSA Practical Driving Test (Bedford Centre)</h4>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    {state.driving.practicalPassed 
                      ? '✓ PASSED (License Acquired)' 
                      : state.driving.practicalBooked 
                      ? `Booked for ${state.driving.practicalTestDate || 'Upcoming'} at ${state.driving.practicalTestCentre || 'Bedford'}` 
                      : 'Not Booked Yet (Target 20-30 Hrs)'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPracticalModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-white font-bold text-xs uppercase transition-all cursor-pointer shadow-[0_0_12px_rgba(168,85,247,0.3)]"
                >
                  {state.driving.practicalBooked || state.driving.practicalPassed ? 'Manage Practical Test' : 'Book Practical Test'}
                </button>
              </div>

              {state.driving.practicalPassed && state.driving.practicalTestReflection && (
                <div className="p-2.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300">
                  <strong>Practical Reflection ✓:</strong> {state.driving.practicalTestReflection}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
              Centre: Bedford Driving Test Centre (DVSA) · Passing Practical automatically promotes OS to Stage 2 & unlocks Car Search.
            </div>
          </div>
        ) : (
          /* When Practical Test IS Passed */
          <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-emerald-500 space-y-4 flex flex-col justify-between font-mono">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-white text-xs uppercase tracking-wider">
                  DVSA Practical Test Passed · Full UK License Active
                </h3>
              </div>
              <p className="text-[11px] text-slate-300 mb-4">
                Practical driving exam completed and automatic license officially secured. Theory prep and lesson hours logging are archived to maintain focus on cash vehicle acquisition.
              </p>

              <div className="p-4 bg-emerald-950/30 border border-emerald-500/40 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">License Type:</span>
                  <strong className="text-white">UK Category B (Automatic)</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Test Centre:</span>
                  <strong className="text-emerald-300">Bedford DVSA Centre (Passed)</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Status:</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
                    FULL DRIVER LICENSED
                  </span>
                </div>
              </div>
            </div>

            {!isCarAcquired && (
              <div className="pt-3 border-t border-slate-800 text-[11px] text-cyan-300">
                Next Step: Select your automatic vehicle from the Bedford car search above and deploy your cash vault.
              </div>
            )}
          </div>
        )}

        {/* Right Column: Practical Hours Logger (linked to completed lessons) */}
        <div className="space-y-5 flex flex-col">
          {/* Practical Hours Logged - Synced from Completed Lessons */}
          {!isPracticalPassed && (
            <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-purple-500">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono mb-4">
                Practical Lesson Hours Logged (Synced)
              </h3>

              <div className="flex items-center gap-6">
                <div className="w-28 h-28 rounded-full border-4 border-purple-500/40 flex items-center justify-center bg-slate-900 shadow-[inset_0_0_20px_rgba(139,92,246,0.3)] shrink-0 relative">
                  <span className="text-4xl font-black font-mono text-white digital-text-purple">
                    {state.driving.hoursLogged}
                  </span>
                  <span className="absolute bottom-3 text-[9px] font-mono text-purple-300 uppercase">
                    HOURS
                  </span>
                </div>

                <div className="space-y-2 flex-1 font-mono">
                  <span className="text-xs text-slate-300 block font-bold">
                    Target: 20 – 30 Professional Driving Hours
                  </span>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Hours are logged automatically when driving lessons are completed and reflected upon below (Standard: 2 hrs per lesson).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Driving Lesson Booking & Reflection Log Card (Collapsed by default) */}
          {!isPracticalPassed && (
            <div className="hud-panel rounded-2xl border-t-4 border-t-cyan-500 font-mono overflow-hidden">
              <button
                type="button"
                onClick={() => setShowDrivingLessons((v) => !v)}
                className="w-full p-5 flex items-center justify-between gap-2 text-left hover:bg-slate-900/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Calendar className="w-4 h-4 text-cyan-400 shrink-0" />
                  <h3 className="font-bold text-white text-xs uppercase tracking-wider truncate">
                    Driving Lessons & Reflection Log
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] font-bold text-cyan-300">
                    {state.driving.lessons?.length || 0} Logged
                  </span>
                  {showDrivingLessons ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </div>
              </button>

              {showDrivingLessons && (
                <div className="px-5 pb-5 pt-2 border-t border-slate-800 space-y-4">
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Book lesson date, time, and exact hours (standard 2 hrs), then complete reflections upon lesson completion to tally hours.
                  </p>

                  {/* Add Lesson Form with Exact Hours */}
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2.5">
                    <span className="text-[10px] text-slate-300 uppercase font-bold block">Book New Driving Lesson:</span>
                    <input
                      type="text"
                      placeholder="Lesson title / instructor (e.g. Bedford Automatic Lesson w/ Dave)"
                      value={newLessonTitle}
                      onChange={(e) => setNewLessonTitle(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-1">
                        <label className="text-[9px] text-slate-400 block mb-0.5">Date</label>
                        <input
                          type="date"
                          value={newLessonDate}
                          onChange={(e) => setNewLessonDate(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                      <div className="col-span-1">
                        <label className="text-[9px] text-slate-400 block mb-0.5">Time</label>
                        <input
                          type="time"
                          value={newLessonTime}
                          onChange={(e) => setNewLessonTime(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                      <div className="col-span-1">
                        <label className="text-[9px] text-slate-400 block mb-0.5">Hours (Std: 2)</label>
                        <input
                          type="number"
                          min={1}
                          max={6}
                          value={newLessonHours}
                          onChange={(e) => setNewLessonHours(parseInt(e.target.value) || 2)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newLessonTitle.trim()) {
                          toast.warning('Title Required', 'Please enter a lesson title or instructor name.');
                          return;
                        }
                        addDrivingLesson({
                          title: newLessonTitle.trim(),
                          bookedDate: newLessonDate,
                          bookedTime: newLessonTime,
                          hours: newLessonHours,
                        });
                        toast.success('Driving Lesson Booked! ✓', `Scheduled for ${newLessonDate} at ${newLessonTime} (${newLessonHours} hrs).`);
                        setNewLessonTitle('Bedford Automatic Lesson (Manoeuvres)');
                      }}
                      className="w-full py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs rounded-xl uppercase tracking-wider transition-all shadow-[0_0_12px_rgba(6,182,212,0.3)] cursor-pointer"
                    >
                      + Book Driving Lesson & Sync ({newLessonHours} Hrs)
                    </button>
                  </div>

                  {/* Lesson Log History & Reflections */}
                  <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                    {state.driving.lessons && state.driving.lessons.length > 0 ? (
                      state.driving.lessons.map((lesson) => (
                        <div
                          key={lesson.id}
                          className={`p-3 rounded-xl border text-xs transition-all ${
                            lesson.completed
                              ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
                              : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <strong className="text-white block text-xs">{lesson.title}</strong>
                              <span className="text-[10px] text-cyan-300 block mt-0.5">
                                📅 Booked: {lesson.bookedDate} at {lesson.bookedTime}
                              </span>
                              {lesson.completed ? (
                                <div className="mt-1.5 p-2 rounded bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300">
                                  <strong>Reflection ✓:</strong> {lesson.reflectionNotes}
                                </div>
                              ) : (
                                <span className="text-[10px] text-amber-300 font-bold block mt-1">
                                  Status: Lesson Booked (Pending Completion & Reflection)
                                </span>
                              )}
                            </div>

                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => deleteDrivingLesson(lesson.id)}
                                className="text-[10px] text-slate-500 hover:text-rose-400 font-bold px-1"
                              >
                                ✕
                              </button>
                            </div>
                          </div>

                          {!lesson.completed && (
                            <div className="mt-2.5 pt-2 border-t border-slate-800 space-y-2">
                              {reflectingLessonId === lesson.id ? (
                                <div className="space-y-1.5">
                                  <textarea
                                    placeholder="Complete lesson reflection (e.g. Mastered reverse bay park & mirror-signal-manoeuvre checks)..."
                                    value={reflectionInput}
                                    onChange={(e) => setReflectionInput(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                                    rows={2}
                                  />
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        completeDrivingLesson(lesson.id, reflectionInput);
                                        setReflectingLessonId(null);
                                        setReflectionInput('');
                                        toast.success('Lesson Completed & Reflected! ✓', 'Logged in driving analytics.');
                                      }}
                                      className="flex-1 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded text-[10px] uppercase"
                                    >
                                      Save & Complete ✓
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setReflectingLessonId(null)}
                                      className="py-1.5 px-2.5 bg-slate-800 text-slate-300 rounded text-[10px]"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReflectingLessonId(lesson.id);
                                    setReflectionInput(lesson.reflectionNotes || '');
                                  }}
                                  className="w-full py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-300 rounded-lg font-bold text-[10px] uppercase flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <CheckSquare className="w-3.5 h-3.5" />
                                  <span>Check Off & Complete Reflection</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="p-3 text-slate-500 text-center text-xs">No driving lessons booked yet. Add your first lesson above.</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Personal Car Vault Pot (£3,000 Target) - Shown until car is acquired */}
          {!isCarAcquired ? (
            <div
              id="mobility-car-vault"
              className={`hud-panel rounded-2xl p-5 border-t-4 flex-1 flex flex-col justify-between transition-all ${
                finances.carVaultExcluded
                  ? 'border-t-slate-700 bg-slate-950/80'
                  : 'border-t-cyan-500 bg-slate-900/90 shadow-[0_0_20px_rgba(6,182,212,0.15)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Car className="w-4 h-4 text-cyan-400" />
                    <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
                      Personal Car Vault (£3k Target)
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      togglePersonalCarVault();
                      toast.info(
                        finances.carVaultExcluded ? 'Car Vault Activated' : 'Car Vault Paused',
                        finances.carVaultExcluded
                          ? `Allocating £${finances.carVaultPersonalWeekly}/wk from Personal Account.`
                          : 'Excluded Car Vault contribution from personal outgoings.'
                      );
                    }}
                    className={`text-[9px] font-mono font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                      finances.carVaultExcluded
                        ? 'bg-slate-900 text-slate-400 border-slate-700 hover:border-slate-600'
                        : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/30'
                    }`}
                  >
                    {finances.carVaultExcluded ? 'PAUSED / EXCLUDED' : '✓ ACTIVE IN PERSONAL'}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 font-mono mb-4">
                  Dedicated personal savings pot funded 100% out of personal account money (0% joint). Include in or exclude from personal bills as needed.
                </p>

                {/* Balance Display & Progress Bar */}
                <div className="p-4 bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-cyan-500/30 shadow-[0_0_20px_rgba(6,182,212,0.12)] mb-4 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-mono text-slate-300 font-bold uppercase">
                      Car Vault Balance:
                    </span>
                    <span className="text-2xl sm:text-3xl font-black font-mono text-cyan-400">
                      £{finances.carVaultBalance.toLocaleString()}
                      <span className="text-xs text-slate-400 font-normal"> / £{finances.carVaultTarget.toLocaleString()}</span>
                    </span>
                  </div>

                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-cyan-400 h-full rounded-full transition-all duration-300"
                      style={{ width: `${finances.carVaultPct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-1">
                    <span>Progress: {finances.carVaultPct.toFixed(1)}%</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => adjustCarVaultDelta(-50)}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]"
                      >
                        -£50
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustCarVaultDelta(50)}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-[10px]"
                      >
                        +£50
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustCarVaultDelta(100)}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-[10px]"
                      >
                        +£100
                      </button>
                    </div>
                  </div>
                </div>

                {/* Weekly Allocation & Banking Controls */}
                <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 space-y-2 mb-3">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">Personal Contribution:</span>
                    <span className="text-cyan-300 font-bold">
                      {finances.carVaultExcluded
                        ? '£0/wk (Paused)'
                        : `£${finances.carVaultPersonalWeekly}/wk (Personal Bills)`}
                    </span>
                  </div>
                  {!finances.carVaultExcluded && (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updatePersonalCarVaultWeekly(
                              Math.max(0, finances.carVaultPersonalWeekly - 5)
                            )
                          }
                          className="px-2 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded text-[10px] text-slate-300"
                        >
                          -£5
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updatePersonalCarVaultWeekly(finances.carVaultPersonalWeekly + 5)
                          }
                          className="px-2 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded text-[10px] text-cyan-300 font-bold"
                        >
                          +£5
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          bankPersonalCarVaultWeekly();
                          toast.success(
                            'Personal Car Vault Banked',
                            `Added +£${finances.carVaultPersonalWeekly} to Car Vault from Personal Account.`
                          );
                        }}
                        className="py-1 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[10px] font-bold flex items-center gap-1 transition-all"
                      >
                        <Plus className="w-3 h-3 text-cyan-300" />
                        <span>Bank Week (+£{finances.carVaultPersonalWeekly})</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 mt-2 font-mono text-[10px]">
                <div className="flex justify-between items-center w-full sm:w-auto gap-4 text-cyan-400">
                  <span>Target: £3,000 Outright</span>
                  <span>100% Personal Account</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const prompt = `Conduct a Personal Car Vault analysis for Cameron Wingrove in Synergy System:
• Current Car Vault Balance: £${finances.carVaultBalance.toLocaleString()} (Target: £${finances.carVaultTarget.toLocaleString()} outright purchase from personal pot)
• Personal Weekly Allocation: £${finances.carVaultPersonalWeekly}/wk (${finances.carVaultExcluded ? 'PAUSED' : 'ACTIVE IN PERSONAL BILLS'})
• Joint Account Impact: £0 (100% separate from Joint Account & Emergency Fund)
• Automatic Practical Test: ${state.driving.practicalPassed ? 'PASSED' : `${state.driving.hoursLogged}/30 Hours logged`}

Please analyze:
1. Weeks remaining to reach the full £3,000 cash vehicle purchase buffer.
2. Fuel vs insurance running costs breakdown for 00:30 AMXL night shift commute in Bedford.
3. Test-drive checklist and inspection verification for Bedford automatic cars.`;
                    sendToCoach(prompt);
                    toast.success('Analyzing Car Vault with AI Bot', 'Navigating to AI Chat with car vault status...');
                  }}
                  className="w-full sm:w-auto py-1.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Analyse with AI Bot</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-emerald-500 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
                    Car Vault Deployed · Outright Ownership
                  </h3>
                </div>
                <p className="text-[11px] text-slate-400 font-mono mb-4">
                  100% cash vehicle acquired without finance payments or debt encumbrance.
                </p>

                <div className="p-4 bg-slate-900/90 rounded-xl border border-emerald-500/40 font-mono text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Vault Deployed:</span>
                    <strong className="text-emerald-400">£3,000.00 (Cash Outright)</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Monthly Car Finance:</span>
                    <strong className="text-white">£0.00 / mo (Debt-Free)</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Status:</span>
                    <span className="text-emerald-300 font-bold">100% Outright Asset</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 text-[10px] font-mono text-emerald-400">
                Vehicle secured. Ready for property viewings & commute optimization.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Theory Test Management Modal */}
      {theoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 font-mono">
          <div className="bg-slate-900 border border-cyan-500/50 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-[0_0_30px_rgba(6,182,212,0.2)]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Car className="w-4 h-4 text-cyan-400" />
                DVSA Theory Test Management
              </h3>
              <button
                onClick={() => setTheoryModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Test Date</label>
                <input
                  type="date"
                  value={theoryDate}
                  onChange={(e) => setTheoryDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Test Centre</label>
                <input
                  type="text"
                  value={theoryCentre}
                  onChange={(e) => setTheoryCentre(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Test Status</label>
                <select
                  value={theoryResult}
                  onChange={(e) => setTheoryResult(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value="pending">
                    {theoryDate ? `📅 Booked for ${theoryDate} (Scheduled)` : '📅 Booked / Scheduled'}
                  </option>
                  <option value="pass">✓ Passed (95%+)</option>
                  <option value="fail">✗ Retake Needed</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Reflection & Revision Notes</label>
                <textarea
                  value={theoryReflection}
                  onChange={(e) => setTheoryReflection(e.target.value)}
                  placeholder="Record hazard perception scores, mock test results, or review notes..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const passed = theoryResult === 'pass';
                  updateTheoryTest({
                    booked: true,
                    passed,
                    testDate: theoryDate,
                    testCentre: theoryCentre,
                    result: theoryResult === 'pending' ? null : theoryResult,
                    reflection: theoryReflection,
                  });
                  setTheoryModalOpen(false);
                  toast.success(
                    'Theory Test Saved! ✓',
                    passed
                      ? 'Theory Test marked PASSED & synced with Execution System!'
                      : `Theory Test booked for ${theoryDate} at ${theoryCentre}.`
                  );
                }}
                className="flex-1 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-xl uppercase text-xs tracking-wider transition-all"
              >
                Save & Sync Theory Test
              </button>
              <button
                type="button"
                onClick={() => setTheoryModalOpen(false)}
                className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Practical Test Management Modal */}
      {practicalModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 font-mono">
          <div className="bg-slate-900 border border-purple-500/50 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-[0_0_30px_rgba(168,85,247,0.2)]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Car className="w-4 h-4 text-purple-400" />
                DVSA Practical Test Management
              </h3>
              <button
                onClick={() => setPracticalModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Test Date</label>
                <input
                  type="date"
                  value={practicalDate}
                  onChange={(e) => setPracticalDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-purple-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Test Centre</label>
                <input
                  type="text"
                  value={practicalCentre}
                  onChange={(e) => setPracticalCentre(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-purple-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Result Status</label>
                <select
                  value={practicalResult}
                  onChange={(e) => setPracticalResult(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-purple-400 focus:outline-none"
                >
                  <option value="pending">Booked / Pending Result</option>
                  <option value="pass">Passed (✓ Full License Acquired)</option>
                  <option value="fail">Failed (✗)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Examiner & Drive Reflection</label>
                <textarea
                  value={practicalReflection}
                  onChange={(e) => setPracticalReflection(e.target.value)}
                  placeholder="Record examiner debrief, driving faults, or pass reflections..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white focus:border-purple-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const passed = practicalResult === 'pass';
                  updatePracticalTest({
                    booked: true,
                    passed,
                    testDate: practicalDate,
                    testCentre: practicalCentre,
                    result: practicalResult === 'pending' ? null : practicalResult,
                    reflection: practicalReflection,
                  });
                  setPracticalModalOpen(false);
                  toast.success('Practical Test Updated! ✓', passed ? 'Full UK License Secured & Stage 2 Unlocked!' : 'Details saved.');
                }}
                className="flex-1 py-2.5 bg-purple-500 hover:bg-purple-400 text-slate-950 font-black rounded-xl uppercase text-xs tracking-wider transition-all"
              >
                Save & Sync Practical Test
              </button>
              <button
                type="button"
                onClick={() => setPracticalModalOpen(false)}
                className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

