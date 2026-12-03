import React from 'react';
import { Volume2, Volume1, Power } from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import { useToast } from '../toast/ToastContext';

interface Props {
  hook: AppStateHook;
}

export const AndroidHardwareButtons: React.FC<Props> = ({ hook }) => {
  const { state, setSystemVolume, setAODActive } = hook;
  const toast = useToast();

  if (state.deviceFrame === 'fullscreen') return null;

  const handleVolumeUp = () => {
    const newVol = Math.min(100, state.systemVolume + 10);
    setSystemVolume(newVol);
    mobileAudio.click();
    mobileHaptics.tap();
    toast.info('Media Volume', `${newVol}%`);
  };

  const handleVolumeDown = () => {
    const newVol = Math.max(0, state.systemVolume - 10);
    setSystemVolume(newVol);
    mobileAudio.click();
    mobileHaptics.tap();
    toast.info('Media Volume', `${newVol}%`);
  };

  const handlePower = () => {
    mobileHaptics.alert();
    setAODActive(true);
  };

  return (
    <div className="hidden lg:flex flex-col gap-3 absolute -right-4 top-36 z-50 select-none">
      {/* Volume Up */}
      <button
        onClick={handleVolumeUp}
        className="w-2.5 h-14 bg-slate-700 hover:bg-slate-600 rounded-r-md transition-colors active:w-2 border-r border-t border-b border-slate-600 shadow-md cursor-pointer"
        title="Physical Volume Up"
      />

      {/* Volume Down */}
      <button
        onClick={handleVolumeDown}
        className="w-2.5 h-14 bg-slate-700 hover:bg-slate-600 rounded-r-md transition-colors active:w-2 border-r border-t border-b border-slate-600 shadow-md cursor-pointer"
        title="Physical Volume Down"
      />

      {/* Power Button */}
      <button
        onClick={handlePower}
        className="w-2.5 h-16 bg-slate-800 hover:bg-emerald-500 rounded-r-md transition-colors active:w-2 border-r border-t border-b border-slate-700 shadow-md mt-6 cursor-pointer"
        title="Physical Power Button (Toggle AOD Screen)"
      />
    </div>
  );
};
