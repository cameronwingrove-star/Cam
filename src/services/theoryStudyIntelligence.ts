import { AppState, TheoryStudyBlock } from '../types';

export interface DvsaCurriculumModule {
  id: string;
  title: string;
  focusType: 'multiple-choice' | 'hazard-perception' | 'combined-mock' | 'exam-simulation';
  defaultNotes: string;
  mcTarget: number;
  hpTarget: number;
}

export const DVSA_INTELLIGENT_CURRICULUM: DvsaCurriculumModule[] = [
  {
    id: 'mod-mc-stopping-motorway',
    title: 'Braking/Stopping Distances (Wet & Icy) + Smart Motorway Rules',
    focusType: 'multiple-choice',
    defaultNotes:
      'Focus on overall stopping distances (20mph–70mph), 2-second dry / 4-second wet / 20-second icy gaps, and red X smart motorway lane closures.',
    mcTarget: 46,
    hpTarget: 50,
  },
  {
    id: 'mod-hp-developing-hazards',
    title: 'Hazard Perception: 14 Clips Developing Hazard 3-Click Window Drill',
    focusType: 'hazard-perception',
    defaultNotes:
      'Practice the 3-click rhythmic technique as soon as a pedestrian, cyclist, or emerging vehicle forces a speed or direction change. Include 1 double-hazard clip.',
    mcTarget: 45,
    hpTarget: 58,
  },
  {
    id: 'mod-mc-signs-junctions',
    title: 'UK Road Signs, Spiral Roundabouts & Junction Priority Rules',
    focusType: 'multiple-choice',
    defaultNotes:
      'Distinguish circular orders (red = prohibitory, blue = mandatory), triangular warnings, and Bedford multi-lane spiral roundabout lane discipline.',
    mcTarget: 46,
    hpTarget: 52,
  },
  {
    id: 'mod-hp-rural-night',
    title: 'Hazard Perception: Rural Bends, Night Glare & Vulnerable Road Users',
    focusType: 'hazard-perception',
    defaultNotes:
      'Spot early cues on country lanes: horse riders, concealed farm entrances, oncoming high-beam glare, and parked delivery vans.',
    mcTarget: 45,
    hpTarget: 56,
  },
  {
    id: 'mod-mc-vulnerable-safety',
    title: 'Highway Code Hierarchy of Road Users, Crossings & First Aid / Incidents',
    focusType: 'multiple-choice',
    defaultNotes:
      'Review Rules H1–H3 pedestrian/cyclist priority at junctions, Puffin/Pelican/Toucan crossings, DR ABC emergency protocol, and warning triangles.',
    mcTarget: 47,
    hpTarget: 54,
  },
  {
    id: 'mod-exam-full-sim',
    title: 'Full Timed DVSA Exam Simulation (50 MC Questions + 14 Hazard Clips)',
    focusType: 'exam-simulation',
    defaultNotes:
      'Complete a full exam-condition mock test targeting 47+/50 Multiple Choice and 58+/75 Hazard Perception before Bedford DVSA test day.',
    mcTarget: 48,
    hpTarget: 60,
  },
];

export interface TheoryIntelligenceAnalysis {
  avgMc: number;
  avgHp: number;
  passRatePct: number;
  totalBlocks: number;
  completedStudyCount: number;
  completedMockCount: number;
  pendingMockBlocks: TheoryStudyBlock[];
  uncompletedTodayBlocks: TheoryStudyBlock[];
  weakestArea: 'multiple-choice' | 'hazard-perception' | 'exam-simulation' | 'foundation';
  diagnosisTitle: string;
  diagnosisDetail: string;
  recommendedModule: DvsaCurriculumModule;
  recommendedDate: string;
  recommendedTime: string;
  recommendedDurationMins: number;
  isShiftDayToday: boolean;
}

function getLocalTodayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isDateShiftDay(state: AppState, dateObj = new Date()): boolean {
  const dateKey = getLocalTodayKey(dateObj);
  if (state.dayOverrides?.[dateKey]) {
    return state.dayOverrides[dateKey] === 'work-day';
  }
  if (state.workDayOverride === 'work-day') return true;
  if (state.workDayOverride === 'day-off') return false;
  const day = dateObj.getDay(); // Mon=1..Thu=4 are AMXL shift days
  return day >= 1 && day <= 4;
}

