/**
 * Service to handle dispatching and forwarding reports/prompts directly to the official Gemini App.
 * Copies the prompt to the user's clipboard and provides direct launch to https://gemini.google.com/app.
 */

export interface GeminiDispatchResult {
  copied: boolean;
  url: string;
  prompt: string;
}

export async function copyAndPrepareGeminiApp(
  prompt: string,
  autoLaunch = false
): Promise<GeminiDispatchResult> {
  const url = 'https://gemini.google.com/app';
  let copied = false;

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(prompt);
      copied = true;
    }
  } catch (err) {
    console.warn('Clipboard write fallback triggered:', err);
  }

  if (autoLaunch && typeof window !== 'undefined') {
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (e) {
      console.warn('Could not auto-open window:', e);
    }
  }

  return {
    copied,
    url,
    prompt,
  };
}
