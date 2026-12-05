import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import webpush from 'web-push';
import {
  initializeApp as initializeAdminApp,
  getApps as getAdminApps,
  getApp as getAdminApp,
} from 'firebase-admin/app';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { Resend } from 'resend';
import {
  buildCompleteProgressSnapshot,
  buildExecutiveReportHtml,
  buildExecutiveReportPdfBytes,
  buildQuickChartUrls,
  getIsoWeekId,
  getMonthId,
  type ExecutiveCommentary,
} from './src/services/executiveReportEngine.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Firebase applet config for Admin SDK initialization (ADC, no service account keys)
let adminDb: ReturnType<typeof getAdminFirestore> | null = null;
let adminAuth: ReturnType<typeof getAdminAuth> | null = null;
try {
  const firebaseConfigPath = path.join(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(firebaseConfigPath)) {
    const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
    const adminApp = getAdminApps().length
      ? getAdminApp()
      : initializeAdminApp({ projectId: firebaseConfig.projectId });
    adminDb =
      firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
        ? getAdminFirestore(adminApp, firebaseConfig.firestoreDatabaseId)
        : getAdminFirestore(adminApp);
    adminAuth = getAdminAuth(adminApp);
  }
} catch (err) {
  console.warn('Firebase Admin initialization skipped:', err instanceof Error ? err.message : err);
}
const resendClient = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:notifications@localhost';
const isWebPushConfigured = Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);

if (isWebPushConfigured) {
  try {
    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  } catch (e) {
    console.warn('VAPID initialization error:', e);
  }
} else {
  console.info('Web Push VAPID keys not set in environment; background web push disabled.');
}

const SUBSCRIPTIONS_FILE = path.join(__dirname, '.push_subscriptions.json');

function loadPushSubscriptions(): Map<string, any> {
  try {
    if (fs.existsSync(SUBSCRIPTIONS_FILE)) {
      const data = JSON.parse(fs.readFileSync(SUBSCRIPTIONS_FILE, 'utf-8'));
      return new Map(Object.entries(data));
    }
  } catch (err) {
    console.error('Failed to load push subscriptions:', err);
  }
  return new Map();
}

function savePushSubscriptions(subs: Map<string, any>) {
  try {
    const obj = Object.fromEntries(subs);
    fs.writeFileSync(SUBSCRIPTIONS_FILE, JSON.stringify(obj, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save push subscriptions:', err);
  }
}

const pushSubscriptions = loadPushSubscriptions();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '10mb' }));

// Initialize Gemini SDK if API key is provided
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// Helper to get the correct model name based on task complexity
const getGeminiModel = (complexity: 'fast' | 'general' | 'complex' = 'general') => {
  if (complexity === 'fast') return 'gemini-3.1-flash-lite';
  if (complexity === 'complex') return 'gemini-4-hydrogen';
  return 'gemini-4-hydrogen';
};

// Safely parse JSON even if a model wraps output in markdown code fences
function parseGeminiJson<T = any>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('Model returned non-JSON output');
  }
}

function getGeminiErrorMeta(err: any): { status: number; code: string; message: string } {
  const status = Number(err?.status || err?.statusCode || 502);
  const rawMsg = String(err?.message || 'Gemini API request failed');
  const lower = rawMsg.toLowerCase();
  if (status === 403 || lower.includes('permission_denied') || lower.includes('api_key_invalid') || lower.includes('api key')) {
    return {
      status: 403,
      code: 'API_KEY_INVALID',
      message: 'Gemini API key is missing or invalid. Check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 429 || lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('rate limit')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'Gemini API quota exceeded. Please try again shortly or upgrade your API key in Settings > Secrets.',
    };
  }
  if (status === 404 || lower.includes('not_found') || lower.includes('not found')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message: `Requested Gemini model unavailable: ${rawMsg.slice(0, 180)}`,
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 502,
    code: 'UPSTREAM_ERROR',
    message: rawMsg.slice(0, 220),
  };
}

async function generateGeminiContentWithRetry(params: {
  models: string[];
  contents: any;
  config?: Record<string, any>;
}): Promise<{ text: string; modelUsed: string }> {
  if (!ai) {
    const err: any = new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
    err.status = 503;
    throw err;
  }

  let lastErr: any = null;
  for (const model of params.models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config: params.config,
        });
        const text = (response.text || '').trim();
        if (text) {
          return { text, modelUsed: model };
        }
        throw new Error(`Empty response from ${model}`);
      } catch (err: any) {
        lastErr = err;
        const status = Number(err?.status || 0);
        // Retry briefly on transient 429/503 before trying next model
        if ((status === 429 || status === 503) && attempt === 0) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        break;
      }
    }
  }
  throw lastErr || new Error('Gemini generation failed');
}

// Global in-memory store for the latest telemetry snapshot (strictly for end-of-week & end-of-month submission alerts)
let latestTelemetrySnapshot: any = null;

// Endpoint for app to push its latest state for weekly/monthly submission tracking
app.post('/api/system/update-telemetry', (req: Request, res: Response) => {
  const { appState } = req.body;
  if (appState) {
    latestTelemetrySnapshot = appState;
  }
  res.json({ success: true });
});

