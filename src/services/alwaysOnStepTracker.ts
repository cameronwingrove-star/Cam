/**
 * Synergy System — High-Precision Motion Sensor Signal Processor
 * Direct phone accelerometer/gyroscope integration with physical footfall peak detection.
 * Strictly uses real physical motion sensors (ZERO passive background simulation).
 */

export interface MotionSensorTelemetry {
  isSupported: boolean;
  isListening: boolean;
  isPaused: boolean;
  permissionState: 'granted' | 'denied' | 'prompt' | 'unknown';
  currentMagnitude: number; // In m/s^2
  dynamicForce: number; // Gravity-filtered dynamic acceleration force
  cadenceSpm: number; // Steps Per Minute
  lastStepTimestamp: number;
}

type StepChangeCallback = (
  totalSteps: number,
  walking: number,
  brisk: number,
  running: number,
  telemetry: MotionSensorTelemetry
) => void;

class AlwaysOnStepTracker {
  private listeners: StepChangeCallback[] = [];
  private totalSteps: number = 0;
  private walkingSteps: number = 0;
  private briskSteps: number = 0;
  private runningSteps: number = 0;

  // Motion Sensor State
  private isListening: boolean = false;
  private isPaused: boolean = false;
  private permissionState: 'granted' | 'denied' | 'prompt' | 'unknown' = 'unknown';
  private gravityEstimate: number = 9.81;
  private alpha: number = 0.92; // Low-pass filter smoothing factor for gravity isolation
  private dynamicForce: number = 0;
  private currentMagnitude: number = 9.81;

  // Strict physical footfall peak detection
  private lastStepTime: number = 0;
  private minStepCooldownMs: number = 320; // Max ~187 steps/min
  private maxStepIntervalMs: number = 1400; // Time window for walking cadence
  private isPeakAboveThreshold: boolean = false;
  private stepThreshold: number = 3.85; // m/s^2 dynamic force threshold for true footfalls
  private consecutivePeaks: number = 0; // Requires 2 consecutive cadence peaks
  private lastPeakTime: number = 0;
  private recentStepTimes: number[] = [];

  constructor() {
    this.restoreLocalSteps();
  }

