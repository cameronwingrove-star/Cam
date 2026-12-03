import { AppState } from '../types';

export interface DriftAnalysisResult {
  driftDetected: boolean;
  title: string;
  message: string;
  suggestedAction: string;
}

export interface SuggestedTaskResult {
  id: string;
  title: string;
  description: string;
  priority: 'critical' | 'high' | 'recommended';
}

/**
 * High-performance, offline-first client-side heuristic drift engine.
 * Ensures instant evaluation even if the device is offline, during network blips,
 * or when the backend server is reloading.
 */
export function computeLocalDrift(appState: Partial<AppState> | null | undefined): DriftAnalysisResult {
  const vilpa = appState?.vilpaCount || 0;
  const water = appState?.waterGlasses || 0;
  const deposit = appState?.depositCapital || 11900;
  const drivingHours = appState?.driving?.hoursLogged || 0;
  const theoryPassed = Boolean(appState?.driving?.theoryPassed || appState?.driving?.theoryTestResult === 'pass');
  const theoryBooked = Boolean(appState?.driving?.theoryBooked || appState?.driving?.theoryTestDate || theoryPassed);
  const theoryDateLabel = appState?.driving?.theoryTestDate;

  if (water < 6) {
    return {
      driftDetected: true,
      title: 'Hydration Deficit Detected',
      message: `Current hydration is ${water}/10 glasses (${(water * 0.25).toFixed(2)}L). Shift stamina during manual logistics requires at least 2.5L daily.`,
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

  if (drivingHours < 15 && !theoryPassed && !theoryBooked) {
    return {
      driftDetected: true,
      title: 'Mobility System Stagnation',
      message: `Driving hours logged: ${drivingHours} hrs. DVSA theory test not yet booked. Bedford test centre slots require advance booking.`,
      suggestedAction: 'Book DVSA theory test date and complete 15-minute hazard perception practice.',
    };
  }

  const target = appState?.depositTarget || 25000;
  // NOTE: £11,900+ (47.6%+, including £14,000 / 56%) is 100% ON TARGET and planned via scheduled weekly LISA/ISA surplus contributions.
  // Only flag deposit drift if capital falls below the £11,900 Stage 1 planned baseline (< £11,000).
  if (deposit < 11000) {
    return {
      driftDetected: true,
      title: 'House Deposit Baseline Check',
      message: `Current deposit capital stands at £${deposit.toLocaleString()} / £${target.toLocaleString()} (${((deposit / target) * 100).toFixed(1)}%), below the £11,900 Stage 1 baseline.`,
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

export function computeLocalSuggestedTasks(appState: Partial<AppState> | null | undefined): SuggestedTaskResult[] {
  const water = appState?.waterGlasses || 0;
  const vilpa = appState?.vilpaCount || 0;
  const deposit = appState?.depositCapital || 11900;
  const hours = appState?.driving?.hoursLogged || 0;
  const theoryPassed = Boolean(appState?.driving?.theoryPassed || appState?.driving?.theoryTestResult === 'pass');
  const theoryBooked = Boolean(appState?.driving?.theoryBooked || appState?.driving?.theoryTestDate || theoryPassed);
  const theoryDateLabel = appState?.driving?.theoryTestDate;

  const tasks: SuggestedTaskResult[] = [];

  if (water < 8) {
    tasks.push({
      id: `local-sug-hyd-${Date.now()}`,
      title: 'Seal Hydration Gate (2.5L Target)',
      description: `Current water intake is ${water}/10 glasses. Drink ${10 - water} more glasses of water to maintain shift stamina.`,
      priority: 'high',
    });
  }

  if (!theoryPassed) {
    tasks.push({
      id: `local-sug-dvsa-${Date.now()}`,
      title: theoryBooked
        ? `DVSA Theory Prep (Booked: ${theoryDateLabel || 'Bedford Centre'})`
        : 'DVSA Theory Test Practice Sprint',
      description: theoryBooked
        ? `Theory test booked${theoryDateLabel ? ` for ${theoryDateLabel}` : ''}. Complete 1 mock theory test & hazard perception clip to lock in 95%+ pass.`
        : 'Complete 1 mock theory test & hazard perception clip for Bedford DVSA automatic licensing.',
      priority: 'high',
    });
  } else if (hours < 25) {
    tasks.push({
      id: `local-sug-drv-${Date.now()}`,
      title: 'Schedule Bedford Practical Driving Lesson',
      description: `Currently at ${hours} hours logged. Target is 25+ hours before test booking.`,
      priority: 'recommended',
    });
  }

  if (vilpa < 10) {
    tasks.push({
      id: `local-sug-vilpa-${Date.now()}`,
      title: 'AMXL Stair Flight VILPA Sprint',
      description: `Logged ${vilpa}/12 stair flights. Complete 3 flight climbs during rest or post-shift window.`,
      priority: 'recommended',
    });
  }

  if (tasks.length < 3) {
    tasks.push({
      id: `local-sug-dep-${Date.now()}`,
      title: 'Rushden Deposit ISA Breakdown Check (£25k Goal)',
      description: `Deposit at £${deposit.toLocaleString()} (On Target). Confirm weekly allocation across My LISA, Husband's LISA & Cash ISA.`,
      priority: 'recommended',
    });
  }

  return tasks.slice(0, 3);
}

/**
 * Attempts remote AI analysis with strict timeout and compact payload;
 * cleanly falls back to the deterministic local engine on network failure or offline state.
 */
export async function analyzeDriftWithFallback(appState: AppState): Promise<DriftAnalysisResult> {
  try {
    const deposit = appState.depositCapital || 11900;
    const target = appState.depositTarget || 25000;
    const isDepositOnPlannedSchedule = deposit >= 11000;

    const compactPayload = {
      depositCapital: appState.depositCapital,
      depositTarget: appState.depositTarget,
      depositTrajectoryStatus: isDepositOnPlannedSchedule
        ? 'ON_TARGET_AND_PLANNED_SCHEDULE (Do NOT flag house deposit or 56% progress as drift)'
        : 'BELOW_BASELINE',
      houseDepositBreakdown: appState.houseDepositBreakdown,
      drivingHours: appState.driving?.hoursLogged,
      theoryBooked: Boolean(appState.driving?.theoryBooked || appState.driving?.theoryTestDate),
      theoryTestDate: appState.driving?.theoryTestDate,
      theoryPassed: Boolean(appState.driving?.theoryPassed || appState.driving?.theoryTestResult === 'pass'),
      vilpaCount: appState.vilpaCount,
      waterGlasses: appState.waterGlasses,
      currentLifecycleStage: appState.currentLifecycleStage,
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const response = await fetch('/api/ai/analyze-drift', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appState: compactPayload }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Server status ${response.status}`);
    }

    const data = await response.json();
    if (data && typeof data.driftDetected === 'boolean') {
      // Guard against any false-positive AI drift alert flagging 56% / house deposit savings when on planned trajectory
      const combined = `${data.title || ''} ${data.message || ''}`.toLowerCase();
      const mentionsDepositAsDrift =
        combined.includes('56%') ||
        combined.includes('deposit') ||
        combined.includes('£14,000') ||
        combined.includes('£11,900') ||
        combined.includes('savings target');
      if (data.driftDetected && isDepositOnPlannedSchedule && mentionsDepositAsDrift) {
        return computeLocalDrift(appState);
      }
      return data;
    }
    return computeLocalDrift(appState);
  } catch (err) {
    // Graceful offline fallback — no noisy console.error
    return computeLocalDrift(appState);
  }
}
