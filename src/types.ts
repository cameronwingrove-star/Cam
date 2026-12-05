export interface GoalsChecklists {
  g1: { s1: boolean; s2: boolean; s3: boolean; s4: boolean; s5: boolean };
  g2: { s1: boolean; s2: boolean; s3: boolean; s4: boolean };
  g3: { s1: boolean; s2: boolean; s3: boolean };
  g4: { s1: boolean; s2: boolean; s3: boolean };
  g5: { s1: boolean; s2: boolean; s3: boolean };
  g6: { s1: boolean; s2: boolean; s3: boolean };
}

export interface HouseBuyingSteps {
  hb1: boolean;
  hb2: boolean;
  hb3: boolean;
  hb4: boolean;
  hb5: boolean;
  hb6: boolean;
}

export interface DrivingManoeuvres {
  parallelPark: boolean;
  bayParkForward: boolean;
  bayParkReverse: boolean;
  pullUpRight: boolean;
  emergencyStop: boolean;
  spiralRoundabouts: boolean;
  independentSatNav: boolean;
  showMeTellMe: boolean;
}

export interface DrivingLessonItem {
  id: string;
  title: string;
  bookedDate: string;
  bookedTime: string;
  hours: number;
  completed: boolean;
  reflectionNotes?: string;
  timestamp: string;
}

export interface TheoryMockTestResult {
  id: string;
  date: string; // YYYY-MM-DD
  multipleChoiceScore: number; // out of 50 (pass mark: 43/50)
  hazardPerceptionScore: number; // out of 75 (pass mark: 44/75)
  passed: boolean;
  notes?: string;
  studyBlockTitle?: string;
  durationMins?: number;
  timestamp: string;
}

export interface TheoryStudyBlock {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  scheduledTime?: string; // HH:MM
  durationMins: number;
  studyCompleted: boolean;
  mockCompleted: boolean;
  multipleChoiceScore?: number; // out of 50 (pass mark: 43/50)
  hazardPerceptionScore?: number; // out of 75 (pass mark: 44/75)
  passed?: boolean;
  notes?: string;
  timestamp: string;
}

export interface HouseDepositBreakdown {
  myLifetimeIsa: number;
  husbandLifetimeIsa: number;
  myCashIsa: number;
  lastUpdated?: string;
}

export interface DrivingState {
  theoryBooked: boolean;
  theoryPassed: boolean;
  theoryTestDate?: string;
  theoryTestCentre?: string;
  theoryTestResult?: 'pass' | 'fail' | null;
  theoryTestReflection?: string;

  practicalBooked: boolean;
  practicalPassed: boolean;
  practicalTestDate?: string;
  practicalTestCentre?: string;
  practicalTestResult?: 'pass' | 'fail' | null;
  practicalTestReflection?: string;

  carAcquired: boolean;
  hoursLogged: number;
  lessons?: DrivingLessonItem[];
  theoryStudyBlocks?: TheoryStudyBlock[];
  mockTheoryTests?: TheoryMockTestResult[];
  manoeuvres: DrivingManoeuvres;
}

export interface DietGates {
  m1: boolean;
  m2: boolean;
  m3: boolean;
  lastCheckedDate?: string;
}

export interface DailyNutritionGateLog {
  id: string;
  dateKey: string; // YYYY-MM-DD
  dateLabel: string; // e.g. 'Mon, 18 Oct 2026'
  dayType: 'shift-day' | 'day-off';
  m1: boolean;
  m2: boolean;
  m3: boolean;
  waterGlasses: number;
  notes?: string;
  timestamp: string;
}

export interface DailyShiftVectorCheck {
  dateKey: string; // YYYY-MM-DD
  dayLabel: string; // 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun'
  isShiftDay: boolean;
  v4_m1: boolean; // Pre-shift high protein meal (00:15)
  v4_m2: boolean; // On-shift clean fuel & 2.5L water
  v4_m3: boolean; // Post-shift recovery meal (11:30, zero takeaway)
  v5_decomp: boolean; // 5-min post-shift spinal decompression
  v5_vilpa: boolean; // Daily warehouse VILPA stair intervals (12+ flights)
  v5_micro: boolean; // Daily micro-workout / mobility session
  v2_study_mock?: boolean; // Daily Driving Theory Study Block & Mock Test Gate Adherence
  updatedAt?: string;
}