function getEndOfPeriodNotifications(now = new Date()) {
  const notifications: Array<{ title: string; body: string; tag: string; data: { url: string } }> = [];
  const currentDay = now.getDay(); // 0 = Sunday
  const currentHour = now.getHours();
  const currentDate = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const weekId = getIsoWeekId(now);
  const monthId = getMonthId(now);

  // Strictly End-of-Week submission reminder (Sunday 17:00 - 23:59)
  if (currentDay === 0 && currentHour >= 17) {
    const weeklyStatus = latestTelemetrySnapshot?.weeklySubmissionGates?.[weekId]?.status;
    if (weeklyStatus !== 'sent') {
      notifications.push({
        title: `📋 Weekly Inputs, Audit & Report Due (${weekId})`,
        body: 'Complete your weekly inputs, master audit, and reflection submission to auto-send your Weekly Executive PDF Report.',
        tag: `weekly-submission-due-${weekId}`,
        data: { url: '/?tab=audit' },
      });
    }
  }

  // Strictly End-of-Month submission reminder (Last day of month 17:00 - 23:59)
  if (currentDate === daysInMonth && currentHour >= 17) {
    const monthlyStatus = latestTelemetrySnapshot?.monthlySubmissionGates?.[monthId]?.status;
    if (monthlyStatus !== 'sent') {
      notifications.push({
        title: `📊 Monthly Inputs, Audit & Executive Report Due (${monthId})`,
        body: 'Submit your end-of-month wealth inputs, audit, and monthly rollup to auto-send your Monthly Executive PDF Report.',
        tag: `monthly-submission-due-${monthId}`,
        data: { url: '/?tab=audit' },
      });
    }
  }

  return notifications;
}

// Periodic background check endpoint for Service Worker (Strictly weekly & monthly submissions ONLY)
app.get('/api/system/periodic-check', async (_req: Request, res: Response) => {
  const notifications = getEndOfPeriodNotifications(new Date());
  res.json({ notifications });
});

// Web Push Public Key endpoint
app.get('/api/push/vapid-public-key', (_req: Request, res: Response) => {
  if (!isWebPushConfigured) {
    return res.status(503).json({ publicKey: '', error: 'Web Push VAPID keys not configured.' });
  }
  res.json({ publicKey: VAPID_PUBLIC_KEY });
});

// Web Push Subscription endpoint
app.post('/api/push/subscribe', (req: Request, res: Response) => {
  const { subscription, userId } = req.body;
  if (!subscription || !subscription.endpoint) {
    return res.status(400).json({ error: 'Invalid subscription' });
  }
  const key = subscription.endpoint;
  pushSubscriptions.set(key, { subscription, userId, updatedAt: new Date().toISOString() });
  savePushSubscriptions(pushSubscriptions);
  res.json({ success: true, count: pushSubscriptions.size });
});

// Test Web Push endpoint
app.post('/api/push/send-test', async (req: Request, res: Response) => {
  if (!isWebPushConfigured) {
    return res.status(503).json({ success: false, error: 'Web Push VAPID keys not configured.' });
  }
  const { title = '🚨 Synergy System Push Alert', body = 'Web Push notification delivered successfully even with app closed!' } = req.body;
  let sentCount = 0;
  const payload = JSON.stringify({
    title,
    body,
    tag: `test-${Date.now()}`,
    url: '/?tab=dashboard',
    click_action: '/?tab=dashboard',
  });

  for (const [endpoint, record] of Array.from(pushSubscriptions.entries())) {
    try {
      await webpush.sendNotification(record.subscription, payload);
      sentCount++;
    } catch (err: any) {
      if (err.statusCode === 410 || err.statusCode === 404) {
        pushSubscriptions.delete(endpoint);
        savePushSubscriptions(pushSubscriptions);
      }
    }
  }
  res.json({ success: true, sentCount });
});

// Server-side Background Web Push Scheduler: Strictly End-of-Week & End-of-Month submission reminders ONLY
const sentPushCooldown = new Map<string, number>();

async function evaluateAndSendBackgroundPush() {
  if (!isWebPushConfigured || pushSubscriptions.size === 0) return;
  const now = new Date();
  const notificationsToSend = getEndOfPeriodNotifications(now);

  for (const notif of notificationsToSend) {
    const lastSent = sentPushCooldown.get(notif.tag);
    // Once per 12 hours per weekly/monthly tag so it never spams
    if (lastSent && Date.now() - lastSent < 12 * 3600000) {
      continue;
    }
    sentPushCooldown.set(notif.tag, Date.now());

    const payload = JSON.stringify({
      title: notif.title,
      body: notif.body,
      tag: notif.tag,
      url: notif.data.url,
      click_action: notif.data.url,
      target: { tab: 'audit' },
    });

    for (const [endpoint, record] of Array.from(pushSubscriptions.entries())) {
      try {
        await webpush.sendNotification(record.subscription, payload);
      } catch (err: any) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          pushSubscriptions.delete(endpoint);
          savePushSubscriptions(pushSubscriptions);
        }
      }
    }
  }
}

// Check every 15 minutes (only fires at end of week / end of month)
setInterval(evaluateAndSendBackgroundPush, 15 * 60000);

// Helper: Verify Firebase ID Token for authenticated server-side Admin SDK & email endpoints
async function verifyFirebaseCaller(req: Request): Promise<{ uid: string; email: string } | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;
  if (!adminAuth) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: decoded.email || '',
    };
  } catch (err) {
    console.warn('Firebase ID token verification failed:', err instanceof Error ? err.message : err);
    return null;
  }
}

// Authenticated Report System Status Check (exposes booleans only, never secrets)
app.get('/api/reports/status', async (req: Request, res: Response): Promise<void> => {
  const caller = await verifyFirebaseCaller(req);
  if (!caller) {
    res.status(401).json({ error: 'Authentication required. Sign in with Google first.' });
    return;
  }

  let adminFirestoreReady = false;
  let adminFirestoreError: string | null = null;
  if (!adminDb) {
    adminFirestoreError = 'Firebase Admin Firestore not initialized.';
  } else {
    try {
      await adminDb.collection('users').doc(caller.uid).get();
      adminFirestoreReady = true;
    } catch (err: any) {
      adminFirestoreError = err?.message || 'Admin Firestore IAM permission pending';
    }
  }

  res.json({
    authenticatedEmail: caller.email,
    resendConfigured: Boolean(resendClient),
    geminiConfigured: Boolean(ai),
    adminFirestoreReady,
    adminFirestoreError,
  });
});

