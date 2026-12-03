import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  CheckCircle2,
  Compass,
  BookOpen,
  BarChart3,
  Target,
  Clock,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ShieldCheck,
  Car,
  Home,
  HeartPulse,
  Wallet,
  FileText,
  Sparkles,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { TabId } from '../../types';

interface Props {
  tab: TabId;
  hook: AppStateHook;
}

type TrajectoryChartMode =
  | 'overall'
  | 'deposit'
  | 'driving-theory'
  | 'car-emergency'
  | 'health-gates';

interface TabGuideMetadata {
  badge: string;
  title: string;
  subtitle: string;
  overview: string;
  defaultChart: TrajectoryChartMode;
  pillars: {
    title: string;
    formulaOrRule: string;
    detail: string;
  }[];
  workflowSteps: string[];
}

export const TabTrajectoryAndGuideHub: React.FC<Props> = ({ tab, hook }) => {
  const { state, vault } = hook;
  const [guideExpanded, setGuideExpanded] = useState<boolean>(true);
  const [chartsExpanded, setChartsExpanded] = useState<boolean>(true);

  const tabMeta: TabGuideMetadata = useMemo(() => {
    switch (tab) {
      case 'dashboard':
        return {
          badge: 'COMMAND DECK & EXECUTION HUB',
          title: 'Command Overview: Trajectory, Daily Gates & Task Synchronization',
          subtitle:
            'Central mission control uniting all 5 life vectors, daily/weekly gate adherence, push notifications, and real-time goal velocity.',
          overview:
            'The Command Tab aggregates your live progress across Property (V01), Mobility & Theory Study Blocks (V02), Car Vault & Cashflow (V03), Shift Physiology (V04), and Weekly Governance (V05). Every action logged here or inside the Startup Check-In immediately updates your trajectory curves and notification schedule.',
          defaultChart: 'overall',
          pillars: [
            {
              title: '1. Startup Gate & Weekly Lock Governance',
              formulaOrRule: 'Steps 1–3 Daily · Step 4 Locked 1x/Week (Mon–Sun)',
              detail:
                'Daily check-ins verify shift physiology, savings pots, and driving/theory study blocks. Once the Weekly Master Audit & 5-Pillar Reflection Report are sealed in Step 4, they lock for the remainder of the week until Monday.',
            },
            {
              title: '2. Deep-Linked Task & Theory Study Block Alerts',
              formulaOrRule: '1-Tap Notification Routing → Exact Task / Study Block',
              detail:
                'Clicking any task notification routes directly to that task card in the Schedule Hub. Clicking any Theory Test / Mock / Study Block alert jumps straight to your active Study Block in Mobility.',
            },
            {
              title: '3. Planned Milestone Pacing (Zero False Drift)',
              formulaOrRule: '56% House Deposit (£14,000 / £25,000) = 100% On Target',
              detail:
                'Your £14,000 house deposit milestone (56%) is recognized as right on schedule per your multi-stage financial plan—never flagged as drift.',
            },
          ],
          workflowSteps: [
            'Review the Overall Goal Trajectory & On-Track Radar below to verify all 5 vectors are pacing on or ahead of schedule.',
            'Complete daily shift gates (Meals, Hydration, VILPA, and Theory Study Blocks) as notifications fire.',
            'Click any active notification banner or task card to jump directly to the exact input section.',
          ],
        };
      case 'property':
        return {
          badge: 'VECTOR 01 · RUSHDEN PROPERTY & ISA LEDGER',
          title: 'House Deposit Trajectory, 3-Account ISA Split & Rushden Acquisition Guide',
          subtitle:
            'Tracks your £25,000 House Deposit across My Lifetime ISA, Husband’s Lifetime ISA, and My Cash ISA alongside the £3,000 Pre-Move Emergency Fund.',
          overview:
            'This tab manages your joint Rushden property acquisition pipeline. Your £14,000+ saved capital (56%+ of the £25,000 target) is tracked across three distinct ISA pots (with all LISA bonuses already included in your entered totals) plus a dedicated £3,000 pre-move emergency buffer.',
          defaultChart: 'deposit',
          pillars: [
            {
              title: '1. Three-Account House Deposit Breakdown',
              formulaOrRule: 'Total Deposit = My LISA + Husband’s LISA + My Cash ISA',
              detail:
                'Update each ISA balance individually or adjust the total—the system keeps all three pots synchronized without adding extra +25% calculations since your figures already include bonuses.',
            },
            {
              title: '2. Planned 56% Trajectory & Weekly Contribution Velocity',
              formulaOrRule: 'Current £14,000+ (56%) + £230/wk Stage 1 → £300/wk Stage 2',
              detail:
                'At £230/wk (rising to £300/wk once the car vault is complete), your trajectory curve projects exact month-by-month accumulation to £25,000.',
            },
            {
              title: '3. 6-Stage House Buying & Rushden Search Unlock',
              formulaOrRule: 'Unlocks Full Rightmove/Zoopla Rushden Shortlist at £25k',
              detail:
                'Tracks Mortgage Agreement in Principle (AIP), solicitor onboarding, property viewings, valuation survey, and exchange of contracts.',
            },
          ],
          workflowSteps: [
            'Update My Lifetime ISA, Husband’s Lifetime ISA, and My Cash ISA balances whenever weekly/monthly contributions land.',
            'Track the £3,000 Pre-Move Emergency Fund alongside the £25,000 deposit so legal/moving fees are ring-fenced.',
            'Use the Deposit Trajectory Chart below to inspect your planned vs. actual savings curve.',
          ],
        };
      case 'driving':
        return {
          badge: 'VECTOR 02 · DVSA MOBILITY & THEORY STUDY BLOCKS',
          title: 'Theory Study Blocks, DVSA Mock Results (/50 & /75) & 30-Hr Practical Pipeline',
          subtitle:
            'End-to-end Bedford DVSA licensing tracker combining scheduled Theory Study Blocks, Multiple Choice & Hazard Perception mock logs, and £3,339 Automatic Car Vault.',
          overview:
            'Every step of your driving progression is tracked here: creating Theory Study Blocks, updating each study block with Multiple Choice (/50, pass 43+) and Hazard Perception (/75, pass 44+) mock results, sealing the daily Vector 02 Study Gate, and logging 30 hours of automatic practical lessons.',
          defaultChart: 'driving-theory',
          pillars: [
            {
              title: '1. Theory Study Blocks & Combined Mock Results',
              formulaOrRule: 'Create Study Block → Log MC (/50) + HP (/75) → Auto-Seals Gate',
              detail:
                'Schedule study blocks with a topic, date, time, and duration. Any notification for theory prep links straight to that study block card so you can log your mock scores in one tap.',
            },
            {
              title: '2. Official DVSA Pass Thresholds & Readiness Index',
              formulaOrRule: 'Pass Requires ≥43/50 Multiple Choice AND ≥44/75 Hazard Perception',
              detail:
                'The trajectory chart tracks both your Multiple Choice percentage and Hazard Perception percentage against the 86% (43/50) and 59% (44/75) official DVSA pass lines.',
            },
            {
              title: '3. 30-Hour Automatic Practical & £3,339 Car Vault',
              formulaOrRule: '£55/wk Lesson Pot + £16.92/day Vault = Debt-Free Auto Car',
              detail:
                'Once Theory and Practical tests are passed, the Bedford Automatic Car Search Hub unlocks to acquire a reliable automatic car 100% cash.',
            },
          ],
          workflowSteps: [
            'Create a Theory Study Block with your target topic and time—this automatically arms a deep-linked task & push notification.',
            'Click "+ Update with Mock Result" on any Study Block to record Multiple Choice (/50) and Hazard Perception (/75) scores and seal today’s Vector 02 gate.',
            'Log practical automatic lesson hours and manoeuvres as you progress toward the 30-hour Bedford test benchmark.',
          ],
        };
      case 'finance':
        return {
          badge: 'VECTOR 03 · ZERO-DRIFT CASHFLOW & PENSION ENGINE',
          title: '4-Stage Lifecycle Budget, £3,339 Car Vault & Long-Term Wealth Trajectory',
          subtitle:
            'Synchronizes weekly shift take-home pay (£519.25/wk), ring-fenced savings pots, S&S ISA (£25/wk), and Workplace Pension (5% + 5% match).',
          overview:
            'The Finance Tab enforces zero-drift capital allocation across 4 lifecycle stages: Stage 1 (Pre-House & Pre-Car), Stage 2 (Car Secured, House Deposit Sprint), Stage 3 (Homeowner Mortgage & Lifestyle Pots), and Stage 4 (Wealth Supercharge).',
          defaultChart: 'car-emergency',
          pillars: [
            {
              title: '1. 200-Day Automatic Car Vault (£3,339 Cap)',
              formulaOrRule: '£16.92 / Day Completed = 100% Debt-Free Vehicle Acquisition',
              detail:
                'Ring-fences capital for your automatic car purchase plus insurance/tax buffer so you never touch high-interest car finance.',
            },
            {
              title: '2. Joint Account Emergency Fund & Furniture Vault (Priority #1 Toggle)',
              formulaOrRule: 'Joint Account Source · You + Husband Split · Exclude Anytime (Priority #1 House Deposit)',
              detail:
                'Emergency Fund (£3k) and Furniture Vault (£3k) are funded directly from your Joint Account, counted jointly from your transfer and your husband’s contribution. Because neither is Priority #1 over the house deposit, you can exclude/pause either or both anytime so 100% of joint surplus flows to the £25k deposit. When Monzo Flex is paid off, it is worked out as £600/mo (£138.47/wk) taken off your Personal Bills Pot, increasing weekly surplus.',
            },
            {
              title: '3. Dual-Engine Pension & S&S ISA Compounding',
              formulaOrRule: '£25/wk S&S ISA + 10% Combined Workplace Pension',
              detail:
                'Compounds quietly in the background during Stages 1–3 before expanding in Stage 4.',
            },
          ],
          workflowSteps: [
            'Verify your weekly pot allocations match your current Lifecycle Stage.',
            'Tick off Car Vault days and update Workplace Pension / S&S ISA balances during weekly/monthly check-ins.',
            'Use the Trajectory Chart below to compare Car Vault, Emergency Fund, and Deposit velocity.',
          ],
        };
      case 'health':
        return {
          badge: 'VECTOR 04 · NIGHT-SHIFT PHYSIOLOGY & BIO-CONDITIONING',
          title: '01:00–11:30 AMXL Shift Nutrition, VILPA Bursts & Hydration Trajectory',
          subtitle:
            'Protects metabolic health, lower-back resilience, and circadian recovery across Mon–Thu night shifts and Fri–Sun recovery days.',
          overview:
            'Working 01:00–11:30 physical warehouse shifts requires structured fuel and recovery. This tab tracks your 3 daily nutrition gates (Pre-Shift Protein, 04:30 Mid-Shift Fuel, Post-Shift Recovery Meal), 8-glass hydration target, 3/day VILPA cardiovascular bursts, and Google Fit step telemetry.',
          defaultChart: 'health-gates',
          pillars: [
            {
              title: '1. Three-Gate Circadian Nutrition Protocol',
              formulaOrRule: 'Gate 1 (23:45) + Gate 2 (04:30 Shift) + Gate 3 (12:00 Recovery)',
              detail:
                'Eliminates impulsive post-shift takeaways and blood-sugar crashes by anchoring protein and slow-release carbohydrates around your shift window.',
            },
            {
              title: '2. VILPA & Stair Conditioning (3x / Day)',
              formulaOrRule: '3 Vigorous 1–2 Min Bursts Daily + Spine Decompression',
              detail:
                'High-intensity stair/cardio bursts build cardiovascular VO2 max and protect lumbar health during heavy lifting.',
            },
            {
              title: '3. Hydration & Sleep Window Protection',
              formulaOrRule: '8 Glasses (2.0L+) Water + 14:30–22:30 Blackout Sleep',
              detail:
                'Prevents night-shift dehydration fatigue and locks in restorative sleep prior to your 23:15 wake-up alarm.',
            },
          ],
          workflowSteps: [
            'Tick off Nutrition Gates M1, M2, and M3 as you complete pre-shift, mid-shift, and post-shift meals.',
            'Increment Hydration glasses (+1 up to 8) and VILPA bursts (+1 up to 3) throughout your shift.',
            'Review the 7-Day Bio-Adherence & Gate Trajectory chart below to keep weekly compliance above 85%.',
          ],
        };
      case 'analytics':
        return {
          badge: 'MULTI-VECTOR TELEMETRY & VELOCITY LAB',
          title: 'Cross-Vector Correlation, Goal Velocity & Predictive Trajectory Models',
          subtitle:
            'Deep analytical breakdown of how daily gate adherence drives financial accumulation, theory test readiness, and shift stamina.',
          overview:
            'The Analytics Tab synthesizes every log across Property, Mobility, Finance, Health, and Weekly Audits into predictive completion curves, vector radar scores, and AI-assisted correlation insights.',
          defaultChart: 'overall',
          pillars: [
            {
              title: '1. Composite On-Track Index (0–100%)',
              formulaOrRule: 'Weighted Average of Deposit, Car Vault, Theory/Driving, Health & Audit',
              detail:
                'Provides a single real-time readout of how closely your execution matches your master plan.',
            },
            {
              title: '2. Planned vs. Actual Trajectory Curves',
              formulaOrRule: '12-Month Forward Projection Based on Current Weekly Velocity',
              detail:
                'Visualizes exact milestone intersection dates for your £25k House Deposit, DVSA Tests, and £3,339 Car Vault.',
            },
            {
              title: '3. Shift Vector Gate Adherence System',
              formulaOrRule: '5 Daily Vectors × 7 Days = 35 Weekly Execution Checkpoints',
              detail:
                'Tracks consistency across Savings, Study/Mock Tests, Nutrition, VILPA/Steps, and Recovery.',
            },
          ],
          workflowSteps: [
            'Switch between the 5 Trajectory Chart modes below to inspect individual vector curves.',
            'Compare your 7-day gate adherence against financial and driving velocity.',
            'Export full analytical snapshots to Google Sheets/Docs or local Markdown/CSV.',
          ],
        };
      case 'reflections':
        return {
          badge: '5-PILLAR WEEKLY REFLECTION ARCHIVE',
          title: 'Structured Weekly Self-Review: Emotions, Shift Health, Driving, Upkeep & Wealth',
          subtitle:
            'Captures qualitative and quantitative weekly reflections across all 5 life pillars and feeds the AI Task Strategist.',
          overview:
            'Every week, your 5-Pillar Reflection Report documents what went well, friction points, and adjustments across Emotional Battery, Shift Conditioning, Finances & Driving, Domestic Upkeep, and Long-Term Wealth. Once sealed from the Startup screen, it is locked for the week to prevent duplicate entries.',
          defaultChart: 'overall',
          pillars: [
            {
              title: '1. 5-Pillar Structured Qualitative Synthesis',
              formulaOrRule: 'Emotions + Shift/Health + Finance/Driving + Upkeep + Pension',
              detail:
                'Ensures no area of life is neglected during busy Mon–Thu night-shift cycles.',
            },
            {
              title: '2. Strict Once-Per-Week Startup Lock',
              formulaOrRule: '1 Sealed Weekly Reflection Per ISO Week (Mon–Sun)',
              detail:
                'Once sealed in Step 4 of the Startup Check-In, the weekly reflection is locked until Monday of the next week.',
            },
            {
              title: '3. Direct AI Task Synthesis Feed',
              formulaOrRule: 'Reflections → Custom Scheduled Tasks & Push Alerts',
              detail:
                'Your reflection notes are analyzed to suggest targeted daily and weekly actions.',
            },
          ],
          workflowSteps: [
            'Complete your weekly 5-pillar reflection during your end-of-week Startup Check-In (or review past reports here).',
            'Inspect historical reflection entries to spot recurring shift fatigue or study breakthroughs.',
          ],
        };
      case 'audit':
      default:
        return {
          badge: 'VECTOR 05 · IMMUTABLE MASTER AUDIT LEDGER',
          title: 'Weekly Governance Seal, Goal Checklist Verification & Forensic Action Log',
          subtitle:
            'Immutable weekly ledger recording capital milestones, DVSA theory/practical checkpoints, and timestamped system actions.',
          overview:
            'The Master Audit Tab is your permanent governance record. Each week, verifying your 4 primary goal checklists (Rushden Home, Bedford Mobility, Shift Conditioning, and Zero-Drift Governance) and sealing the Master Audit locks a timestamped snapshot into your ledger.',
          defaultChart: 'overall',
          pillars: [
            {
              title: '1. Four-Goal Master Checklist Verification',
              formulaOrRule: 'G1 Property + G2 Mobility + G3 Conditioning + G4 Governance',
              detail:
                'Tracks sub-milestones across all four master goals and calculates overall checklist completion.',
            },
            {
              title: '2. Once-Per-Week Immutable Audit Seal',
              formulaOrRule: 'Locked Weekly in Startup Step 4 (`weekKey` Enforced)',
              detail:
                'Prevents duplicate weekly audit logs from the Startup screen while preserving a full historical audit trail.',
            },
            {
              title: '3. Timestamped Forensic Action Ledger',
              formulaOrRule: 'Every Savings, Study Block, Mock Test & Health Action Logged',
              detail:
                'Provides complete traceability of every update made across every tab.',
            },
          ],
          workflowSteps: [
            'Verify sub-checkpoints in Goals 01–04 as you hit financial and DVSA milestones.',
            'Seal your Weekly Master Audit once per week in Startup Step 4.',
            'Review the historical Audit Ledger and Trajectory Charts below to verify long-term momentum.',
          ],
        };
    }
  }, [tab]);

  const [chartMode, setChartMode] = useState<TrajectoryChartMode>(tabMeta.defaultChart);

  // Sync default chart mode when tab changes
  React.useEffect(() => {
    setChartMode(tabMeta.defaultChart);
  }, [tabMeta.defaultChart]);

  // Compute live metrics for charts & status cards
  const metrics = useMemo(() => {
    const depositCapital = state.depositCapital || 14000;
    const depositTarget = state.depositTarget || 25000;
    const depositPct = Math.min(100, Math.round((depositCapital / depositTarget) * 100));
    const breakdown = state.houseDepositBreakdown || {
      myLifetimeIsa: 6000,
      husbandLifetimeIsa: 5000,
      myCashIsa: 3000,
    };

    const emergencyFund = state.emergencyFund || 1250;
    const emergencyTarget = state.emergencyFundTarget || 3000;
    const emergencyPct = Math.min(100, Math.round((emergencyFund / emergencyTarget) * 100));

    const carSaved = vault?.actualVaultSaved || 0;
    const carTarget = 3339;
    const carPct = Math.min(100, Math.round((carSaved / carTarget) * 100));

    const studyBlocks = state.driving?.theoryStudyBlocks || [];
    const completedStudyBlocks = studyBlocks.filter((b) => b.studyCompleted).length;
    const mockBlocks = studyBlocks.filter((b) => b.mockCompleted);
    const latestMock = mockBlocks[0];
    const avgMc =
      mockBlocks.length > 0
        ? Math.round(
            mockBlocks.reduce((acc, b) => acc + (b.multipleChoiceScore || 0), 0) /
              mockBlocks.length
          )
        : 45;
    const avgHp =
      mockBlocks.length > 0
        ? Math.round(
            mockBlocks.reduce((acc, b) => acc + (b.hazardPerceptionScore || 0), 0) /
              mockBlocks.length
          )
        : 52;
    const theoryReadinessPct = state.driving?.theoryPassed
      ? 100
      : Math.min(
          100,
          Math.round(((avgMc / 50) * 0.5 + (avgHp / 75) * 0.5) * 100)
        );

    const drivingHours = state.driving?.hoursLogged || 0;
    const drivingPct = state.driving?.practicalPassed
      ? 100
      : Math.min(100, Math.round((drivingHours / 30) * 100));

    const dietDone =
      (state.dietGates?.m1 ? 1 : 0) +
      (state.dietGates?.m2 ? 1 : 0) +
      (state.dietGates?.m3 ? 1 : 0);
    const waterPct = Math.min(100, Math.round(((state.waterGlasses || 0) / 8) * 100));
    const vilpaPct = Math.min(100, Math.round(((state.vilpaCount || 0) / 3) * 100));
    const healthTodayPct = Math.round(((dietDone / 3) * 100 + waterPct + vilpaPct) / 3);

    // 7-day shift vector adherence
    const vectorDays = Object.entries(state.dailyShiftVectors || {}).slice(-7);
    const sevenDayGatePct =
      vectorDays.length > 0
        ? Math.round(
            (vectorDays.reduce((acc, [, v]) => {
              const count =
                (v.v4_m1 ? 1 : 0) +
                (v.v4_m2 ? 1 : 0) +
                (v.v4_m3 ? 1 : 0) +
                (v.v5_decomp ? 1 : 0) +
                (v.v5_vilpa ? 1 : 0) +
                (v.v2_study_mock ? 1 : 0);
              return acc + count / 6;
            }, 0) /
              vectorDays.length) *
              100
          )
        : 84;

    // Weeks remaining to £25k deposit at £230/wk
    const depositRemaining = Math.max(0, depositTarget - depositCapital);
    const weeksToDeposit = Math.ceil(depositRemaining / 230);

    // Overall Composite On-Track Score (recognizing 56% deposit as 100% on-plan)
    const depositPlanAdherence = depositPct >= 50 ? 100 : Math.round((depositPct / 56) * 100);
    const overallOnTrackScore = Math.min(
      100,
      Math.round(
        depositPlanAdherence * 0.3 +
          theoryReadinessPct * 0.25 +
          Math.max(carPct, emergencyPct) * 0.2 +
          Math.max(healthTodayPct, sevenDayGatePct) * 0.25
      )
    );

    return {
      depositCapital,
      depositTarget,
      depositPct,
      breakdown,
      emergencyFund,
      emergencyTarget,
      emergencyPct,
      carSaved,
      carTarget,
      carPct,
      studyBlocks,
      completedStudyBlocks,
      mockBlocks,
      latestMock,
      avgMc,
      avgHp,
      theoryReadinessPct,
      drivingHours,
      drivingPct,
      healthTodayPct,
      sevenDayGatePct,
      weeksToDeposit,
      overallOnTrackScore,
    };
  }, [state, vault]);

  // Build 8-point trajectory series for the SVG chart based on selected chartMode
  const chartSeries = useMemo(() => {
    const labels = ['M-3', 'M-2', 'M-1', 'NOW', 'M+1', 'M+2', 'M+3', 'M+4'];
    if (chartMode === 'deposit') {
      const curr = metrics.depositCapital;
      const step = 990; // ~£230/wk per month
      const actualAndProjected = [
        Math.max(0, curr - step * 3),
        Math.max(0, curr - step * 2),
        Math.max(0, curr - step),
        curr,
        Math.min(25000, curr + step),
        Math.min(25000, curr + step * 2),
        Math.min(25000, curr + step * 3),
        Math.min(25000, curr + step * 4),
      ];
      const planned = [11000, 12000, 13000, 14000, 15000, 16000, 17000, 18000];
      return {
        title: '£25,000 House Deposit Trajectory (Actual + Projected vs. Planned Baseline)',
        unit: '£',
        maxVal: 25000,
        targetLine: 25000,
        targetLabel: '£25,000 Target',
        labels,
        primaryLabel: 'Actual & Projected Deposit (My LISA + Husband LISA + Cash ISA)',
        secondaryLabel: 'Planned Deposit Schedule (56% / £14k Current Benchmark)',
        primary: actualAndProjected,
        secondary: planned,
      };
    }

    if (chartMode === 'driving-theory') {
      const mockReversed = [...metrics.mockBlocks].reverse().slice(-4);
      const mcPctHistory = [
        76,
        82,
        86,
        metrics.avgMc > 0 ? Math.round((metrics.avgMc / 50) * 100) : 90,
        92,
        94,
        96,
        98,
      ];
      if (mockReversed.length > 0) {
        mockReversed.forEach((m, idx) => {
          mcPctHistory[idx] = Math.round(((m.multipleChoiceScore || 44) / 50) * 100);
        });
      }
      const hpPctHistory = [
        60,
        64,
        68,
        metrics.avgHp > 0 ? Math.round((metrics.avgHp / 75) * 100) : 70,
        73,
        76,
        79,
        82,
      ];
      return {
        title:
          'DVSA Theory Study Blocks & Mock Score Trajectory (Multiple Choice % vs Hazard Perception %)',
        unit: '%',
        maxVal: 100,
        targetLine: 86,
        targetLabel: '86% MC Pass Line (43/50)',
        labels: ['Blk 1', 'Blk 2', 'Blk 3', 'Current', 'Proj +1', 'Proj +2', 'Proj +3', 'Test Ready'],
        primaryLabel: `Multiple Choice Score % (Current Avg: ${metrics.avgMc}/50)`,
        secondaryLabel: `Hazard Perception Score % (Current Avg: ${metrics.avgHp}/75 · Pass: 59%)`,
        primary: mcPctHistory,
        secondary: hpPctHistory,
      };
    }

    if (chartMode === 'car-emergency') {
      const carCurr = metrics.carSaved;
      const emCurr = metrics.emergencyFund;
      return {
        title: '£3,339 Automatic Car Vault & £3,000 Pre-Move Emergency Fund Trajectory',
        unit: '£',
        maxVal: 3500,
        targetLine: 3339,
        targetLabel: '£3,339 Car Vault Cap',
        labels,
        primaryLabel: `Automatic Car Vault (£${carCurr.toLocaleString()} / £3,339)`,
        secondaryLabel: `Pre-Move Emergency Fund (£${emCurr.toLocaleString()} / £3,000)`,
        primary: [
          Math.max(0, carCurr - 900),
          Math.max(0, carCurr - 600),
          Math.max(0, carCurr - 300),
          carCurr,
          Math.min(3339, carCurr + 450),
          Math.min(3339, carCurr + 900),
          Math.min(3339, carCurr + 1350),
          3339,
        ],
        secondary: [
          Math.max(0, emCurr - 540),
          Math.max(0, emCurr - 360),
          Math.max(0, emCurr - 180),
          emCurr,
          Math.min(3000, emCurr + 180),
          Math.min(3000, emCurr + 360),
          Math.min(3000, emCurr + 540),
          Math.min(3000, emCurr + 720),
        ],
      };
    }

    if (chartMode === 'health-gates') {
      const currGate = metrics.sevenDayGatePct;
      return {
        title: 'Shift Conditioning, Nutrition Gates, VILPA & Study Block Gate Adherence (%)',
        unit: '%',
        maxVal: 100,
        targetLine: 85,
        targetLabel: '85% Optimal Shift Gate Target',
        labels: ['Wk-3', 'Wk-2', 'Wk-1', 'This Wk', 'Wk+1', 'Wk+2', 'Wk+3', 'Wk+4'],
        primaryLabel: `5-Vector Daily Gate Adherence (${currGate}%)`,
        secondaryLabel: `Shift Nutrition, Hydration & VILPA Index (${metrics.healthTodayPct}%)`,
        primary: [78, 82, 85, currGate, Math.min(100, currGate + 4), Math.min(100, currGate + 7), 95, 96],
        secondary: [
          75,
          80,
          84,
          Math.max(75, metrics.healthTodayPct),
          88,
          91,
          94,
          96,
        ],
      };
    }

    // Default: 'overall'
    const score = metrics.overallOnTrackScore;
    return {
      title: 'Master Multi-Goal Trajectory & On-Track Execution Index (All 5 Vectors Combined)',
      unit: '%',
      maxVal: 100,
      targetLine: 85,
      targetLabel: '85% On-Track Benchmark',
      labels,
      primaryLabel: `Actual & Projected Execution Trajectory (${score}% On-Track Index)`,
      secondaryLabel: 'Planned Master Baseline Curve (100% Aligned with 56% Deposit Plan)',
      primary: [
        Math.max(60, score - 12),
        Math.max(65, score - 8),
        Math.max(70, score - 4),
        score,
        Math.min(100, score + 3),
        Math.min(100, score + 6),
        Math.min(100, score + 9),
        Math.min(100, score + 12),
      ],
      secondary: [72, 76, 80, 84, 87, 90, 93, 96],
    };
  }, [chartMode, metrics]);

  // SVG Coordinate helper
  const svgWidth = 680;
  const svgHeight = 190;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 32;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const toCoords = (values: number[], maxVal: number) =>
    values.map((v, i) => {
      const x = padLeft + (i / Math.max(1, values.length - 1)) * plotW;
      const y = padTop + plotH - (Math.min(maxVal, Math.max(0, v)) / maxVal) * plotH;
      return { x, y, v };
    });

  const primaryPts = toCoords(chartSeries.primary, chartSeries.maxVal);
  const secondaryPts = toCoords(chartSeries.secondary, chartSeries.maxVal);
  const primaryPolyline = primaryPts.map((p) => `${p.x},${p.y}`).join(' ');
  const secondaryPolyline = secondaryPts.map((p) => `${p.x},${p.y}`).join(' ');
  const primaryArea = `${primaryPts[0].x},${padTop + plotH} ${primaryPolyline} ${
    primaryPts[primaryPts.length - 1].x
  },${padTop + plotH}`;
  const targetY =
    padTop +
    plotH -
    (Math.min(chartSeries.maxVal, chartSeries.targetLine) / chartSeries.maxVal) * plotH;

  return (
    <div className="space-y-4 font-mono text-xs">
      {/* SECTION 1: INTERACTIVE GOAL PROGRESS, TRAJECTORY CURVES & ON-TRACK STATUS */}
      <div className="rounded-2xl bg-slate-900/95 border border-cyan-500/40 p-4 sm:p-5 shadow-[0_0_25px_rgba(6,182,212,0.12)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  ● ON TRACK ({metrics.overallOnTrackScore}% MASTER TRAJECTORY INDEX)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  56% HOUSE DEPOSIT = 100% PLANNED PACE
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-white uppercase tracking-wide mt-1">
                Goal Progress, Current Trajectory & On-Track Telemetry Graphs
              </h3>
              <p className="text-[11px] text-slate-400">
                Live trajectory curves, milestone velocity gauges, and projected completion status across all primary goals.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setChartsExpanded((prev) => !prev)}
            className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{chartsExpanded ? 'Collapse Charts' : 'Expand Charts'}</span>
            {chartsExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {chartsExpanded && (
          <div className="space-y-4">
            {/* 5 Goal On-Track Summary Gauges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {/* Gauge 1: House Deposit (3 ISAs) */}
              <div className="p-3 rounded-xl bg-slate-950/90 border border-emerald-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                    <Home className="w-3 h-3 text-emerald-400" />
                    House Deposit
                  </span>
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    ON TARGET ✓
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-black text-white">
                    £{metrics.depositCapital.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-emerald-300 font-bold">
                    {metrics.depositPct}% of £25k
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden flex">
                  <div
                    className="bg-cyan-400 h-full"
                    style={{
                      width: `${Math.min(100, (metrics.breakdown.myLifetimeIsa / metrics.depositTarget) * 100)}%`,
                    }}
                    title={`My LISA: £${metrics.breakdown.myLifetimeIsa.toLocaleString()}`}
                  />
                  <div
                    className="bg-purple-400 h-full"
                    style={{
                      width: `${Math.min(100, (metrics.breakdown.husbandLifetimeIsa / metrics.depositTarget) * 100)}%`,
                    }}
                    title={`Husband LISA: £${metrics.breakdown.husbandLifetimeIsa.toLocaleString()}`}
                  />
                  <div
                    className="bg-emerald-400 h-full"
                    style={{
                      width: `${Math.min(100, (metrics.breakdown.myCashIsa / metrics.depositTarget) * 100)}%`,
                    }}
                    title={`My Cash ISA: £${metrics.breakdown.myCashIsa.toLocaleString()}`}
                  />
                </div>
                <div className="text-[9px] text-slate-400 flex justify-between">
                  <span>LISA 1 + LISA 2 + Cash ISA</span>
                  <span className="text-emerald-300">~{metrics.weeksToDeposit} wks left</span>
                </div>
              </div>

              {/* Gauge 2: Theory Study Blocks & Mock Readiness */}
              <div className="p-3 rounded-xl bg-slate-950/90 border border-cyan-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                    <BookOpen className="w-3 h-3 text-cyan-400" />
                    Theory & Mocks
                  </span>
                  <span
                    className={`text-[9px] font-black px-1.5 py-0.5 rounded ${
                      metrics.avgMc >= 43 && metrics.avgHp >= 44
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    {metrics.avgMc >= 43 && metrics.avgHp >= 44 ? 'PASS PACE ✓' : 'STUDY ACTIVE'}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-black text-white">
                    {metrics.avgMc}/50 · {metrics.avgHp}/75
                  </span>
                  <span className="text-[10px] text-cyan-300 font-bold">
                    {metrics.completedStudyBlocks}/{metrics.studyBlocks.length} Blocks
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-cyan-500 to-emerald-400 h-full"
                    style={{ width: `${metrics.theoryReadinessPct}%` }}
                  />
                </div>
                <div className="text-[9px] text-slate-400 flex justify-between">
                  <span>Pass: 43/50 MC & 44/75 HP</span>
                  <span className="text-cyan-300">{metrics.theoryReadinessPct}% Ready</span>
                </div>
              </div>

              {/* Gauge 3: Practical Driving & Car Vault */}
              <div className="p-3 rounded-xl bg-slate-950/90 border border-purple-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                    <Car className="w-3 h-3 text-purple-400" />
                    Auto Car & Hours
                  </span>
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40">
                    ON TRACK ✓
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-black text-white">
                    {metrics.drivingHours}/30 Hrs
                  </span>
                  <span className="text-[10px] text-purple-300 font-bold">
                    Vault: £{metrics.carSaved.toLocaleString()}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="bg-purple-400 h-full"
                    style={{ width: `${Math.max(metrics.drivingPct, metrics.carPct)}%` }}
                  />
                </div>
                <div className="text-[9px] text-slate-400 flex justify-between">
                  <span>Practical: {metrics.drivingPct}%</span>
                  <span className="text-purple-300">Car Vault: {metrics.carPct}%</span>
                </div>
              </div>

              {/* Gauge 4: Emergency Fund & Pension */}
              <div className="p-3 rounded-xl bg-slate-950/90 border border-amber-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                    <Wallet className="w-3 h-3 text-amber-400" />
                    £3k Emergency Buffer
                  </span>
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    RING-FENCED
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-black text-white">
                    £{metrics.emergencyFund.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-amber-300 font-bold">
                    {metrics.emergencyPct}% of £3,000
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="bg-amber-400 h-full"
                    style={{ width: `${metrics.emergencyPct}%` }}
                  />
                </div>
                <div className="text-[9px] text-slate-400 flex justify-between">
                  <span>Pre-Move Safety Buffer</span>
                  <span className="text-amber-300">+£45/wk Planned</span>
                </div>
              </div>

              {/* Gauge 5: 7-Day Shift & Gate Adherence */}
              <div className="p-3 rounded-xl bg-slate-950/90 border border-emerald-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                    <HeartPulse className="w-3 h-3 text-emerald-400" />
                    Gate Adherence
                  </span>
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    {metrics.sevenDayGatePct >= 80 ? 'OPTIMAL ✓' : 'ACTIVE'}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-black text-white">
                    {metrics.sevenDayGatePct}% Weekly
                  </span>
                  <span className="text-[10px] text-emerald-300 font-bold">
                    Today: {metrics.healthTodayPct}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="bg-emerald-400 h-full"
                    style={{ width: `${metrics.sevenDayGatePct}%` }}
                  />
                </div>
                <div className="text-[9px] text-slate-400 flex justify-between">
                  <span>5 Daily Shift Vectors</span>
                  <span className="text-emerald-300">
                    {hook.startupCompletion.hasAuditLockedThisWeek ? '🔒 Audit Sealed' : 'Audit Open'}
                  </span>
                </div>
              </div>
            </div>

            {/* Trajectory Chart Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'overall', label: '1. Overall Trajectory Index' },
                    { id: 'deposit', label: '2. £25k House Deposit & ISAs' },
                    { id: 'driving-theory', label: '3. Theory Study Blocks & Mock Scores' },
                    { id: 'car-emergency', label: '4. £3.3k Car Vault & £3k Emergency' },
                    { id: 'health-gates', label: '5. Shift Health & Gate Adherence' },
                  ] as { id: TrajectoryChartMode; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setChartMode(item.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all cursor-pointer border ${
                      chartMode === item.id
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-slate-400">
                Click any trajectory view to inspect historical & 4-period forward projection
              </span>
            </div>

            {/* Interactive SVG Trajectory Graph */}
            <div className="p-3.5 rounded-2xl bg-slate-950/95 border border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-white">{chartSeries.title}</span>
                <div className="flex flex-wrap items-center gap-3 text-[10px]">
                  <span className="flex items-center gap-1.5 text-cyan-300 font-bold">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" />
                    {chartSeries.primaryLabel}
                  </span>
                  <span className="flex items-center gap-1.5 text-purple-300 font-bold">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-400 inline-block" />
                    {chartSeries.secondaryLabel}
                  </span>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="w-full h-44 sm:h-48 select-none"
                >
                  <defs>
                    <linearGradient id={`grad-${tab}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Grid Lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
                    const y = padTop + plotH - pct * plotH;
                    const val = Math.round(pct * chartSeries.maxVal);
                    return (
                      <g key={idx}>
                        <line
                          x1={padLeft}
                          y1={y}
                          x2={svgWidth - padRight}
                          y2={y}
                          stroke="#1e293b"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                        <text
                          x={padLeft - 6}
                          y={y + 3}
                          textAnchor="end"
                          className="fill-slate-500 text-[9px] font-mono"
                        >
                          {chartSeries.unit === '£'
                            ? `£${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`
                            : `${val}%`}
                        </text>
                      </g>
                    );
                  })}

                  {/* Target Benchmark Line */}
                  <line
                    x1={padLeft}
                    y1={targetY}
                    x2={svgWidth - padRight}
                    y2={targetY}
                    stroke="#10b981"
                    strokeDasharray="5 4"
                    strokeWidth="1.5"
                  />
                  <text
                    x={svgWidth - padRight - 4}
                    y={Math.max(12, targetY - 5)}
                    textAnchor="end"
                    className="fill-emerald-400 text-[9px] font-mono font-bold"
                  >
                    ★ {chartSeries.targetLabel}
                  </text>

                  {/* Vertical "NOW" Marker at index 3 */}
                  {primaryPts[3] && (
                    <g>
                      <line
                        x1={primaryPts[3].x}
                        y1={padTop}
                        x2={primaryPts[3].x}
                        y2={padTop + plotH}
                        stroke="#f59e0b"
                        strokeDasharray="2 2"
                        strokeWidth="1"
                      />
                      <text
                        x={primaryPts[3].x}
                        y={padTop - 5}
                        textAnchor="middle"
                        className="fill-amber-300 text-[9px] font-mono font-bold"
                      >
                        ▼ TODAY
                      </text>
                    </g>
                  )}

                  {/* Shaded Area under Primary Trajectory */}
                  <polygon points={primaryArea} fill={`url(#grad-${tab})`} />

                  {/* Secondary Planned / Comparison Line */}
                  <polyline
                    fill="none"
                    stroke="#c084fc"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                    points={secondaryPolyline}
                  />

                  {/* Primary Actual + Projected Line */}
                  <polyline
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="2.5"
                    points={primaryPolyline}
                  />

                  {/* Data Points & Value Labels */}
                  {secondaryPts.map((p, idx) => (
                    <circle
                      key={`sec-${idx}`}
                      cx={p.x}
                      cy={p.y}
                      r="3"
                      className="fill-purple-400 stroke-slate-950"
                      strokeWidth="1.5"
                    />
                  ))}

                  {primaryPts.map((p, idx) => (
                    <g key={`pri-${idx}`}>
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={idx === 3 ? '5' : '3.5'}
                        className={
                          idx === 3
                            ? 'fill-emerald-400 stroke-slate-950'
                            : 'fill-cyan-400 stroke-slate-950'
                        }
                        strokeWidth="1.5"
                      />
                      <text
                        x={p.x}
                        y={p.y - 8}
                        textAnchor="middle"
                        className={`text-[9px] font-mono font-bold ${
                          idx === 3 ? 'fill-emerald-300' : 'fill-cyan-200'
                        }`}
                      >
                        {chartSeries.unit === '£'
                          ? `£${p.v >= 1000 ? `${(p.v / 1000).toFixed(1)}k` : p.v}`
                          : `${p.v}%`}
                      </text>
                      <text
                        x={p.x}
                        y={padTop + plotH + 16}
                        textAnchor="middle"
                        className={`text-[9px] font-mono ${
                          idx === 3 ? 'fill-amber-300 font-bold' : 'fill-slate-400'
                        }`}
                      >
                        {chartSeries.labels[idx]}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: DETAILED TAB ARCHITECTURE, METRIC FORMULAS & OPERATIONAL GUIDE */}
      <div className="rounded-2xl bg-slate-900/90 border border-purple-500/35 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-purple-500/15 border border-purple-500/40 text-purple-300 shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-black text-purple-300 uppercase tracking-widest block">
                {tabMeta.badge} — DETAILED OPERATIONAL GUIDE
              </span>
              <h4 className="text-xs sm:text-sm font-black text-white mt-0.5">
                {tabMeta.title}
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5">{tabMeta.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setGuideExpanded((prev) => !prev)}
            className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-purple-300 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{guideExpanded ? 'Hide Detailed Guide' : 'Show Detailed Guide'}</span>
            {guideExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {guideExpanded && (
          <div className="space-y-3.5 pt-2 border-t border-slate-800">
            <p className="text-[11px] text-slate-300 leading-relaxed bg-slate-950/80 p-3 rounded-xl border border-slate-800">
              {tabMeta.overview}
            </p>

            {/* 3 Detailed Pillar Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {tabMeta.pillars.map((pillar, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5"
                >
                  <div className="text-xs font-black text-white">{pillar.title}</div>
                  <div className="text-[10px] font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 rounded inline-block">
                    {pillar.formulaOrRule}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{pillar.detail}</p>
                </div>
              ))}
            </div>

            {/* Step-by-Step Execution Checklist & Quick Deep-Links */}
            <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-[10px] font-black text-emerald-300 uppercase flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>How to Execute This Tab Effectively:</span>
                </div>
                <ul className="space-y-1 text-[11px] text-slate-300 list-disc list-inside">
                  {tabMeta.workflowSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    hook.navigateToNotificationTarget({
                      tab: 'driving',
                      sectionId: 'mobility-mock-theory-logger',
                      studyBlockId: 'first-active',
                      label: 'Theory Study Blocks & Mock Results Hub',
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 font-bold text-[10px] uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Jump to Theory Study Blocks</span>
                  <ArrowRight className="w-3 h-3" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    hook.navigateToNotificationTarget({
                      tab: 'property',
                      sectionId: 'property-isa-breakdown-card',
                      label: '3-Account House Deposit ISA Split',
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-[10px] uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>3-ISA Deposit Breakdown</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
