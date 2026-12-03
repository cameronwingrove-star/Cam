/**
 * APEX-OS / Synergy System — Complete Progress Executive Report Engine
 * Shared between server-side auto-email dispatch (Express + Firebase Admin + Resend)
 * and client-side weekly/monthly submission center.
 */

export interface ExecutiveCommentary {
  topWin: string;
  primaryLeak: string;
  nextWeekDirective: string;
}

export interface CompleteProgressSnapshot {
  generatedAt: string;
  periodType: 'weekly' | 'monthly';
  periodId: string; // YYYY-Www or YYYY-MM
  monthId: string; // YYYY-MM
  lifecycleStage: string;
  userLevel: number;
  userXP: number;
  achievementsCount: number;
  property: {
    depositCapital: number;
    depositTarget: number;
    depositPct: number;
    myLifetimeIsa: number;
    husbandLifetimeIsa: number;
    myCashIsa: number;
    emergencyFund: number;
    emergencyFundTarget: number;
    furnitureStash: number;
    furnitureTarget: number;
    carVaultBalance: number;
    carVaultTarget: number;
    houseBuyingStepsCompleted: number;
    houseBuyingStepsTotal: number;
    savedViewingsCount: number;
  };
  finance: {
    weeklyWage: number;
    totalWeeklyPots: number;
    youWeeklyJointTransfer: number;
    husbandWeeklyJointTransfer: number;
    totalMonthlyJointIncome: number;
    totalMonthlyJointBills: number;
    totalMonthlyPersonalBills: number;
    weeklyJointSurplus: number;
    pots: Record<string, number>;
    jointBills: Record<string, number>;
    personalBills: Record<string, number>;
    loanMonthly: number;
    monzoFlexMonthly: number;
    creditCardMonthly: number;
    creditCardBalance: number;
    creditCardCleared: boolean;
    paidOffDebts: string[];
  };
  pension: {
    stocksIsaBalance: number;
    stocksIsaWeekly: number;
    workplacePensionBalance: number;
    workplacePensionWeekly: number;
    combinedRetirementTotal: number;
    targetRetirementAge: number;
  };
  mobility: {
    theoryBooked: boolean;
    theoryPassed: boolean;
    theoryTestDate: string;
    practicalBooked: boolean;
    practicalPassed: boolean;
    practicalTestDate: string;
    hoursLogged: number;
    lessonsCompleted: number;
    lessonsTotal: number;
    studyBlocksCompleted: number;
    studyBlocksTotal: number;
    mockTestsCount: number;
    mockTestsPassed: number;
    manoeuvresMastered: number;
    manoeuvresTotal: number;
    carAcquired: boolean;
  };
  health: {
    vilpaCount: number;
    waterGlasses: number;
    waterLitres: number;
    dietGates: { m1: boolean; m2: boolean; m3: boolean };
    dailySteps: number;
    weeklyStepLogsCount: number;
    totalLoggedSteps: number;
    microWorkoutsCount: number;
    recentWorkouts: string[];
    mealLogsCount: number;
    recentMeals: string[];
    dailyNutritionLogsCount: number;
  };
  goals: {
    totalStepsCompleted: number;
    totalSteps: number;
    completionPct: number;
    byVector: Record<string, { done: number; total: number }>;
  };
  governance: {
    auditsCount: number;
    latestAuditDate: string;
    latestAuditVerifiedCount: number;
    latestAuditNotes: string;
    reflectionsCount: number;
    latestReflectionTag: string;
    latestReflectionEnergy: number;
    latestReflectionStress: number;
    latestReflectionSummary: {
      wealth: string;
      health: string;
      driving: string;
      emotions: string;
      upkeep: string;
    };
    dailyProgressLogsCount: number;
    recentWins: string[];
    actionJournalCount: number;
    recentActions: string[];
    scheduledTasksCompleted: number;
    scheduledTasksTotal: number;
  };
}

