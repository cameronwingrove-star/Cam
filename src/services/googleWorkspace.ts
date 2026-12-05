import { AppState, ReportCadence, ReflectionReportItem, PulledCalendarEvent } from '../types';
import { getAccessToken, googleSignInForWorkspace } from './firebase';
import { buildComprehensiveAiReport } from './pdfReportGenerator';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  createdTime?: string;
}

export interface CalendarEventItem {
  id: string;
  summary: string;
  start?: { dateTime?: string; date?: string };
  htmlLink?: string;
}

export async function ensureToken(forceRefresh = false): Promise<string> {
  let token = forceRefresh ? null : await getAccessToken();
  if (!token) {
    const res = await googleSignInForWorkspace();
    token = res?.accessToken || null;
  }
  if (!token) {
    throw new Error('Google Workspace authorization required. Please sign in with Google.');
  }
  return token;
}

export function getCycleKeyForCadence(cadence: ReportCadence, now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');

  if (cadence === 'daily') {
    return `${y}-${m}-${d}`;
  }
  if (cadence === 'weekly') {
    const startOfYear = new Date(y, 0, 1);
    const days = Math.floor((now.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const weekNum = Math.ceil((days + startOfYear.getDay() + 1) / 7);
    return `${y}-W${String(weekNum).padStart(2, '0')}`;
  }
  if (cadence === 'monthly') {
    return `${y}-${m}`;
  }
  if (cadence === 'quarterly') {
    const q = Math.floor(now.getMonth() / 3) + 1;
    return `${y}-Q${q}`;
  }
  return `${y}`;
}

export function generateSynthesizedReport(
  state: AppState,
  cadence: ReportCadence
): {
  title: string;
  cycleKey: string;
  subtitle: string;
  canDownloadFullReport: boolean;
  highlights: { label: string; value: string; status: 'good' | 'warn' | 'info' }[];
  executiveSummary: string;
  fullMarkdown: string;
} {
  const now = new Date();
  const cycleKey = getCycleKeyForCadence(cadence, now);
  // Every report cadence is now downloadable as a full PDF or savable to Google Drive
  const canDownloadFullReport = true;

  const cadenceLabels: Record<ReportCadence, string> = {
    daily: 'Daily Operational AI Briefing',
    weekly: 'Weekly 6-Vector AI Sprint Report',
    monthly: 'Monthly Executive Capital & AI Telemetry Dossier',
    quarterly: 'Quarterly Strategic System AI Review',
    yearly: 'Annual Sovereign Life OS Master AI Audit',
  };

  const title = `Synergy System // ${cadenceLabels[cadence]} (${cycleKey})`;
  const depositPct = ((state.depositCapital / (state.depositTarget || 25000)) * 100).toFixed(1);
  const emergencyPct = (((state.emergencyFund || 0) / (state.emergencyFundTarget || 3000)) * 100).toFixed(1);
  const securedHouses = (state.securedHouseViewings || []).filter((h) => h.viewingSecured);
  const securedCars = (state.carSearchShortlist || []).filter((c) => c.inspectionSecured);
  const totalPension = (state.pension?.stocksIsaBalance || 0) + (state.pension?.workplacePensionBalance || 0);

  const aiReport = buildComprehensiveAiReport(state, cadence);

  const highlights: { label: string; value: string; status: 'good' | 'warn' | 'info' }[] = [
    {
      label: 'House Deposit (£25k)',
      value: `£${state.depositCapital.toLocaleString()} (${depositPct}%)`,
      status: state.depositCapital >= (state.depositTarget || 25000) ? 'good' : 'info',
    },
    {
      label: '£3k Emergency Shield',
      value: `£${(state.emergencyFund || 0).toLocaleString()} (${emergencyPct}%)`,
      status: (state.emergencyFund || 0) >= 3000 ? 'good' : 'info',
    },
    {
      label: 'DVSA & Mobility',
      value: state.driving.practicalPassed
        ? 'Practical PASSED ✓'
        : `${state.driving.hoursLogged}/30 Hrs Logged`,
      status: state.driving.practicalPassed ? 'good' : 'warn',
    },
    {
      label: 'Shift Nutrition & Water',
      value: `${(state.waterGlasses * 0.25).toFixed(2)}L · Gates: ${
        [state.dietGates.m1, state.dietGates.m2, state.dietGates.m3].filter(Boolean).length
      }/3`,
      status: state.waterGlasses >= 8 ? 'good' : 'warn',
    },
    {
      label: 'VILPA & Workouts',
      value: `${state.vilpaCount} Flights · ${(state.microWorkouts || []).length} Sessions`,
      status: state.vilpaCount >= 10 ? 'good' : 'info',
    },
    {
      label: 'Pension & S&S ISA',
      value: `£${totalPension.toLocaleString()} Combined`,
      status: 'good',
    },
  ];

  const executiveSummary = aiReport.executiveOpinion;

  const recentActions = (state.actionJournal || [])
    .slice(0, 18)
    .map((a) => `- [${a.timestamp}] (${a.vector}) **${a.title}**: ${a.detail}`)
    .join('\n');

  const recentReflections = (state.reflectionReports || [])
    .slice(0, 6)
    .map(
      (r) =>
        `### ${r.tag} (${r.date})\n- **Energy/Stress**: ${r.energyLevel || 7}/10 Energy · ${r.stressLevel || 3}/10 Stress\n- **Wealth**: ${r.wealth}\n- **Health**: ${r.health}\n- **Driving**: ${r.driving}\n- **Emotions**: ${r.emotions}\n- **Upkeep**: ${r.upkeep}`
    )
    .join('\n\n');

  const recentMeals = (state.mealLogs || [])
    .slice(0, 15)
    .map((m) => `- [${m.date}] (${m.dayType || 'shift-day'} / ${m.category || 'meal'}): ${m.entry}`)
    .join('\n');

  const recentWorkouts = (state.microWorkouts || [])
    .slice(0, 12)
    .map(
      (w) =>
        `- [${w.dateFormatted}] **${w.name}** (${w.category}): ${w.durationMinutes} mins, ${w.calories} kcal — ${w.notes || ''}`
    )
    .join('\n');

  const fullMarkdown = `# ${title}
Generated: ${now.toLocaleString('en-GB')}
Lifecycle Stage: ${state.currentLifecycleStage}
Operator Level: L${state.userLevel} (${state.userXP} XP)

## 1. AI Executive Opinion & Period Synthesis
${aiReport.executiveOpinion}

## 2. Core 6-Vector Telemetry
- **Vector 01 (Property & Deposit)**: £${state.depositCapital.toLocaleString()} / £${(state.depositTarget || 25000).toLocaleString()} (${depositPct}%)
- **Pre-Move £3k Emergency Shield**: £${(state.emergencyFund || 0).toLocaleString()} / £${(state.emergencyFundTarget || 3000).toLocaleString()} (${emergencyPct}%)
- **Furniture Staging Vault**: £${state.furnitureStash.toLocaleString()} / £${state.furnitureTarget.toLocaleString()}
${
  state.depositCapital >= (state.depositTarget || 25000) || state.testingUnlockMode
    ? `- **Secured House Viewings**: ${securedHouses.length} (${securedHouses.map((h) => `${h.address} ${h.postcode}`).join('; ') || 'None yet'})\n`
    : ''
}- **Vector 02 (DVSA Mobility)**: ${state.driving.hoursLogged}/30 Automatic Hours · Theory Passed: ${state.driving.theoryPassed ? 'YES' : 'NO'} · Practical Passed: ${state.driving.practicalPassed ? 'YES' : 'NO'}
- **Vector 03 (1p/4p Car Vault)**: Day ${state.vaultDay}/365${state.driving.practicalPassed || state.testingUnlockMode ? ` · Shortlisted Autos: ${securedCars.length}` : ''}
- **Vector 04 (Shift Nutrition)**: Water ${(state.waterGlasses * 0.25).toFixed(2)}L · Gates M1=${state.dietGates.m1 ? '✓' : '○'} M2=${state.dietGates.m2 ? '✓' : '○'} M3=${state.dietGates.m3 ? '✓' : '○'}
- **Vector 05 (Conditioning)**: ${state.vilpaCount} VILPA Stair Flights · ${state.dailySteps.toLocaleString()} Daily Steps
- **Vector 06 (Capital & Pension)**: S&S ISA £${state.pension?.stocksIsaBalance || 0} (£${state.pension?.stocksIsaWeekly || 25}/wk) + Workplace Pension £${state.pension?.workplacePensionBalance || 0} (£${state.pension?.workplacePensionWeekly || 82}/wk) = £${totalPension.toLocaleString()}

## 3. AI Reflections, Emotional Battery & Life Upkeep Analysis
${
  typeof aiReport.reflectionsAnalysis === 'string'
    ? aiReport.reflectionsAnalysis
    : aiReport.reflectionsAnalysis?.summaryOpinion || ''
}

### Archived Reflection Logs
${recentReflections || 'No reflection reports logged yet.'}

## 4. AI Shift Nutrition, Meals & Hydration Analysis
${
  typeof aiReport.mealsAndNutritionAnalysis === 'string'
    ? aiReport.mealsAndNutritionAnalysis
    : aiReport.mealsAndNutritionAnalysis?.summaryOpinion || ''
}

### Logged Meals & Macro Entries
${recentMeals || 'No meal entries logged yet.'}

## 5. AI Conditioning, Audits, Logs & Calendar Synthesis
${aiReport.logsAndAuditsAnalysis || ''}

### Calendar & Schedule Intelligence
${aiReport.calendarEventsSummary || 'No Google Calendar events synced yet.'}

### Logged Micro-Workouts
${recentWorkouts || 'No workout entries logged yet.'}

## 6. AI Actionable Recommendations & Next Sprint Priorities
${(aiReport.actionableRecommendations || aiReport.tacticalRecommendations || []).map((rec, idx) => `${idx + 1}. ${rec}`).join('\n')}

## 7. Forensic Action Journal (Latest 18 Entries)
${recentActions || 'No journal actions recorded yet.'}
`;

  return {
    title,
    cycleKey,
    subtitle: `${cadence.toUpperCase()} CYCLE // ${now.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })}`,
    canDownloadFullReport,
    highlights,
    executiveSummary: executiveSummary || 'Comprehensive AI Synthesis generated.',
    fullMarkdown,
  };
}

// Local File Download Helper
export function downloadLocalFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Generate CSV of All Logs, Reflections & Audits
export function generateAllLogsCsv(state: AppState): string {
  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows: string[][] = [
    ['Record Type', 'Date / Timestamp', 'Vector / Category', 'Title / Entry', 'Details / Metrics'],
  ];

  (state.reflectionReports || []).forEach((r) => {
    rows.push([
      'Reflection Report',
      r.date,
      r.tag,
      `Energy ${r.energyLevel || 7}/10 | Stress ${r.stressLevel || 3}/10`,
      `Wealth: ${r.wealth} | Health: ${r.health} | Driving: ${r.driving} | Emotions: ${r.emotions} | Upkeep: ${r.upkeep}`,
    ]);
  });

  (state.auditHistory || []).forEach((a) => {
    rows.push(['Weekly Audit', a.date, a.status, `Verified ${a.verifiedCount || 22} Milestones`, a.reflection]);
  });

  (state.dailyProgressLogs || []).forEach((d) => {
    rows.push([
      'Daily Win Log',
      d.date,
      d.dayType || 'shift-day',
      d.wins,
      `Energy: ${d.energy}/10 | Goals: ${(d.goalsAdvanced || []).join('; ')} | Notes: ${d.notes}`,
    ]);
  });

  (state.mealLogs || []).forEach((m) => {
    rows.push([
      'Meal Log',
      m.date,
      `${m.dayType || 'shift-day'} / ${m.category || 'general'}`,
      m.entry,
      (m.macroTags || []).join(', '),
    ]);
  });

  (state.microWorkouts || []).forEach((w) => {
    rows.push([
      'Workout Log',
      w.dateFormatted,
      w.category,
      w.name,
      `${w.durationMinutes} min | ${w.calories} kcal | ${w.notes || ''}`,
    ]);
  });

  (state.actionJournal || []).forEach((act) => {
    rows.push([
      'Action Journal',
      act.timestamp,
      `${act.vector} - ${act.category}`,
      act.title,
      `${act.detail} ${act.metricsSnapshot ? `(${act.metricsSnapshot})` : ''}`,
    ]);
  });

  return rows.map((r) => r.map(escapeCsv).join(',')).join('\n');
}

// ============================================================================
// GOOGLE WORKSPACE API INTEGRATIONS (DOCS, SHEETS, DRIVE, CALENDAR, TASKS)
// ============================================================================

/**
 * 1. Create a Google Doc with full formatted report, reflection, or log dossier
 */
export async function exportToGoogleDocs(
  title: string,
  contentText: string
): Promise<{ documentId: string; url: string }> {
  const token = await ensureToken();

  // Step 1: Create blank document
  const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Google Docs creation failed: ${errText}`);
  }

  const created = await createRes.json();
  const documentId = created.documentId as string;

  // Step 2: Insert text content via batchUpdate
  const updateRes = await fetch(
    `https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              location: { index: 1 },
              text: contentText,
            },
          },
        ],
      }),
    }
  );

  if (!updateRes.ok) {
    const errText = await updateRes.text();
    throw new Error(`Google Docs content update failed: ${errText}`);
  }

  return {
    documentId,
    url: `https://docs.google.com/document/d/${documentId}/edit`,
  };
}

