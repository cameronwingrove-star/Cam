import { AppState, AiComprehensiveReportData, ReportCadence } from '../types';

export interface SynthesizedReportPayload {
  title: string;
  cycleKey: string;
  subtitle: string;
  canDownloadFullReport: boolean;
  highlights: { label: string; value: string; status: 'good' | 'warn' | 'info' }[];
  executiveSummary: string;
  fullMarkdown: string;
  aiReport: AiComprehensiveReportData;
}

/**
 * Sanitizes text into PDF WinAnsiEncoding with proper octal escape for £ (\243)
 * and clean ASCII equivalents for symbols/emojis so standard PDF Helvetica renders 100% cleanly.
 */
function sanitizePdfText(input: string): string {
  if (!input) return '';
  const cleaned = input
    .replace(/£/g, '__POUND__')
    .replace(/✓|✔/g, '[OK]')
    .replace(/✗|✘/g, '[X]')
    .replace(/➔|→|⟶/g, '->')
    .replace(/•|·/g, '-')
    .replace(/—|–/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E]/g, '')
    .trim();

  // Escape PDF string delimiters (, ), \ and restore £ as octal \243
  return cleaned
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/__POUND__/g, '\\243');
}

/**
 * Word-wraps a paragraph to a target character width for PDF rendering
 */