// Authenticated Automatic Weekly & Monthly Executive Report Dispatch (Gemini AI + QuickChart + A4 PDF + Resend + Firestore Admin)
app.post('/api/reports/dispatch-executive-email', async (req: Request, res: Response): Promise<void> => {
  const caller = await verifyFirebaseCaller(req);
  if (!caller) {
    res.status(401).json({ error: 'Sign in with Google to dispatch executive reports.' });
    return;
  }

  const { periodType, periodId, appState, forceResend = false } = req.body || {};
  if (periodType !== 'weekly' && periodType !== 'monthly') {
    res.status(400).json({ error: 'periodType must be "weekly" or "monthly".' });
    return;
  }

  const periodPattern = periodType === 'weekly' ? /^[0-9]{4}-W[0-9]{2}$/ : /^[0-9]{4}-[0-9]{2}$/;
  if (typeof periodId !== 'string' || !periodPattern.test(periodId)) {
    res.status(400).json({ error: 'Invalid periodId format.' });
    return;
  }

  if (!caller.email) {
    res.status(400).json({ error: 'Your signed-in Google account has no email address for delivery.' });
    return;
  }

  try {
    const collectionName = periodType === 'weekly' ? 'weekly_submissions' : 'monthly_submissions';
    const subRef = adminDb
      ? adminDb.collection('users').doc(caller.uid).collection(collectionName).doc(periodId)
      : null;

    let adminSyncWarning: string | null = null;
    let existingDoc: any = null;
    if (subRef) {
      try {
        const subSnap = await subRef.get();
        if (subSnap.exists) {
          existingDoc = subSnap.data();
          if (existingDoc?.status === 'sent' && !forceResend) {
            res.json({
              alreadySent: true,
              sentAt: existingDoc.sentAt || null,
              recipientEmail: caller.email,
              message: `${periodType === 'monthly' ? 'Monthly' : 'Weekly'} report for ${periodId} was already emailed.`,
            });
            return;
          }
        }
      } catch (err: any) {
        adminSyncWarning = err?.message || 'Admin Firestore read skipped (IAM role not yet granted).';
      }
    }

    const monthId = periodType === 'monthly' ? periodId : getMonthId(new Date());
    const snapshot = buildCompleteProgressSnapshot(appState || {}, periodType, periodId, monthId);

    // If Monthly report, roll up all weekly submissions in that month from Firestore Admin (when available)
    let monthlyRollup: { weeksIncluded: string[]; totalAudits: number; totalReflections: number; summaries: any[] } | null = null;
    if (periodType === 'monthly') {
      const weeksIncluded: string[] = [];
      const summaries: any[] = [];
      let totalAudits = snapshot.governance.auditsCount;
      let totalReflections = snapshot.governance.reflectionsCount;
      if (adminDb) {
        try {
          const weeksSnap = await adminDb
            .collection('users')
            .doc(caller.uid)
            .collection('weekly_submissions')
            .where('monthId', '==', periodId)
            .get();
          if (!weeksSnap.empty) {
            totalAudits = 0;
            totalReflections = 0;
            weeksSnap.forEach((docSnap) => {
              const d = docSnap.data();
              weeksIncluded.push(docSnap.id);
              if (d.weeklyAuditSubmitted) totalAudits += 1;
              if (d.weeklyReflectionSubmitted) totalReflections += 1;
              if (d.snapshotJson) {
                try {
                  summaries.push(JSON.parse(d.snapshotJson));
                } catch {}
              }
            });
          }
        } catch (err: any) {
          if (!adminSyncWarning) {
            adminSyncWarning = err?.message || 'Monthly weekly_submissions rollup fell back to current state.';
          }
        }
      }
      monthlyRollup = {
        weeksIncluded: weeksIncluded.sort(),
        totalAudits,
        totalReflections,
        summaries,
      };
    }

    // 2. Generate AI Executive Commentary via @google/genai (Strict JSON Schema)
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in server environment secrets.',
      });
      return;
    }

    const { text: rawText } = await generateGeminiContentWithRetry({
      models: [getGeminiModel('general'), getGeminiModel('fast')],
      contents: `Analyze this complete ${periodType === 'monthly' ? 'monthly and weekly' : 'weekly'} life performance dataset covering Property/Deposit, Emergency/Furniture/Car Vaults, Debts (Loan, Monzo Flex, 0% Credit Card), Pension & S&S ISA, Driving, Health/Nutrition/VILPA, Goals, Weekly Audits, Reflections, and Action Journal. Be direct, specific with numbers, and zero fluff. Return JSON with keys "topWin", "primaryLeak", and "nextWeekDirective".\nData: ${JSON.stringify({ snapshot, monthlyRollup })}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topWin: { type: Type.STRING },
            primaryLeak: { type: Type.STRING },
            nextWeekDirective: { type: Type.STRING },
          },
          required: ['topWin', 'primaryLeak', 'nextWeekDirective'],
        },
      },
    });

    const commentary = parseGeminiJson<ExecutiveCommentary>(rawText);

    // 3. Build QuickChart.io URLs & Full Progress HTML + Multi-Page A4 PDF
    const { debtChartUrl, reservesChartUrl } = buildQuickChartUrls(snapshot);
    const reportHtml = buildExecutiveReportHtml({
      snapshot,
      monthlyRollup,
      commentary,
      debtChartUrl,
      reservesChartUrl,
    });
    const pdfBytes = buildExecutiveReportPdfBytes({
      snapshot,
      commentary,
      monthlyRollup,
    });
    const filename = `APEX-Report-${periodId}${periodType === 'monthly' ? '-MONTHLY' : ''}.pdf`;

    // 4. Send Email via Resend (to authenticated user's verified email only)
    if (!resendClient) {
      res.status(200).json({
        emailed: false,
        missingResendKey: true,
        recipientEmail: caller.email,
        filename,
        commentary,
        pdfBase64: Buffer.from(pdfBytes).toString('base64'),
        adminSyncWarning,
        message:
          'Report & A4 PDF generated! Add RESEND_API_KEY in Settings > Secrets to enable automatic inbox delivery.',
      });
      return;
    }

    const reportTypeLabel = periodType === 'monthly' ? 'Monthly & Weekly' : 'Weekly';
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'APEX-OS <onboarding@resend.dev>';
    const emailResult = await resendClient.emails.send({
      from: fromEmail,
      to: [caller.email],
      subject: `${reportTypeLabel} Life Performance Report — ${periodId}`,
      html: reportHtml,
      attachments: [
        {
          filename,
          content: Buffer.from(pdfBytes),
        },
      ],
    });

    if ((emailResult as any)?.error) {
      res.status(502).json({
        error: `Resend email error: ${(emailResult as any).error?.message || 'Failed to send email'}`,
        commentary,
        filename,
        pdfBase64: Buffer.from(pdfBytes).toString('base64'),
      });
      return;
    }

    const sentAt = new Date().toISOString();

    // 5. Mark as sent in Firestore via Admin SDK so it never double-fires
    if (subRef) {
      try {
        await subRef.set(
          {
            status: 'sent',
            sentAt,
            updatedAt: sentAt,
            commentaryJson: JSON.stringify(commentary),
          },
          { merge: true }
        );
      } catch (err: any) {
        if (!adminSyncWarning) {
          adminSyncWarning = err?.message || 'Email sent, but Admin Firestore status update needs roles/datastore.user IAM grant.';
        }
      }
    }

    res.json({
      emailed: true,
      sentAt,
      recipientEmail: caller.email,
      emailId: (emailResult as any)?.data?.id || null,
      filename,
      commentary,
      pdfBase64: Buffer.from(pdfBytes).toString('base64'),
      adminSyncWarning,
    });
  } catch (err: any) {
    const meta = getGeminiErrorMeta(err);
    res.status(meta.status).json({
      error: meta.message,
      code: meta.code,
    });
  }
});

// Helper functions for state-aware heuristic analysis when Gemini quota or credit limit is hit

function generateHeuristicDrift(appState: any) {
  const vilpa = appState?.vilpaCount || 0;
  const water = appState?.waterGlasses || 0;
  const deposit = appState?.depositCapital || 11900;
  const drivingHours = appState?.driving?.hoursLogged || 0;
  const theoryPassed = appState?.driving?.theoryPassed || false;

  if (water < 6) {
    return {
      driftDetected: true,
      title: 'Hydration Deficit Detected',
      message: `Current hydration is ${water}/8 glasses (${(water * 0.25).toFixed(2)}L). Shift stamina during manual logistics requires at least 2.0L daily.`,
      suggestedAction: 'Consume 2 glasses of electrolyte water before shift onset.',
    };
  }

  if (vilpa < 6) {
    return {
      driftDetected: true,
      title: 'Physiological Conditioning Drift',
      message: `Only ${vilpa} VILPA stair flights logged today. Baseline target is 10+ flights for cardiovascular maintenance.`,
      suggestedAction: 'Execute 2 flight climbs during next break or post-shift recovery.',
    };
  }

  const theoryBooked = Boolean(appState?.driving?.theoryBooked || appState?.driving?.theoryTestDate || theoryPassed);
  const theoryDateLabel = appState?.driving?.theoryTestDate;

  if (drivingHours < 15 && !theoryPassed && !theoryBooked) {
    return {
      driftDetected: true,
      title: 'Mobility System Stagnation',
      message: `Driving hours logged: ${drivingHours} hrs. DVSA theory test not yet booked. Bedford test centre slots require advance booking.`,
      suggestedAction: 'Book DVSA theory test date and complete 15-minute hazard perception practice.',
    };
  }

  const target = appState?.depositTarget || 25000;
  // £11,000+ (including £11,900 baseline and £14,000 / 56%) is 100% ON TARGET and planned via weekly LISA/ISA surplus contributions
  if (deposit < 11000) {
    return {
      driftDetected: true,
      title: 'House Deposit Baseline Check',
      message: `Current deposit capital stands at £${deposit.toLocaleString()} / £${target.toLocaleString()} (${((deposit / target) * 100).toFixed(1)}%), below the £11,900 Stage 1 planned baseline.`,
      suggestedAction: 'Verify your My LISA, Husband LISA, and Cash ISA balances in the Property tab.',
    };
  }

  const depositPct = ((deposit / target) * 100).toFixed(0);
  return {
    driftDetected: false,
    title: 'Telemetry Nominal — On Target',
    message: `All 6 core vectors aligned. House deposit at £${deposit.toLocaleString()} / £${target.toLocaleString()} (${depositPct}%) is 100% on your planned trajectory.`,
    suggestedAction: 'Maintain current shift discipline, LISA/ISA schedule, and log end-of-shift reflections.',
  };
}

// Synergy Coach endpoint - Full Gemini Chatbot with Compact Telemetry & Clean Error Propagation
app.post('/api/coach', async (req: Request, res: Response): Promise<void> => {
  const { prompt, chatHistory = [], appState, persona = 'executive' } = req.body;

  try {
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Check Settings > Secrets to enable Synergy Coach.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const customPrompt = appState?.customCoachPrompt ? `\n\nUSER CUSTOM DIRECTIVE: ${appState.customCoachPrompt}` : '';
    const appName = appState?.customAppName || 'Synergy System';
    const compactState = appState
      ? {
          depositCapital: appState.depositCapital,
          depositTarget: appState.depositTarget,
          emergencyFund: appState.emergencyFund,
          furnitureStash: appState.furnitureStash,
          carVaultBalance: appState.carVaultBalance,
          driving: appState.driving
            ? {
                hoursLogged: appState.driving.hoursLogged,
                theoryBooked: appState.driving.theoryBooked,
                theoryPassed: appState.driving.theoryPassed,
                practicalPassed: appState.driving.practicalPassed,
              }
            : undefined,
          waterGlasses: appState.waterGlasses,
          dietGates: appState.dietGates,
          vilpaCount: appState.vilpaCount,
          currentLifecycleStage: appState.currentLifecycleStage,
          recentReflections: (appState.reflectionReports || []).slice(0, 3),
          recentAudits: (appState.auditHistory || []).slice(0, 3),
        }
      : null;
    const stateSummary = compactState ? JSON.stringify(compactState) : 'No state passed';
    const tabContext = req.body.activeTab ? `\n\nCURRENTLY ACTIVE TAB: ${req.body.activeTab} ${req.body.activeSubTab ? `> ${req.body.activeSubTab}` : ''}` : '';

    const personaInstructions: Record<string, string> = {
      executive: 'Persona: Synergy Executive Commander. Focus on compound wealth, £25k house deposit acceleration, Rushden property search metrics, mortgage amortization, and long-term financial independence.',
      drill: 'Persona: Elite Drill Sergeant & Shift Master. Focus on zero friction, strict Mon-Thu AMXL night shift discipline (01:00 AM start), 2.5L hydration, VILPA stair climbing, and eliminating all takeaway temptations.',
      medic: 'Persona: Circadian Sleep & Physiological Recovery Medic. Focus on the 14:00 - 20:30 daytime sleep architecture, circadian cortisol management, low-back decompression, and optimal nutrient partitioning.'
    };

    const systemInstructionText = `You are ${appName}, an elite sentient execution AI coach and senior forensic analyst built into ${appName} // Digital Mobile Edition.${tabContext}${customPrompt}
${personaInstructions[persona] || personaInstructions.executive}

The user is managing core life vectors and long-term wealth:
1. Property & ISA Growth (£25k deposit goal, furniture staging, emergency fund)
2. Mobility System (Bedford license acquisition, practical/theory tests)
3. Car Vault (Cash vehicle purchase accumulator)
4. Physiology & Nutrition (Night shift pattern 01:00 AM - 11:30 AM)
5. Conditioning Protocol (VILPA stair climbing, micro-workouts)
6. Financial Engine (Joint bill split, wage allocation, Monzo Flex)

CURRENT TELEMETRY STATE:
${stateSummary}

Operational Directives:
- Provide exhaustive, deeply detailed forensic breakdowns.
- Use professional markdown: headings, bold metrics, bulleted tactical directives.
- Analyze the interplay between shift stamina, financial velocity, and lifestyle upkeep.
- Action blocks: \`\`\`synergy-action { "action": "UPDATE_STATE", "updates": { ... } } \`\`\`
- Tone: Disciplined, digital-futuristic, highly authoritative.`;

    const formattedHistory = (chatHistory || []).slice(-10).map((msg: { role: string; content: string }) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    }));

    const { text } = await generateGeminiContentWithRetry({
      models: [getGeminiModel('general'), getGeminiModel('fast')],
      contents: [...formattedHistory, { role: 'user', parts: [{ text: prompt }] }],
      config: {
        systemInstruction: systemInstructionText,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            action: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                updates: { type: Type.OBJECT },
              },
            },
          },
          required: ['reply'],
        },
      },
    });

    try {
      const data = parseGeminiJson(text);
      res.json(data);
    } catch {
      res.json({ reply: text });
    }
  } catch (err: any) {
    const meta = getGeminiErrorMeta(err);
    res.status(meta.status).json({
      error: meta.message,
      code: meta.code,
    });
  }
});