/**
 * 2. Export all Logs, Reflections, Audits & Financial Telemetry to a new Google Sheet
 */
export async function exportLogsToGoogleSheets(
  state: AppState,
  customTitle?: string
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const token = await ensureToken();
  const sheetTitle =
    customTitle ||
    `Synergy System Telemetry, Reflections & Logs // ${new Date().toLocaleDateString('en-GB')}`;

  // Create Spreadsheet with 4 dedicated tabs
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title: sheetTitle },
      sheets: [
        { properties: { title: 'Executive Summary' } },
        { properties: { title: 'Reflections & Audits' } },
        { properties: { title: 'Meals & Conditioning' } },
        { properties: { title: 'Action Journal' } },
      ],
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Google Sheets creation failed: ${errText}`);
  }

  const created = await createRes.json();
  const spreadsheetId = created.spreadsheetId as string;

  const summaryValues = [
    ['Synergy System digital ANDROID EDITION — MASTER TELEMETRY EXPORT', new Date().toLocaleString('en-GB')],
    ['Metric', 'Current Value', 'Target / Status'],
    ['Lifecycle Stage', state.currentLifecycleStage, state.testingUnlockMode ? 'TESTING UNLOCK ON' : 'Normal Gate'],
    ['House Deposit Capital (£)', state.depositCapital, state.depositTarget || 25000],
    ['Pre-Move Emergency Shield (£)', state.emergencyFund || 0, state.emergencyFundTarget || 3000],
    ['Furniture Vault (£)', state.furnitureStash, state.furnitureTarget || 3000],
    ['Stocks & Shares ISA (£)', state.pension?.stocksIsaBalance || 0, `£${state.pension?.stocksIsaWeekly || 25}/wk`],
    ['Workplace Pension (£)', state.pension?.workplacePensionBalance || 0, `£${state.pension?.workplacePensionWeekly || 82}/wk`],
    ['DVSA Practical Driving Hours', state.driving.hoursLogged, state.driving.practicalPassed ? 'PASSED' : '30 Hrs Target'],
    ['Car Vault Day', state.vaultDay, `365 Days (£${(state.carVaultTarget || 3000).toLocaleString()})`],
    ['Hydration Glasses (250ml)', state.waterGlasses, `${(state.waterGlasses * 0.25).toFixed(2)}L`],
    ['VILPA Warehouse Stair Flights', state.vilpaCount, '12+ Daily Target'],
  ];

  const reflectionValues = [
    ['Type', 'Date', 'Tag / Status', 'Energy', 'Stress', 'Wealth', 'Health', 'Driving', 'Emotions', 'Upkeep / Reflection'],
    ...(state.reflectionReports || []).map((r: ReflectionReportItem) => [
      'Reflection',
      r.date,
      r.tag,
      String(r.energyLevel ?? 7),
      String(r.stressLevel ?? 3),
      r.wealth,
      r.health,
      r.driving,
      r.emotions,
      r.upkeep,
    ]),
    ...(state.auditHistory || []).map((a) => [
      'Master Audit',
      a.date,
      a.status,
      '-',
      '-',
      '-',
      '-',
      '-',
      '-',
      a.reflection,
    ]),
  ];

  const healthValues = [
    ['Log Type', 'Date', 'Category / Day Type', 'Entry / Workout Name', 'Calories / Macros / Notes'],
    ...(state.mealLogs || []).map((m) => [
      'Meal',
      m.date,
      `${m.dayType || 'shift-day'} (${m.category || 'general'})`,
      m.entry,
      (m.macroTags || []).join(', '),
    ]),
    ...(state.microWorkouts || []).map((w) => [
      'Workout',
      w.dateFormatted,
      w.category,
      w.name,
      `${w.durationMinutes} mins | ${w.calories} kcal | ${w.notes || ''}`,
    ]),
  ];

  const journalValues = [
    ['Timestamp', 'Date Key', 'Vector', 'Category', 'Title', 'Detail', 'Snapshot'],
    ...(state.actionJournal || []).map((a) => [
      a.timestamp,
      a.dateKey,
      a.vector,
      a.category,
      a.title,
      a.detail,
      a.metricsSnapshot || '',
    ]),
  ];

  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: "'Executive Summary'!A1", values: summaryValues },
          { range: "'Reflections & Audits'!A1", values: reflectionValues },
          { range: "'Meals & Conditioning'!A1", values: healthValues },
          { range: "'Action Journal'!A1", values: journalValues },
        ],
      }),
    }
  );

  return {
    spreadsheetId,
    spreadsheetUrl:
      created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

/**
 * 3. Upload a Backup / Export File directly to Google Drive (`drive.file`)
 */
export async function uploadFileToGoogleDrive(
  filename: string,
  content: string,
  mimeType = 'text/markdown'
): Promise<DriveFileItem> {
  const token = await ensureToken();

  const metadata = {
    name: filename,
    mimeType,
  };

  const boundary = 'synergy_system_drive_multipart_boundary';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    `Content-Type: ${mimeType}; charset=UTF-8\r\n\r\n` +
    content +
    closeDelimiter;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,createdTime',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartRequestBody,
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Drive upload failed: ${errText}`);
  }

  return (await res.json()) as DriveFileItem;
}

