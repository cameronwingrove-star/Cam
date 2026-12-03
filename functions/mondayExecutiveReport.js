/**
 * Deployable Firebase Cloud Function (v2) — Monday 12:00 Europe/London Executive Report
 * Ready for deployment to Firebase project: gen-lang-client-0047011245
 * Target Firestore Database: ai-studio-apexoscyberandro-da3552e9-ce18-475c-b4bc-84e211e1a127
 *
 * Required secrets / env vars in Firebase Functions:
 *   GEMINI_API_KEY
 *   RESEND_API_KEY
 *   RESEND_FROM_EMAIL (e.g. "APEX-OS <reports@yourdomain.com>")
 *   REPORT_RECIPIENT_EMAIL (e.g. "cameronwingrove@gmail.com")
 */
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { initializeApp, getApps, getApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { GoogleGenAI, Type } = require("@google/genai");
const { Resend } = require("resend");
const puppeteer = require("puppeteer");

const FIREBASE_PROJECT_ID = "gen-lang-client-0047011245";
const FIRESTORE_DATABASE_ID = "ai-studio-apexoscyberandro-da3552e9-ce18-475c-b4bc-84e211e1a127";

const app = getApps().length ? getApp() : initializeApp({ projectId: FIREBASE_PROJECT_ID });
const db = getFirestore(app, FIRESTORE_DATABASE_ID);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});
const resend = new Resend(process.env.RESEND_API_KEY);