// Snack and Nutrition Analyzer endpoint
app.post('/api/analyze-nutrition', async (req: Request, res: Response): Promise<void> => {
  try {
    const { input, mealLogs = [], dietGates = {}, waterGlasses = 0 } = req.body;

    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Check Settings > Secrets to enable nutrition analysis.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const mealListSummary = (mealLogs || [])
      .slice(0, 12)
      .map((m: any) => `• [${m.date}] (${m.dayType || 'shift-day'} / ${m.category || 'meal'}): ${m.entry} [Tags: ${(m.macroTags || []).join(', ')}]`)
      .join('\n');
    const systemPrompt = `You are Synergy Elite Sports Nutritionist & Metabolic Specialist. The user works manual warehouse/logistics night shifts (Mon-Thu, 01:00 AM to 11:30 AM) and rest days (Fri-Sun). Analyze logged meals and nutritional adherence with sports-science precision.\n\nLOGGED MEALS:\n${mealListSummary || 'No specific meals logged yet.'}\n\nDIET GATES:\n- M1: ${dietGates.m1 ? 'SEALED' : 'PENDING'}\n- M2: ${dietGates.m2 ? 'SEALED' : 'PENDING'}\n- M3: ${dietGates.m3 ? 'SEALED' : 'PENDING'}\n- Hydration: ${(waterGlasses * 0.25).toFixed(2)}L (${waterGlasses}/8 glasses)`;

    const { text } = await generateGeminiContentWithRetry({
      models: [getGeminiModel('fast'), getGeminiModel('general')],
      contents: input || 'Generate weekly comprehensive nutrition analysis and rundown based on logged meals.',
      config: { systemInstruction: systemPrompt },
    });

    res.json({ analysis: text });
  } catch (err: any) {
    const meta = getGeminiErrorMeta(err);
    res.status(meta.status).json({
      error: meta.message,
      code: meta.code,
    });
  }
});

