class MobileHapticsEngine {
  public enabled: boolean = true;

  public tap() {
    if (!this.enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate(10);
    } catch {}
  }

  public slider() {
    if (!this.enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate(6);
    } catch {}
  }

  public success() {
    if (!this.enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate([15, 30, 20]);
    } catch {}
  }

  public alert() {
    if (!this.enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate([40, 30, 40]);
    } catch {}
  }

  public ImpactLight() {
    this.tap();
  }

  public ImpactMedium() {
    this.slider();
  }

  public NotificationSuccess() {
    this.success();
  }

  public NotificationWarning() {
    this.alert();
  }

  public notification() {
    this.tap();
  }
}

export const mobileHaptics = new MobileHapticsEngine();

