class MobileSpeechEngine {
  public enabled: boolean = true;
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  public speak(text: string) {
    if (!this.enabled || typeof window === 'undefined' || !window.speechSynthesis) return;

    try {
      window.speechSynthesis.cancel();

      // Clean markdown tags and code blocks for clean vocalization
      const cleanText = text
        .replace(/```[\s\S]*?```/g, '')
        .replace(/[*_#`~>]/g, '')
        .replace(/\[.*?\]/g, '')
        .slice(0, 300); // limit length for mobile promptness

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 1.05;
      utterance.pitch = 0.95;

      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(
        (v) =>
          v.name.includes('Google') ||
          v.name.includes('Mobile') ||
          v.name.includes('Natural') ||
          v.lang.startsWith('en')
      );
      if (preferred) {
        utterance.voice = preferred;
      }

      this.currentUtterance = utterance;
      window.speechSynthesis.speak(utterance);
    } catch {}
  }

  public stop() {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }
}

export const mobileSpeech = new MobileSpeechEngine();
