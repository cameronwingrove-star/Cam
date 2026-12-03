import React from 'react';
import { ChevronLeft, Circle, Square } from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { mobileHaptics } from '../../services/mobileHaptics';
import { mobileAudio } from '../../services/mobileAudio';

interface Props {
  hook: AppStateHook;
  onOpenQuickSettings: () => void;
}

export const AndroidNavigationBar: React.FC<Props> = ({ hook, onOpenQuickSettings }) => {
  const { setActiveTab } = hook;

  return (
    <div className="w-full h-8 bg-black/90 backdrop-blur-md border-t border-slate-900 flex items-center justify-around px-8 select-none z-40">
      {/* Back Button */}
      <button
        onClick={() => {
          mobileHaptics.tap();
          mobileAudio.click();
          setActiveTab('dashboard');
        }}
        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-900 transition-colors"
        title="Back to Dashboard"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {/* Home Button / Gesture Bar */}
      <button
        onClick={() => {
          mobileHaptics.tap();
          mobileAudio.click();
          setActiveTab('dashboard');
        }}
        className="flex items-center justify-center p-1.5"
        title="Home"
      >
        <div className="w-20 h-1 bg-slate-600 rounded-full hover:bg-emerald-400 transition-colors" />
      </button>

      {/* Recents Button */}
      <button
        onClick={() => {
          mobileHaptics.tap();
          mobileAudio.click();
          hook.setRecentsOpen(true);
        }}
        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-900 transition-colors"
        title="Android Recents / Multi-Tasker"
      >
        <Square className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
