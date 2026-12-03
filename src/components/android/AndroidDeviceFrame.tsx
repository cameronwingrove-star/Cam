import React from 'react';
import { Smartphone, Tablet, Laptop, Maximize2 } from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import { AndroidHardwareButtons } from './AndroidHardwareButtons';

interface Props {
  hook: AppStateHook;
  children: React.ReactNode;
}

export const AndroidDeviceFrame: React.FC<Props> = ({ hook, children }) => {
  const { state, setState } = hook;
  const { deviceFrame } = state;

  const setFrame = (frame: 'phone' | 'tablet' | 'laptop' | 'fullscreen') => {
    mobileAudio.click();
    mobileHaptics.tap();
    setState((prev) => ({ ...prev, deviceFrame: frame }));
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#02040a] relative overflow-hidden">
      {/* Top Floating Multi-Device Viewport Switcher (Android Phone, iPad, MacBook/Laptop, Adaptive Fullscreen) */}
      <div className="fixed top-2 right-3 z-50 hidden md:flex items-center gap-1 bg-slate-900/95 backdrop-blur-md px-2.5 py-1 rounded-full border border-slate-800 shadow-xl font-mono text-[10px]">
        <button
          onClick={() => setFrame('phone')}
          className={`px-2 py-1 rounded-full transition-colors flex items-center gap-1 ${
            deviceFrame === 'phone'
              ? 'bg-emerald-500 text-black font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
          title="Android Phone View (Pixel 9 Pro)"
        >
          <Smartphone className="w-3 h-3" />
          <span className="hidden xl:inline">Android</span>
        </button>
        <button
          onClick={() => setFrame('tablet')}
          className={`px-2 py-1 rounded-full transition-colors flex items-center gap-1 ${
            deviceFrame === 'tablet'
              ? 'bg-emerald-500 text-black font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
          title="iPad / Tablet Split-View"
        >
          <Tablet className="w-3 h-3" />
          <span className="hidden xl:inline">iPad</span>
        </button>
        <button
          onClick={() => setFrame('laptop')}
          className={`px-2 py-1 rounded-full transition-colors flex items-center gap-1 ${
            deviceFrame === 'laptop'
              ? 'bg-cyan-400 text-black font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
          title="MacBook Pro / Laptop Command Center"
        >
          <Laptop className="w-3 h-3" />
          <span className="hidden xl:inline">MacBook</span>
        </button>
        <button
          onClick={() => setFrame('fullscreen')}
          className={`px-2 py-1 rounded-full transition-colors flex items-center gap-1 ${
            deviceFrame === 'fullscreen'
              ? 'bg-emerald-500 text-black font-bold'
              : 'text-slate-400 hover:text-white'
          }`}
          title="Adaptive Edge-to-Edge Responsive View"
        >
          <Maximize2 className="w-3 h-3" />
          <span className="hidden xl:inline">Auto/Full</span>
        </button>
      </div>

      {/* Frame Container */}
      {deviceFrame === 'phone' ? (
        <div className="android-phone-frame bg-[#02040a] my-auto relative">
          <AndroidHardwareButtons hook={hook} />
          <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-black border-2 border-slate-900 z-50 shadow-inner flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-[#0a1020]" />
          </div>
          <div className="flex-1 flex flex-col overflow-hidden relative">{children}</div>
        </div>
      ) : deviceFrame === 'tablet' ? (
        <div className="android-tablet-frame bg-[#02040a] my-auto relative">
          <AndroidHardwareButtons hook={hook} />
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-black border border-slate-800 z-50" />
          <div className="flex-1 flex flex-col overflow-hidden relative">{children}</div>
        </div>
      ) : deviceFrame === 'laptop' ? (
        <div className="laptop-macbook-frame bg-[#02040a] my-auto relative">
          {/* MacBook Notch / Camera Bar */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-3.5 bg-black rounded-b-xl border-x border-b border-slate-800 z-50 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/70 animate-pulse" />
          </div>
          <div className="flex-1 flex flex-col overflow-hidden relative">{children}</div>
        </div>
      ) : (
        <div className="w-full h-screen flex flex-col overflow-hidden relative bg-[#02040a]">
          {children}
        </div>
      )}
    </div>
  );
};
