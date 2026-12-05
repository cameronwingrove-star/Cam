import React, { useState } from 'react';
import {
  Heart,
  Dumbbell,
  Apple,
  Plus,
  Send,
  Loader2,
  CheckCircle2,
  Zap,
  Trash2,
  Clock,
  Activity,
  Bell,
  Droplets,
  Calendar,
  Sun,
  Moon,
  BarChart2,
  ShieldCheck,
  Sparkles,
  Play,
  RotateCcw,
  Bot,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  AppStateHook,
  getTodayDateKey,
  getShiftWeekDays,
  isShiftDayOfWeek,
} from '../../state/useAppState';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import { useToast } from '../toast/ToastContext';
import { MicroWorkoutItem, MealCategory } from '../../types';
import { MotionSensorHub } from '../health/MotionSensorHub';
import { Footprints, History } from 'lucide-react';
import { WORKOUT_PROTOCOLS, WorkoutProtocol } from '../../data/workoutProtocols';
import { WorkoutRunnerModal } from '../health/WorkoutRunnerModal';

import { CircadianHub } from '../health/CircadianHub';

interface Props {
  hook: AppStateHook;
}

const MACRO_TAGS = [
  'High Protein',
  'Complex Carbs',
  'Micronutrients/Veg',
  'Hydration/Electrolytes',
  'Healthy Fats',
  'Social/Treat',
];