export function getIsoWeekId(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getPreviousIsoWeekId(date = new Date()): string {
  const prev = new Date(date.getTime() - 7 * 24 * 60 * 60 * 1000);
  return getIsoWeekId(prev);
}

export function getMonthId(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getPreviousMonthId(date = new Date()): string {
  const prev = new Date(date.getFullYear(), date.getMonth() - 1, 1);
  return getMonthId(prev);
}

export function escapeHtml(input: unknown): string {
  const str = String(input ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildCompleteProgressSnapshot(
  appState: any,
  periodType: 'weekly' | 'monthly',
  periodId: string,
  monthId: string
): CompleteProgressSnapshot {
  const s = appState || {};
  const pots: Record<string, number> = s.pots || {};
  const jointBills: Record<string, number> = s.jointBills || {};
  const personalBills: Record<string, number> = s.personalBills || {};

  const weeklyWage = 705;
  const totalWeeklyPots = Object.values(pots).reduce((a, b) => a + (Number(b) || 0), 0);
  const youWeeklyJointTransfer = Math.max(0, weeklyWage - totalWeeklyPots);
  const husbandWeeklyJointTransfer = Number(s.transferHusband) || 0;
  const totalMonthlyJointIncome = (youWeeklyJointTransfer + husbandWeeklyJointTransfer) * 4.333;
  const totalMonthlyJointBills = Object.values(jointBills).reduce((a, b) => a + (Number(b) || 0), 0);
  const totalMonthlyPersonalBills = Object.values(personalBills).reduce((a, b) => a + (Number(b) || 0), 0);
  const efWeekly = s.emergencyFundExcluded ? 0 : (Number(s.emergencyFundJointWeekly) || 25);
  const weeklyJointSurplus = Math.max(
    0,
    (totalMonthlyJointIncome - totalMonthlyJointBills) / 4.333 - efWeekly
  );

  const hbSteps = s.houseBuyingSteps || {};
  const hbKeys = Object.keys(hbSteps);
  const hbDone = hbKeys.filter((k) => Boolean(hbSteps[k])).length;

  const driving = s.driving || {};
  const lessons = Array.isArray(driving.lessons) ? driving.lessons : [];
  const studyBlocks = Array.isArray(driving.theoryStudyBlocks) ? driving.theoryStudyBlocks : [];
  const mockTests = Array.isArray(driving.mockTheoryTests) ? driving.mockTheoryTests : [];
  const manoeuvres = driving.manoeuvres || {};
  const manoeuvreKeys = Object.keys(manoeuvres);

  const goalsChecklists = s.goalsChecklists || {};
  const byVector: Record<string, { done: number; total: number }> = {};
  let totalStepsCompleted = 0;
  let totalSteps = 0;
  Object.entries(goalsChecklists).forEach(([gKey, stepsObj]: [string, any]) => {
    if (stepsObj && typeof stepsObj === 'object') {
      const vals = Object.values(stepsObj);
      const done = vals.filter(Boolean).length;
      byVector[gKey] = { done, total: vals.length };
      totalStepsCompleted += done;
      totalSteps += vals.length;
    }
  });

  const stepHistory = Array.isArray(s.stepHistory) ? s.stepHistory : [];
  const microWorkouts = Array.isArray(s.microWorkouts) ? s.microWorkouts : [];
  const mealLogs = Array.isArray(s.mealLogs) ? s.mealLogs : [];
  const dailyNutritionLogs = Array.isArray(s.dailyNutritionLogs) ? s.dailyNutritionLogs : [];
  const auditHistory = Array.isArray(s.auditHistory) ? s.auditHistory : [];
  const reflectionReports = Array.isArray(s.reflectionReports) ? s.reflectionReports : [];
  const dailyProgressLogs = Array.isArray(s.dailyProgressLogs) ? s.dailyProgressLogs : [];
  const actionJournal = Array.isArray(s.actionJournal) ? s.actionJournal : [];
  const scheduledTasks = Array.isArray(s.scheduledTasks) ? s.scheduledTasks : [];

  const latestAudit = auditHistory[0];
  const latestReflection = reflectionReports[0];
  const depositCapital = Number(s.depositCapital) || 0;
  const depositTarget = Number(s.depositTarget) || 25000;
  const stocksIsaBalance = Number(s.pension?.stocksIsaBalance) || 0;
  const workplacePensionBalance = Number(s.pension?.workplacePensionBalance) || 0;

  return {
    generatedAt: new Date().toISOString(),
    periodType,
    periodId,
    monthId,
    lifecycleStage: String(s.currentLifecycleStage || 'stage1_pre_house_pre_car'),
    userLevel: Number(s.userLevel) || 1,
    userXP: Number(s.userXP) || 0,
    achievementsCount: Array.isArray(s.achievements) ? s.achievements.length : 0,
    property: {
      depositCapital,
      depositTarget,
      depositPct: depositTarget > 0 ? Math.round((depositCapital / depositTarget) * 1000) / 10 : 0,
      myLifetimeIsa: Number(s.houseDepositBreakdown?.myLifetimeIsa) || 0,
      husbandLifetimeIsa: Number(s.houseDepositBreakdown?.husbandLifetimeIsa) || 0,
      myCashIsa: Number(s.houseDepositBreakdown?.myCashIsa) || 0,
      emergencyFund: Number(s.emergencyFund) || 0,
      emergencyFundTarget: Number(s.emergencyFundTarget) || 3000,
      furnitureStash: Number(s.furnitureStash) || 0,
      furnitureTarget: Number(s.furnitureTarget) || 3000,
      carVaultBalance: Number(s.carVaultBalance) || 0,
      carVaultTarget: Number(s.carVaultTarget) || 3000,
      houseBuyingStepsCompleted: hbDone,
      houseBuyingStepsTotal: hbKeys.length || 6,
      savedViewingsCount: Array.isArray(s.securedHouseViewings) ? s.securedHouseViewings.length : 0,
    },
    finance: {
      weeklyWage,
      totalWeeklyPots: Math.round(totalWeeklyPots * 100) / 100,
      youWeeklyJointTransfer: Math.round(youWeeklyJointTransfer * 100) / 100,
      husbandWeeklyJointTransfer: Math.round(husbandWeeklyJointTransfer * 100) / 100,
      totalMonthlyJointIncome: Math.round(totalMonthlyJointIncome * 100) / 100,
      totalMonthlyJointBills: Math.round(totalMonthlyJointBills * 100) / 100,
      totalMonthlyPersonalBills: Math.round(totalMonthlyPersonalBills * 100) / 100,
      weeklyJointSurplus: Math.round(weeklyJointSurplus * 100) / 100,
      pots,
      jointBills,
      personalBills,
      loanMonthly: Number(personalBills['Loan']) || 0,
      monzoFlexMonthly: Number(personalBills['Monzo Flex']) || 0,
      creditCardMonthly: Number(personalBills["0% Credit Card (Feb '27)"]) || 0,
      creditCardBalance: s.creditCardCleared ? 0 : (Number(s.creditCardBalance) || 3500),
      creditCardCleared: Boolean(s.creditCardCleared),
      paidOffDebts: Object.keys(s.paidOffDebts || {}),
    },
    pension: {
      stocksIsaBalance,
      stocksIsaWeekly: Number(s.pension?.stocksIsaWeekly) || 25,
      workplacePensionBalance,
      workplacePensionWeekly: Number(s.pension?.workplacePensionWeekly) || 82,
      combinedRetirementTotal: stocksIsaBalance + workplacePensionBalance,
      targetRetirementAge: Number(s.pension?.targetRetirementAge) || 63,
    },
    mobility: {
      theoryBooked: Boolean(driving.theoryBooked),
      theoryPassed: Boolean(driving.theoryPassed),
      theoryTestDate: String(driving.theoryTestDate || 'Not scheduled'),
      practicalBooked: Boolean(driving.practicalBooked),
      practicalPassed: Boolean(driving.practicalPassed),
      practicalTestDate: String(driving.practicalTestDate || 'Not scheduled'),
      hoursLogged: Number(driving.hoursLogged) || 0,
      lessonsCompleted: lessons.filter((l: any) => l.completed).length,
      lessonsTotal: lessons.length,
      studyBlocksCompleted: studyBlocks.filter((b: any) => b.studyCompleted).length,
      studyBlocksTotal: studyBlocks.length,
      mockTestsCount: mockTests.length,
      mockTestsPassed: mockTests.filter((m: any) => m.passed).length,
      manoeuvresMastered: manoeuvreKeys.filter((k) => Boolean(manoeuvres[k])).length,
      manoeuvresTotal: manoeuvreKeys.length || 8,
      carAcquired: Boolean(driving.carAcquired),
    },
    health: {
      vilpaCount: Number(s.vilpaCount) || 0,
      waterGlasses: Number(s.waterGlasses) || 0,
      waterLitres: Math.round((Number(s.waterGlasses) || 0) * 0.25 * 100) / 100,
      dietGates: {
        m1: Boolean(s.dietGates?.m1),
        m2: Boolean(s.dietGates?.m2),
        m3: Boolean(s.dietGates?.m3),
      },
      dailySteps: Number(s.dailySteps) || 0,
      weeklyStepLogsCount: stepHistory.length,
      totalLoggedSteps: stepHistory.reduce((acc: number, item: any) => acc + (Number(item.totalSteps) || 0), 0),
      microWorkoutsCount: microWorkouts.length,
      recentWorkouts: microWorkouts.slice(0, 6).map((w: any) => `${w.name} (${w.durationMinutes}m, ${w.calories || 0} kcal)`),
      mealLogsCount: mealLogs.length,
      recentMeals: mealLogs.slice(0, 8).map((m: any) => `[${m.date || ''}] ${m.entry || ''}`.trim()),
      dailyNutritionLogsCount: dailyNutritionLogs.length,
    },
    goals: {
      totalStepsCompleted,
      totalSteps: totalSteps || 21,
      completionPct: totalSteps > 0 ? Math.round((totalStepsCompleted / totalSteps) * 100) : 0,
      byVector,
    },
    governance: {
      auditsCount: auditHistory.length,
      latestAuditDate: latestAudit?.date || 'None logged',
      latestAuditVerifiedCount: Number(latestAudit?.verifiedCount) || 0,
      latestAuditNotes: String(latestAudit?.reflection || 'No weekly audit notes yet.'),
      reflectionsCount: reflectionReports.length,
      latestReflectionTag: String(latestReflection?.tag || 'None logged'),
      latestReflectionEnergy: Number(latestReflection?.energyLevel) || 0,
      latestReflectionStress: Number(latestReflection?.stressLevel) || 0,
      latestReflectionSummary: {
        wealth: String(latestReflection?.wealth || 'Not logged'),
        health: String(latestReflection?.health || 'Not logged'),
        driving: String(latestReflection?.driving || 'Not logged'),
        emotions: String(latestReflection?.emotions || 'Not logged'),
        upkeep: String(latestReflection?.upkeep || 'Not logged'),
      },
      dailyProgressLogsCount: dailyProgressLogs.length,
      recentWins: dailyProgressLogs.slice(0, 6).map((d: any) => `${d.date}: ${d.wins || d.notes || ''}`),
      actionJournalCount: actionJournal.length,
      recentActions: actionJournal.slice(0, 12).map((a: any) => `[${a.vector || 'SYS'}] ${a.title}`),
      scheduledTasksCompleted: scheduledTasks.filter((t: any) => t.completed).length,
      scheduledTasksTotal: scheduledTasks.length,
    },
  };
}

export function buildQuickChartUrls(snapshot: CompleteProgressSnapshot): {
  debtChartUrl: string;
  reservesChartUrl: string;
} {
  const debtConfig = {
    type: 'bar',
    data: {
      labels: ['Loan (£/mo)', 'Monzo Flex (£/mo)', "0% CC (£/mo)", '0% CC Bal (£100s)'],
      datasets: [
        {
          label: 'Active Debt Commitments',
          data: [
            snapshot.finance.loanMonthly,
            snapshot.finance.monzoFlexMonthly,
            snapshot.finance.creditCardMonthly,
            Math.round((snapshot.finance.creditCardBalance / 100) * 10) / 10,
          ],
          backgroundColor: ['#f43f5e', '#fb923c', '#fbbf24', '#a855f7'],
        },
      ],
    },
    options: {
      plugins: { legend: { display: false }, title: { display: true, text: 'Debt & Monthly Burndown Snapshot' } },
    },
  };

  const reservesConfig = {
    type: 'bar',
    data: {
      labels: ['Deposit (£25k)', 'Emergency (£3k)', 'Furniture (£3k)', 'Car Vault (£3k)', 'Pension+ISA'],
      datasets: [
        {
          label: 'Current Balance (£)',
          data: [
            snapshot.property.depositCapital,
            snapshot.property.emergencyFund,
            snapshot.property.furnitureStash,
            snapshot.property.carVaultBalance,
            snapshot.pension.combinedRetirementTotal,
          ],
          backgroundColor: ['#a855f7', '#06b6d4', '#10b981', '#f59e0b', '#3b82f6'],
        },
      ],
    },
    options: {
      plugins: { legend: { display: false }, title: { display: true, text: 'Capital Reserves & Wealth Progress (£)' } },
    },
  };

  return {
    debtChartUrl: `https://quickchart.io/chart?w=560&h=260&bkg=white&c=${encodeURIComponent(JSON.stringify(debtConfig))}`,
    reservesChartUrl: `https://quickchart.io/chart?w=560&h=260&bkg=white&c=${encodeURIComponent(JSON.stringify(reservesConfig))}`,
  };
}

export function buildExecutiveReportHtml(params: {
  snapshot: CompleteProgressSnapshot;
  monthlyRollup?: { weeksIncluded: string[]; totalAudits: number; totalReflections: number; summaries: any[] } | null;
  commentary: ExecutiveCommentary;
  debtChartUrl: string;
  reservesChartUrl: string;
}): string {
  const { snapshot, monthlyRollup, commentary, debtChartUrl, reservesChartUrl } = params;
  const isMonthly = snapshot.periodType === 'monthly';
  const titleLabel = isMonthly
    ? `Monthly & Weekly Executive Life Report — ${escapeHtml(snapshot.periodId)}`
    : `Weekly Executive Life Report — ${escapeHtml(snapshot.periodId)}`;

  const potsRows = Object.entries(snapshot.finance.pots)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">${escapeHtml(k)}</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">£${Number(v || 0).toFixed(2)}/wk</td></tr>`
    )
    .join('');

  const personalBillRows = Object.entries(snapshot.finance.personalBills)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">${escapeHtml(k)}</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">£${Number(v || 0).toFixed(2)}/mo (£${(Number(v || 0) / 4.333).toFixed(2)}/wk)</td></tr>`
    )
    .join('');

  const jointBillRows = Object.entries(snapshot.finance.jointBills)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">${escapeHtml(k)}</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">£${Number(v || 0).toFixed(2)}/mo</td></tr>`
    )
    .join('');

  const recentActionsHtml = snapshot.governance.recentActions.length
    ? snapshot.governance.recentActions.map((a) => `<li style="margin-bottom:4px;">${escapeHtml(a)}</li>`).join('')
    : '<li>No actions recorded this cycle.</li>';

  const recentWinsHtml = snapshot.governance.recentWins.length
    ? snapshot.governance.recentWins.map((w) => `<li style="margin-bottom:4px;">${escapeHtml(w)}</li>`).join('')
    : '<li>No daily win logs recorded yet.</li>';

  const recentWorkoutsHtml = snapshot.health.recentWorkouts.length
    ? snapshot.health.recentWorkouts.map((w) => `<li style="margin-bottom:4px;">${escapeHtml(w)}</li>`).join('')
    : '<li>No micro-workouts logged yet.</li>';

  const recentMealsHtml = snapshot.health.recentMeals.length
    ? snapshot.health.recentMeals.map((m) => `<li style="margin-bottom:4px;">${escapeHtml(m)}</li>`).join('')
    : '<li>No meals logged yet.</li>';

  const monthlyRollupSection = monthlyRollup
    ? `
      <div style="margin-top:20px;padding:16px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;">
        <h3 style="margin:0 0 8px 0;color:#0369a1;font-size:15px;">Monthly Rollup Across Submitted Weeks (${escapeHtml(snapshot.monthId)})</h3>
        <p style="margin:0;font-size:13px;color:#0f172a;">
          <strong>Submitted Weeks Included:</strong> ${monthlyRollup.weeksIncluded.length ? escapeHtml(monthlyRollup.weeksIncluded.join(', ')) : 'Current month snapshot'}<br/>
          <strong>Total Audits Sealed:</strong> ${monthlyRollup.totalAudits} &nbsp;|&nbsp; <strong>Total Reflections Archived:</strong> ${monthlyRollup.totalReflections}
        </p>
      </div>
    `
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${titleLabel}</title>
</head>
<body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;line-height:1.5;">
  <div style="max-width:740px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
    <div style="background:#070b19;color:#ffffff;padding:24px 28px;border-bottom:4px solid #06b6d4;">
      <div style="font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#22d3ee;font-weight:700;">APEX-OS // SYNERGY SYSTEM EXECUTIVE BRIEF</div>
      <h1 style="margin:6px 0 4px 0;font-size:22px;font-weight:800;">${titleLabel}</h1>
      <div style="font-size:12px;color:#94a3b8;">Generated ${escapeHtml(new Date(snapshot.generatedAt).toLocaleString('en-GB', { timeZone: 'Europe/London' }))} (Europe/London) · Stage: ${escapeHtml(snapshot.lifecycleStage)} · Level ${snapshot.userLevel} (${snapshot.userXP} XP)</div>
    </div>

    <div style="padding:24px 28px;">
      <!-- AI Executive Commentary -->
      <div style="background:#0f172a;color:#f8fafc;border-radius:12px;padding:18px 20px;margin-bottom:20px;">
        <div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#38bdf8;font-weight:700;margin-bottom:10px;">AI Executive Commentary (Direct · No Fluff)</div>
        <p style="margin:0 0 8px 0;font-size:13px;"><strong style="color:#34d399;">TOP WIN:</strong> ${escapeHtml(commentary.topWin)}</p>
        <p style="margin:0 0 8px 0;font-size:13px;"><strong style="color:#fb7185;">PRIMARY LEAK:</strong> ${escapeHtml(commentary.primaryLeak)}</p>
        <p style="margin:0;font-size:13px;"><strong style="color:#fbbf24;">#1 NEXT DIRECTIVE:</strong> ${escapeHtml(commentary.nextWeekDirective)}</p>
      </div>

      ${monthlyRollupSection}

      <!-- 1. Property & Capital Vaults -->
      <h2 style="font-size:16px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;margin-top:22px;">1. Property, £25k Deposit & Capital Vaults</h2>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:14px;">
        <tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">House Deposit Capital</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">£${snapshot.property.depositCapital.toLocaleString()} / £${snapshot.property.depositTarget.toLocaleString()} (${snapshot.property.depositPct}%)</td></tr>
        <tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">Deposit Split (My LISA / Husband LISA / Cash ISA)</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;">£${snapshot.property.myLifetimeIsa.toLocaleString()} / £${snapshot.property.husbandLifetimeIsa.toLocaleString()} / £${snapshot.property.myCashIsa.toLocaleString()}</td></tr>
        <tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">Emergency Fund (Joint Account)</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">£${snapshot.property.emergencyFund.toLocaleString()} / £${snapshot.property.emergencyFundTarget.toLocaleString()}</td></tr>
        <tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">Furniture Vault (Personal Pot)</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">£${snapshot.property.furnitureStash.toLocaleString()} / £${snapshot.property.furnitureTarget.toLocaleString()}</td></tr>
        <tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">Car Vault (Personal Pot)</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">£${snapshot.property.carVaultBalance.toLocaleString()} / £${snapshot.property.carVaultTarget.toLocaleString()}</td></tr>
        <tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">House Buying Roadmap & Viewings</td><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;">${snapshot.property.houseBuyingStepsCompleted}/${snapshot.property.houseBuyingStepsTotal} steps · ${snapshot.property.savedViewingsCount} saved viewings</td></tr>
      </table>

      <div style="text-align:center;margin:14px 0;">
        <img src="${escapeHtml(reservesChartUrl)}" alt="Capital Reserves Chart" style="max-width:100%;border:1px solid #e2e8f0;border-radius:8px;" />
      </div>

      <!-- 2. Financial Engine, Debts & Pots -->
      <h2 style="font-size:16px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;margin-top:22px;">2. Financial Engine, Weekly Pots & Debt Burndown</h2>
      <p style="font-size:13px;margin:6px 0 12px 0;">
        <strong>Weekly Wage:</strong> £${snapshot.finance.weeklyWage.toFixed(2)} &nbsp;|&nbsp;
        <strong>Total Weekly Pots:</strong> £${snapshot.finance.totalWeeklyPots.toFixed(2)}/wk &nbsp;|&nbsp;
        <strong>Weekly Joint Surplus:</strong> £${snapshot.finance.weeklyJointSurplus.toFixed(2)}/wk &nbsp;|&nbsp;
        <strong>0% Credit Card Balance:</strong> £${snapshot.finance.creditCardBalance.toLocaleString()} (${snapshot.finance.creditCardCleared ? 'CLEARED' : `£${snapshot.finance.creditCardMonthly}/mo`})
      </p>
      <div style="text-align:center;margin:14px 0;">
        <img src="${escapeHtml(debtChartUrl)}" alt="Debt Burndown Chart" style="max-width:100%;border:1px solid #e2e8f0;border-radius:8px;" />
      </div>

      <h3 style="font-size:13px;color:#475569;text-transform:uppercase;margin:12px 0 4px 0;">Weekly Personal Pots</h3>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:12px;">${potsRows}</table>

      <h3 style="font-size:13px;color:#475569;text-transform:uppercase;margin:12px 0 4px 0;">Personal Debts & Bills (Monthly)</h3>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:12px;">${personalBillRows}</table>

      <h3 style="font-size:13px;color:#475569;text-transform:uppercase;margin:12px 0 4px 0;">Joint Account Bills (Monthly — Total £${snapshot.finance.totalMonthlyJointBills.toFixed(2)})</h3>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:12px;">${jointBillRows}</table>

      <!-- 3. Pension & Long-Term Wealth -->
      <h2 style="font-size:16px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;margin-top:22px;">3. Pension & S&S ISA Compounding</h2>
      <p style="font-size:13px;">
        <strong>Stocks & Shares ISA:</strong> £${snapshot.pension.stocksIsaBalance.toLocaleString()} (+£${snapshot.pension.stocksIsaWeekly}/wk)<br/>
        <strong>Workplace Pension:</strong> £${snapshot.pension.workplacePensionBalance.toLocaleString()} (+£${snapshot.pension.workplacePensionWeekly}/wk)<br/>
        <strong>Combined Retirement Capital:</strong> £${snapshot.pension.combinedRetirementTotal.toLocaleString()} (Target Retirement Age: ${snapshot.pension.targetRetirementAge})
      </p>

      <!-- 4. Mobility & Driving -->
      <h2 style="font-size:16px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;margin-top:22px;">4. Mobility & Driving Progress</h2>
      <p style="font-size:13px;">
        <strong>DVSA Theory:</strong> ${snapshot.mobility.theoryPassed ? 'PASSED' : snapshot.mobility.theoryBooked ? `BOOKED (${escapeHtml(snapshot.mobility.theoryTestDate)})` : 'In Progress'} &nbsp;|&nbsp;
        <strong>Practical Driving:</strong> ${snapshot.mobility.hoursLogged} hrs logged (${snapshot.mobility.lessonsCompleted}/${snapshot.mobility.lessonsTotal} lessons)<br/>
        <strong>Theory Study Blocks:</strong> ${snapshot.mobility.studyBlocksCompleted}/${snapshot.mobility.studyBlocksTotal} &nbsp;|&nbsp;
        <strong>Mock Tests Passed:</strong> ${snapshot.mobility.mockTestsPassed}/${snapshot.mobility.mockTestsCount} &nbsp;|&nbsp;
        <strong>Manoeuvres Mastered:</strong> ${snapshot.mobility.manoeuvresMastered}/${snapshot.mobility.manoeuvresTotal} &nbsp;|&nbsp;
        <strong>Car Acquired:</strong> ${snapshot.mobility.carAcquired ? 'YES' : 'Pending'}
      </p>

      <!-- 5. Health, Conditioning & Nutrition -->
      <h2 style="font-size:16px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;margin-top:22px;">5. Health, Conditioning & Shift Nutrition</h2>
      <p style="font-size:13px;">
        <strong>VILPA Stair Flights:</strong> ${snapshot.health.vilpaCount} &nbsp;|&nbsp;
        <strong>Hydration:</strong> ${snapshot.health.waterLitres}L (${snapshot.health.waterGlasses}/8 glasses) &nbsp;|&nbsp;
        <strong>Diet Gates:</strong> M1 ${snapshot.health.dietGates.m1 ? 'OK' : 'Pending'} · M2 ${snapshot.health.dietGates.m2 ? 'OK' : 'Pending'} · M3 ${snapshot.health.dietGates.m3 ? 'OK' : 'Pending'}<br/>
        <strong>Steps Today:</strong> ${snapshot.health.dailySteps.toLocaleString()} &nbsp;|&nbsp;
        <strong>Logged Micro-Workouts:</strong> ${snapshot.health.microWorkoutsCount} &nbsp;|&nbsp;
        <strong>Logged Meals:</strong> ${snapshot.health.mealLogsCount}
      </p>
      <div style="display:block;font-size:12px;">
        <strong>Recent Micro-Workouts:</strong>
        <ul style="margin:4px 0 10px 18px;padding:0;">${recentWorkoutsHtml}</ul>
        <strong>Recent Meal Logs:</strong>
        <ul style="margin:4px 0 10px 18px;padding:0;">${recentMealsHtml}</ul>
      </div>

      <!-- 6. Core Goals, Weekly Audit & 5-Pillar Reflection -->
      <h2 style="font-size:16px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;margin-top:22px;">6. Goals, Master Audit & 5-Pillar Reflection</h2>
      <p style="font-size:13px;">
        <strong>Core Vector Checklist:</strong> ${snapshot.goals.totalStepsCompleted}/${snapshot.goals.totalSteps} (${snapshot.goals.completionPct}%) &nbsp;|&nbsp;
        <strong>Tasks Completed:</strong> ${snapshot.governance.scheduledTasksCompleted}/${snapshot.governance.scheduledTasksTotal}<br/>
        <strong>Latest Master Audit (${escapeHtml(snapshot.governance.latestAuditDate)}):</strong> ${snapshot.governance.latestAuditVerifiedCount} verified — ${escapeHtml(snapshot.governance.latestAuditNotes)}<br/>
        <strong>Latest 5-Pillar Reflection (${escapeHtml(snapshot.governance.latestReflectionTag)}):</strong> Energy ${snapshot.governance.latestReflectionEnergy}/10 · Stress ${snapshot.governance.latestReflectionStress}/10
      </p>
      <ul style="font-size:12px;margin:4px 0 12px 18px;padding:0;">
        <li><strong>Wealth:</strong> ${escapeHtml(snapshot.governance.latestReflectionSummary.wealth)}</li>
        <li><strong>Health:</strong> ${escapeHtml(snapshot.governance.latestReflectionSummary.health)}</li>
        <li><strong>Driving:</strong> ${escapeHtml(snapshot.governance.latestReflectionSummary.driving)}</li>
        <li><strong>Emotions:</strong> ${escapeHtml(snapshot.governance.latestReflectionSummary.emotions)}</li>
        <li><strong>Upkeep:</strong> ${escapeHtml(snapshot.governance.latestReflectionSummary.upkeep)}</li>
      </ul>

      <h3 style="font-size:13px;color:#475569;text-transform:uppercase;margin:12px 0 4px 0;">Recent Daily Wins & Progress Logs</h3>
      <ul style="font-size:12px;margin:4px 0 12px 18px;padding:0;">${recentWinsHtml}</ul>

      <h3 style="font-size:13px;color:#475569;text-transform:uppercase;margin:12px 0 4px 0;">Recent Action Journal</h3>
      <ul style="font-size:12px;margin:4px 0 0 18px;padding:0;">${recentActionsHtml}</ul>
    </div>
  </div>
</body>
</html>`;
}

function sanitizePdfString(input: string): string {
  return String(input || '')
    .replace(/£/g, '__POUND__')
    .replace(/✓|✔/g, '[OK]')
    .replace(/✗|✘/g, '[X]')
    .replace(/➔|→|⟶/g, '->')
    .replace(/•|·/g, '-')
    .replace(/—|–/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/__POUND__/g, '\\243');
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

/**
 * Generates a genuine multi-page A4 PDF (Uint8Array) containing every piece of progress
 * and AI executive commentary, with zero external binary dependencies.
 */
export function buildExecutiveReportPdfBytes(params: {
  snapshot: CompleteProgressSnapshot;
  commentary: ExecutiveCommentary;
  monthlyRollup?: { weeksIncluded: string[]; totalAudits: number; totalReflections: number } | null;
}): Uint8Array {
  const { snapshot, commentary, monthlyRollup } = params;
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN = 40;
  const pages: string[][] = [];
  let ops: string[] = [];
  let y = PAGE_H - 48;

  const drawText = (
    text: string,
    x: number,
    yPos: number,
    size = 10,
    bold = false,
    rgb: [number, number, number] = [0.08, 0.1, 0.15]
  ) => {
    const font = bold ? '/F2' : '/F1';
    ops.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} rg`);
    ops.push(`BT ${font} ${size} Tf ${x.toFixed(2)} ${yPos.toFixed(2)} Td (${sanitizePdfString(text)}) Tj ET`);
  };

  const newPage = (first = false) => {
    if (ops.length) pages.push(ops);
    ops = [];
    ops.push('0.98 0.99 1.0 rg');
    ops.push(`0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)} re f`);
    if (first) {
      ops.push('0.03 0.05 0.11 rg');
      ops.push(`0 ${(PAGE_H - 96).toFixed(2)} ${PAGE_W.toFixed(2)} 96 re f`);
      ops.push('0.02 0.71 0.83 rg');
      ops.push(`0 ${(PAGE_H - 99).toFixed(2)} ${PAGE_W.toFixed(2)} 3 re f`);
      drawText(
        `APEX-OS // ${snapshot.periodType.toUpperCase()} EXECUTIVE PERFORMANCE REPORT (${snapshot.periodId})`,
        MARGIN,
        PAGE_H - 34,
        11,
        true,
        [0.13, 0.83, 0.93]
      );
      drawText(
        `Complete Progress Dossier · Stage: ${snapshot.lifecycleStage} · Level ${snapshot.userLevel} (${snapshot.userXP} XP)`,
        MARGIN,
        PAGE_H - 56,
        9.5,
        false,
        [0.9, 0.94, 0.98]
      );
      drawText(
        `Generated: ${new Date(snapshot.generatedAt).toLocaleString('en-GB', { timeZone: 'Europe/London' })} (Europe/London)`,
        MARGIN,
        PAGE_H - 74,
        8.5,
        false,
        [0.64, 0.72, 0.82]
      );
      y = PAGE_H - 122;
    } else {
      y = PAGE_H - 48;
    }
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < 48) {
      newPage(false);
    }
  };

  const addSection = (heading: string) => {
    ensureSpace(34);
    y -= 6;
    ops.push('0.06 0.09 0.16 rg');
    ops.push(`${MARGIN} ${(y - 4).toFixed(2)} ${(PAGE_W - MARGIN * 2).toFixed(2)} 18 re f`);
    drawText(heading, MARGIN + 8, y + 1, 9.5, true, [1, 1, 1]);
    y -= 20;
  };

  const addLine = (label: string, value?: string, indent = 0) => {
    const full = value !== undefined ? `${label}: ${value}` : label;
    const wrapped = wrapLines(full, 88 - Math.floor(indent / 5));
    for (const line of wrapped) {
      ensureSpace(14);
      drawText(line, MARGIN + indent, y, 9, false, [0.1, 0.14, 0.22]);
      y -= 13;
    }
  };

  newPage(true);

  addSection('EXECUTIVE AI COMMENTARY');
  addLine('TOP WIN', commentary.topWin);
  addLine('PRIMARY LEAK', commentary.primaryLeak);
  addLine('#1 NEXT DIRECTIVE', commentary.nextWeekDirective);

  if (monthlyRollup) {
    addSection(`MONTHLY ROLLUP (${snapshot.monthId})`);
    addLine('Weeks Included', monthlyRollup.weeksIncluded.join(', ') || 'Current month snapshot');
    addLine('Audits / Reflections', `${monthlyRollup.totalAudits} audits sealed · ${monthlyRollup.totalReflections} reflections archived`);
  }

  addSection('1. PROPERTY, £25K DEPOSIT & CAPITAL VAULTS');
  addLine('House Deposit Capital', `£${snapshot.property.depositCapital.toLocaleString()} / £${snapshot.property.depositTarget.toLocaleString()} (${snapshot.property.depositPct}%)`);
  addLine('Deposit Breakdown', `My LISA £${snapshot.property.myLifetimeIsa.toLocaleString()} | Husband LISA £${snapshot.property.husbandLifetimeIsa.toLocaleString()} | Cash ISA £${snapshot.property.myCashIsa.toLocaleString()}`);
  addLine('Emergency Fund (Joint)', `£${snapshot.property.emergencyFund.toLocaleString()} / £${snapshot.property.emergencyFundTarget.toLocaleString()}`);
  addLine('Furniture Vault (Personal)', `£${snapshot.property.furnitureStash.toLocaleString()} / £${snapshot.property.furnitureTarget.toLocaleString()}`);
  addLine('Car Vault (Personal)', `£${snapshot.property.carVaultBalance.toLocaleString()} / £${snapshot.property.carVaultTarget.toLocaleString()}`);
  addLine('House Buying Roadmap', `${snapshot.property.houseBuyingStepsCompleted}/${snapshot.property.houseBuyingStepsTotal} steps | ${snapshot.property.savedViewingsCount} saved viewings`);

  addSection('2. FINANCIAL ENGINE, WEEKLY POTS & DEBT BURNDOWN');
  addLine('Weekly Cashflow', `Wage £${snapshot.finance.weeklyWage.toFixed(2)} | Pots £${snapshot.finance.totalWeeklyPots.toFixed(2)}/wk | Joint Surplus £${snapshot.finance.weeklyJointSurplus.toFixed(2)}/wk`);
  addLine('Debts', `Loan £${snapshot.finance.loanMonthly}/mo | Monzo Flex £${snapshot.finance.monzoFlexMonthly}/mo | 0% Credit Card £${snapshot.finance.creditCardMonthly}/mo (Bal £${snapshot.finance.creditCardBalance.toLocaleString()})`);
  addLine('Weekly Personal Pots', Object.entries(snapshot.finance.pots).map(([k, v]) => `${k}: £${v}/wk`).join(' | '));
  addLine('Monthly Joint Bills', `£${snapshot.finance.totalMonthlyJointBills.toFixed(2)}/mo (` + Object.entries(snapshot.finance.jointBills).map(([k, v]) => `${k} £${v}`).join(', ') + ')');

  addSection('3. PENSION & S&S ISA COMPOUNDING');
  addLine('Stocks & Shares ISA', `£${snapshot.pension.stocksIsaBalance.toLocaleString()} (+£${snapshot.pension.stocksIsaWeekly}/wk)`);
  addLine('Workplace Pension', `£${snapshot.pension.workplacePensionBalance.toLocaleString()} (+£${snapshot.pension.workplacePensionWeekly}/wk)`);
  addLine('Combined Retirement Total', `£${snapshot.pension.combinedRetirementTotal.toLocaleString()} (Target Age ${snapshot.pension.targetRetirementAge})`);

  addSection('4. MOBILITY & DRIVING');
  addLine('DVSA Theory', `${snapshot.mobility.theoryPassed ? 'PASSED' : snapshot.mobility.theoryBooked ? `BOOKED (${snapshot.mobility.theoryTestDate})` : 'In Progress'} | Study Blocks ${snapshot.mobility.studyBlocksCompleted}/${snapshot.mobility.studyBlocksTotal} | Mocks Passed ${snapshot.mobility.mockTestsPassed}/${snapshot.mobility.mockTestsCount}`);
  addLine('Practical Driving', `${snapshot.mobility.hoursLogged} hrs logged | Lessons ${snapshot.mobility.lessonsCompleted}/${snapshot.mobility.lessonsTotal} | Manoeuvres ${snapshot.mobility.manoeuvresMastered}/${snapshot.mobility.manoeuvresTotal}`);

  addSection('5. HEALTH, CONDITIONING & SHIFT NUTRITION');
  addLine('Shift Telemetry', `VILPA ${snapshot.health.vilpaCount} flights | Hydration ${snapshot.health.waterLitres}L (${snapshot.health.waterGlasses}/8) | Steps ${snapshot.health.dailySteps.toLocaleString()}`);
  addLine('Diet Gates', `M1 ${snapshot.health.dietGates.m1 ? 'OK' : 'Pending'} | M2 ${snapshot.health.dietGates.m2 ? 'OK' : 'Pending'} | M3 ${snapshot.health.dietGates.m3 ? 'OK' : 'Pending'} | Meals Logged: ${snapshot.health.mealLogsCount}`);
  if (snapshot.health.recentWorkouts.length) {
    addLine('Recent Workouts', snapshot.health.recentWorkouts.join(' ; '));
  }
  if (snapshot.health.recentMeals.length) {
    addLine('Recent Meals', snapshot.health.recentMeals.slice(0, 5).join(' ; '));
  }

  addSection('6. GOALS, MASTER AUDIT & 5-PILLAR REFLECTION');
  addLine('Core Vector Progress', `${snapshot.goals.totalStepsCompleted}/${snapshot.goals.totalSteps} (${snapshot.goals.completionPct}%) | Tasks ${snapshot.governance.scheduledTasksCompleted}/${snapshot.governance.scheduledTasksTotal}`);
  addLine('Latest Master Audit', `${snapshot.governance.latestAuditDate} (${snapshot.governance.latestAuditVerifiedCount} verified) - ${snapshot.governance.latestAuditNotes}`);
  addLine('5-Pillar Reflection', `${snapshot.governance.latestReflectionTag} | Energy ${snapshot.governance.latestReflectionEnergy}/10 | Stress ${snapshot.governance.latestReflectionStress}/10`);
  addLine('Wealth Note', snapshot.governance.latestReflectionSummary.wealth, 8);
  addLine('Health Note', snapshot.governance.latestReflectionSummary.health, 8);
  addLine('Driving Note', snapshot.governance.latestReflectionSummary.driving, 8);
  addLine('Emotions / Upkeep', `${snapshot.governance.latestReflectionSummary.emotions} | ${snapshot.governance.latestReflectionSummary.upkeep}`, 8);

  if (snapshot.governance.recentWins.length) {
    addSection('7. RECENT WINS & ACTION JOURNAL');
    snapshot.governance.recentWins.slice(0, 5).forEach((w) => addLine('- ' + w));
    snapshot.governance.recentActions.slice(0, 8).forEach((a) => addLine('* ' + a));
  }

  if (ops.length) pages.push(ops);

  // Assemble PDF 1.4 structure
  const objects: string[] = [];
  const addObj = (content: string) => {
    objects.push(content);
    return objects.length;
  };

  const catalogId = addObj(''); // placeholder 1
  const pagesId = addObj(''); // placeholder 2
  const font1Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const font2Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  const pageIds: number[] = [];
  for (let i = 0; i < pages.length; i++) {
    const stream = pages[i].join('\n');
    const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] /Resources << /Font << /F1 ${font1Id} 0 R /F2 ${font2Id} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  return new TextEncoder().encode(pdf);
}