export function analyzeTheoryStudyIntelligence(
  state: AppState,
  now = new Date()
): TheoryIntelligenceAnalysis {
  const todayKey = getLocalTodayKey(now);
  const isShiftDayToday = isDateShiftDay(state, now);
  const blocks = state.driving?.theoryStudyBlocks || [];

  const completedStudyCount = blocks.filter((b) => b.studyCompleted).length;
  const mockBlocks = blocks.filter((b) => b.mockCompleted);
  const completedMockCount = mockBlocks.length;
  const passedCount = mockBlocks.filter((b) => b.passed).length;
  const passRatePct =
    completedMockCount > 0 ? Math.round((passedCount / completedMockCount) * 100) : 0;

  const avgMc =
    completedMockCount > 0
      ? Math.round(
          mockBlocks.reduce((acc, b) => acc + (b.multipleChoiceScore || 0), 0) /
            completedMockCount
        )
      : 0;
  const avgHp =
    completedMockCount > 0
      ? Math.round(
          mockBlocks.reduce((acc, b) => acc + (b.hazardPerceptionScore || 0), 0) /
            completedMockCount
        )
      : 0;

  const pendingMockBlocks = [...blocks]
    .filter((b) => !b.mockCompleted)
    .sort((a, b) => {
      if (a.studyCompleted !== b.studyCompleted) return a.studyCompleted ? -1 : 1;
      return a.date.localeCompare(b.date);
    });

  const uncompletedTodayBlocks = blocks.filter(
    (b) => b.date === todayKey && (!b.studyCompleted || !b.mockCompleted)
  );

  let weakestArea: TheoryIntelligenceAnalysis['weakestArea'] = 'foundation';
  let diagnosisTitle = 'DVSA Foundation & Baseline Mock Calibration Needed';
  let diagnosisDetail =
    'Complete a structured study block followed by a 50-question Multiple Choice + 14-clip Hazard Perception mock test to calibrate your weak areas.';

  const mcMargin = avgMc - 43;
  const hpMargin = avgHp - 44;

  if (completedMockCount > 0) {
    if (avgMc < 43 || (mcMargin < 3 && mcMargin <= hpMargin)) {
      weakestArea = 'multiple-choice';
      diagnosisTitle = `Multiple Choice Priority (${avgMc}/50 Avg — Target 46+/50)`;
      diagnosisDetail = `Your Multiple Choice average is ${avgMc}/50 (${
        avgMc >= 43 ? `+${mcMargin} above pass mark` : `${43 - avgMc} below pass mark`
      }). Intelligent scheduler is prioritizing Stopping Distances, Smart Motorways, and Road Sign rules before your next mock test.`;
    } else if (avgHp < 44 || hpMargin < 8) {
      weakestArea = 'hazard-perception';
      diagnosisTitle = `Hazard Perception Priority (${avgHp}/75 Avg — Target 56+/75)`;
      diagnosisDetail = `Your Hazard Perception average is ${avgHp}/75 (${
        avgHp >= 44 ? `+${hpMargin} above pass mark` : `${44 - avgHp} below pass mark`
      }). Intelligent scheduler is prioritizing 3-click developing hazard window drills and double-hazard clips.`;
    } else {
      weakestArea = 'exam-simulation';
      diagnosisTitle = `High Readiness (${avgMc}/50 MC · ${avgHp}/75 HP · ${passRatePct}% Pass Rate)`;
      diagnosisDetail = `Both Multiple Choice (${avgMc}/50) and Hazard Perception (${avgHp}/75) are above DVSA pass thresholds. Intelligent scheduler recommends full timed exam simulations to lock in a 95%+ pass buffer.`;
    }
  }

  const recentTitles = new Set(
    blocks.slice(0, 2).map((b) => b.title.toLowerCase().trim())
  );

  const candidateModules = DVSA_INTELLIGENT_CURRICULUM.filter((m) => {
    if (weakestArea === 'multiple-choice') return m.focusType === 'multiple-choice';
    if (weakestArea === 'hazard-perception') return m.focusType === 'hazard-perception';
    if (weakestArea === 'exam-simulation') return m.focusType === 'exam-simulation';
    return true;
  });

  const recommendedModule =
    candidateModules.find((m) => !recentTitles.has(m.title.toLowerCase().trim())) ||
    DVSA_INTELLIGENT_CURRICULUM.find(
      (m) => !recentTitles.has(m.title.toLowerCase().trim())
    ) ||
    DVSA_INTELLIGENT_CURRICULUM[blocks.length % DVSA_INTELLIGENT_CURRICULUM.length];

  const recommendedTime = isShiftDayToday ? '21:45' : '11:30';
  const recommendedDurationMins = isShiftDayToday ? 30 : 45;

  return {
    avgMc,
    avgHp,
    passRatePct,
    totalBlocks: blocks.length,
    completedStudyCount,
    completedMockCount,
    pendingMockBlocks,
    uncompletedTodayBlocks,
    weakestArea,
    diagnosisTitle,
    diagnosisDetail,
    recommendedModule,
    recommendedDate: todayKey,
    recommendedTime,
    recommendedDurationMins,
    isShiftDayToday,
  };
}