/**
 * 3B. Upload a Binary Blob (e.g. Beautifully Styled PDF Report) directly to Google Drive (`drive.file`)
 */
export async function uploadBlobToGoogleDrive(
  filename: string,
  blob: Blob,
  mimeType = 'application/pdf'
): Promise<DriveFileItem> {
  const token = await ensureToken();

  const arrayBuffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const base64Data = btoa(binary);

  const metadata = {
    name: filename,
    mimeType,
  };

  const boundary = 'synergy_system_pdf_multipart_boundary';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    `Content-Type: ${mimeType}\r\nContent-Transfer-Encoding: base64\r\n\r\n` +
    base64Data +
    closeDelimiter;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,createdTime',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartRequestBody,
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Drive PDF upload failed: ${errText}`);
  }

  return (await res.json()) as DriveFileItem;
}

/**
 * List files created by Synergy System in Google Drive
 */
export async function listsynergyDriveFiles(): Promise<DriveFileItem[]> {
  const token = await ensureToken();
  const res = await fetch(
    'https://www.googleapis.com/drive/v3/files?pageSize=20&fields=files(id,name,mimeType,webViewLink,createdTime)&orderBy=createdTime desc',
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) {
    throw new Error('Failed to list Google Drive files');
  }
  const data = await res.json();
  return (data.files || []) as DriveFileItem[];
}

/**
 * Delete a file from Google Drive (Caller MUST show explicit user confirmation before invoking!)
 */
export async function deletesynergyDriveFile(fileId: string): Promise<void> {
  const token = await ensureToken();
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error('Failed to delete file from Google Drive');
  }
}

/**
 * 4. Sync AMXL Shift Windows, Sleep Windows & Secured House Viewings to Google Calendar
 */
export async function syncScheduleToGoogleCalendar(
  state: AppState
): Promise<{ createdEvents: CalendarEventItem[] }> {
  const token = await ensureToken();
  const createdEvents: CalendarEventItem[] = [];
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10);

  const eventsToCreate: Array<{
    summary: string;
    description: string;
    location?: string;
    startDateTime: string;
    endDateTime: string;
  }> = [
    {
      summary: '🛌 Synergy System // Post-Shift Recovery Sleep Window (14:00–20:30)',
      description:
        'Dedicated 6.5hr blackout recovery sleep window prior to 20:30 wake-up and 21:00 high-protein dinner prep.',
      startDateTime: `${dateStr}T14:00:00`,
      endDateTime: `${dateStr}T20:30:00`,
    },
    {
      summary: '🍳 Synergy System // Wake-Up Hydration & Pre-Shift Dinner Prep (20:30–22:00)',
      description:
        'Drink 500ml water upon waking at 20:30, cook pre-shift high-protein meal at 21:00, and pack clean shift snacks.',
      startDateTime: `${dateStr}T20:30:00`,
      endDateTime: `${dateStr}T22:00:00`,
    },
  ];

  // Also include any secured house viewings
  const securedHouses = (state.securedHouseViewings || []).filter((h) => h.viewingSecured);
  securedHouses.forEach((h) => {
    const vDate = h.viewingDate || dateStr;
    const vTime = h.viewingTime || '14:30';
    eventsToCreate.push({
      summary: `🏠 House Viewing: ${h.address}, ${h.postcode} (£${h.price.toLocaleString()})`,
      description: `Estate Agent: ${h.agentName} (${h.agentPhone})\nProperty: ${h.bedrooms} Bed ${h.propertyType}\nNotes: ${h.viewingNotes || 'Confirmed viewing'}`,
      location: `${h.address}, ${h.postcode}`,
      startDateTime: `${vDate}T${vTime}:00`,
      endDateTime: `${vDate}T${vTime.slice(0, 2)}:${vTime.slice(3, 5) === '30' ? '59' : '30'}:00`,
    });
  });

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/London';

  for (const ev of eventsToCreate) {
    const res = await fetch(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          summary: ev.summary,
          description: ev.description,
          location: ev.location,
          start: {
            dateTime: new Date(ev.startDateTime).toISOString(),
            timeZone,
          },
          end: {
            dateTime: new Date(ev.endDateTime).toISOString(),
            timeZone,
          },
        }),
      }
    );
    if (res.ok) {
      const data = await res.json();
      createdEvents.push(data);
    }
  }

  return { createdEvents };
}

/**
 * 4B. Pull Live Upcoming Events from User's Primary Google Calendar
 */
export async function pullGoogleCalendarEvents(
  daysAhead = 14
): Promise<PulledCalendarEvent[]> {
  const token = await ensureToken();
  const now = new Date();
  const future = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);

  const params = new URLSearchParams({
    timeMin: now.toISOString(),
    timeMax: future.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '30',
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to pull Google Calendar events: ${errText}`);
  }

  const data = await res.json();
  const items: Array<{
    id: string;
    summary?: string;
    description?: string;
    location?: string;
    start?: { dateTime?: string; date?: string };
    end?: { dateTime?: string; date?: string };
    htmlLink?: string;
  }> = data.items || [];

  return items.map((ev) => {
    const startIso = ev.start?.dateTime || ev.start?.date || now.toISOString();
    const endIso = ev.end?.dateTime || ev.end?.date || startIso;
    const isAllDay = !ev.start?.dateTime && Boolean(ev.start?.date);
    const startObj = new Date(startIso);
    const dayOfWeek = startObj.getDay(); // 1=Mon..4=Thu are work shifts

    let shiftConflictType: 'sleep-window' | 'shift-hours' | 'none' = 'none';
    if (!isAllDay) {
      const hour = startObj.getHours() + startObj.getMinutes() / 60;
      const isWorkDay = dayOfWeek >= 1 && dayOfWeek <= 4;
      if (isWorkDay && hour >= 1 && hour <= 11.5) {
        shiftConflictType = 'shift-hours';
      } else if (isWorkDay && hour >= 14 && hour <= 20.5) {
        shiftConflictType = 'sleep-window';
      }
    }

    const summaryLower = (ev.summary || '').toLowerCase();
    let inferredVector = 'Vector 04 // Schedule & Upkeep';
    if (
      summaryLower.includes('drive') ||
      summaryLower.includes('lesson') ||
      summaryLower.includes('dvsa') ||
      summaryLower.includes('theory') ||
      summaryLower.includes('car')
    ) {
      inferredVector = 'Vector 02 // DVSA Mobility';
    } else if (
      summaryLower.includes('house') ||
      summaryLower.includes('viewing') ||
      summaryLower.includes('mortgage') ||
      summaryLower.includes('isa') ||
      summaryLower.includes('bank')
    ) {
      inferredVector = 'Vector 01 // Property & Deposit';
    } else if (
      summaryLower.includes('gym') ||
      summaryLower.includes('workout') ||
      summaryLower.includes('run') ||
      summaryLower.includes('walk') ||
      summaryLower.includes('dentist') ||
      summaryLower.includes('doctor')
    ) {
      inferredVector = 'Vector 05 // Conditioning & Health';
    } else if (
      summaryLower.includes('meal') ||
      summaryLower.includes('shop') ||
      summaryLower.includes('aldi') ||
      summaryLower.includes('tesco') ||
      summaryLower.includes('prep')
    ) {
      inferredVector = 'Vector 04 // Shift Nutrition';
    }

    return {
      id: ev.id,
      summary: ev.summary || 'Untitled Calendar Event',
      description: ev.description || '',
      location: ev.location || '',
      startIso,
      endIso,
      isAllDay,
      htmlLink: ev.htmlLink,
      shiftConflictType,
      inferredVector,
    };
  });
}