export interface WorkoutsState {
  decomp: boolean;
  baseline: boolean;
}

export interface WorkoutHistoryItem {
  id: string;
  date: string;
  protocols: string;
  calories: number;
  fat: number;
  hours: number;
}

export interface MicroWorkoutItem {
  id: string;
  name: string;
  category: 'strength' | 'cardio' | 'mobility' | 'decompression' | 'vilpa' | 'custom';
  durationMinutes: number;
  sets?: number;
  reps?: number;
  weightKg?: number;
  calories: number;
  notes?: string;
  timestamp: string;
  dateFormatted: string;
}

export type MealCategory =
  | 'pre-shift'
  | 'on-shift-snack'
  | 'recovery'
  | 'general'
  | 'off-breakfast'
  | 'off-lunch'
  | 'off-dinner'
  | 'off-snack';

export interface MealLogItem {
  id: string;
  date: string;
  dateKey?: string; // YYYY-MM-DD
  entry: string;
  dayType?: 'shift-day' | 'day-off';
  category?: MealCategory;
  macroTags?: string[]; // e.g. ['High Protein', 'Complex Carbs', 'Veg/Micronutrients', 'Hydration', 'Social/Treat']
}

export interface AuditHistoryItem {
  id: string;
  date: string;
  weekKey?: string; // Monday YYYY-MM-DD of the sealed week
  status: string;
  reflection: string;
  verifiedCount?: number;
}

export interface ReflectionReportItem {
  id: string;
  date: string;
  weekKey?: string; // Monday YYYY-MM-DD of the sealed week
  tag: string;
  wealth: string;
  health: string;
  driving: string;
  emotions: string;
  upkeep: string;
  stressLevel?: number;
  energyLevel?: number;
  analyzedByCoach?: boolean;
  reportType?: 'daily' | 'weekly';
}

export interface DailyGoalProgressItem {
  id: string;
  date: string;
  timestamp: string;
  goalsAdvanced: string[];
  wins: string;
  energy: number;
  notes: string;
  dayType?: 'shift-day' | 'day-off';
}

export interface StepActivityLog {
  id: string;
  dateKey: string;
  totalSteps: number;
  walkingSteps: number;
  briskSteps: number;
  runningSteps: number;
  caloriesBurned: number;
  distanceKm: number;
  timestamp: string;
}

export interface PensionUpdateItem {
  id: string;
  date: string;
  stocksIsaBalance: number;
  workplacePensionBalance: number;
  totalCombined: number;
  notes?: string;
}

