import React, { useState, useEffect } from 'react';
import {
  Download,
  Smartphone,
  Tablet,
  CheckCircle2,
  X,
  Share,
  PlusSquare,
  Sparkles,
  WifiOff,
  Layers,
  Monitor,
  ShieldCheck,
} from 'lucide-react';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const MobilePWAInstallModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<'ipad' | 'android' | 'desktop'>('ipad');
  const [swReady, setSwReady] = useState<boolean>(false);

  useEffect(() => {
    const ua = navigator.userAgent || '';
    const isTabletOrIos =
      /Tablet|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isTabletOrIos) {
      setSelectedPlatform('ipad');
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);

    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    ) {
      setIsInstalled(true);
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(() => setSwReady(true)).catch(() => {});
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    mobileAudio.click();
    mobileHaptics.tap();
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        mobileAudio.success();
      }
      setDeferredPrompt(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[210] flex items-center justify-center p-3 sm:p-6 bg-slate-950/90 backdrop-blur-xl animate-fade-in overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-slate-900 border-2 border-amber-500/40 rounded-3xl p-5 sm:p-7 shadow-[0_0_50px_rgba(245,158,11,0.2)] space-y-5 relative overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute -top-24 -right-24 w-56 h-56 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-amber-500/25 to-cyan-500/20 border border-amber-500/50 flex items-center justify-center text-amber-400 shrink-0 shadow-lg">
              <Tablet className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40">
                  STANDALONE APP INSTALLER // IPAD · ANDROID · DESKTOP
                </span>
                {swReady && (
                  <span className="text-[10px] font-mono font-bold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Offline Service Worker Ready
                  </span>
                )}
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white uppercase tracking-tight mt-1">
                Download & Install synergy OS on Tablet & Mobile
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Full-screen standalone app with Tablet Split View, Stage Manager, biometric passkey lock & offline cache.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              mobileAudio.click();
              onClose();
            }}
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white border border-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Platform Selector Tabs */}
        <div className="grid grid-cols-3 gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 font-mono text-xs">
          <button
            type="button"
            onClick={() => setSelectedPlatform('ipad')}
            className={`py-2.5 px-3 rounded-xl font-black uppercase flex items-center justify-center gap-1.5 transition-all ${
              selectedPlatform === 'ipad'
                ? 'bg-gradient-to-r from-amber-400 to-cyan-400 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Tablet className="w-4 h-4" />
            <span>Tablet / TabletOS App</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedPlatform('android')}
            className={`py-2.5 px-3 rounded-xl font-black uppercase flex items-center justify-center gap-1.5 transition-all ${
              selectedPlatform === 'android'
                ? 'bg-gradient-to-r from-amber-400 to-cyan-400 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Mobile / Fold</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedPlatform('desktop')}
            className={`py-2.5 px-3 rounded-xl font-black uppercase flex items-center justify-center gap-1.5 transition-all ${
              selectedPlatform === 'desktop'
                ? 'bg-gradient-to-r from-amber-400 to-cyan-400 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span>Mac / PC App</span>
          </button>
        </div>

        {isInstalled ? (
          <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 flex items-center gap-3 text-emerald-300 text-xs font-mono">
            <CheckCircle2 className="w-6 h-6 shrink-0 text-emerald-400" />
            <div>
              <strong className="block text-sm text-white uppercase">
                ✓ synergy OS Standalone App Active
              </strong>
              <span>
                You are running the installed standalone app with full offline storage and Tablet multi-column telemetry enabled.
              </span>
            </div>
          </div>
        ) : null}

        {/* Tablet / TabletOS Dedicated Installation Guide & Features */}
        {selectedPlatform === 'ipad' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-950/95 border border-cyan-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-black uppercase text-cyan-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  How to Download & Install as a Native App on Tablet (Safari / Chrome)
                </span>
                <span className="text-[10px] font-mono text-emerald-400 font-bold">
                  Takes 10 Seconds
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-black text-[10px]">
                      STEP 1
                    </span>
                    <Share className="w-4 h-4 text-cyan-400" />
                  </div>
                  <strong className="text-white block text-xs">Tap the Share Button</strong>
                  <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                    In Safari or Chrome on your Tablet, tap the <strong>Share icon [↑]</strong> in the top-right address bar.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-black text-[10px]">
                      STEP 2
                    </span>
                    <PlusSquare className="w-4 h-4 text-purple-400" />
                  </div>
                  <strong className="text-white block text-xs">Select "Add to Home Screen"</strong>
                  <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                    Scroll down the share sheet menu and tap <strong>"Add to Home Screen"</strong> (or "Add to Dock").
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-black text-[10px]">
                      STEP 3
                    </span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </div>
                  <strong className="text-white block text-xs">Launch Full-Screen Tablet App</strong>
                  <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                    Tap <strong>"Add"</strong>. synergy OS now launches from your Tablet Home Screen & Dock with zero browser bars!
                  </p>
                </div>
              </div>
            </div>

            {/* Tablet Exclusive Power Features Unlocked */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5 font-mono text-xs">
              <div className="text-[10px] font-black uppercase text-amber-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" /> Power Features Built Specifically for Your Tablet Screen
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block">Tablet Pro Command Dock & Split Inspector</strong>
                    <span className="text-slate-400 text-[10px]">
                      Side-by-side 30-Yr UK mortgage comparison, quick loggers & 6-vector telemetry dock.
                    </span>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block">7-Photo House & 6-Photo Car Lightbox</strong>
                    <span className="text-slate-400 text-[10px]">
                      High-res multi-angle galleries with room dimensions & floorplans on the big screen.
                    </span>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-start gap-2">
                  <WifiOff className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block">Offline-First Service Worker Cache</strong>
                    <span className="text-slate-400 text-[10px]">
                      Works seamlessly during warehouse shifts or on the road with zero signal.
                    </span>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block">Touch ID / Face ID WebAuthn Passkey</strong>
                    <span className="text-slate-400 text-[10px]">
                      Instant biometric unlock using your Tablet Touch ID or Face ID sensor.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile / Desktop Native Prompt Section */}
        {(selectedPlatform === 'android' || selectedPlatform === 'desktop') && (
          <div className="p-4 rounded-2xl bg-slate-950/95 border border-slate-800 space-y-4 font-mono text-xs">
            {deferredPrompt ? (
              <div className="space-y-3 text-center py-2">
                <p className="text-slate-200 text-xs">
                  Your device supports <strong>1-Tap Direct Native App Installation</strong>:
                </p>
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-400 to-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(245,158,11,0.4)] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Install synergy OS App Now</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 text-slate-300">
                <div className="text-amber-300 font-bold uppercase text-[11px]">
                  {selectedPlatform === 'android'
                    ? 'Mobile Chrome / Samsung Internet Installation:'
                    : 'Mac / Windows Chrome & Edge Installation:'}
                </div>
                <p className="text-xs text-slate-400 font-sans leading-relaxed">
                  {selectedPlatform === 'android'
                    ? 'Tap the Chrome menu (⋮) in the top right and select "Install app" or "Add to Home screen" to install the full-screen APK-style Web App.'
                    : 'Click the "Install synergy OS" icon in the right side of your browser address bar to launch synergy OS in its own dedicated desktop window.'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {deferredPrompt && selectedPlatform === 'ipad' && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-mono font-black text-xs uppercase flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>1-Tap Install Prompt</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-mono font-bold text-xs uppercase border border-slate-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