/**
 * 4C. Delete a Google Calendar Event
 */
export async function deleteGoogleCalendarEvent(eventId: string): Promise<void> {
  const token = await ensureToken();
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to delete Google Calendar event: ${errText}`);
  }
}

/**
 * 4D. Patch a Google Calendar Event (Reschedule)
 */
export async function patchGoogleCalendarEvent(
  eventId: string,
  patch: {
    start?: { dateTime: string; timeZone?: string };
    end?: { dateTime: string; timeZone?: string };
    summary?: string;
    description?: string;
  }
): Promise<CalendarEventItem> {
  const token = await ensureToken();
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(patch),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to patch Google Calendar event: ${errText}`);
  }
  return await res.json();
}

/**
 * 5. Sync Active Scheduled Tasks & Startup Checklist to Google Tasks
 */
export async function syncTasksToGoogleTasks(
  state: AppState
): Promise<{ taskListTitle: string; syncedCount: number }> {
  const token = await ensureToken();

  // Find or create "Synergy System Digital System" task list
  const listsRes = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!listsRes.ok) {
    throw new Error('Failed to fetch Google Tasks lists');
  }
  const listsData = await listsRes.json();
  const lists: Array<{ id: string; title: string }> = listsData.items || [];
  let targetList = lists.find((l) => l.title === 'Synergy System Digital System');

  if (!targetList) {
    const createListRes = await fetch(
      'https://tasks.googleapis.com/tasks/v1/users/@me/lists',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: 'Synergy System Digital System' }),
      }
    );
    if (!createListRes.ok) {
      throw new Error('Failed to create Synergy System task list in Google Tasks');
    }
    targetList = await createListRes.json();
  }

  const tasksToSync = (state.scheduledTasks || []).slice(0, 12);
  let syncedCount = 0;

  for (const t of tasksToSync) {
    const res = await fetch(
      `https://tasks.googleapis.com/tasks/v1/lists/${targetList!.id}/tasks`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: `[${t.dueTime}] ${t.title}`,
          notes: `${t.description} (${t.cadence.toUpperCase()} · ${t.dueDayLabel || t.dayScope})`,
          status: t.completed ? 'completed' : 'needsAction',
        }),
      }
    );
    if (res.ok) {
      syncedCount++;
    }
  }

  return { taskListTitle: targetList!.title, syncedCount };
}