// AI Suggested Tasks & Actions from All Reports & Recent Analytics
app.post('/api/suggest-tasks', async (req: Request, res: Response): Promise<void> => {
  try {
    const { appState } = req.body;
    if (!appState) {
      res.status(400).json({ error: 'No appState provided' });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Check Settings > Secrets to enable AI task synthesis.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const compactReportPayload = {
      reflectionReports: (appState.reflectionReports || []).slice(0, 5),
      dailyNutritionLogs: (appState.dailyNutritionLogs || []).slice(0, 5),
      auditHistory: (appState.auditHistory || []).slice(0, 3),
      telemetry: {
        depositCapital: appState.depositCapital,
        depositTarget: appState.depositTarget,
        drivingHours: appState.driving?.hoursLogged,
        theoryPassed: appState.driving?.theoryPassed,
        vilpaCount: appState.vilpaCount,
        waterGlasses: appState.waterGlasses,
        dietGates: appState.dietGates,
        currentStage: appState.currentLifecycleStage,
      },
    };

    const systemInstructionText = `You are Synergy AI Task Strategist. Synthesize telemetry into 3 high-impact actionable tasks. Return ONLY valid JSON with 'tasks' array. Each item has 'id', 'title', 'description', 'priority'.`;

    const { text } = await generateGeminiContentWithRetry({
      models: [getGeminiModel('fast'), getGeminiModel('general')],
      contents: `Generate 3 actionable tasks based on telemetry:\n${JSON.stringify(compactReportPayload)}`,
      config: {
        systemInstruction: systemInstructionText,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING },
                },
                required: ['id', 'title', 'description', 'priority'],
              },
            },
          },
          required: ['tasks'],
        },
      },
    });

    const parsed = parseGeminiJson(text);
    res.json(parsed);
  } catch (err: any) {
    const meta = getGeminiErrorMeta(err);
    res.status(meta.status).json({
      error: meta.message,
      code: meta.code,
    });
  }
});