export const HealthTab: React.FC<Props> = ({ hook }) => {
  const {
    state,
    toggleDietGate,
    logDailyNutritionGates,
    toggleDailyShiftVector,
    incrementVilpa,
    logWater,
    logMealEntry,
    syncStepData,
    deleteMealEntry,
    logMicroWorkout,
    deleteMicroWorkout,
    deleteDailyNutritionLog,
    runNotificationEvaluation,
    sendToCoach,
  } = hook;
  const toast = useToast();

  const todayKey = getTodayDateKey();
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const shiftWeekDays = getShiftWeekDays(weekOffset, state.workDayOverride, state.dayOverrides);
  const [selectedShiftDateKey, setSelectedShiftDateKey] = useState<string>(todayKey);
  const [showSevenDayChecks, setShowSevenDayChecks] = useState<boolean>(false);

  const selectedDayObj = shiftWeekDays.find((d) => d.dateKey === selectedShiftDateKey);
  const selectedDayOverride: 'auto' | 'work-day' | 'day-off' =
    selectedDayObj?.overrideMode ||
    state.dayOverrides?.[selectedShiftDateKey] ||
    (selectedShiftDateKey === todayKey ? state.workDayOverride : 'auto') ||
    'auto';
  const isSelectedShiftDay = selectedDayObj
    ? selectedDayObj.isShiftDay
    : isShiftDayOfWeek(
        new Date(selectedShiftDateKey + 'T12:00:00'),
        state.workDayOverride,
        state.dayOverrides
      );

  const [activeSubTab, setActiveSubTab] = useState<'workouts' | 'nutrition' | 'vilpa' | 'steps' | 'alerts'>('nutrition');

  // Automatically switch Health sub-tab when a system tray notification deep-links here
  React.useEffect(() => {
    if (hook.focusedTarget?.tab === 'health' && hook.focusedTarget.subTab) {
      const st = hook.focusedTarget.subTab;
      if (st === 'workouts' || st === 'nutrition' || st === 'vilpa' || st === 'steps' || st === 'alerts') {
        setActiveSubTab(st);
      }
    }
  }, [hook.focusedTarget]);

  // Custom Workout Logger State
  const [workoutName, setWorkoutName] = useState<string>('');
  const [workoutCategory, setWorkoutCategory] = useState<MicroWorkoutItem['category']>('strength');
  const [workoutMinutes, setWorkoutMinutes] = useState<number>(10);
  const [workoutSets, setWorkoutSets] = useState<number>(3);
  const [workoutReps, setWorkoutReps] = useState<number>(12);
  const [workoutNotes, setWorkoutNotes] = useState<string>('');
  const [workoutIntensity, setWorkoutIntensity] = useState<string>('');
  const [workoutDistance, setWorkoutDistance] = useState<string>('');
  const [workoutDate, setWorkoutDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [isCustomOpen, setIsCustomOpen] = useState<boolean>(false);
  const [activeWorkoutProtocol, setActiveWorkoutProtocol] = useState<WorkoutProtocol | null>(null);

  // Daily Nutrition Gate Check-In State
  const [gateDayType, setGateDayType] = useState<'shift-day' | 'day-off'>(
    isSelectedShiftDay ? 'shift-day' : 'day-off'
  );
  const [gateNotes, setGateNotes] = useState<string>('');

  // Meal & Snack Logger States (Supports both Standard Shift Days & Days Off)
  const [mealDayType, setMealDayType] = useState<'shift-day' | 'day-off'>(
    isSelectedShiftDay ? 'shift-day' : 'day-off'
  );
  const [mealInput, setMealInput] = useState<string>('');
  const [mealCategory, setMealCategory] = useState<MealCategory>(
    isSelectedShiftDay ? 'on-shift-snack' : 'off-lunch'
  );
  const [selectedMacroTags, setSelectedMacroTags] = useState<string[]>(['High Protein', 'Complex Carbs']);
  const [mealFilter, setMealFilter] = useState<'all' | 'shift-day' | 'day-off'>('all');

  // Keep gateDayType, mealDayType, and mealCategory synchronized when workDayOverride, dayOverrides, or selectedShiftDateKey changes
  React.useEffect(() => {
    const mode: 'shift-day' | 'day-off' = isSelectedShiftDay ? 'shift-day' : 'day-off';
    setGateDayType(mode);
    setMealDayType(mode);
    setMealCategory(mode === 'shift-day' ? 'on-shift-snack' : 'off-lunch');
  }, [state.workDayOverride, state.dayOverrides, selectedShiftDateKey, isSelectedShiftDay]);

  const [planToAnalyze, setPlanToAnalyze] = useState<string>('');
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [todayAiAnalysis, setTodayAiAnalysis] = useState<string>('');
  const [isAnalyzingToday, setIsAnalyzingToday] = useState<boolean>(false);

  // Quick Micro-Workout Presets
  const quickPresets: {
    name: string;
    category: MicroWorkoutItem['category'];
    durationMinutes: number;
    sets: number;
    reps: number;
    calories: number;
    notes: string;
    protocolKey?: string;
  }[] = [
    {
      name: '3x15 Wall or Floor Pushups',
      category: 'strength',
      durationMinutes: 5,
      sets: 3,
      reps: 15,
      calories: 45,
      notes: 'Chest, shoulders, and triceps activation',
      protocolKey: 'pushups-preset',
    },
    {
      name: '5-Min Post-Shift Lower Back Decompression',
      category: 'decompression',
      durationMinutes: 5,
      sets: 1,
      reps: 4,
      calories: 25,
      notes: "Child's pose, cat-cow, seated hamstring stretch",
      protocolKey: 'v5-decomp',
    },
    {
      name: '3x20 Bodyweight Squats & Calf Raises',
      category: 'strength',
      durationMinutes: 6,
      sets: 3,
      reps: 20,
      calories: 55,
      notes: 'Lower body resilience for shift endurance',
      protocolKey: 'squats-preset',
    },
    {
      name: '2-Min Core Plank & Vacuum Sequence',
      category: 'strength',
      durationMinutes: 3,
      sets: 3,
      reps: 30,
      calories: 20,
      notes: 'Deep transverse abdominis bracing',
      protocolKey: 'v5-micro',
    },
    {
      name: '10-Min Brisk Post-Shift Recovery Walk',
      category: 'cardio',
      durationMinutes: 10,
      sets: 1,
      reps: 1,
      calories: 60,
      notes: 'Gentle aerobic blood flow and cortisol reduction',
      protocolKey: 'walk-preset',
    },
    {
      name: 'Warehouse Staircase Intervals (VILPA)',
      category: 'vilpa',
      durationMinutes: 4,
      sets: 4,
      reps: 16,
      calories: 50,
      notes: 'AMXL stairs during shift pause',
      protocolKey: 'v5-vilpa',
    },
  ];

  const handleLogPreset = (preset: typeof quickPresets[0]) => {
    logMicroWorkout({
      name: preset.name,
      category: preset.category,
      durationMinutes: preset.durationMinutes,
      sets: preset.sets,
      reps: preset.reps,
      calories: preset.calories,
      notes: preset.notes,
    });
    toast.success('Micro-Workout Logged', `Logged "${preset.name}" (+${preset.calories} kcal) & updated Vector 05 daily check.`);
  };

  const handleCustomWorkoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workoutName.trim()) return;

    const compiledNotes = [
      workoutIntensity ? `Intensity: ${workoutIntensity}` : '',
      workoutDistance ? `Distance: ${workoutDistance}` : '',
      workoutNotes,
    ]
      .filter(Boolean)
      .join(' | ');

    const estCals = Math.max(15, workoutMinutes * 6 + (workoutCategory === 'strength' ? workoutSets * workoutReps * 0.15 : 25));
    logMicroWorkout({
      name: workoutName.trim(),
      category: workoutCategory,
      durationMinutes: Number(workoutMinutes) || 5,
      sets: workoutCategory === 'strength' ? Number(workoutSets) || 1 : 1,
      reps: workoutCategory === 'strength' ? Number(workoutReps) || 10 : 1,
      calories: Math.round(estCals),
      notes: compiledNotes || undefined,
    }, workoutDate);

    toast.success('Micro-Workout Logged', `Recorded "${workoutName.trim()}" for ${workoutDate}.`);
    setWorkoutName('');
    setWorkoutNotes('');
    setWorkoutIntensity('');
    setWorkoutDistance('');
    setIsCustomOpen(false);
  };

  const toggleMacroTag = (tag: string) => {
    setSelectedMacroTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleLogMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealInput.trim()) return;
    const item = mealInput.trim();
    logMealEntry(item, mealCategory, mealDayType, selectedMacroTags, selectedShiftDateKey);
    setMealInput('');
    toast.success(
      `Logged (${mealDayType === 'shift-day' ? 'Shift Day' : 'Day Off'})`,
      `Recorded for ${selectedShiftDateKey === todayKey ? 'Today' : selectedShiftDateKey}: "${item.length > 35 ? item.substring(0, 35) + '...' : item}"`
    );
  };

  const handleLockDailyNutritionGates = () => {
    logDailyNutritionGates(
      gateDayType,
      gateNotes.trim() ||
        `Daily ${gateDayType === 'shift-day' ? 'Shift' : 'Day-Off'} nutrition gates verified (${
          [activeDayShiftCheck.v4_m1, activeDayShiftCheck.v4_m2, activeDayShiftCheck.v4_m3].filter(Boolean).length
        }/3 gates, ${(selectedShiftDateKey === todayKey ? state.waterGlasses : 8) * 0.25}L water).`,
      selectedShiftDateKey
    );
    setGateNotes('');
    toast.success(
      'Daily Nutrition Gates Logged!',
      `Saved ${selectedShiftDateKey === todayKey ? "today's" : selectedShiftDateKey + "'s"} adherence check into your Daily Nutrition History.`
    );
  };

  // Balanced Diet Analysis Calculation across Shift Days & Days Off
  const allMeals = state.mealLogs || [];
  const shiftDayMeals = allMeals.filter((m) => (m.dayType || 'shift-day') === 'shift-day');
  const dayOffMeals = allMeals.filter((m) => m.dayType === 'day-off');

  const countTag = (tag: string) =>
    allMeals.filter((m) => m.macroTags?.includes(tag) || m.entry.toLowerCase().includes(tag.split('/')[0].toLowerCase())).length;

  const proteinCount = countTag('High Protein') + allMeals.filter((m) => /protein|chicken|whey|yogurt|eggs|salmon|tuna|beef/i.test(m.entry)).length;
  const carbCount = countTag('Complex Carbs') + allMeals.filter((m) => /oats|rice|potato|wrap|whole|pasta|quinoa/i.test(m.entry)).length;
  const vegCount = countTag('Micronutrients/Veg') + allMeals.filter((m) => /berries|spinach|salad|veg|avocado|fruit|greens|almonds/i.test(m.entry)).length;

  const gatesPassedToday = [state.dietGates.m1, state.dietGates.m2, state.dietGates.m3].filter(Boolean).length;
  const bothDayTypesLogged = shiftDayMeals.length > 0 && dayOffMeals.length > 0;
  const balancedDietScore = Math.min(
    100,
    Math.round(
      gatesPassedToday * 15 +
        (bothDayTypesLogged ? 25 : 10) +
        Math.min(30, (proteinCount + carbCount + vegCount) * 4)
    )
  );

  const handleAnalyze = () => {
    const summaryContext =
      planToAnalyze.trim() ||
      `Shift Day Meals (${shiftDayMeals.length}): ${shiftDayMeals.map((m) => m.entry).join('; ')}. Day-Off Meals (${dayOffMeals.length}): ${dayOffMeals.map((m) => m.entry).join('; ')}.`;

    const prompt = `Gemini, please conduct a comprehensive, forensic nutritional analysis for my life System. 
I work manual warehouse/logistics night shifts (Mon-Thu, 01:00 AM to 11:30 AM) and have rest days (Fri-Sun).

**Context**: ${summaryContext}

**Operational Audit Directives**:
1. Analyze Macro Breakdown & Caloric Partitioning based on these meals.
2. Evaluate Shift-Day vs. Day-Off Metabolic Impact and recovery consistency.
3. Audit Gate Adherence and identify any 'takeaway relapse' risks.
4. Provide 3 precision recommendations for the upcoming week to optimize energy and fat loss.`;

    sendToCoach(prompt);
    toast.success('Analyzing Nutrition with Gemini Bot', 'Opened forensic chat with balanced diet audit...');
  };

  const handleAnalyzeTodayNutrition = (targetDateKey = selectedShiftDateKey || todayKey) => {
    const targetMeals = allMeals.filter(
      (m) =>
        m.date === targetDateKey ||
        m.dateKey === targetDateKey
    );

    const mealContext =
      targetMeals.length > 0
        ? targetMeals.map((m) => `[${m.category || 'meal'}]: ${m.entry} (${(m.macroTags || []).join(', ')})`).join('; ')
        : 'No specific meals logged yet for this day. Adherence gates only.';

    const isTargetShiftDay = targetDateKey === todayKey ? isSelectedShiftDay : true;
    const prompt = `Gemini, please conduct a comprehensive, forensic nutritional analysis for ${
      targetDateKey === todayKey ? 'TODAY' : targetDateKey
    } (${isTargetShiftDay ? 'Standard Shift Day' : 'Day Off'}).
Logged Meals (${targetMeals.length}): ${mealContext}.
Daily Shift Gates: M1 Pre-Shift High Protein = ${activeDayShiftCheck.v4_m1 ? 'SEALED' : 'PENDING'}, M2 On-Shift Clean Fuel = ${
      activeDayShiftCheck.v4_m2 ? 'SEALED' : 'PENDING'
    }, M3 Post-Shift Recovery = ${activeDayShiftCheck.v4_m3 ? 'SEALED' : 'PENDING'}.
Hydration: ${(state.waterGlasses * 0.25).toFixed(2)}L (${state.waterGlasses}/10 glasses).

**Audit Directives**:
1. Evaluate macro quality (protein, complex carbs, micronutrients, healthy fats) for this specific window.
2. Stress-test shift stamina sustainability and zero-takeaway compliance.
3. Provide 3 immediate tactical adjustments for today to optimize biological synchronization.`;

    sendToCoach(prompt);
    toast.success("Today's Nutrition Audit", `Opening forensic chat for ${targetDateKey === todayKey ? "today's" : targetDateKey + "'s"} log.`);
  };

  const handleTriggerAlertsTest = () => {
    const res = runNotificationEvaluation((notif) => {
      toast.alert(notif.title, notif.body);
    });
    toast.info('Triggers Evaluated', res.summary);
  };

  // Aggregated workout statistics
  const microList = state.microWorkouts || [];
  const totalMicroMinutes = microList.reduce((acc, cur) => acc + (cur.durationMinutes || 0), 0);
  const totalMicroCalories = microList.reduce((acc, cur) => acc + (cur.calories || 0), 0);

  const activeDayShiftCheck = state.dailyShiftVectors?.[selectedShiftDateKey] || {
    dateKey: selectedShiftDateKey,
    dayLabel: 'Shift',
    isShiftDay: true,
    v4_m1: selectedShiftDateKey === todayKey ? state.dietGates.m1 : false,
    v4_m2: selectedShiftDateKey === todayKey ? state.dietGates.m2 : false,
    v4_m3: selectedShiftDateKey === todayKey ? state.dietGates.m3 : false,
    v5_decomp: false,
    v5_vilpa: false,
    v5_micro: false,
  };

  const filteredMeals = allMeals.filter((m) => {
    if (mealFilter === 'all') return true;
    return (m.dayType || 'shift-day') === mealFilter;
  });

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-6 pb-8 animate-fade-in">
      {/* Header with Sub-tab Navigation */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase flex items-center gap-2">
            <Heart className="w-6 h-6 text-emerald-400 shrink-0" />
            <span>Physiology, Daily Shift Vectors & Balanced Nutrition</span>
          </h2>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Daily shift checks for Vector 04 & Vector 05, daily nutrition adherence logs, and Shift Day vs. Day Off diet analysis.
          </p>
        </div>

        {/* Sub-tab pills */}
        <div className="flex flex-wrap bg-slate-900 p-1 rounded-xl border border-slate-800 font-mono text-xs gap-1">
          <button
            onClick={() => {
              mobileAudio.click();
              mobileHaptics.tap();
              setActiveSubTab('nutrition');
            }}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'nutrition'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Apple className="w-3.5 h-3.5" />
            <span>Daily Nutrition & Diet Balance</span>
          </button>

          <button
            onClick={() => {
              mobileAudio.click();
              mobileHaptics.tap();
              setActiveSubTab('workouts');
            }}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'workouts'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Dumbbell className="w-3.5 h-3.5" />
            <span>Micro-Workouts & V05</span>
          </button>

          <button
            onClick={() => {
              mobileAudio.click();
              mobileHaptics.tap();
              setActiveSubTab('vilpa');
            }}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'vilpa'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>VILPA & Hydration</span>
          </button>

          <button
            onClick={() => {
              mobileAudio.click();
              mobileHaptics.tap();
              setActiveSubTab('steps');
            }}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'steps'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Footprints className="w-3.5 h-3.5" />
            <span>Steps & Gait Analytics</span>
          </button>

          <button
            onClick={() => {
              mobileAudio.click();
              mobileHaptics.tap();
              setActiveSubTab('alerts');
            }}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'alerts'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Push Triggers</span>
          </button>
        </div>
      </div>

      <MotionSensorHub hook={hook} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <CircadianHub hook={hook} />
        <div className="hud-panel rounded-2xl p-6 border-t-4 border-t-cyan-500 space-y-4 font-mono">
           <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400">
                <BarChart2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm uppercase tracking-wider">Metabolic Synchronicity</h3>
                <p className="text-[10px] text-slate-400">Biological alignment score based on nutrition vs shift cycle.</p>
              </div>
           </div>
           
           <div className="flex items-center justify-center py-4">
              <div className="relative w-32 h-32">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-800" />
                  <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" strokeDasharray={364} strokeDashoffset={364 - (364 * balancedDietScore) / 100} className="text-emerald-500 transition-all duration-1000" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-white">{balancedDietScore}%</span>
                  <span className="text-[8px] text-slate-500 uppercase font-bold">SYNC SCORE</span>
                </div>
              </div>
           </div>

           <div className="space-y-2">
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-400 uppercase">Protein Saturation:</span>
                <span className="text-emerald-400 font-bold">{Math.min(100, proteinCount * 10)}%</span>
              </div>
              <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, proteinCount * 10)}%` }} />
              </div>
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-400 uppercase">Micronutrient Density:</span>
                <span className="text-cyan-400 font-bold">{Math.min(100, vegCount * 12)}%</span>
              </div>
              <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-cyan-500" style={{ width: `${Math.min(100, vegCount * 12)}%` }} />
              </div>
           </div>
        </div>
      </div>

      {/* SHIFT & CYCLE MODE SWITCHER CARD */}
      <div className="p-4 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-emerald-500/30 rounded-2xl space-y-3 font-mono text-xs shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Moon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-white font-bold text-sm tracking-wide flex items-center gap-2 flex-wrap">
                <span>
                  Shift & Cycle Mode Switcher ({selectedShiftDateKey === todayKey ? 'Today' : selectedDayObj?.dayShort || selectedShiftDateKey})
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] uppercase font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {selectedDayOverride === 'work-day'
                    ? `${selectedDayObj?.dayShort || 'Day'} Override: Shift`
                    : selectedDayOverride === 'day-off'
                    ? `${selectedDayObj?.dayShort || 'Day'} Override: Day Off`
                    : `${selectedDayObj?.dayShort || 'Day'}: Auto Calendar (${isSelectedShiftDay ? 'Shift' : 'Day Off'})`}
                </span>
              </h3>
              <p className="text-slate-400 text-[11px] mt-0.5">
                Override only {selectedShiftDateKey === todayKey ? `today (${todayKey})` : `selected day (${selectedDayObj?.dateFormatted || selectedShiftDateKey})`} without changing the rest of the week.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800 self-stretch sm:self-auto justify-center">
            <button
              onClick={() => {
                hook.setWorkDayOverride('work-day', selectedShiftDateKey);
                toast.success(
                  `Night Shift Set for ${selectedShiftDateKey === todayKey ? 'Today' : selectedDayObj?.dayShort || selectedShiftDateKey}`,
                  `Switched ${selectedShiftDateKey} & its Vector 4/5 daily checks to Night Shift mode (other days unchanged).`
                );
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                selectedDayOverride === 'work-day'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Night Shift Cycle</span>
            </button>

            <button
              onClick={() => {
                hook.setWorkDayOverride('day-off', selectedShiftDateKey);
                toast.success(
                  `Day Off Set for ${selectedShiftDateKey === todayKey ? 'Today' : selectedDayObj?.dayShort || selectedShiftDateKey}`,
                  `Switched ${selectedShiftDateKey} & its Vector 4/5 daily checks to Day-Off mode (other days unchanged).`
                );
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                selectedDayOverride === 'day-off'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Day/Weekend Off</span>
            </button>

            <button
              onClick={() => {
                hook.setWorkDayOverride('auto', selectedShiftDateKey);
                toast.info(
                  `Auto Calendar Restored for ${selectedShiftDateKey === todayKey ? 'Today' : selectedDayObj?.dayShort || selectedShiftDateKey}`,
                  'Following standard Mon-Thu shift vs Fri-Sun off for this day.'
                );
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                selectedDayOverride === 'auto'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Auto (Calendar)</span>
            </button>
          </div>
        </div>
      </div>

      {/* VECTOR 04 & VECTOR 05 DAILY SHIFT / DAY-OFF TRACKER BAR (Collapsed by default) */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl font-mono text-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSevenDayChecks((v) => !v)}
          className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-900/60 transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded border ${
                  isSelectedShiftDay
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                }`}
              >
                {selectedDayOverride === 'day-off'
                  ? `DAY-OFF CHECKS`
                  : selectedDayOverride === 'work-day'
                  ? `SHIFT CHECKS`
                  : isSelectedShiftDay
                  ? '7-DAY SHIFT CHECKS'
                  : '7-DAY DAY-OFF CHECKS'}
              </span>
              <span className="text-[11px] font-bold text-white truncate">
                Vector 04 & Vector 05 Weekly Check Strip ({selectedShiftDateKey === todayKey ? 'Today' : selectedShiftDateKey})
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              Expand to inspect or backfill Mon–Sun shift nutrition & conditioning checks.
            </p>
          </div>
          {showSevenDayChecks ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {showSevenDayChecks && (
          <div className="px-4 pb-4 pt-2 border-t border-slate-800 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800/70">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    mobileAudio.click();
                    setWeekOffset(prev => prev - 1);
                  }}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700"
                >
                  ← Prev Week
                </button>
                {weekOffset !== 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      mobileAudio.click();
                      setWeekOffset(0);
                    }}
                    className="px-2 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 transition-colors border border-cyan-500/40 font-bold"
                  >
                    Current Week
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    mobileAudio.click();
                    setWeekOffset(prev => prev + 1);
                  }}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700"
                >
                  Next Week →
                </button>
              </div>
              <span className="text-[10px] text-cyan-300 font-bold">
                Selected: {selectedShiftDateKey === todayKey ? `TODAY (${todayKey})` : selectedShiftDateKey} ({isSelectedShiftDay ? 'SHIFT DAY' : 'DAY OFF'})
              </span>
            </div>

            {/* 7-Day Week Selector Strip (Highlighting Mon-Thu Shift Days & Fri-Sun Days Off) */}
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {shiftWeekDays.map((d) => {
                const dayData = state.dailyShiftVectors?.[d.dateKey];
                const v4Count = dayData
                  ? [dayData.v4_m1, dayData.v4_m2, dayData.v4_m3].filter(Boolean).length
                  : d.isToday
                  ? [state.dietGates.m1, state.dietGates.m2, state.dietGates.m3].filter(Boolean).length
                  : 0;
                const v5Count = dayData
                  ? [dayData.v5_decomp, dayData.v5_vilpa, dayData.v5_micro].filter(Boolean).length
                  : 0;
                const isSelected = selectedShiftDateKey === d.dateKey;

                return (
                  <button
                    key={d.dateKey}
                    type="button"
                    onClick={() => {
                      mobileAudio.click();
                      mobileHaptics.tap();
                      setSelectedShiftDateKey(d.dateKey);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                        : d.isShiftDay
                        ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                        : 'bg-slate-950/50 border-amber-500/30 text-amber-200 hover:border-amber-400/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-black uppercase">
                        {d.dayShort} {d.isToday ? '★' : ''}
                      </span>
                      <span
                        className={`text-[8px] px-1.5 py-0.5 rounded font-bold ${
                          d.isShiftDay
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {d.isShiftDay ? 'SHIFT' : 'OFF'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] mt-1">
                      <span className={v4Count === 3 ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                        V4: {v4Count}/3
                      </span>
                      <span className={v5Count === 3 ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                        V5: {v5Count}/3
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Daily Checkboxes for the Selected Shift / Day-Off Day */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="p-3 bg-slate-950 rounded-xl border border-emerald-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <strong className="text-emerald-400 text-[11px] uppercase">
                    Vector 04 Daily Checks ({selectedShiftDateKey})
                  </strong>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                      isSelectedShiftDay
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {isSelectedShiftDay ? 'Shift Nutrition Adherence' : 'Day-Off Balanced Nutrition'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 text-[11px]">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={activeDayShiftCheck.v4_m1}
                      onChange={(e) =>
                        toggleDailyShiftVector(
                          selectedShiftDateKey,
                          'v4_m1',
                          e as unknown as React.MouseEvent
                        )
                      }
                      className="digital-check text-emerald-400"
                    />
                    <span>
                      {isSelectedShiftDay
                        ? 'Gate 1: Pre-Shift High-Protein Meal (21:00 Window)'
                        : 'Gate 1: Day-Off Morning Circadian Breakfast & Hydration (08:30)'}
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={activeDayShiftCheck.v4_m2}
                      onChange={(e) =>
                        toggleDailyShiftVector(
                          selectedShiftDateKey,
                          'v4_m2',
                          e as unknown as React.MouseEvent
                        )
                      }
                      className="digital-check text-emerald-400"
                    />
                    <span>
                      {isSelectedShiftDay
                        ? 'Gate 2: On-Shift Fuel Snack (04:30) & 2.5L Electrolyte Water'
                        : 'Gate 2: Balanced Daytime Brunch & Micronutrient Salad (12:00)'}
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={activeDayShiftCheck.v4_m3}
                      onChange={(e) =>
                        toggleDailyShiftVector(
                          selectedShiftDateKey,
                          'v4_m3',
                          e as unknown as React.MouseEvent
                        )
                      }
                      className="digital-check text-emerald-400"
                    />
                    <span>
                      {isSelectedShiftDay
                        ? 'Gate 3: Post-Shift Recovery Meal (13:00 — Zero Takeaway)'
                        : 'Gate 3: Clean Recovery Dinner & Evening Hydration (18:30 — Independent)'}
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-cyan-200 pt-1.5 mt-1 border-t border-slate-800">
                    <input
                      type="checkbox"
                      checked={Boolean(activeDayShiftCheck.v2_study_mock)}
                      onChange={(e) =>
                        toggleDailyShiftVector(
                          selectedShiftDateKey,
                          'v2_study_mock',
                          e as unknown as React.MouseEvent
                        )
                      }
                      className="digital-check text-cyan-400"
                    />
                    <span>
                      Gate 4 (V02 Mobility): Daily Theory Study Block & DVSA Mock Test Logged ({(state.driving.theoryStudyBlocks || []).length} Blocks)
                    </span>
                  </label>
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-rose-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <strong className="text-rose-400 text-[11px] uppercase">
                    Vector 05 Daily Checks ({selectedShiftDateKey})
                  </strong>
                  <span className="text-[9px] text-slate-400">
                    {isSelectedShiftDay ? 'Shift Conditioning & VILPA' : 'Day-Off Recovery & Mobility'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 text-[11px]">
                  <div className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-900/60 transition-colors gap-2">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-200 flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={activeDayShiftCheck.v5_decomp}
                        onChange={(e) =>
                          toggleDailyShiftVector(
                            selectedShiftDateKey,
                            'v5_decomp',
                            e as unknown as React.MouseEvent
                          )
                        }
                        className="digital-check text-rose-400"
                      />
                      <span className="truncate">
                        {isSelectedShiftDay
                          ? '5-Min Post-Shift Spinal Decompression Executed'
                          : 'Day-Off Mobility & Spinal Decompression (5-Min Stretch)'}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setActiveWorkoutProtocol(WORKOUT_PROTOCOLS['v5-decomp'])}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-[10px] font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer shadow-sm"
                      title="Start step-by-step guided spinal decompression"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                      <span>Start Guided</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-900/60 transition-colors gap-2">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-200 flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={activeDayShiftCheck.v5_vilpa}
                        onChange={(e) =>
                          toggleDailyShiftVector(
                            selectedShiftDateKey,
                            'v5_vilpa',
                            e as unknown as React.MouseEvent
                          )
                        }
                        className="digital-check text-rose-400"
                      />
                      <span className="truncate">
                        {isSelectedShiftDay
                          ? 'Daily AMXL VILPA Warehouse Stair Intervals Completed'
                          : 'Daytime Outdoor Walk / Drive Practice Mobility Session'}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setActiveWorkoutProtocol(WORKOUT_PROTOCOLS['v5-vilpa'])}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-[10px] font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer shadow-sm"
                      title="Start step-by-step guided stair intervals"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                      <span>Start Guided</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-900/60 transition-colors gap-2">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-200 flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={activeDayShiftCheck.v5_micro}
                        onChange={(e) =>
                          toggleDailyShiftVector(
                            selectedShiftDateKey,
                            'v5_micro',
                            e as unknown as React.MouseEvent
                          )
                        }
                        className="digital-check text-rose-400"
                      />
                      <span className="truncate">
                        {isSelectedShiftDay
                          ? 'Daily Micro-Workout / Mobility Protocol Logged'
                          : 'Core / Strength Home Micro-Workout Completed'}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setActiveWorkoutProtocol(WORKOUT_PROTOCOLS['v5-micro'])}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-[10px] font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer shadow-sm"
                      title="Start step-by-step guided micro-workout"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                      <span>Start Guided</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SUBTAB 2: SHIFT NUTRITION, DAILY GATES & BALANCED DIET ANALYZER */}
      {activeSubTab === 'nutrition' && (
        <div className="space-y-5 animate-fade-in">
          {/* LINK TO CENTRAL AI COACH FOR NUTRITION REVIEW */}
          <div className="hud-panel rounded-2xl p-4 border-t-4 border-t-purple-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bot className="w-5 h-5 text-purple-400 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-white uppercase font-mono">
                  Nutritional Forensic Review
                </h3>
                <p className="text-[11px] text-slate-400 font-mono">
                  Analyze your logged meals, hydration ({state.waterGlasses} glasses), and shift nutrition gates with the AI Coach.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                sendToCoach(
                  `Analyze my shift nutrition & hydration today (${state.waterGlasses} glasses of water, ${state.mealLogs?.length || 0} logged meals) and suggest practical improvements for night-shift recovery.`
                )
              }
              className="px-3.5 py-2 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/50 text-purple-200 text-xs font-mono font-bold rounded-xl flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5 shrink-0" />
              <span>Ask AI Coach</span>
            </button>
          </div>

          {/* Daily Shift Adherence Gates - Logged Daily */}
          <div
            id="health-diet-gates"
            className="hud-panel rounded-2xl p-5 border-t-4 border-t-emerald-500 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
                    {gateDayType === 'shift-day'
                      ? `Daily Shift Adherence Gates // Logged Daily (${selectedShiftDateKey})`
                      : `Daily Day-Off Nutrition Gates // Logged Daily (${selectedShiftDateKey})`}
                  </h3>
                  <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {[activeDayShiftCheck.v4_m1, activeDayShiftCheck.v4_m2, activeDayShiftCheck.v4_m3].filter(Boolean).length}/3 GATES {selectedShiftDateKey === todayKey ? 'TODAY' : 'ON ' + selectedShiftDateKey}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                  {gateDayType === 'shift-day'
                    ? 'Shift-day nutrition gates reset each day and log into your Daily Nutrition Archive below.'
                    : 'Day-off balanced nutrition gates reset each day and log into your Daily Nutrition Archive below.'}
                </p>
              </div>

              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 font-mono text-[11px] gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setGateDayType('shift-day');
                    hook.setWorkDayOverride('work-day');
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 ${
                    gateDayType === 'shift-day'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-slate-400'
                  }`}
                >
                  <Moon className="w-3 h-3" />
                  <span>Shift Day</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGateDayType('day-off');
                    hook.setWorkDayOverride('day-off');
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 ${
                    gateDayType === 'day-off'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'text-slate-400'
                  }`}
                >
                  <Sun className="w-3 h-3" />
                  <span>Day Off</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
              {/* Gate 1: Early Cycle */}
              <label className="flex items-start gap-3 p-3.5 bg-slate-900/70 hover:bg-slate-850 rounded-xl border border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeDayShiftCheck.v4_m1}
                  onChange={(e) =>
                    toggleDailyShiftVector(selectedShiftDateKey, 'v4_m1', e as unknown as React.MouseEvent)
                  }
                  className="digital-check text-emerald-400 mt-0.5"
                />
                <div>
                  <strong className="text-emerald-400 block mb-0.5 text-xs font-bold uppercase">
                    {isSelectedShiftDay
                      ? 'Gate 1: On-Shift Fuel [04:30]'
                      : 'Gate 1: Circadian Breakfast [08:30]'}
                  </strong>
                  <span className="text-slate-300 text-[11px]">
                    {isSelectedShiftDay
                      ? '04:30 AM clean break snack + initial 1.0L hydration.'
                      : 'Day-off high-protein breakfast to anchor morning cortisol.'}
                  </span>
                </div>
              </label>

              {/* Gate 2: Mid Cycle */}
              <label className="flex items-start gap-3 p-3.5 bg-slate-900/70 hover:bg-slate-850 rounded-xl border border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeDayShiftCheck.v4_m2}
                  onChange={(e) =>
                    toggleDailyShiftVector(selectedShiftDateKey, 'v4_m2', e as unknown as React.MouseEvent)
                  }
                  className="digital-check text-emerald-400 mt-0.5"
                />
                <div>
                  <strong className="text-emerald-400 block mb-0.5 text-xs font-bold uppercase">
                    {isSelectedShiftDay
                      ? 'Gate 2: Post-Shift Recovery [13:00]'
                      : 'Gate 2: Balanced Mid-Day Fuel [12:00]'}
                  </strong>
                  <span className="text-slate-300 text-[11px]">
                    {isSelectedShiftDay
                      ? 'High-protein recovery meal upon AMXL return. Zero takeaway.'
                      : 'Whole-food lunch + 2.5L cumulative hydration maintained.'}
                  </span>
                </div>
              </label>

              {/* Gate 3: Late Cycle / Transition */}
              <label className="flex items-start gap-3 p-3.5 bg-slate-900/70 hover:bg-slate-850 rounded-xl border border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeDayShiftCheck.v4_m3}
                  onChange={(e) =>
                    toggleDailyShiftVector(selectedShiftDateKey, 'v4_m3', e as unknown as React.MouseEvent)
                  }
                  className="digital-check text-emerald-400 mt-0.5"
                />
                <div>
                  <strong className="text-emerald-400 block mb-0.5 text-xs font-bold uppercase">
                    {(() => {
                      const tomorrow = new Date(selectedShiftDateKey + 'T12:00:00');
                      tomorrow.setDate(tomorrow.getDate() + 1);
                      const isTomorrowShift = isShiftDayOfWeek(tomorrow, state.workDayOverride, state.dayOverrides);
                      
                      if (isTomorrowShift) return 'Gate 3: Pre-Shift Prep [21:00]';
                      if (isSelectedShiftDay) return 'Gate 3: Weekend Transition Dinner [21:00]';
                      return 'Gate 3: Balanced Evening Recovery [18:30]';
                    })()}
                  </strong>
                  <span className="text-slate-300 text-[11px]">
                    {(() => {
                      const tomorrow = new Date(selectedShiftDateKey + 'T12:00:00');
                      tomorrow.setDate(tomorrow.getDate() + 1);
                      const isTomorrowShift = isShiftDayOfWeek(tomorrow, state.workDayOverride, state.dayOverrides);
                      
                      if (isTomorrowShift) return 'Cook high-protein dinner & pack shift snacks for 01:00 departure.';
                      if (isSelectedShiftDay) return 'Post-sleep dinner. No shift tomorrow — transition to day-off rhythm.';
                      return 'Clean dinner within budget. Zero unplanned takeaway spending.';
                    })()}
                  </span>
                </div>
              </label>
            </div>

            {/* Lock In Today's Daily Gate Log */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <input
                type="text"
                value={gateNotes}
                onChange={(e) => setGateNotes(e.target.value)}
                placeholder="Optional daily gate reflection (e.g. Prepped chicken wraps & Greek yogurt, zero fatigue crash)..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:border-emerald-400 focus:outline-none"
              />
                <button
                  type="button"
                  onClick={handleLockDailyNutritionGates}
                  className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-black font-mono text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 whitespace-nowrap shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>LOG {selectedShiftDateKey === todayKey ? "TODAY'S" : selectedShiftDateKey + "'s"} DAILY GATE CHECK</span>
                </button>
            </div>

            {/* Daily Nutrition Gate Log History */}
            <div className="pt-3 border-t border-slate-800 space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                  Daily Shift Adherence Gate History ({state.dailyNutritionLogs?.length || 0} Days Logged)
                </span>
                <span className="text-[10px] text-emerald-400 font-bold">
                  Daily Accountability Log
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                {(state.dailyNutritionLogs || []).map((log, idx) => {
                  const score = [log.m1, log.m2, log.m3].filter(Boolean).length;
                  return (
                    <div
                      key={`${log.id}-${idx}`}
                      className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-2 group"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-white text-[11px]">{log.dateLabel}</span>
                          <span
                            className={`text-[8px] px-1.5 py-0.5 rounded font-bold uppercase ${
                              log.dayType === 'shift-day'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {log.dayType === 'shift-day' ? 'SHIFT DAY' : 'DAY OFF'}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 truncate block mt-0.5">
                          {log.notes || 'Daily adherence gates logged.'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <span
                            className={`text-xs font-black px-2 py-0.5 rounded ${
                              score === 3
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            }`}
                          >
                            {score}/3 Gates
                          </span>
                          <span className="text-[9px] text-slate-500 block mt-0.5">
                            {(log.waterGlasses * 0.25).toFixed(2)}L Water
                          </span>
                        </div>
                        <button
                          onClick={() => deleteDailyNutritionLog(log.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 transition-all border border-slate-800 rounded-lg bg-slate-900/50"
                          title="Delete history entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Meals & Snacks Logger for BOTH Standard Shift Days AND Days Off */}
          <div
            id="health-meal-logger"
            className="hud-panel rounded-2xl p-5 border-t-4 border-t-cyan-500 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono flex items-center gap-2">
                  <Apple className="w-4 h-4 text-cyan-400" />
                  Log Meals & Snacks ({selectedShiftDateKey})
                </h3>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                  Log nutrition across both Mon–Thu Night Shifts and Fri–Sun Days Off to analyze your overall balanced diet.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAnalyzeTodayNutrition(selectedShiftDateKey)}
                  disabled={isAnalyzingToday}
                  className="px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 hover:from-emerald-500/30 hover:to-cyan-500/30 border border-emerald-400/50 text-emerald-300 text-xs shadow-[0_0_12px_rgba(16,185,129,0.2)] cursor-pointer active:scale-95"
                  title="Click to analyze today's nutrition log"
                >
                  {isAnalyzingToday ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  <span>{isAnalyzingToday ? 'Analyzing...' : "Click to Analyse Today's Nutrition"}</span>
                </button>

                {/* Day Mode Toggle for Meal Logging */}
                <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 font-mono text-xs gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMealDayType('shift-day');
                      setMealCategory('on-shift-snack');
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all ${
                      mealDayType === 'shift-day'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>Shift Day (Mon-Thu)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMealDayType('day-off');
                      setMealCategory('off-lunch');
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all ${
                      mealDayType === 'day-off'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Day Off (Fri-Sun)</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Today's Nutrition Forensic Diagnostic Box */}
            {todayAiAnalysis && (
              <div className="p-4 bg-slate-900/95 border-2 border-emerald-500/50 rounded-2xl text-xs text-slate-200 font-mono space-y-2.5 animate-fade-in shadow-[0_0_20px_rgba(16,185,129,0.2)] relative">
                <div className="flex items-center justify-between border-b border-emerald-500/30 pb-2">
                  <span className="font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
                    Today's Nutrition Forensic Diagnostic ({selectedShiftDateKey})
                  </span>
                  <button
                    type="button"
                    onClick={() => setTodayAiAnalysis('')}
                    className="text-[10px] text-slate-400 hover:text-white px-2 py-0.5 rounded border border-slate-700 bg-slate-800 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
                <div className="whitespace-pre-line leading-relaxed text-slate-300">
                  {todayAiAnalysis}
                </div>
              </div>
            )}

            {/* Category selection tailored to Shift Day vs Day Off */}
            <div className="flex flex-wrap gap-2 text-xs font-mono">
              {mealDayType === 'shift-day'
                ? (
                    [
                      { id: 'pre-shift', label: '🌙 Pre-Shift Window [00:15]' },
                      { id: 'on-shift-snack', label: '⚡ On-Shift Fuel Snack [04:30]' },
                      { id: 'recovery', label: '🛡️ Post-Shift Recovery [11:30]' },
                      { id: 'general', label: '🍲 Other Shift Day Meal' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setMealCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-lg border transition-all ${
                        mealCategory === cat.id
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))
                : (
                    [
                      { id: 'off-breakfast', label: '☀️ Day-Off Breakfast / Brunch' },
                      { id: 'off-lunch', label: '🥗 Day-Off Balanced Lunch' },
                      { id: 'off-dinner', label: '🍽️ Day-Off Dinner / Date Night' },
                      { id: 'off-snack', label: '🍎 Day-Off Healthy Snack' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setMealCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-lg border transition-all ${
                        mealCategory === cat.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
            </div>

            {/* Macro / Diet Balance Tags */}
            <div>
              <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1.5">
                Nutritional Balance Tags (Select for Balanced Diet Analysis):
              </span>
              <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                {MACRO_TAGS.map((tag) => {
                  const active = selectedMacroTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleMacroTag(tag)}
                      className={`px-2.5 py-1 rounded-lg border transition-all ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleLogMeal} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={mealInput}
                onChange={(e) => setMealInput(e.target.value)}
                placeholder={
                  mealDayType === 'shift-day'
                    ? 'e.g. 04:30 AM - Greek yogurt with banoffee whey & 25g almonds...'
                    : 'e.g. Day-off lunch: Grilled salmon, quinoa, roasted broccoli & olive oil...'
                }
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs font-mono text-white focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-black font-black font-mono text-xs rounded-xl transition-all flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>LOG {mealDayType === 'shift-day' ? 'SHIFT MEAL' : 'DAY-OFF MEAL'}</span>
              </button>
            </form>

            {/* Filter & Stream of Logged Shift-Day & Day-Off Meals */}
            <div className="space-y-2.5 pt-2 border-t border-slate-800 font-mono text-xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Logged Meals & Snacks ({filteredMeals.length})
                </span>
                <div className="flex gap-1 text-[10px]">
                  {(['all', 'shift-day', 'day-off'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setMealFilter(f)}
                      className={`px-2 py-0.5 rounded border uppercase font-bold ${
                        mealFilter === f
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {f === 'all' ? `All (${allMeals.length})` : f === 'shift-day' ? `Shift Days (${shiftDayMeals.length})` : `Days Off (${dayOffMeals.length})`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar">
                {filteredMeals.length > 0 ? (
                  filteredMeals.map((log, idx) => (
                    <div
                      key={`${log.id}-${idx}`}
                      className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                              log.dayType === 'day-off'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            }`}
                          >
                            {log.dayType === 'day-off' ? '☀️ DAY OFF' : '🌙 SHIFT DAY'}
                          </span>
                          {log.category && (
                            <span className="text-[9px] uppercase text-cyan-400 font-bold">
                              [{log.category}]
                            </span>
                          )}
                        </div>
                        <span className="text-slate-200 block">{log.entry}</span>
                        {log.macroTags && log.macroTags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {log.macroTags.map((t, i) => (
                              <span
                                key={i}
                                className="text-[9px] px-1.5 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span className="text-[10px] text-slate-500">{log.date}</span>
                        <button
                          onClick={() => deleteMealEntry(log.id)}
                          className="p-1 text-slate-500 hover:text-rose-400 transition-all border border-slate-800 rounded-lg bg-slate-950"
                          title="Delete meal entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-center text-slate-500 text-xs">
                    No meals or snacks logged for this filter yet.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* BALANCED DIET TELEMETRY & AI ANALYZER (SHIFT DAYS VS DAYS OFF) */}
          <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-amber-500 space-y-4 font-mono text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-amber-400" />
                  Balanced Diet Analyzer // Shift Days vs. Days Off
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Evaluates nutritional balance, protein pacing, and circadian recovery across both shift days and days off.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 font-black">
                Diet Balance Score: {balancedDietScore}%
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block">Shift-Day Entries</span>
                <span className="text-lg font-black text-emerald-400">{shiftDayMeals.length}</span>
                <span className="text-[9px] text-slate-500 block">Mon–Thu Night Fuel</span>
              </div>
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block">Day-Off Entries</span>
                <span className="text-lg font-black text-amber-400">{dayOffMeals.length}</span>
                <span className="text-[9px] text-slate-500 block">Fri–Sun Recovery</span>
              </div>
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block">Protein & Carbs</span>
                <span className="text-lg font-black text-cyan-400">
                  {proteinCount}P / {carbCount}C
                </span>
                <span className="text-[9px] text-slate-500 block">Sustained Energy</span>
              </div>
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block">Micronutrients</span>
                <span className="text-lg font-black text-purple-400">{vegCount} Logged</span>
                <span className="text-[9px] text-slate-500 block">Veg, Berries & Fats</span>
              </div>
            </div>

            <textarea
              value={planToAnalyze}
              onChange={(e) => setPlanToAnalyze(e.target.value)}
              placeholder="Optional: Add specific groceries, shift snacks, or day-off meal plans to analyze alongside your logged meals..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs font-mono text-white focus:border-amber-400 focus:outline-none min-h-[70px] resize-none"
            />

            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-black font-mono text-xs rounded-xl transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(245,158,11,0.3)]"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>ANALYZING SHIFT vs. DAY-OFF DIET BALANCE...</span>
                </>
              ) : (
                <span>ANALYZE BALANCED DIET (SHIFT DAYS & DAYS OFF)</span>
              )}
            </button>

            {aiAnalysis && (
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 font-mono whitespace-pre-line leading-relaxed shadow-inner">
                {aiAnalysis}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 1: MICRO-WORKOUTS */}
      {activeSubTab === 'workouts' && (
        <div id="health-workouts-hub" className="space-y-5 animate-fade-in">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="hud-panel p-4 rounded-2xl border-l-4 border-l-rose-500">
              <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Small Workouts</span>
              <span className="text-2xl font-black font-mono text-white">{microList.length}</span>
            </div>
            <div className="hud-panel p-4 rounded-2xl border-l-4 border-l-amber-500">
              <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Active Minutes</span>
              <span className="text-2xl font-black font-mono text-amber-400">{totalMicroMinutes}m</span>
            </div>
            <div className="hud-panel p-4 rounded-2xl border-l-4 border-l-cyan-500">
              <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Est. Burn</span>
              <span className="text-2xl font-black font-mono text-cyan-400">{totalMicroCalories} kcal</span>
            </div>
            <div className="hud-panel p-4 rounded-2xl border-l-4 border-l-emerald-500">
              <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Weekly Target</span>
              <span className="text-2xl font-black font-mono text-emerald-400">
                {Math.min(2, microList.length)}/2 Sessions
              </span>
            </div>
          </div>

          <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-rose-500 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono flex items-center gap-2">
                  <Zap className="w-4 h-4 text-rose-400" />
                  1-Tap Micro-Workout Presets (Auto-Updates Today's Vector 05 Check)
                </h3>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                  Bite-sized micro-sessions designed for zero friction before/after logistics shifts.
                </p>
              </div>
              <button
                onClick={() => setIsCustomOpen(!isCustomOpen)}
                className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-mono text-xs rounded-xl flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isCustomOpen ? 'Close Logger' : 'Custom Workout'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {quickPresets.map((preset, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-rose-500/50 rounded-xl transition-all space-y-2.5 flex flex-col justify-between group"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white font-mono group-hover:text-rose-300 transition-colors">
                        {preset.name}
                      </span>
                      <span className="text-[10px] font-mono text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/30">
                        +{preset.calories} kcal
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono leading-tight">{preset.notes}</p>
                    <div className="text-[10px] font-mono text-slate-500 pt-1">
                      {preset.durationMinutes} min • {preset.sets} sets
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                    {preset.protocolKey && WORKOUT_PROTOCOLS[preset.protocolKey] ? (
                      <button
                        type="button"
                        onClick={() => setActiveWorkoutProtocol(WORKOUT_PROTOCOLS[preset.protocolKey!])}
                        className="flex-1 py-1.5 px-2 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-[10px] font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-sm hover:scale-[1.02] active:scale-95 cursor-pointer"
                        title="Open step-by-step easy guided workout"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Start Guided</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => handleLogPreset(preset)}
                      className="py-1.5 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-mono rounded-lg transition-all cursor-pointer border border-slate-700 hover:border-slate-600 shrink-0"
                      title="Quick log into micro-workouts without guide"
                    >
                      +1 Log
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {isCustomOpen && (
            <form
              onSubmit={handleCustomWorkoutSubmit}
              className="hud-panel rounded-2xl p-5 border-t-4 border-t-amber-500 space-y-4 animate-fade-in"
            >
              <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-400" />
                Log Custom Small Workout
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Workout Name</label>
                  <input
                    type="text"
                    value={workoutName}
                    onChange={(e) => setWorkoutName(e.target.value)}
                    placeholder="e.g. 15-Min Kettlebell Swings & Goblet Squats"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Category</label>
                  <select
                    value={workoutCategory}
                    onChange={(e) => setWorkoutCategory(e.target.value as MicroWorkoutItem['category'])}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="strength">Strength Training</option>
                    <option value="cardio">Cardio / Walk</option>
                    <option value="mobility">Mobility & Stretches</option>
                    <option value="decompression">Shift Decompression</option>
                    <option value="vilpa">VILPA Stairs</option>
                    <option value="custom">Other Protocol</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">
                    Duration (Minutes): {workoutMinutes}m
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="60"
                    value={workoutMinutes}
                    onChange={(e) => setWorkoutMinutes(Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>

                {workoutCategory === 'strength' || workoutCategory === 'mobility' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Sets</label>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={workoutSets}
                        onChange={(e) => setWorkoutSets(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Reps per Set</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={workoutReps}
                        onChange={(e) => setWorkoutReps(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Intensity / Pace</label>
                      <input
                        type="text"
                        value={workoutIntensity}
                        onChange={(e) => setWorkoutIntensity(e.target.value)}
                        placeholder="e.g. Moderate / Brisk 5.5 km/h"
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Distance / Target (km)</label>
                      <input
                        type="text"
                        value={workoutDistance}
                        onChange={(e) => setWorkoutDistance(e.target.value)}
                        placeholder="e.g. 2.5 km or 4 Flights"
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">
                    Workout Date (For Previous Days / Week)
                  </label>
                  <input
                    type="date"
                    value={workoutDate}
                    onChange={(e) => setWorkoutDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">
                    Notes or Specific Exercises (Optional)
                  </label>
                  <input
                    type="text"
                    value={workoutNotes}
                    onChange={(e) => setWorkoutNotes(e.target.value)}
                    placeholder="e.g. 3 sets of 12 pushups, felt strong core engagement"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-black font-black font-mono text-xs rounded-xl transition-all uppercase tracking-wider shadow-[0_0_15px_rgba(245,158,11,0.3)]"
              >
                RECORD MICRO-WORKOUT
              </button>
            </form>
          )}

          <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-rose-500 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono flex items-center gap-2">
                <Clock className="w-4 h-4 text-rose-400" />
                Logged Micro-Workouts Telemetry ({microList.length})
              </h3>
              <span className="text-[10px] font-mono text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/30">
                ACTIVE CLOUD LOGS
              </span>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto custom-scrollbar pr-1">
              {microList.length > 0 ? (
                microList.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 bg-slate-900 rounded-xl border border-slate-800 flex items-start justify-between gap-3 group"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white font-mono">{item.name}</span>
                        <span className="text-[9px] uppercase font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          {item.category}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 flex items-center gap-3">
                        <span>{item.durationMinutes} min</span>
                        {item.sets && (
                          <span>
                            {item.sets} sets × {item.reps} reps
                          </span>
                        )}
                        <span className="text-amber-400 font-bold">{item.calories} kcal</span>
                      </div>
                      {item.notes && <p className="text-[11px] font-mono text-slate-300 italic">{item.notes}</p>}
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="text-[10px] font-mono text-slate-500">{item.dateFormatted}</span>
                      <button
                        onClick={() => deleteMicroWorkout(item.id)}
                        className="text-slate-500 hover:text-rose-400 p-1 transition-colors"
                        title="Delete workout entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 bg-slate-900/60 rounded-xl border border-slate-800 text-center text-slate-500 text-xs font-mono">
                  No micro-workouts logged yet. Tap any preset above or log a custom workout!
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: VILPA & HYDRATION */}
      {activeSubTab === 'vilpa' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-fade-in">
          <div
            id="health-vilpa-tracker"
            className="hud-panel rounded-2xl p-5 border-t-4 border-t-cyan-500 flex flex-col items-center justify-center text-center space-y-4"
          >
            <div>
              <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
                AMXL VILPA Stair Climbing Engine
              </h3>
              <p className="text-[11px] text-slate-400 font-mono mt-1">
                Log brief 30-60 second vigorous stair flights during shift breaks.
              </p>
            </div>

            <div className="w-36 h-36 rounded-full border-4 border-dashed border-cyan-500/40 flex flex-col items-center justify-center relative shadow-[0_0_20px_rgba(6,182,212,0.15)]">
              <span className="text-5xl font-black font-mono text-white digital-text-cyan">
                {state.vilpaCount}
              </span>
              <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest mt-1">
                FLIGHTS
              </span>
            </div>

            <div className="text-xs font-mono text-slate-300">
              Altitude Gained: <strong className="text-cyan-300">{(state.vilpaCount * 3.2).toFixed(1)}m</strong>
              <span className="text-slate-500 text-[10px] block mt-0.5">Weekly Goal: 50+ flights</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 w-full">
              <button
                type="button"
                onClick={() => setActiveWorkoutProtocol(WORKOUT_PROTOCOLS['v5-vilpa'])}
                className="flex-1 py-2.5 px-3 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-bold font-mono text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                title="Start step-by-step guided stair intervals"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>START GUIDED STAIRS</span>
              </button>
              <button
                onClick={(e) => incrementVilpa(e)}
                className="flex-1 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-black font-black font-mono text-xs rounded-xl transition-all shadow-[0_0_20px_rgba(6,182,212,0.4)] active:scale-95 cursor-pointer uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>LOG +1 FLIGHT</span>
              </button>
            </div>
          </div>

          <div
            id="health-hydration-tracker"
            className="hud-panel rounded-2xl p-5 border-t-4 border-t-emerald-500 flex flex-col items-center justify-center text-center space-y-4"
          >
            <div>
              <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono">
                Shift Hydration Tracker
              </h3>
              <p className="text-[11px] text-slate-400 font-mono mt-1">
                Target: 2.5L (10 glasses) electrolyte water per shift cycle.
              </p>
            </div>

            <div className="w-36 h-36 rounded-full border-4 border-dashed border-emerald-500/40 flex flex-col items-center justify-center relative shadow-[0_0_20px_rgba(16,185,129,0.15)]">
              <span className="text-4xl font-black font-mono text-white digital-text-neon">
                {(state.waterGlasses * 0.25).toFixed(2)}L
              </span>
              <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest mt-1">
                {state.waterGlasses}/10 GLASSES
              </span>
            </div>

            <div className="flex gap-2 w-full">
              <button
                onClick={() => logWater(-1)}
                className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-mono text-xs rounded-xl transition-all"
              >
                -1 Glass
              </button>
              <button
                onClick={() => logWater(1)}
                className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold font-mono text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
              >
                <Droplets className="w-4 h-4" />
                <span>+1 Glass (250ml)</span>
              </button>
            </div>
          </div>

          {/* Quick Counter Reset Banner */}
          <div className="md:col-span-2 p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
            <div className="flex items-center gap-3 text-slate-400">
              <RotateCcw className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>
                Today&apos;s Active Telemetry: <strong className="text-emerald-400">{state.dailySteps ?? 0} Steps</strong> • <strong className="text-cyan-400">{state.vilpaCount ?? 0} Stairs</strong> • <strong className="text-blue-400">{state.waterGlasses ?? 0} Glasses</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                hook.resetDailyActiveCounters();
                toast.success('Telemetry Zeroed', 'All steps, stair climbs, and water intake have been reset to 0 for today.');
              }}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40 rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0"
              title="Reset steps, stair climbs and water intake back to 0 for today"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Zero Today&apos;s Counters</span>
            </button>
          </div>
        </div>
      )}
      {/* SUBTAB 5: STEPS & GAIT ANALYSIS */}
      {activeSubTab === 'steps' && (
        <div className="space-y-5 animate-fade-in">
          {/* Aggregated Daily Goal Progress */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
            <div className="hud-panel p-4 rounded-2xl border-l-4 border-l-emerald-500">
              <span className="text-[10px] text-slate-400 uppercase block mb-1">Total Distance</span>
              <span className="text-2xl font-black text-white">
                {(state.stepHistory?.reduce((acc, cur) => acc + (cur.distanceKm || 0), 0) || 0).toFixed(1)} KM
              </span>
            </div>
            <div className="hud-panel p-4 rounded-2xl border-l-4 border-l-amber-500">
              <span className="text-[10px] text-slate-400 uppercase block mb-1">Total Energy</span>
              <span className="text-2xl font-black text-amber-400">
                {Math.round(state.stepHistory?.reduce((acc, cur) => acc + (cur.caloriesBurned || 0), 0) || 0)} KCAL
              </span>
            </div>
            <div className="hud-panel p-4 rounded-2xl border-l-4 border-l-cyan-500">
              <span className="text-[10px] text-slate-400 uppercase block mb-1">Active Days</span>
              <span className="text-2xl font-black text-cyan-400">{state.stepHistory?.length || 0}</span>
            </div>
            <div className="hud-panel p-4 rounded-2xl border-l-4 border-l-purple-500">
              <span className="text-[10px] text-slate-400 uppercase block mb-1">Run/Brisk %</span>
              <span className="text-2xl font-black text-purple-400">
                {(() => {
                  const hist = state.stepHistory || [];
                  if (hist.length === 0) return '0%';
                  const intense = hist.reduce((acc, cur) => acc + (cur.briskSteps + cur.runningSteps), 0);
                  const total = hist.reduce((acc, cur) => acc + cur.totalSteps, 0);
                  return total > 0 ? `${Math.round((intense / total) * 100)}%` : '0%';
                })()}
              </span>
            </div>
          </div>

          <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-emerald-500 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono flex items-center gap-2">
                <History className="w-4 h-4 text-emerald-400" />
                Daily Step Archive & Operational Analysis
              </h3>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                30-DAY TELEMETRY
              </span>
            </div>

            <div className="space-y-3 max-h-[500px] overflow-y-auto custom-scrollbar pr-1">
              {state.stepHistory && state.stepHistory.length > 0 ? (
                state.stepHistory.map((log, idx) => (
                  <div key={`${log.id}-${idx}`} className="p-4 bg-slate-900/50 rounded-xl border border-slate-800 space-y-3 hover:bg-slate-850 transition-colors group">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-white font-mono">{log.dateKey === todayKey ? 'TODAY (Live Sync)' : log.dateKey}</span>
                        {log.totalSteps >= 12000 && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <span className="text-sm font-black text-emerald-400 font-mono">{log.totalSteps.toLocaleString()} STEPS</span>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4">
                      <div className="flex flex-col">
                        <span className="text-[9px] text-slate-500 uppercase font-mono tracking-tighter">Distance</span>
                        <span className="text-xs text-slate-300 font-bold">{log.distanceKm.toFixed(2)} KM</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] text-slate-500 uppercase font-mono tracking-tighter">Energy Burn</span>
                        <span className="text-xs text-slate-300 font-bold">{Math.round(log.caloriesBurned)} KCAL</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] text-slate-500 uppercase font-mono tracking-tighter">Peak Intensity</span>
                        <span className={`text-xs font-bold ${
                          log.runningSteps > log.briskSteps && log.runningSteps > log.walkingSteps ? 'text-rose-400' :
                          log.briskSteps > log.walkingSteps ? 'text-amber-400' : 'text-emerald-400'
                        }`}>
                          {log.runningSteps > log.briskSteps && log.runningSteps > log.walkingSteps ? 'RUNNING' :
                           log.briskSteps > log.walkingSteps ? 'BRISK WALK' : 'WALKING'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[8px] font-mono text-slate-500 uppercase tracking-widest">
                        <span>Gait Intensity Breakdown</span>
                        <span>{Math.round(((log.briskSteps + log.runningSteps) / log.totalSteps) * 100) || 0}% VIGOROUS</span>
                      </div>
                      <div className="h-2 bg-slate-950 rounded-full overflow-hidden flex border border-slate-800/50 shadow-inner">
                        <div style={{ width: `${(log.walkingSteps / log.totalSteps) * 100}%` }} className="h-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]" />
                        <div style={{ width: `${(log.briskSteps / log.totalSteps) * 100}%` }} className="h-full bg-amber-500 border-x border-slate-950 shadow-[0_0_10px_rgba(245,158,11,0.3)]" />
                        <div style={{ width: `${(log.runningSteps / log.totalSteps) * 100}%` }} className="h-full bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.3)]" />
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-16 text-center space-y-4 bg-slate-950/30 rounded-3xl border border-dashed border-slate-800">
                  <Footprints className="w-16 h-16 text-slate-700 mx-auto opacity-10" />
                  <div className="max-w-xs mx-auto">
                    <h4 className="text-slate-400 font-bold uppercase text-xs">Waiting for Telemetry</h4>
                    <p className="text-[10px] text-slate-600 font-mono mt-1 uppercase tracking-widest">Enable Motion Sensors in the console above to begin historical archiving.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* SUBTAB 4: PUSH NOTIFICATIONS & AUTOMATED REMINDERS */}
      {activeSubTab === 'alerts' && (
        <div className="hud-panel rounded-2xl p-5 border-t-4 border-t-amber-500 space-y-5 animate-fade-in">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-white text-xs uppercase tracking-wider font-mono flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-400" />
                Automated Push Notifications & Reminder Gates
              </h3>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                Triggered automatically in background for overdue goals, snacking reminders, weekly audits, and unexecuted exercise.
              </p>
            </div>

            <button
              onClick={handleTriggerAlertsTest}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-black font-mono text-xs rounded-xl shadow-[0_0_15px_rgba(245,158,11,0.3)] uppercase tracking-wider"
            >
              EVALUATE & DISPATCH NOW
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-900 rounded-xl border border-rose-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <strong className="text-xs font-mono text-rose-300">1. Goals Overdue Alerts</strong>
                <span className="text-[10px] font-mono text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                  CRITICAL
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400">
                Pushes immediate alert if May 2027 Mortgage AIP milestone or Monzo Flex £200 payment passes deadline.
              </p>
            </div>

            <div className="p-4 bg-slate-900 rounded-xl border border-emerald-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <strong className="text-xs font-mono text-emerald-300">2. Daily Shift & Day-Off Nutrition</strong>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  DAILY TIMED
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400">
                Pushes daily check reminders at 00:15 (pre-shift), 04:30 (on-shift fuel snack), 11:30 (recovery meal), and daytime windows on days off.
              </p>
            </div>

            <div className="p-4 bg-slate-900 rounded-xl border border-amber-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <strong className="text-xs font-mono text-amber-300">3. Weekly Audit Gate</strong>
                <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  FRIDAY / SUNDAY
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400">
                Pushes reminder to complete the 6-pillar audit checklist and lock reflections if unsealed after 7 days.
              </p>
            </div>

            <div className="p-4 bg-slate-900 rounded-xl border border-cyan-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <strong className="text-xs font-mono text-cyan-300">4. Daily Vector 05 Conditioning</strong>
                <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                  DAILY SHIFT
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400">
                Pushes warning if daily spinal decompression, VILPA stairs, or micro-workouts are unchecked on shift days.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Step-by-Step Guided Workout Runner Modal */}
      <WorkoutRunnerModal
        protocol={activeWorkoutProtocol}
        hook={hook}
        isOpen={Boolean(activeWorkoutProtocol)}
        onClose={() => setActiveWorkoutProtocol(null)}
      />
    </div>
  );
};