export interface PensionState {
  birthDate: string; // ISO YYYY-MM-DD
  targetRetirementAge: number; // default 63
  stocksIsaBalance: number; // £908
  stocksIsaWeekly: number; // £25
  stocksIsaTargetPostHouse: number; // £100
  workplacePensionBalance: number; // £8,642
  workplacePensionWeekly: number; // £82 (5% employee + 5% employer match)
  workplaceContributionPct: number; // 5%
  workplaceMatchPct: number; // 5% (5% max employer match)
  workplaceTargetPctPostHouse: number; // 10% employee contribution
  workplaceEmployerPostHousePct: number; // 5% (5% maximum employer match)
  workplacePostHouseWeekly?: number; // £123 (10% employee £82 + 5% employer £41)
  history: PensionUpdateItem[];
  lastUpdated: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

export type TaskCadence = 'daily' | 'weekly' | 'monthly';
export type TaskDayScope = 'work-day' | 'day-off' | 'all';
export type TaskCategory =
  | 'alarm'
  | 'shift-prep'
  | 'nutrition'
  | 'exercise'
  | 'daily-check'
  | 'audit'
  | 'reflection'
  | 'isa-pension'
  | 'driving'
  | 'task';

export interface DailyWeeklyTaskItem {
  id: string;
  title: string;
  description: string;
  cadence: TaskCadence;
  dayScope: TaskDayScope; // 'work-day' | 'day-off' | 'all'
  dueTime: string; // 'HH:MM' 24h designated time
  dueDayLabel?: string; // e.g. 'Every Friday', 'Every Sunday', '1st of Month', 'Mon-Thu Shift'
  dueDayOfWeek?: number; // 0=Sun, 1=Mon, ..., 6=Sat
  dueDayOfMonth?: number; // 1-31
  category: TaskCategory;
  completed: boolean;
  completedAt?: string;
  lastNotifiedDateKey?: string;
  targetDateKey?: string; // YYYY-MM-DD for dated/calendar tasks so past days are pruned
  isAlarmClock?: boolean;
  geminiActionPrompt?: string;
  linkedTab?: TabId;
  studyBlockId?: string;
  aiReasoning?: string;
  sourceReportType?: string;
  aiSuggested?: boolean;
  requiredStage?: LifecycleStageId;
  priority?: 'critical' | 'high' | 'recommended' | 'Medium' | 'Low' | 'High'; // Allow AI priority strings too
}

export interface SuggestedTaskAction {
  id: string;
  title: string;
  description: string;
  cadence: TaskCadence;
  dayScope: TaskDayScope;
  dueTime: string;
  dueDayLabel: string;
  category: TaskCategory;
  linkedTab?: TabId;
  geminiActionPrompt: string;
  aiReasoning: string;
  sourceReportType: string;
  priority: 'critical' | 'high' | 'recommended';
}


export interface NotificationSettings {
  goalsOverdueAlerts: boolean;
  mealSnackReminders: boolean;
  weeklyAuditAlerts: boolean;
  workoutPlanAlerts: boolean;
  workDayAlarmEnabled: boolean;
  workDayAlarmTime: string; // default '20:30' for 01:00 AMXL shift wake-up
  dinnerCookTimeWork: string; // default '21:00'
  workReadyCheckTime: string; // default '23:55'
  midShiftCheckTime: string; // default '05:30'
  postShiftLogTime: string; // default '13:00'
  sleepWindowStartWork?: string; // default '14:00' blackout sleep window
  sleepGateAlarmEnabled?: boolean;
  sleepGateAlarmTime?: string;
  dayOffAlarmEnabled?: boolean;
  dayOffWakeTime: string; // default '08:30'
  dayOffDinnerTime: string; // default '18:30'
  dayOffExerciseTime: string; // default '16:00'
  weeklyAuditDayTime: string; // default 'Sun 18:00'
  weeklyIsaUpdateDayTime: string; // default 'Fri 10:00'
  monthlyPensionDay: number; // default 1 (1st of month)
  dueProximityAlertsEnabled: boolean;
  hydrationAlertIntervalMins?: number;
  calendarAutoPullEnabled?: boolean;
  calendarEventAlertsEnabled?: boolean;
  firedTriggerRegistry?: Record<string, string>; // maps triggerId -> YYYY-MM-DD
  lastCheckedTimestamp?: string;
}

export interface PulledCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  startIso: string;
  endIso?: string;
  startDateKey?: string; // YYYY-MM-DD
  startTime24?: string; // HH:MM
  isAllDay: boolean;
  htmlLink?: string;
  shiftConflict?: boolean;
  shiftConflictType?: 'none' | 'shift-hours' | 'sleep-window';
  conflictNote?: string;
  suggestedCategory?: TaskCategory;
  linkedVector?: VectorFilterId;
  inferredVector?: string;
  linkedTab?: TabId;
}