  private getTodayKey(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private restoreLocalSteps() {
    if (typeof window === 'undefined') return;
    try {
      const todayKey = this.getTodayKey();
      const saved = localStorage.getItem(`synergy_steps_${todayKey}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        this.totalSteps = parsed.totalSteps || 0;
        this.walkingSteps = parsed.walkingSteps || 0;
        this.briskSteps = parsed.briskSteps || 0;
        this.runningSteps = parsed.runningSteps || 0;
      }
    } catch {}
  }

  private saveLocalSteps() {
    if (typeof window === 'undefined') return;
    try {
      const todayKey = this.getTodayKey();
      localStorage.setItem(
        `synergy_steps_${todayKey}`,
        JSON.stringify({
          totalSteps: this.totalSteps,
          walkingSteps: this.walkingSteps,
          briskSteps: this.briskSteps,
          runningSteps: this.runningSteps,
          timestamp: new Date().toISOString(),
        })
      );
    } catch {}
  }

  public subscribe(cb: StepChangeCallback): () => void {
    this.listeners.push(cb);
    cb(
      this.totalSteps,
      this.walkingSteps,
      this.briskSteps,
      this.runningSteps,
      this.getTelemetry()
    );
    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
    };
  }

  private notify() {
    this.saveLocalSteps();
    const telemetry = this.getTelemetry();
    this.listeners.forEach((cb) =>
      cb(
        this.totalSteps,
        this.walkingSteps,
        this.briskSteps,
        this.runningSteps,
        telemetry
      )
    );
  }

  public getTelemetry(): MotionSensorTelemetry {
    const now = Date.now();
    this.recentStepTimes = this.recentStepTimes.filter((t) => now - t < 10000);
    const cadenceSpm = Math.round((this.recentStepTimes.length / 10) * 60);

    return {
      isSupported: typeof window !== 'undefined' && 'DeviceMotionEvent' in window,
      isListening: this.isListening,
      isPaused: this.isPaused,
      permissionState: this.permissionState,
      currentMagnitude: Number(this.currentMagnitude.toFixed(2)),
      dynamicForce: Number(this.dynamicForce.toFixed(2)),
      cadenceSpm,
      lastStepTimestamp: this.lastStepTime,
    };
  }

  public getSteps() {
    return {
      total: this.totalSteps,
      walking: this.walkingSteps,
      brisk: this.briskSteps,
      running: this.runningSteps,
      calories: Math.round(this.totalSteps * 0.045),
      distanceKm: Number((this.totalSteps * 0.00075).toFixed(2)),
    };
  }

  public setSteps(total: number, walking?: number, brisk?: number, running?: number) {
    this.totalSteps = Math.max(0, total);
    this.walkingSteps = walking ?? Math.round(total * 0.7);
    this.briskSteps = brisk ?? Math.round(total * 0.2);
    this.runningSteps = running ?? Math.round(total * 0.1);
    this.notify();
  }

  public addSteps(delta: number, gait: 'walking' | 'brisk' | 'running' = 'walking') {
    if (this.isPaused) return;

    this.totalSteps += delta;
    if (gait === 'walking') this.walkingSteps += delta;
    else if (gait === 'brisk') this.briskSteps += delta;
    else if (gait === 'running') this.runningSteps += delta;

    const now = Date.now();
    for (let i = 0; i < Math.min(delta, 10); i++) {
      this.recentStepTimes.push(now);
    }
    this.notify();
  }

  public togglePause(pause?: boolean): boolean {
    const nextState = pause !== undefined ? pause : !this.isPaused;
    this.isPaused = nextState;
    if (nextState) {
      this.dynamicForce = 0;
      this.consecutivePeaks = 0;
    }
    this.notify();
    return this.isPaused;
  }

  public isPausedState(): boolean {
    return this.isPaused;
  }

  public async requestSensorPermission(): Promise<boolean> {
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      this.permissionState = 'denied';
      this.notify();
      return false;
    }

    try {
      const deviceMotionAny = DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<string>;
      };

      if (typeof deviceMotionAny.requestPermission === 'function') {
        const response = await deviceMotionAny.requestPermission();
        if (response === 'granted') {
          this.permissionState = 'granted';
          this.startListening();
          return true;
        } else {
          this.permissionState = 'denied';
          this.notify();
          return false;
        }
      } else {
        this.permissionState = 'granted';
        this.startListening();
        return true;
      }
    } catch {
      this.permissionState = 'denied';
      this.notify();
      return false;
    }
  }

  public startListening() {
    if (typeof window === 'undefined' || this.isListening) return;

    const handleMotion = (e: DeviceMotionEvent) => {
      if (this.isPaused) {
        this.dynamicForce = 0;
        this.consecutivePeaks = 0;
        return;
      }

      const accel = e.acceleration || e.accelerationIncludingGravity;
      if (!accel) return;

      const x = accel.x || 0;
      const y = accel.y || 0;
      const z = accel.z || 0;

      if (e.acceleration) {
        // Hardware linear acceleration (Gravity removed by device OS)
        const absX = Math.abs(x);
        const absY = Math.abs(y);
        const absZ = Math.abs(z);

        // Noise floor check: ignore resting noise or minor hand wobble
        if (absX < 0.65 && absY < 0.65 && absZ < 0.65) {
          this.dynamicForce = 0;
          this.consecutivePeaks = 0;
          return;
        }

        this.dynamicForce = Math.sqrt(x * x + y * y + z * z);
        this.currentMagnitude = 9.81 + this.dynamicForce;
      } else {
        // Acceleration including gravity -> low-pass filter to extract dynamic force
        const rawMag = Math.sqrt(x * x + y * y + z * z);
        this.currentMagnitude = rawMag;

        // Static gravity deadzone check (~9.81 m/s^2)
        if (Math.abs(rawMag - 9.81) < 1.35) {
          this.gravityEstimate = rawMag;
          this.dynamicForce = 0;
          this.consecutivePeaks = 0;
          return;
        }

        this.gravityEstimate = this.alpha * this.gravityEstimate + (1 - this.alpha) * rawMag;
        this.dynamicForce = Math.abs(rawMag - this.gravityEstimate);
      }

      const now = Date.now();
      const timeSinceLastStep = now - this.lastStepTime;
      const timeSinceLastPeak = now - this.lastPeakTime;

      // Reset peak streak if pause in movement > 1.4 seconds
      if (timeSinceLastPeak > this.maxStepIntervalMs) {
        this.consecutivePeaks = 0;
      }

      // Footfall peak detection threshold (Requires dynamic force >= 3.85 m/s^2)
      if (this.dynamicForce >= this.stepThreshold) {
        if (!this.isPeakAboveThreshold) {
          this.isPeakAboveThreshold = true;
          this.lastPeakTime = now;
          this.consecutivePeaks += 1;

          // Require 2 consecutive rhythm peaks within cadence window to confirm true step
          if (this.consecutivePeaks >= 2 && timeSinceLastStep > this.minStepCooldownMs) {
            let gait: 'walking' | 'brisk' | 'running' = 'walking';
            if (this.dynamicForce > 7.5) gait = 'running';
            else if (this.dynamicForce > 5.2) gait = 'brisk';

            this.lastStepTime = now;
            this.addSteps(1, gait);
          }
        }
      } else if (this.dynamicForce < this.stepThreshold * 0.4) {
        this.isPeakAboveThreshold = false;
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    this.isListening = true;
    this.permissionState = 'granted';
    this.notify();
  }
}

export const alwaysOnStepTracker = new AlwaysOnStepTracker();