export interface SmartStudyBlockPlanItem {
  title: string;
  date: string;
  scheduledTime: string;
  durationMins: number;
  notes: string;
}

export function buildSmartMultiDayStudyBlocks(
  state: AppState,
  daysToGenerate = 3,
  now = new Date()
): SmartStudyBlockPlanItem[] {
  const existingDates = new Set(
    (state.driving?.theoryStudyBlocks || []).map((b) => b.date)
  );
  const existingTitles = new Set(
    (state.driving?.theoryStudyBlocks || []).map((b) => b.title.toLowerCase().trim())
  );
  const analysis = analyzeTheoryStudyIntelligence(state, now);

  const orderedModules = [
    ...DVSA_INTELLIGENT_CURRICULUM.filter((m) => {
      if (analysis.weakestArea === 'multiple-choice') return m.focusType === 'multiple-choice';
      if (analysis.weakestArea === 'hazard-perception') return m.focusType === 'hazard-perception';
      if (analysis.weakestArea === 'exam-simulation') return m.focusType === 'exam-simulation';
      return false;
    }),
    ...DVSA_INTELLIGENT_CURRICULUM,
  ];

  const uniqueModules: DvsaCurriculumModule[] = [];
  const seenModIds = new Set<string>();
  for (const mod of orderedModules) {
    if (!seenModIds.has(mod.id)) {
      seenModIds.add(mod.id);
      uniqueModules.push(mod);
    }
  }

  const results: SmartStudyBlockPlanItem[] = [];

  let modIdx = 0;
  for (let offset = 0; offset < 10 && results.length < daysToGenerate; offset++) {
    const targetDateObj = new Date(now.getTime() + offset * 24 * 60 * 60 * 1000);
    const dateKey = getLocalTodayKey(targetDateObj);

    if (offset > 0 && existingDates.has(dateKey)) {
      continue;
    }

    const isShift = isDateShiftDay(state, targetDateObj);
    let chosenMod = uniqueModules[modIdx % uniqueModules.length];
    for (let k = 0; k < uniqueModules.length; k++) {
      const candidate = uniqueModules[(modIdx + k) % uniqueModules.length];
      if (!existingTitles.has(candidate.title.toLowerCase().trim())) {
        chosenMod = candidate;
        modIdx = modIdx + k + 1;
        break;
      }
    }
    existingTitles.add(chosenMod.title.toLowerCase().trim());

    results.push({
      title: chosenMod.title,
      date: dateKey,
      scheduledTime: isShift ? '21:45' : '11:30',
      durationMins: isShift ? 30 : 45,
      notes: `${chosenMod.defaultNotes} [Target: ${chosenMod.mcTarget}+/50 MC & ${chosenMod.hpTarget}+/75 HP]`,
    });
  }

  return results;
}