export interface AiComprehensiveReportData {
  cadence?: ReportCadence;
  cycleKey?: string;
  generatedAt?: string;
  executiveOpinion?: string;
  aiExecutiveOpinion?: string;
  reflectionsAnalysis?:
    | string
    | {
        summaryOpinion: string;
        avgEnergy: string;
        avgStress: string;
        emotionalAndMentalInsight: string;
        upkeepAndDomesticInsight: string;
        wealthAndMobilityInsight: string;
        entriesAnalyzed: number;
      };
  mealsAndNutritionAnalysis?:
    | string
    | {
        summaryOpinion: string;
        hydrationStatus: string;
        gateAdherenceSummary: string;
        macroAndTakeawayOpinion: string;
        shiftVsDayOffComparison: string;
        mealsAnalyzed: number;
      };
  conditioningAndLogsAnalysis?: {
    summaryOpinion: string;
    vilpaAndStepsSummary: string;
    workoutsAndDecompSummary: string;
    auditsAndDailyWinsSummary: string;
    calendarAndScheduleSummary: string;
  };
  logsAndAuditsAnalysis?: string;
  calendarEventsSummary?: string;
  actionableRecommendations?: string[];
  tacticalRecommendations?: string[];
}

export type LifecycleStageId =
  | 'stage1_pre_house_pre_car'
  | 'stage2_pre_house_with_car'
  | 'stage3_house_with_car'
  | 'stage4_long_term_wealth';

export interface GalleryImageItem {
  id: string;
  label: string;
  caption: string;
  roomOrAngle: string;
  dimensionsOrSpec?: string;
  imageUrl: string;
}

export type UkHouseCategory = 'Detached' | 'Semi-Detached' | 'Terraced';

export interface HouseViewingItem {
  id: string;
  title: string;
  address: string;
  postcode: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  propertyType: string;
  houseCategory?: UkHouseCategory;
  ukHouseCategory?: UkHouseCategory;
  tenure?: string;
  purchaseOnly?: boolean;
  gardenDetails?: string;
  parkingDetails?: string;
  predictedMonthlyMortgage30Yr?: number;
  mortgageRatePct?: number;
  mortgageLoanAmount?: number;
  floorAreaSqFt?: number;
  councilTaxBand?: string;
  yearBuilt?: string;
  isNewBuild?: boolean;
  isBuyingScheme?: boolean;
  isRetirement?: boolean;
  epc: string;
  portal: 'Rightmove' | 'Zoopla' | 'OnTheMarket' | 'Custom';
  imageUrl: string;
  gallery?: GalleryImageItem[];
  description: string;
  agentName: string;
  agentPhone: string;
  agentEmail: string;
  portalUrl: string;
  viewingSecured: boolean;
  viewingDate?: string;
  viewingTime?: string;
  viewingNotes?: string;
  addedAt: string;
}

export interface CarListingItem {
  id: string;
  title: string;
  year: number;
  price: number;
  mileage: number;
  transmission: 'Automatic';
  transmissionDetail?: string;
  fuelType: string;
  fuelEconomyMpg?: string;
  engineSize: string;
  insuranceGroup: string;
  motExpiry: string;
  roadTaxAnnual?: string;
  mpgCombined?: string;
  doorsAndSeats?: string;
  bootCapacityLitres?: number;
  serviceHistorySummary?: string;
  colorName?: string;
  sellerName: string;
  sellerLocation: string;
  sellerPhone: string;
  sellerEmail: string;
  portalUrl: string;
  imageUrl: string;
  gallery?: GalleryImageItem[];
  description: string;
  inspectionSecured: boolean;
  inspectionDate?: string;
  notes?: string;
}

export type VectorFilterId =
  | 'ALL'
  | 'V01'
  | 'V02'
  | 'V03'
  | 'V04'
  | 'V05'
  | 'V06'
  | 'REPORTS'
  | 'AUDIT'
  | 'TASKS';

export interface ActionJournalItem {
  id: string;
  timestamp: string;
  dateKey: string;
  vector: VectorFilterId;
  category: string;
  title: string;
  detail: string;
  metricsSnapshot?: string;
}

export interface StartupStepChecklist {
  dateKey: string;
  step1ScheduleConfirmed: boolean;
  step2FinancialPacingVerified: boolean;
  step3DailyWinLogged: boolean;
  step4WeeklyGovernanceVerified: boolean;
  weeklySealedWeekKey?: string;
  completedAt?: string;
}