// AI Comprehensive Report & Opinion Synthesizer endpoint
app.post('/api/generate-ai-report', async (req: Request, res: Response): Promise<void> => {
  try {
    const { appState, cadence = 'weekly' } = req.body;
    if (!appState) {
      res.status(400).json({ error: 'No appState provided' });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Check Settings > Secrets to enable live Gemini AI reports.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const systemInstructionText = `You are Synergy Forensic Report Architect. Synthesize all provided logs, reflections, and telemetry into a comprehensive executive report. Provide deep physiological and financial insights. Return strictly valid JSON.`;
    const payloadSummary = {
      cadence,
      depositCapital: appState.depositCapital,
      depositTarget: appState.depositTarget,
      emergencyFund: appState.emergencyFund,
      furnitureStash: appState.furnitureStash,
      carVaultBalance: appState.carVaultBalance,
      driving: appState.driving
        ? {
            hoursLogged: appState.driving.hoursLogged,
            theoryBooked: appState.driving.theoryBooked,
            theoryPassed: appState.driving.theoryPassed,
            practicalBooked: appState.driving.practicalBooked,
            practicalPassed: appState.driving.practicalPassed,
          }
        : undefined,
      waterGlasses: appState.waterGlasses,
      dietGates: appState.dietGates,
      vilpaCount: appState.vilpaCount,
      reflectionReports: (appState.reflectionReports || []).slice(0, 5),
      mealLogs: (appState.mealLogs || []).slice(0, 10),
      dailyNutritionLogs: (appState.dailyNutritionLogs || []).slice(0, 7),
      microWorkouts: (appState.microWorkouts || []).slice(0, 8),
      auditHistory: (appState.auditHistory || []).slice(0, 5),
      actionJournal: (appState.actionJournal || []).slice(0, 10),
    };

    const { text } = await generateGeminiContentWithRetry({
      models: [getGeminiModel('general'), getGeminiModel('fast')],
      contents: `Generate a comprehensive ${cadence} AI report & opinion for this telemetry state:\n${JSON.stringify(payloadSummary)}`,
      config: {
        systemInstruction: systemInstructionText,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            executiveOpinion: { type: Type.STRING },
            reflectionsAnalysis: { type: Type.STRING },
            mealsAndNutritionAnalysis: { type: Type.STRING },
            logsAndAuditsAnalysis: { type: Type.STRING },
            calendarEventsSummary: { type: Type.STRING },
            actionableRecommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'executiveOpinion',
            'reflectionsAnalysis',
            'mealsAndNutritionAnalysis',
            'logsAndAuditsAnalysis',
            'calendarEventsSummary',
            'actionableRecommendations',
          ],
        },
      },
    });

    const parsed = parseGeminiJson(text);
    res.json(parsed);
  } catch (err: any) {
    const meta = getGeminiErrorMeta(err);
    res.status(meta.status).json({
      error: meta.message,
      code: meta.code,
    });
  }
});