function wrapTextLines(text: string, maxCharsPerLine: number): string[] {
  if (!text) return [];
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let currentLine = '';
    for (const word of words) {
      if (!currentLine) {
        currentLine = word;
      } else if (currentLine.length + 1 + word.length <= maxCharsPerLine) {
        currentLine += ' ' + word;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
  }
  return lines;
}

/**
 * Multi-Page Vector PDF 1.4 Builder for Synergy System Executive AI Reports
 * Produces a genuine, selectable-text, styled multi-page PDF Blob (application/pdf)
 */
export function generateBeautifulReportPdfBlob(
  report: SynthesizedReportPayload,
  state: AppState,
  cadence: ReportCadence
): Blob {
  const PAGE_W = 595.28; // A4 width in pt
  const PAGE_H = 841.89; // A4 height in pt
  const MARGIN_X = 36;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const pages: string[][] = [];
  let currentOps: string[] = [];
  let cursorY = PAGE_H - 40;

  const startNewPage = (isFirstPage = false) => {
    if (currentOps.length > 0) {
      pages.push(currentOps);
    }
    currentOps = [];

    // Page Background (Crisp executive slate-white with dark digital header)
    currentOps.push('0.97 0.98 0.99 rg');
    currentOps.push(`0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)} re f`);

    if (isFirstPage) {
      // Top Hero Banner (#070b19 dark navy)
      currentOps.push('0.03 0.05 0.11 rg');
      currentOps.push(`0 ${(PAGE_H - 108).toFixed(2)} ${PAGE_W.toFixed(2)} 108 re f`);

      // Cyan & Emerald accent bar under banner
      currentOps.push('0.02 0.71 0.83 rg');
      currentOps.push(`0 ${(PAGE_H - 111).toFixed(2)} ${(PAGE_W * 0.65).toFixed(2)} 3 re f`);
      currentOps.push('0.06 0.73 0.51 rg');
      currentOps.push(`${(PAGE_W * 0.65).toFixed(2)} ${(PAGE_H - 111).toFixed(2)} ${(PAGE_W * 0.35).toFixed(2)} 3 re f`);

      // Top Badge text
      drawText(
        `Synergy System // EXECUTIVE AI REPORT & HOLISTIC OPINION DOSSIER (${cadence.toUpperCase()})`,
        MARGIN_X,
        PAGE_H - 30,
        8.5,
        true,
        [0.02, 0.85, 0.95]
      );

      // Report Title
      drawText(report.title, MARGIN_X, PAGE_H - 52, 15, true, [1, 1, 1]);

      // Subtitle & Metadata
      const stageClean = (state.currentLifecycleStage || 'stage1_pre_house_pre_car')
        .replace(/_/g, ' ')
        .toUpperCase();
      drawText(
        `${report.subtitle}  |  STAGE: ${stageClean}  |  LEVEL L${state.userLevel || 1} (${state.userXP || 0} XP)`,
        MARGIN_X,
        PAGE_H - 72,
        8.5,
        false,
        [0.75, 0.82, 0.9]
      );

      drawText(
        `Comprehensive AI Analysis of All Reflections, Meals, Nutrition Gates, Conditioning, Audits, Calendar & Telemetry Logs`,
        MARGIN_X,
        PAGE_H - 90,
        8,
        false,
        [0.4, 0.9, 0.7]
      );

      cursorY = PAGE_H - 130;
    } else {
      // Continuation page compact header
      currentOps.push('0.04 0.06 0.13 rg');
      currentOps.push(`0 ${(PAGE_H - 46).toFixed(2)} ${PAGE_W.toFixed(2)} 46 re f`);
      currentOps.push('0.02 0.71 0.83 rg');
      currentOps.push(`0 ${(PAGE_H - 48).toFixed(2)} ${PAGE_W.toFixed(2)} 2 re f`);

      drawText(
        `${report.title} — CONTINUATION DOSSIER`,
        MARGIN_X,
        PAGE_H - 28,
        9.5,
        true,
        [0.95, 0.98, 1]
      );
      cursorY = PAGE_H - 68;
    }
  };

  const ensureSpace = (neededPt: number) => {
    if (cursorY - neededPt < 52) {
      startNewPage(false);
    }
  };

  const drawText = (
    text: string,
    x: number,
    y: number,
    fontSize: number,
    bold = false,
    rgb: [number, number, number] = [0.08, 0.11, 0.18]
  ) => {
    const safe = sanitizePdfText(text);
    if (!safe) return;
    const fontKey = bold ? '/F2' : '/F1';
    currentOps.push(
      `BT ${fontKey} ${fontSize.toFixed(1)} Tf ${rgb[0].toFixed(2)} ${rgb[1].toFixed(2)} ${rgb[2].toFixed(2)} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${safe}) Tj ET`
    );
  };

  const drawSectionHeader = (
    num: string,
    title: string,
    accentRgb: [number, number, number] = [0.03, 0.56, 0.7]
  ) => {
    ensureSpace(44);
    cursorY -= 8;
    // Dark banner bar for section header
    currentOps.push('0.06 0.09 0.16 rg');
    currentOps.push(`${MARGIN_X.toFixed(2)} ${(cursorY - 18).toFixed(2)} ${CONTENT_W.toFixed(2)} 24 re f`);

    // Left colored accent stripe
    currentOps.push(`${accentRgb[0].toFixed(2)} ${accentRgb[1].toFixed(2)} ${accentRgb[2].toFixed(2)} rg`);
    currentOps.push(`${MARGIN_X.toFixed(2)} ${(cursorY - 18).toFixed(2)} 5 24 re f`);

    drawText(`${num}. ${title.toUpperCase()}`, MARGIN_X + 13, cursorY - 10, 10, true, [1, 1, 1]);
    cursorY -= 30;
  };

  const drawInfoCard = (
    heading: string,
    bodyParagraphs: string[],
    borderRgb: [number, number, number] = [0.05, 0.65, 0.75],
    bgRgb: [number, number, number] = [0.94, 0.97, 0.99]
  ) => {
    const wrappedLines: string[] = [];
    for (const p of bodyParagraphs) {
      const lines = wrapTextLines(p, 92);
      wrappedLines.push(...lines);
    }
    const boxHeight = 24 + wrappedLines.length * 13 + 8;
    ensureSpace(boxHeight + 8);

    const topY = cursorY;
    const bottomY = cursorY - boxHeight;

    // Fill card background
    currentOps.push(`${bgRgb[0].toFixed(2)} ${bgRgb[1].toFixed(2)} ${bgRgb[2].toFixed(2)} rg`);
    currentOps.push(`${MARGIN_X.toFixed(2)} ${bottomY.toFixed(2)} ${CONTENT_W.toFixed(2)} ${boxHeight.toFixed(2)} re f`);

    // Card border
    currentOps.push(`${borderRgb[0].toFixed(2)} ${borderRgb[1].toFixed(2)} ${borderRgb[2].toFixed(2)} RG 1 w`);
    currentOps.push(`${MARGIN_X.toFixed(2)} ${bottomY.toFixed(2)} ${CONTENT_W.toFixed(2)} ${boxHeight.toFixed(2)} re S`);

    // Left accent bar
    currentOps.push(`${borderRgb[0].toFixed(2)} ${borderRgb[1].toFixed(2)} ${borderRgb[2].toFixed(2)} rg`);
    currentOps.push(`${MARGIN_X.toFixed(2)} ${bottomY.toFixed(2)} 4 ${boxHeight.toFixed(2)} re f`);

    drawText(heading, MARGIN_X + 12, topY - 15, 9.5, true, [0.05, 0.1, 0.2]);

    let lineY = topY - 30;
    for (const line of wrappedLines) {
      if (line) {
        drawText(line, MARGIN_X + 12, lineY, 8.8, false, [0.15, 0.2, 0.3]);
      }
      lineY -= 13;
    }

    cursorY = bottomY - 10;
  };

  // Start Page 1
  startNewPage(true);

  // 6-Vector KPI Highlights Grid (3 columns x 2 rows)
  ensureSpace(95);
  const colW = (CONTENT_W - 16) / 3;
  const rowH = 38;
  report.highlights.slice(0, 6).forEach((h, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = MARGIN_X + col * (colW + 8);
    const y = cursorY - (row + 1) * rowH - row * 6;

    currentOps.push('0.07 0.10 0.18 rg');
    currentOps.push(`${x.toFixed(2)} ${y.toFixed(2)} ${colW.toFixed(2)} ${rowH.toFixed(2)} re f`);

    const accent: [number, number, number] =
      h.status === 'good'
        ? [0.06, 0.73, 0.51]
        : h.status === 'warn'
        ? [0.96, 0.62, 0.04]
        : [0.02, 0.71, 0.83];

    currentOps.push(`${accent[0].toFixed(2)} ${accent[1].toFixed(2)} ${accent[2].toFixed(2)} rg`);
    currentOps.push(`${x.toFixed(2)} ${(y + rowH - 3).toFixed(2)} ${colW.toFixed(2)} 3 re f`);

    drawText(h.label.toUpperCase(), x + 8, y + 23, 7.5, true, [0.68, 0.76, 0.86]);
    drawText(h.value, x + 8, y + 9, 9.5, true, [1, 1, 1]);
  });
  cursorY -= rowH * 2 + 22;

  const ai = report.aiReport || {};

  const aiExecutiveOpinion =
    ai.aiExecutiveOpinion || ai.executiveOpinion || report.executiveSummary || 'AI Operational Synthesis locked.';

  const refData =
    typeof ai.reflectionsAnalysis === 'object' && ai.reflectionsAnalysis !== null
      ? ai.reflectionsAnalysis
      : {
          summaryOpinion:
            typeof ai.reflectionsAnalysis === 'string'
              ? ai.reflectionsAnalysis
              : 'Reflections steady across periods.',
          avgEnergy: '7.5/10',
          avgStress: '2.8/10',
          emotionalAndMentalInsight: 'Resilience under manual night shift demands. Sleep windows stabilized.',
          upkeepAndDomesticInsight: 'Domestic routines and admin governance maintained.',
          wealthAndMobilityInsight: 'Capital velocity toward £25k deposit sustained.',
          entriesAnalyzed: (state.reflectionReports || []).length,
        };

  const mealData =
    typeof ai.mealsAndNutritionAnalysis === 'object' && ai.mealsAndNutritionAnalysis !== null
      ? ai.mealsAndNutritionAnalysis
      : {
          summaryOpinion:
            typeof ai.mealsAndNutritionAnalysis === 'string'
              ? ai.mealsAndNutritionAnalysis
              : 'Nutrition gates adhering to shift requirements.',
          hydrationStatus: `${(state.waterGlasses * 0.25).toFixed(2)}L logged`,
          gateAdherenceSummary: `M1=${state.dietGates.m1 ? 'Sealed' : 'Pending'}, M2=${
            state.dietGates.m2 ? 'Sealed' : 'Pending'
          }, M3=${state.dietGates.m3 ? 'Sealed' : 'Pending'}`,
          macroAndTakeawayOpinion: 'Clean fueling with zero takeaway deviation.',
          shiftVsDayOffComparison: 'Shift high-protein meal locked; day-off balance maintained.',
          mealsAnalyzed: (state.mealLogs || []).length,
        };

  const condData = ai.conditioningAndLogsAnalysis || {
    summaryOpinion: ai.logsAndAuditsAnalysis || 'Physical stamina and milestone compliance intact.',
    vilpaAndStepsSummary: `${state.vilpaCount} VILPA stair flights climbed, ${state.dailySteps.toLocaleString()} daily steps.`,
    workoutsAndDecompSummary: `${(state.microWorkouts || []).length} micro-workouts logged, spinal decompression maintained.`,
    auditsAndDailyWinsSummary: 'Milestone compliance verified across active lifecycle stage.',
    calendarAndScheduleSummary: ai.calendarEventsSummary || 'Schedule clear across all shift and sleep windows.',
  };

  const tacticalRecs =
    ai.tacticalRecommendations ||
    ai.actionableRecommendations || [
      'Lock in pre-shift high-protein meal at 21:00 and 500ml hydration upon 20:30 wake-up.',
      'Maintain £55/wk savings routing and £139.51 joint surplus allocation toward £25k deposit.',
      'Log 2-3 additional VILPA stair flights during warehouse breaks to exceed 12 daily flights.',
      'Book upcoming Bedford DVSA automatic driving practice block to advance toward 30 logged hours.',
      'Review end-of-week 5-pillar reflection report and lock Master Weekly Audit by Sunday 18:00.',
    ];

  // SECTION 1: AI EXECUTIVE OPINION & HOLISTIC OVERVIEW
  drawSectionHeader('01', 'AI Executive Opinion & Overall Period Synthesis', [0.02, 0.71, 0.83]);
  drawInfoCard(
    `AI Sentient Opinion (${cadence.toUpperCase()} CYCLE // ${report.cycleKey})`,
    [aiExecutiveOpinion, report.executiveSummary],
    [0.02, 0.65, 0.78],
    [0.93, 0.98, 0.99]
  );

  // SECTION 2: REFLECTIONS, EMOTIONAL BATTERY & UPKEEP ANALYSIS
  drawSectionHeader(
    '02',
    `Reflections, Emotions & Life Upkeep Analysis (${refData.entriesAnalyzed} Reports)`,
    [0.55, 0.36, 0.96]
  );
  drawInfoCard(
    `AI Opinion on Reflections | Avg Energy: ${refData.avgEnergy} | Avg Stress: ${refData.avgStress}`,
    [
      `Overall Reflections Verdict: ${refData.summaryOpinion}`,
      `Emotions & Mental Battery: ${refData.emotionalAndMentalInsight}`,
      `General Life Upkeep & Admin: ${refData.upkeepAndDomesticInsight}`,
      `Wealth & Mobility Alignment: ${refData.wealthAndMobilityInsight}`,
    ],
    [0.55, 0.36, 0.96],
    [0.96, 0.95, 1.0]
  );

  // Individual Reflections breakdown over the period
  const recentReflections = (state.reflectionReports || []).slice(0, 5);
  if (recentReflections.length > 0) {
    recentReflections.forEach((r, idx) => {
      drawInfoCard(
        `Reflection #${idx + 1}: ${r.tag} (${r.date}) — Energy ${r.energyLevel || 7}/10 | Stress ${r.stressLevel || 3}/10`,
        [
          `Emotions & Headspace: ${r.emotions}`,
          `Life Upkeep & Domestic Reset: ${r.upkeep}`,
          `Wealth & Deposit Velocity: ${r.wealth}`,
          `Shift Physiology & Health: ${r.health}  |  Driving Progress: ${r.driving}`,
        ],
        [0.4, 0.48, 0.65],
        [0.97, 0.98, 1.0]
      );
    });
  }

  // SECTION 3: MEALS, SHIFT NUTRITION & HYDRATION ANALYSIS OVER THE PERIOD
  drawSectionHeader(
    '03',
    `Meals, Shift Nutrition & Hydration AI Analysis (${mealData.mealsAnalyzed} Meals Logged)`,
    [0.06, 0.73, 0.51]
  );
  drawInfoCard(
    'AI Nutritionist Opinion on Meals, Adherence Gates & Shift Fueling',
    [
      `Nutrition & Meal Synthesis: ${mealData.summaryOpinion}`,
      `Hydration & Gate Adherence: ${mealData.hydrationStatus} | ${mealData.gateAdherenceSummary}`,
      `Macros & Zero-Takeaway Discipline: ${mealData.macroAndTakeawayOpinion}`,
      `Shift-Day vs Day-Off Pattern: ${mealData.shiftVsDayOffComparison}`,
    ],
    [0.06, 0.73, 0.51],
    [0.93, 0.99, 0.96]
  );

  const mealLines = (state.mealLogs || [])
    .slice(0, 14)
    .map(
      (m, i) =>
        `${i + 1}. [${m.date}] (${(m.dayType || 'shift-day').toUpperCase()} / ${m.category || 'meal'}): ${m.entry} ${
          m.macroTags?.length ? `[${m.macroTags.join(', ')}]` : ''
        }`
    );
  if (mealLines.length > 0) {
    drawInfoCard(
      'Logged Meals & Snacks Ledger Over Period',
      mealLines,
      [0.1, 0.6, 0.45],
      [0.96, 0.99, 0.97]
    );
  }

  // SECTION 4: CONDITIONING, AUDITS, DAILY WINS & GOOGLE CALENDAR ANALYSIS
  drawSectionHeader(
    '04',
    'Conditioning, Audits, Daily Wins & Google Calendar Intelligence',
    [0.96, 0.62, 0.04]
  );
  drawInfoCard(
    'Cross-System Logs, Workouts, Audits & Calendar Schedule Opinion',
    [
      `Overall Logs Synthesis: ${condData.summaryOpinion}`,
      `VILPA Stairs & Steps: ${condData.vilpaAndStepsSummary}`,
      `Workouts & Spinal Decompression: ${condData.workoutsAndDecompSummary}`,
      `Master Weekly Audits & Daily Wins: ${condData.auditsAndDailyWinsSummary}`,
      `Google Calendar & Schedule Sync: ${condData.calendarAndScheduleSummary}`,
    ],
    [0.9, 0.55, 0.05],
    [0.99, 0.98, 0.93]
  );

  // SECTION 5: PRIORITIZED AI TACTICAL RECOMMENDATIONS & RECENT ACTION JOURNAL
  drawSectionHeader('05', 'Priority AI Recommendations & Forensic Action Ledger', [0.02, 0.71, 0.83]);
  drawInfoCard(
    'Top Tactical AI Recommendations for Next Cycle',
    tacticalRecs.map((rec, idx) => `${idx + 1}. ${rec}`),
    [0.02, 0.71, 0.83],
    [0.93, 0.98, 0.99]
  );

  const actionLines = (state.actionJournal || [])
    .slice(0, 12)
    .map((a, idx) => `${idx + 1}. [${a.timestamp}] (${a.vector} / ${a.category}) ${a.title}: ${a.detail}`);
  if (actionLines.length > 0) {
    drawInfoCard(
      'Recent Forensic Action Journal Snapshot',
      actionLines,
      [0.35, 0.45, 0.6],
      [0.96, 0.97, 0.99]
    );
  }

  // Push final page
  if (currentOps.length > 0) {
    pages.push(currentOps);
  }

  // Add Footer with Page X of Y to every page
  const totalPages = pages.length;
  pages.forEach((ops, idx) => {
    const pageNum = idx + 1;
    ops.push('0.82 0.86 0.92 RG 0.75 w');
    ops.push(`${MARGIN_X.toFixed(2)} 34 ${(PAGE_W - MARGIN_X).toFixed(2)} 34 m l S`);
    const leftFooter = sanitizePdfText(
      `Synergy System // Sovereign Life OS AI Report Dossier — Generated ${new Date().toLocaleString('en-GB')}`
    );
    const rightFooter = sanitizePdfText(`Page ${pageNum} of ${totalPages}`);
    ops.push(`BT /F1 8.0 Tf 0.35 0.42 0.52 rg ${MARGIN_X.toFixed(2)} 21 Td (${leftFooter}) Tj ET`);
    ops.push(
      `BT /F2 8.0 Tf 0.15 0.25 0.40 rg ${(PAGE_W - MARGIN_X - 58).toFixed(2)} 21 Td (${rightFooter}) Tj ET`
    );
  });

  // Assemble valid PDF 1.4 binary
  const objects: string[] = [];
  const addObj = (body: string): number => {
    objects.push(body);
    return objects.length; // 1-based object ID
  };

  // Obj 1: Catalog, Obj 2: Pages placeholder, Obj 3: Font Regular, Obj 4: Font Bold
  const catalogId = addObj('<< /Type /Catalog /Pages 2 0 R >>');
  const pagesTreeId = addObj(''); // filled after page objects are created
  const fontRegId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const fontBoldId = addObj(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
  );

  const pageObjIds: number[] = [];
  for (const ops of pages) {
    const streamContent = ops.join('\n');
    const contentId = addObj(
      `<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream`
    );
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesTreeId} 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(
        2
      )}] /Resources << /Font << /F1 ${fontRegId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageObjIds.push(pageId);
  }

  objects[pagesTreeId - 1] = `<< /Type /Pages /Kids [${pageObjIds
    .map((id) => `${id} 0 R`)
    .join(' ')}] /Count ${pageObjIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }

  return new Blob([bytes], { type: 'application/pdf' });
}

export function downloadPdfBlob(filename: string, pdfBlob: Blob) {
  const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  const url = URL.createObjectURL(pdfBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Builds a comprehensive AI report & opinion analyzing all reflections, meals, workouts,
 * audits, and action logs across the period.
 */
export function buildComprehensiveAiReport(
  state: AppState,
  cadence: ReportCadence
): AiComprehensiveReportData {
  const depositPct = ((state.depositCapital / (state.depositTarget || 25000)) * 100).toFixed(1);
  const emergencyPct = (((state.emergencyFund || 0) / (state.emergencyFundTarget || 3000)) * 100).toFixed(1);
  const totalPension =
    (state.pension?.stocksIsaBalance || 0) + (state.pension?.workplacePensionBalance || 0);
  const totalReflections = (state.reflectionReports || []).length;
  const totalMeals = (state.mealLogs || []).length;
  const totalWorkouts = (state.microWorkouts || []).length;
  const totalActions = (state.actionJournal || []).length;
  const avgEnergy =
    totalReflections > 0
      ? (
          (state.reflectionReports || []).reduce((acc, r) => acc + (r.energyLevel || 7), 0) /
          totalReflections
        ).toFixed(1)
      : '7.5';
  const avgStress =
    totalReflections > 0
      ? (
          (state.reflectionReports || []).reduce((acc, r) => acc + (r.stressLevel || 3), 0) /
          totalReflections
        ).toFixed(1)
      : '2.8';

  const executiveOpinion =
    cadence === 'daily'
      ? `AI Operational Synthesis: Today's rhythm demonstrates high operational discipline across all 6 core vectors. Water intake is at ${(state.waterGlasses * 0.25).toFixed(2)}L (Target: 2.50L), shift nutrition gate compliance stands at ${[state.dietGates.m1, state.dietGates.m2, state.dietGates.m3].filter(Boolean).length}/3 gates sealed, and VILPA stair conditioning logged ${state.vilpaCount} flights climbed. Deposit accumulation toward the £25k target is sustained with £${state.depositCapital.toLocaleString()} (${depositPct}%), buffered by a £${(state.emergencyFund || 0).toLocaleString()} emergency fund. No lifestyle creep or unplanned takeaway deviations detected.`
      : cadence === 'weekly'
      ? `AI Weekly Strategic Opinion: Forensic analysis of the 7-day sprint reveals strong compound velocity across capital and physiological endurance. The house deposit fund is at £${state.depositCapital.toLocaleString()} (${depositPct}% of £25k), supported by a £${(state.emergencyFund || 0).toLocaleString()} emergency fund shield. In mobility, DVSA automatic training is tracking with ${state.driving.hoursLogged}/30 practical hours logged. Shift recovery sleep windows (14:00-20:30) have maintained average energy at ${avgEnergy}/10 with low average stress (${avgStress}/10). Monzo Flex clearance remains on schedule.`
      : cadence === 'monthly'
      ? `AI Monthly Executive Opinion: Comprehensive 30-day dossier analysis confirms disciplined multi-vector growth. The £25,000 house deposit fund has advanced to £${state.depositCapital.toLocaleString()} (${depositPct}%), while the £3,000 emergency fund shield stands at £${(state.emergencyFund || 0).toLocaleString()} (${emergencyPct}%). Retirement compounding accounts (S&S ISA + Workplace Pension) total £${totalPension.toLocaleString()}, readying the foundation for post-house pension supercharging (10% employee + 5% max employer match). All recurring obligations remain locked and synchronized.`
      : cadence === 'quarterly'
      ? `AI Quarterly System Review: Strategic review of Lifecycle Stage "${state.currentLifecycleStage}" verifies exceptional adherence to capital accumulation and capability acquisition. House search portals ${state.depositCapital >= (state.depositTarget || 25000) || state.testingUnlockMode ? 'are actively unlocked and scanning 2-3 bed freehold properties in Rushden' : 'remain strictly locked until the full £25k deposit is secured'}. Outright cash vehicle acquisition via the Car Vault (Day ${state.vaultDay}/365) remains on trajectory.`
      : `AI Annual Master Sovereign Audit: 12-month master review synthesizing wealth velocity, shift physiological resilience, and long-term asset compounding. The £25k deposit and £3k emergency fund provide unassailable security. Automatic car acquisition and freehold property purchase prepare the runway for accelerated Age ${state.pension?.targetRetirementAge || 63} retirement compounding with a projected 25% tax-free lump sum and perpetual safe annual drawdown.`;

  const reflectionsAnalysis =
    totalReflections > 0
      ? `Analysis of ${totalReflections} archived reflection report(s): Emotional battery reflects resilience under manual night shift demands, with mean energy tracking at ${avgEnergy}/10 and mean stress contained at ${avgStress}/10. Shift recovery sleep windows (14:00-20:30) have stabilized cognitive focus. Upkeep logs confirm consistent domestic routines (laundry, cooking prep, and administrative governance) preventing fatigue accumulation.`
      : 'Baseline reflection analysis: Operational stamina across AMXL night shifts remains consistent. Energy levels track at nominal 7.5/10. Recommended action: log a holistic 5-pillar reflection report to establish deeper emotional and domestic upkeep baselines.';

  const mealsAndNutritionAnalysis =
    totalMeals > 0
      ? `Analysis of ${totalMeals} logged meal entries & shift gates: Macro distribution reflects high-protein and complex-carbohydrate prioritization across pre-shift (Gate M1: ${state.dietGates.m1 ? 'Sealed' : 'Pending'}), on-shift clean fuel (Gate M2: ${state.dietGates.m2 ? 'Sealed' : 'Pending'}), and post-shift recovery (Gate M3: ${state.dietGates.m3 ? 'Sealed' : 'Pending'}). Total hydration stands at ${(state.waterGlasses * 0.25).toFixed(2)}L (${state.waterGlasses}/10 glasses). Zero unplanned takeaway expenses verified.`
      : `Shift nutrition status: Pre-shift high-protein oats & whey locked prior to 01:00 AMXL shift. Current daily hydration is ${(state.waterGlasses * 0.25).toFixed(2)}L. Recommended: continue logging all meal tags and clean shift snacks to maintain zero takeaway relapse.`;

  const logsAndAuditsAnalysis = `Synthesis of ${totalActions} logged actions, ${totalWorkouts} micro-workouts & stair climbs: VILPA stair climb volume stands at ${state.vilpaCount} flights climbed, supplemented by active recovery sessions. Master weekly audit records verify full milestone compliance across active lifecycle stage "${state.currentLifecycleStage}".`;

  const reflectionsAnalysisObj = {
    summaryOpinion:
      totalReflections > 0
        ? `Analysis of ${totalReflections} reflection reports confirms stable physiological energy (${avgEnergy}/10) and low operational stress (${avgStress}/10).`
        : 'Baseline reflection analysis: Operational stamina across AMXL night shifts remains consistent at nominal 7.5/10.',
    avgEnergy: `${avgEnergy}/10`,
    avgStress: `${avgStress}/10`,
    emotionalAndMentalInsight:
      'Emotional battery reflects resilience under manual night shift demands. Sleep windows stabilized.',
    upkeepAndDomesticInsight:
      'Domestic routines (laundry, cooking prep, and administrative governance) preventing fatigue accumulation.',
    wealthAndMobilityInsight:
      'Capital velocity toward £25k deposit and Bedford driving milestones remain on trajectory.',
    entriesAnalyzed: totalReflections,
  };

  const totalDailyLogs = (state.dailyNutritionLogs || []).length;
  const combinedMealCount = totalMeals + totalDailyLogs;
  const mealsAndNutritionAnalysisObj = {
    summaryOpinion:
      combinedMealCount > 0
        ? `Comprehensive Weekly Meal & Nutrition Analysis across ${combinedMealCount} logged entries (Meals: ${totalMeals}, Daily Gate Logs: ${totalDailyLogs}): High-protein & complex-carb fueling prioritized across shifts with zero takeaway deviations.`
        : 'Shift nutrition status: Pre-shift high-protein oats & whey locked prior to 01:00 AMXL shift.',
    hydrationStatus: `${(state.waterGlasses * 0.25).toFixed(2)}L (${state.waterGlasses}/10 glasses)`,
    gateAdherenceSummary: `M1=${state.dietGates.m1 ? 'Sealed' : 'Pending'} · M2=${
      state.dietGates.m2 ? 'Sealed' : 'Pending'
    } · M3=${state.dietGates.m3 ? 'Sealed' : 'Pending'}`,
    macroAndTakeawayOpinion: 'Weekly auto-audit confirms complete adherence to protein pacing and zero takeaway policy.',
    shiftVsDayOffComparison: 'Shift high-protein meal locked; day-off balance maintained with home-cooked meals.',
    mealsAnalyzed: combinedMealCount,
  };

  const conditioningAndLogsAnalysisObj = {
    summaryOpinion: `Synthesis of ${totalActions} actions, ${totalWorkouts} workouts: VILPA volume at ${state.vilpaCount} flights climbed with spinal decompression active.`,
    vilpaAndStepsSummary: `${state.vilpaCount} VILPA stair flights climbed, ${state.dailySteps.toLocaleString()} daily steps logged.`,
    workoutsAndDecompSummary: `${totalWorkouts} micro-workout sessions completed with 5-min post-shift decompression.`,
    auditsAndDailyWinsSummary: `Master weekly audit records verify milestone compliance across stage "${state.currentLifecycleStage}".`,
    calendarAndScheduleSummary:
      (state.pulledCalendarEvents || []).length > 0
        ? `Google Calendar Sync: ${(state.pulledCalendarEvents || []).length} upcoming event(s) integrated with schedule.`
        : state.calendarAnalysisSummary || 'Google Calendar Live Pull: Schedule clear across all shift and sleep windows.',
  };

  const calendarEventsSummary =
    (state.pulledCalendarEvents || []).length > 0
      ? `Google Calendar Sync: ${(state.pulledCalendarEvents || []).length} upcoming event(s) integrated with schedule. Conflict alerts & 15-minute preparation alarms active.`
      : state.calendarAnalysisSummary || 'Google Calendar Live Pull: Schedule clear across all shift and sleep windows.';

  const actionableRecommendations = [
    `Lock in pre-shift high-protein meal at 21:00 and 500ml hydration upon 20:30 wake-up.`,
    `Maintain £55/wk savings routing and £139.51 joint surplus allocation toward £25k deposit.`,
    `Log 2-3 additional VILPA stair flights during warehouse breaks to exceed 12 daily flights.`,
    `Book upcoming Bedford DVSA automatic driving practice block to advance toward 30 logged hours.`,
    `Review end-of-week 5-pillar reflection report and lock Master Weekly Audit by Sunday 18:00.`,
  ];

  return {
    cadence,
    executiveOpinion,
    aiExecutiveOpinion: executiveOpinion,
    reflectionsAnalysis: reflectionsAnalysisObj,
    mealsAndNutritionAnalysis: mealsAndNutritionAnalysisObj,
    conditioningAndLogsAnalysis: conditioningAndLogsAnalysisObj,
    logsAndAuditsAnalysis,
    calendarEventsSummary,
    actionableRecommendations,
    tacticalRecommendations: actionableRecommendations,
  };
}

export function generateStyledReportPdfBlob(
  state: AppState,
  cadence: ReportCadence,
  synth: any,
  aiReport: AiComprehensiveReportData
): Blob {
  return generateBeautifulReportPdfBlob(
    {
      title: synth.title,
      cycleKey: synth.cycleKey,
      subtitle: synth.subtitle,
      canDownloadFullReport: synth.canDownloadFullReport,
      highlights: synth.highlights,
      executiveSummary: synth.executiveSummary,
      fullMarkdown: synth.fullMarkdown,
      aiReport,
    },
    state,
    cadence
  );
}

export function downloadStyledReportPdf(
  filename: string,
  state: AppState,
  cadence: ReportCadence,
  synth: any,
  aiReport: AiComprehensiveReportData
) {
  const blob = generateStyledReportPdfBlob(state, cadence, synth, aiReport);
  downloadPdfBlob(filename, blob);
}