/**
 * 5B. List Tasks in a Google Task List
 */
export async function listGoogleTasks(listId: string): Promise<Array<{ id: string; title: string; notes?: string; status: string }>> {
  const token = await ensureToken();
  const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error('Failed to list Google Tasks');
  }
  const data = await res.json();
  return data.items || [];
}

/**
 * 5C. Delete a Google Task
 */
export async function deleteGoogleTask(listId: string, taskId: string): Promise<void> {
  const token = await ensureToken();
  const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks/${taskId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error('Failed to delete Google Task');
  }
}

/**
 * 5D. Patch a Google Task
 */
export async function patchGoogleTask(
  listId: string,
  taskId: string,
  patch: Partial<{ title: string; notes: string; status: string }>
): Promise<void> {
  const token = await ensureToken();
  const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks/${taskId}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    throw new Error('Failed to patch Google Task');
  }
}

/**
 * 5E. Reconcile Google Tasks (Remove Duplicates)
 */
export async function reconcileGoogleTasks(): Promise<{ removedCount: number }> {
  const token = await ensureToken();
  
  // Find "Synergy System Digital System" task list
  const listsRes = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!listsRes.ok) return { removedCount: 0 };
  
  const listsData = await listsRes.json();
  const lists: Array<{ id: string; title: string }> = listsData.items || [];
  const targetList = lists.find((l) => l.title === 'Synergy System Digital System');
  if (!targetList) return { removedCount: 0 };

  const tasks = await listGoogleTasks(targetList.id);
  const seen = new Set<string>();
  let removedCount = 0;

  for (const t of tasks) {
    const key = `${t.title}|${t.notes || ''}`;
    if (seen.has(key)) {
      await deleteGoogleTask(targetList.id, t.id);
      removedCount++;
    } else {
      seen.add(key);
    }
  }

  return { removedCount };
}