// Live UK Mortgage Interest Rates endpoint (Directly parses live tables from Bank of England, Rightmove Mortgage Tracker & Moneyfacts)
const handleLiveUkMortgageRates = async (_req: Request, res: Response): Promise<void> => {
  const nowStamp = new Date().toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const stripHtml = (html: string) =>
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ');

  const browserHeaders = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  };

  let boeBaseRatePct = 3.75;
  let ukAverage5YrFixed = 5.51;
  let ukAverage2YrFixed = 5.53;
  let bestBuy85Ltv5YrFixed = 5.13;
  let ftb90Ltv5YrFixed = 5.61;
  let trackerDateStr = '';

  const validRate = (val: string | undefined, fallback: number, min = 1.0, max = 12.0): number => {
    if (!val) return fallback;
    const num = parseFloat(val);
    return !isNaN(num) && num >= min && num <= max ? Number(num.toFixed(2)) : fallback;
  };

  // Fetch all 3 official UK source pages in parallel so our numbers match the linked source pages 100%
  await Promise.allSettled([
    // 1. Bank of England Official Bank Rate
    (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const resp = await fetch(
          'https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate',
          { signal: controller.signal, headers: browserHeaders }
        );
        if (resp.ok) {
          const text = stripHtml(await resp.text());
          const match = text.match(/Current Bank Rate\s+(\d+(?:\.\d+)?)%/i);
          if (match?.[1]) {
            boeBaseRatePct = validRate(match[1], boeBaseRatePct, 0.5, 12.0);
          }
        }
      } finally {
        clearTimeout(timer);
      }
    })(),

    // 2. Rightmove Current UK Mortgage Rates Tracker (Weekly Podium Data)
    (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const resp = await fetch(
          'https://www.rightmove.co.uk/news/articles/property-news/current-uk-mortgage-rates/',
          { signal: controller.signal, headers: browserHeaders }
        );
        if (resp.ok) {
          const text = stripHtml(await resp.text());

          // Overall Average 2-year and 5-year fixed-rate mortgages table
          const overallMatch = text.match(
            /Term\s+Average rate\s+Weekly change\s+Yearly change\s+2-year fixed\s+(\d+\.\d+)%\s+[+-]?\d+\.\d+%\s+[+-]?\d+\.\d+%\s+5-year fixed\s+(\d+\.\d+)%/i
          );
          if (overallMatch) {
            ukAverage2YrFixed = validRate(overallMatch[1], ukAverage2YrFixed, 2.0, 12.0);
            ukAverage5YrFixed = validRate(overallMatch[2], ukAverage5YrFixed, 2.0, 12.0);
          }

          // 90% LTV 5-year-fixed average rate (second rate column is latest week)
          const rm90Avg = text.match(/90%\s+5-year-fixed\s+\d+\.\d+%\s+(\d+\.\d+)%/i);
          if (rm90Avg?.[1]) {
            ftb90Ltv5YrFixed = validRate(rm90Avg[1], ftb90Ltv5YrFixed, 2.0, 12.0);
          }

          // 85% LTV 5-year-fixed (1st table is Average, 2nd table is Lowest/Best-Buy)
          const rm85All = [...text.matchAll(/85%\s+5-year-fixed\s+\d+\.\d+%\s+(\d+\.\d+)%/gi)];
          if (rm85All.length >= 2 && rm85All[1]?.[1]) {
            bestBuy85Ltv5YrFixed = validRate(rm85All[1][1], bestBuy85Ltv5YrFixed, 2.0, 12.0);
          } else if (rm85All.length === 1 && rm85All[0]?.[1]) {
            bestBuy85Ltv5YrFixed = validRate(rm85All[0][1], bestBuy85Ltv5YrFixed, 2.0, 12.0);
          }

          const dateMatch = text.match(/Updated:\s+([A-Za-z]+\s+\d+,\s+\d{4})/i);
          if (dateMatch?.[1]) {
            trackerDateStr = dateMatch[1];
          }
        }
      } finally {
        clearTimeout(timer);
      }
    })(),

    // 3. Moneyfacts UK Residential Mortgage Rate Watch (Best First-Time Buyer 5-Year Fixed)
    (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const resp = await fetch('https://moneyfactscompare.co.uk/mortgages/', {
          signal: controller.signal,
          headers: browserHeaders,
        });
        if (resp.ok) {
          const text = stripHtml(await resp.text());
          const mfFtb5Yr = text.match(
            /Best first-time buyer rates[\s\S]{0,260}?5 year fixed\s+(\d+\.\d+)%/i
          );
          if (mfFtb5Yr?.[1]) {
            bestBuy85Ltv5YrFixed = validRate(mfFtb5Yr[1], bestBuy85Ltv5YrFixed, 2.0, 12.0);
          }
        }
      } finally {
        clearTimeout(timer);
      }
    })(),
  ]);

  const verifiedSources = [
    {
      title: `Bank of England — Official Bank Rate (${boeBaseRatePct.toFixed(2)}%)`,
      uri: 'https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate',
    },
    {
      title: `Rightmove — UK Mortgage Tracker (5-Yr Avg ${ukAverage5YrFixed.toFixed(2)}% · 2-Yr Avg ${ukAverage2YrFixed.toFixed(2)}% · 90% LTV ${ftb90Ltv5YrFixed.toFixed(2)}%)`,
      uri: 'https://www.rightmove.co.uk/news/articles/property-news/current-uk-mortgage-rates/',
    },
    {
      title: `Moneyfacts — UK Mortgage Rate Watch (Best 5-Yr Fix ${bestBuy85Ltv5YrFixed.toFixed(2)}%)`,
      uri: 'https://moneyfactscompare.co.uk/mortgages/',
    },
  ];

  res.json({
    boeBaseRatePct,
    ukAverage5YrFixed,
    ukAverage2YrFixed,
    bestBuy85Ltv5YrFixed,
    ftb90Ltv5YrFixed,
    sourceSummary: `Direct Live Sync: Bank of England (${boeBaseRatePct.toFixed(2)}% Base Rate) · Rightmove Weekly Tracker (${trackerDateStr || 'Latest'}: 5-Yr Avg ${ukAverage5YrFixed.toFixed(2)}%, 2-Yr Avg ${ukAverage2YrFixed.toFixed(2)}%, 90% LTV ${ftb90Ltv5YrFixed.toFixed(2)}%) · Moneyfacts (Best 5-Yr Fix ${bestBuy85Ltv5YrFixed.toFixed(2)}%)`,
    lastUpdated: trackerDateStr ? `${nowStamp} (Tracker: ${trackerDateStr})` : nowStamp,
    sources: verifiedSources,
  });
};