export type ReportCadence = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export interface LiveUkMortgageRates {
  boeBaseRatePct: number;
  ukAverage5YrFixed: number;
  ukAverage2YrFixed: number;
  bestBuy85Ltv5YrFixed: number;
  ftb90Ltv5YrFixed: number;
  sourceSummary: string;
  lastUpdated: string;
  sources?: { title: string; uri: string }[];
}

export interface PaidOffDebtInfo {
  originalMonthly: number;
  paidOffAt: string;
  category?: 'loan' | 'credit_card' | 'flex' | 'bill';
  notes?: string;
}

export interface DebtReallocationSummary {
  totalOriginalDebtsMonthly: number;
  activeDebtsMonthly: number;
  freedDebtsMonthly: number;
  freedDebtsWeekly: number;
  isHouseSecured: boolean;
  isCarSecured: boolean;
  isHouseAndCarSecured: boolean;
  reallocationFocus: 'house_savings' | 'discretionary_pots';
  minimumIsaMaintained: boolean;
  isaWeeklyRate: number;
  boostedDepositSurplusWeekly: number;
  boostedDepositSurplusMonthly: number;
  weeksSavedOnHouseDeposit: number;
  paidOffDebtsList: { name: string; monthly: number; weekly: number; paidOffAt: string }[];
  discretionaryPotsList: { name: string; currentWeekly: number; potentialWeekly: number }[];
}

export interface ExecutiveReportCommentary {
  topWin: string;
  primaryLeak: string;
  nextWeekDirective: string;
}

export interface WeeklySubmissionGateState {
  weekId: string;
  monthId: string;
  weeklyInputsSubmitted: boolean;
  weeklyAuditSubmitted: boolean;
  weeklyReflectionSubmitted: boolean;
  status: 'draft' | 'ready' | 'sent';
  updatedAt: string;
  sentAt?: string;
  recipientEmail?: string;
  commentary?: ExecutiveReportCommentary;
}

export interface MonthlySubmissionGateState {
  monthId: string;
  monthlyWealthSubmitted: boolean;
  monthlyAuditSubmitted: boolean;
  monthlyReportSubmitted: boolean;
  status: 'draft' | 'ready' | 'sent';
  updatedAt: string;
  sentAt?: string;
  recipientEmail?: string;
  commentary?: ExecutiveReportCommentary;
}

export interface SystemPatch {
  id: string;
  type: 'css' | 'config' | 'ui' | 'logic';
  target: string;
  value: any;
  description: string;
  timestamp: string;
  applied: boolean;
}