function getPreviousWeekId(now) {
  const prev = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const d = new Date(Date.UTC(prev.getFullYear(), prev.getMonth(), prev.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function getPreviousMonthId(now) {
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function fetchPreviousMonthRollup(firestoreDb, userId, now) {
  const prevMonthId = getPreviousMonthId(now);
  const snap = await firestoreDb
    .collection("users")
    .doc(userId)
    .collection("weekly_submissions")
    .where("monthId", "==", prevMonthId)
    .get();

  const weeksIncluded = [];
  const weeklySnapshots = [];
  let totalAudits = 0;
  let totalReflections = 0;

  snap.forEach((docSnap) => {
    const data = docSnap.data();
    weeksIncluded.push(docSnap.id);
    if (data.weeklyAuditSubmitted) totalAudits += 1;
    if (data.weeklyReflectionSubmitted) totalReflections += 1;
    if (data.snapshotJson) {
      try {
        weeklySnapshots.push(JSON.parse(data.snapshotJson));
      } catch (_) {}
    }
  });

  return {
    monthId: prevMonthId,
    weeksIncluded: weeksIncluded.sort(),
    totalAudits,
    totalReflections,
    weeklySnapshots,
  };
}

function buildReportHtml({ weeklyData, monthlyData, commentary, debtChartUrl, reservesChartUrl, isMonthly, weekId }) {
  const snapshot = weeklyData.snapshot || {};
  const prop = snapshot.property || {};
  const fin = snapshot.finance || {};
  const pen = snapshot.pension || {};
  const mob = snapshot.mobility || {};
  const hlth = snapshot.health || {};
  const gov = snapshot.governance || {};

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>APEX-OS Executive Report ${escapeHtml(weekId)}</title></head>
<body style="font-family:Arial,sans-serif;color:#0f172a;padding:24px;line-height:1.5;">
  <div style="background:#070b19;color:#fff;padding:20px 24px;border-radius:10px;border-bottom:4px solid #06b6d4;">
    <div style="font-size:11px;color:#22d3ee;font-weight:700;">APEX-OS // ${isMonthly ? "MONTHLY & WEEKLY" : "WEEKLY"} EXECUTIVE REPORT</div>
    <h1 style="margin:6px 0 0 0;font-size:22px;">Life Performance Brief — ${escapeHtml(weekId)}</h1>
  </div>

  <div style="margin:18px 0;padding:16px;background:#0f172a;color:#f8fafc;border-radius:10px;">
    <p style="margin:0 0 8px 0;"><strong style="color:#34d399;">TOP WIN:</strong> ${escapeHtml(commentary.topWin)}</p>
    <p style="margin:0 0 8px 0;"><strong style="color:#fb7185;">PRIMARY LEAK:</strong> ${escapeHtml(commentary.primaryLeak)}</p>
    <p style="margin:0;"><strong style="color:#fbbf24;">#1 NEXT WEEK DIRECTIVE:</strong> ${escapeHtml(commentary.nextWeekDirective)}</p>
  </div>

  <h2>1. Capital, Property & Vaults</h2>
  <p>
    House Deposit: <strong>£${Number(prop.depositCapital || 0).toLocaleString()} / £${Number(prop.depositTarget || 25000).toLocaleString()} (${prop.depositPct || 0}%)</strong><br/>
    Emergency Fund: <strong>£${Number(prop.emergencyFund || 0).toLocaleString()}</strong> · Furniture Vault: <strong>£${Number(prop.furnitureStash || 0).toLocaleString()}</strong> · Car Vault: <strong>£${Number(prop.carVaultBalance || 0).toLocaleString()}</strong><br/>
    Pension + S&S ISA Combined: <strong>£${Number(pen.combinedRetirementTotal || 0).toLocaleString()}</strong>
  </p>
  <img src="${escapeHtml(reservesChartUrl)}" style="max-width:100%;border:1px solid #e2e8f0;border-radius:8px;" />

  <h2>2. Debts & Weekly Cashflow</h2>
  <p>
    Weekly Joint Surplus: <strong>£${Number(fin.weeklyJointSurplus || 0).toFixed(2)}/wk</strong> · Total Weekly Pots: <strong>£${Number(fin.totalWeeklyPots || 0).toFixed(2)}/wk</strong><br/>
    Loan: £${Number(fin.loanMonthly || 0)}/mo · Monzo Flex: £${Number(fin.monzoFlexMonthly || 0)}/mo · 0% Credit Card: £${Number(fin.creditCardMonthly || 0)}/mo (Bal £${Number(fin.creditCardBalance || 0).toLocaleString()})
  </p>
  <img src="${escapeHtml(debtChartUrl)}" style="max-width:100%;border:1px solid #e2e8f0;border-radius:8px;" />

  <h2>3. Mobility, Health & Governance</h2>
  <p>
    Driving: <strong>${Number(mob.hoursLogged || 0)} hrs</strong> · Theory: <strong>${mob.theoryPassed ? "PASSED" : mob.theoryBooked ? "BOOKED" : "In Progress"}</strong><br/>
    Health: VILPA <strong>${Number(hlth.vilpaCount || 0)}</strong> flights · Water <strong>${Number(hlth.waterLitres || 0)}L</strong> · Steps <strong>${Number(hlth.dailySteps || 0).toLocaleString()}</strong><br/>
    Latest Audit: ${escapeHtml(gov.latestAuditNotes || "N/A")}<br/>
    Latest Reflection (${escapeHtml(gov.latestReflectionTag || "N/A")}): Energy ${Number(gov.latestReflectionEnergy || 0)}/10 · Stress ${Number(gov.latestReflectionStress || 0)}/10
  </p>
  ${
    monthlyData
      ? `<h2>4. Monthly Rollup (${escapeHtml(monthlyData.monthId)})</h2>
         <p>Submitted Weeks: ${escapeHtml((monthlyData.weeksIncluded || []).join(", "))} · Audits: ${monthlyData.totalAudits} · Reflections: ${monthlyData.totalReflections}</p>`
      : ""
  }
</body>
</html>`;
}

exports.mondayExecutiveReport = onSchedule(
  {
    schedule: "0 12 * * 1", // Every Monday at 12:00
    timeZone: "Europe/London",
    memory: "1GiB",
    timeoutSeconds: 120,
  },
  async () => {
    const now = new Date();
    const isMonthly = now.getDate() <= 7;
    const weekId = getPreviousWeekId(now);

    const usersSnap = await db.collection("users").get();
    for (const userDoc of usersSnap.docs) {
      const userId = userDoc.id;
      const recipientEmail = userDoc.data()?.email || process.env.REPORT_RECIPIENT_EMAIL;
      if (!recipientEmail) continue;

      // 1. Check Submission Gate
      const subRef = db.collection("users").doc(userId).collection("weekly_submissions").doc(weekId);
      const subSnap = await subRef.get();
      if (!subSnap.exists) continue;
      const rawData = subSnap.data();
      if (rawData.status !== "ready") {
        console.log(`User ${userId} week ${weekId} status=${rawData.status}. Skipping.`);
        continue;
      }

      const snapshot = rawData.snapshotJson ? JSON.parse(rawData.snapshotJson) : {};
      const weeklyData = { ...rawData, snapshot };
      const monthlyData = isMonthly ? await fetchPreviousMonthRollup(db, userId, now) : null;

      // 2. Generate AI Executive Commentary (Strict JSON via @google/genai)
      const aiResult = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Analyze this ${isMonthly ? "monthly and weekly" : "weekly"} complete life performance data. Be direct, zero fluff. Return JSON with keys "topWin", "primaryLeak", "nextWeekDirective".\nData: ${JSON.stringify({ weeklyData: snapshot, monthlyData })}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              topWin: { type: Type.STRING },
              primaryLeak: { type: Type.STRING },
              nextWeekDirective: { type: Type.STRING },
            },
            required: ["topWin", "primaryLeak", "nextWeekDirective"],
          },
        },
      });
      const commentary = JSON.parse((aiResult.text || "{}").trim());

      // 3. Build Chart URLs via QuickChart.io
      const fin = snapshot.finance || {};
      const prop = snapshot.property || {};
      const pen = snapshot.pension || {};
      const debtChartUrl = `https://quickchart.io/chart?w=560&h=260&bkg=white&c=${encodeURIComponent(
        JSON.stringify({
          type: "bar",
          data: {
            labels: ["Loan (£/mo)", "Monzo Flex (£/mo)", "0% CC (£/mo)", "0% CC Bal (£100s)"],
            datasets: [
              {
                label: "Active Debt",
                data: [
                  fin.loanMonthly || 0,
                  fin.monzoFlexMonthly || 0,
                  fin.creditCardMonthly || 0,
                  Math.round(((fin.creditCardBalance || 0) / 100) * 10) / 10,
                ],
              },
            ],
          },
        })
      )}`;
      const reservesChartUrl = `https://quickchart.io/chart?w=560&h=260&bkg=white&c=${encodeURIComponent(
        JSON.stringify({
          type: "bar",
          data: {
            labels: ["Deposit", "Emergency", "Furniture", "Car Vault", "Pension+ISA"],
            datasets: [
              {
                label: "Balance (£)",
                data: [
                  prop.depositCapital || 0,
                  prop.emergencyFund || 0,
                  prop.furnitureStash || 0,
                  prop.carVaultBalance || 0,
                  pen.combinedRetirementTotal || 0,
                ],
              },
            ],
          },
        })
      )}`;

      // 4. Render HTML -> PDF via Puppeteer
      const html = buildReportHtml({
        weeklyData,
        monthlyData,
        commentary,
        debtChartUrl,
        reservesChartUrl,
        isMonthly,
        weekId,
      });
      const browser = await puppeteer.launch({ headless: "new", args: ["--no-sandbox"] });
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "networkidle0" });
      const pdfBuffer = await page.pdf({ format: "A4", printBackground: true });
      await browser.close();

      // 5. Email PDF to Inbox via Resend
      const reportType = isMonthly ? "Monthly & Weekly" : "Weekly";
      await resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL || "APEX-OS <onboarding@resend.dev>",
        to: [recipientEmail],
        subject: `${reportType} Life Performance Report — ${weekId}`,
        html,
        attachments: [
          {
            filename: `APEX-Report-${weekId}${isMonthly ? "-MONTHLY" : ""}.pdf`,
            content: Buffer.from(pdfBuffer),
          },
        ],
      });

      // 6. Mark as sent so it never double-fires
      await subRef.update({
        status: "sent",
        commentaryJson: JSON.stringify(commentary),
        sentAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  }
);