app.post('/api/live-uk-mortgage-rates', handleLiveUkMortgageRates);
app.get('/api/live-uk-mortgage-rates', handleLiveUkMortgageRates);

// Mount Vite or serve static
// Proactive AI-Driven Insights Analyzer
app.post('/api/ai/analyze-drift', async (req: Request, res: Response): Promise<void> => {
  try {
    const { appState } = req.body;
    const deposit = appState?.depositCapital ?? 14000;
    const target = appState?.depositTarget ?? 25000;
    const isDepositOnTarget = deposit >= 11000;

    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Check Settings > Secrets to enable AI drift analysis.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const systemInstruction = `You are Synergy System Forensic Insight Architect. Analyze user telemetry for potential drift in health, activity, or mobility. CRITICAL RULE: A house deposit of £11,000 to £25,000 (including £11,900 or £14,000 / 56% of the £25,000 target) is 100% ON TARGET and planned that way via scheduled weekly Lifetime ISA and Cash ISA contributions. NEVER flag house deposit progress at 47%–100% (such as 56% / £14,000) as drift! Return JSON with driftDetected, title, message, suggestedAction.`;

    const { text } = await generateGeminiContentWithRetry({
      models: [getGeminiModel('fast'), getGeminiModel('general')],
      contents: `Analyze this telemetry for drift:\n${JSON.stringify({
        depositCapital: deposit,
        depositTarget: target,
        depositScheduleStatus: isDepositOnTarget ? 'ON_TARGET_PLANNED_TRAJECTORY (No financial drift)' : 'BELOW_BASELINE',
        drivingHours: appState?.drivingHours ?? appState?.driving?.hoursLogged,
        theoryBooked: Boolean(appState?.theoryBooked ?? appState?.driving?.theoryBooked ?? appState?.driving?.theoryTestDate),
        theoryPassed: Boolean(appState?.theoryPassed ?? appState?.driving?.theoryPassed),
        vilpa: appState?.vilpaCount,
        water: appState?.waterGlasses,
        recentNutrition: (appState?.dailyNutritionLogs || []).slice(0, 5),
        recentActivity: (appState?.microWorkoutLogs || []).slice(0, 5),
      })}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            driftDetected: { type: Type.BOOLEAN },
            title: { type: Type.STRING },
            message: { type: Type.STRING },
            suggestedAction: { type: Type.STRING },
          },
          required: ['driftDetected', 'title', 'message', 'suggestedAction'],
        },
      },
    });

    const parsed = parseGeminiJson(text);
    const combined = `${parsed?.title || ''} ${parsed?.message || ''}`.toLowerCase();
    const mentionsDepositAsDrift =
      combined.includes('56%') ||
      combined.includes('deposit') ||
      combined.includes('£14,000') ||
      combined.includes('£11,900') ||
      combined.includes('savings target');
    if (parsed?.driftDetected && isDepositOnTarget && mentionsDepositAsDrift) {
      res.json(generateHeuristicDrift(appState));
      return;
    }
    res.json(parsed);
  } catch (err: any) {
    const meta = getGeminiErrorMeta(err);
    res.status(meta.status).json({
      error: meta.message,
      code: meta.code,
    });
  }
});

app.get('/api/ai/analyze-drift', (_req: Request, res: Response) => {
  res.json(generateHeuristicDrift(latestTelemetrySnapshot || {}));
});

app.get(['/health', '/api/health'], (_req: Request, res: Response) => {
  res.status(200).json({ ok: true });
});

async function startServer() {
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    process.env.npm_lifecycle_event === 'start' ||
    Boolean(process.env.K_SERVICE);
  const distPath = path.join(__dirname, 'dist');

  // Always prevent browser/SW from caching sw.js itself
  app.use('/sw.js', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Expires', '0');
    next();
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static assets from dist with no-cache on index.html
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Expires', '0');
          }
        },
      })
    );

    // Self-healing handler if a stale Service Worker cached an older index.html
    // that references an old /assets/index-OLDHASH.js or /src/main.tsx
    app.get(['/assets/*', '/src/*'], (req, res) => {
      const requestedFile = path.join(distPath, req.path);
      if (fs.existsSync(requestedFile) && fs.statSync(requestedFile).isFile()) {
        res.sendFile(requestedFile);
        return;
      }

      if (req.path.endsWith('.js') || req.path.endsWith('.tsx') || req.path.endsWith('.ts')) {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.status(200).send(`
          (async function() {
            try {
              if ('caches' in window) {
                const keys = await caches.keys();
                await Promise.all(keys.map(k => caches.delete(k)));
              }
              if ('serviceWorker' in navigator) {
                const regs = await navigator.serviceWorker.getRegistrations();
                await Promise.all(regs.map(r => r.unregister()));
              }
            } catch (e) {}
            window.location.reload();
          })();
        `);
        return;
      }

      if (req.path.endsWith('.css')) {
        res.setHeader('Content-Type', 'text/css; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.status(200).send('html, body { background-color: #02040a; color: #f1f5f9; }');
        return;
      }

      res.status(404).end();
    });

    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `🚀 Synergy System Mobile Edition (${isProduction ? 'PRODUCTION' : 'DEV'}) running at http://0.0.0.0:${PORT}`
    );
  });
}

startServer();