export interface AppState {
  currentLifecycleStage: LifecycleStageId;
  previewMortgageAssistant: boolean;
  testingUnlockMode?: boolean;
  preTestingSnapshot?: string | null;
  dismissedReportCycles?: Record<string, string>;
  weeklySubmissionGates?: Record<string, WeeklySubmissionGateState>;
  monthlySubmissionGates?: Record<string, MonthlySubmissionGateState>;
  workDayOverride: 'auto' | 'work-day' | 'day-off';
  dayOverrides?: Record<string, 'auto' | 'work-day' | 'day-off'>;
  preOneIncomePots?: Record<string, number> | null;
  vilpaCount: number;
  waterGlasses: number;
  transferHusband: number;
  yourGrossAnnualSalary: number;
  husbandAnnualSalary: number;
  borrowingCalculatorRatePct?: number;
  borrowingCalculatorTermYears?: number;
  borrowingCalculatorPropertyPrice?: number;
  borrowingCalculatorMultiplier?: number;
  liveUkMortgageRates?: LiveUkMortgageRates;
  depositCapital: number;
  depositTarget: number;
  houseDepositBreakdown?: HouseDepositBreakdown;
  emergencyFund: number;
  emergencyFundTarget: number;
  emergencyFundJointWeekly?: number;
  emergencyFundExcluded?: boolean;
  emergencyFundUserWeekly?: number;
  emergencyFundHusbandWeekly?: number;
  furnitureStash: number;
  furnitureTarget: number;
  furnitureVaultPersonalWeekly?: number;
  furnitureVaultJointWeekly?: number;
  furnitureVaultExcluded?: boolean;
  furnitureVaultUserWeekly?: number;
  furnitureVaultHusbandWeekly?: number;
  carVaultBalance?: number;
  carVaultTarget?: number;
  carVaultPersonalWeekly?: number;
  carVaultExcluded?: boolean;
  carVaultUserWeekly?: number;
  carVaultHusbandWeekly?: number;
  pots: Record<string, number>;
  jointBills: Record<string, number>;
  personalBills: Record<string, number>;
  paidOffDebts?: Record<string, PaidOffDebtInfo>;
  creditCardBalance?: number;
  creditCardCleared?: boolean;
  monzoFlexClearedThisMonth: boolean;
  monzoFlexLastClearedDate?: string;
  pension: PensionState;
  goalsChecklists: GoalsChecklists;
  houseBuyingSteps: HouseBuyingSteps;
  driving: DrivingState;
  vaultDay: number;
  vaultCompletedDays: number[];
  dietGates: DietGates;
  dailyNutritionLogs: DailyNutritionGateLog[];
  dailyShiftVectors: Record<string, DailyShiftVectorCheck>;
  scheduledTasks: DailyWeeklyTaskItem[];
  pulledCalendarEvents?: PulledCalendarEvent[];
  lastCalendarPullAt?: string;
  lastCalendarPullTimestamp?: string;
  calendarAiAnalysis?: string;
  calendarAnalysisSummary?: string;
  aiGeneratedReportsCache?: Record<string, AiComprehensiveReportData>;
  aiReportOpinions?: Record<string, AiComprehensiveReportData>;
  firedTriggerKeys?: Record<string, string>;
  systemPatches?: SystemPatch[];
  workouts: WorkoutsState;
  workoutHistory: WorkoutHistoryItem[];
  microWorkouts: MicroWorkoutItem[];
  auditHistory: AuditHistoryItem[];
  reflectionReports: ReflectionReportItem[];
  dailyProgressLogs: DailyGoalProgressItem[];
  mealLogs: MealLogItem[];
  dailySteps: number;
  stepHistory: StepActivityLog[];
  securedHouseViewings: HouseViewingItem[];
  carSearchShortlist: CarListingItem[];
  actionJournal: ActionJournalItem[];
  startupChecklist?: StartupStepChecklist;
  biometricCredentialId?: string;
  biometricPin?: string;
  pushRemindersEnabled: boolean;
  notificationSettings: NotificationSettings;
  audioEnabled: boolean;
  hapticsEnabled: boolean;
  ttsEnabled: boolean;
  systemVolume: number;
  isAODActive: boolean;
  isRecentsOpen: boolean;
  coachPersona: 'drill' | 'executive' | 'medic';
  customAppName?: string;
  customCurrencySymbol?: string;
  customCoachPrompt?: string;
  isUniversalBlankTemplate?: boolean;
  userXP: number;
  userLevel: number;
  achievements: string[];
  pinnedDashboardTasks?: DailyWeeklyTaskItem[];
  lastAiSuggestedActions?: {
    analysisSummary: string;
    suggestions: SuggestedTaskAction[];
  };
  matrixLogs: { id: string; msg: string; time: string; type: 'info' | 'warn' | 'success' }[];
  themeMode: 'digital' | 'oled' | 'neon';
  deviceFrame: 'phone' | 'tablet' | 'fold' | 'laptop' | 'fullscreen';
  oneIncomeMode: boolean;
  lastDailyAnalysisDate?: string;
  lastActiveDateKey?: string;
  lastGoogleFitSyncTime?: string;
}

export type TabId =
  | 'dashboard'
  | 'analytics'
  | 'property'
  | 'finance'
  | 'driving'
  | 'health'
  | 'reflections'
  | 'audit'
  | 'coach';


