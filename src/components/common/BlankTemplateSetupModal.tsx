import React, { useState } from 'react';
import {
  Sparkles,
  Trash2,
  Download,
  Upload,
  CheckCircle2,
  X,
  RotateCcw,
  Sliders,
  DollarSign,
  Briefcase,
  Target,
  Bot
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  hook: AppStateHook;
  isOpen: boolean;
  onClose: () => void;
}

export const BlankTemplateSetupModal: React.FC<Props> = ({ hook, isOpen, onClose }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    appName: hook.state.customAppName || 'Synergy System',
    currency: hook.state.customCurrencySymbol || '£',
    monthlyIncome: 3000,
    coachPersona: hook.state.coachPersona || 'drill',
    customPrompt: hook.state.customCoachPrompt || '',
  });

  if (!isOpen) return null;

  const handleInitialize = () => {
    mobileHaptics.NotificationSuccess();
    mobileAudio.success();
    
    // Call the hook to initialize a blank workspace with these parameters
    if ((hook as any).initializeBlankWorkspace) {
      (hook as any).initializeBlankWorkspace({
        appName: formData.appName,
        currencySymbol: formData.currency,
        monthlyIncome: formData.monthlyIncome,
        coachPersona: formData.coachPersona,
        customCoachPrompt: formData.customPrompt
      });
    }
    
    onClose();
  };

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(hook.state));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href",     dataStr);
    downloadAnchorNode.setAttribute("download", `synergy_system_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        hook.applyStateUpdates(json);
        onClose();
      } catch (err) {
        alert('Invalid backup file');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#0a0a0f] border border-cyan-500/30 rounded-[2.5rem] shadow-[0_0_80px_rgba(0,242,255,0.15)] overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-800 flex items-center justify-between bg-gradient-to-r from-[#0c0c14] to-[#08080c]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-tight uppercase">Workspace Architect</h2>
              <p className="text-[10px] font-mono text-cyan-500/60 uppercase tracking-widest">Universal Template Mode // v1.2</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-800 text-slate-500 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          
          {/* Progress Indicator */}
          <div className="flex items-center justify-between px-2">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs font-bold border transition-all ${
                  step === s 
                    ? 'bg-cyan-500 border-cyan-400 text-black shadow-[0_0_15px_rgba(6,182,212,0.5)]' 
                    : step > s ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400' : 'bg-slate-900 border-slate-800 text-slate-500'
                }`}>
                  {step > s ? <CheckCircle2 className="w-4 h-4" /> : s}
                </div>
                {s < 3 && <div className={`w-12 h-px ${step > s ? 'bg-emerald-500/40' : 'bg-slate-800'}`} />}
              </div>
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-cyan-400" />
                  Identity & Currency
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Submit this version to the Play Store or use it for your personal custom life OS. All Synergy sample data will be cleared.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase text-slate-500 ml-1">App Name Branding</label>
                  <input 
                    type="text" 
                    value={formData.appName}
                    onChange={e => setFormData({...formData, appName: e.target.value})}
                    placeholder="e.g. Synergy System, MY LIFE, NEXUS..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-white focus:border-cyan-500 focus:outline-none transition-all font-bold"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase text-slate-500 ml-1">Primary Currency Symbol</label>
                  <div className="relative">
                    <DollarSign className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <input 
                      type="text" 
                      value={formData.currency}
                      onChange={e => setFormData({...formData, currency: e.target.value})}
                      placeholder="$, £, €, ¥..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-2xl pl-12 pr-5 py-4 text-white focus:border-cyan-500 focus:outline-none transition-all font-bold"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-cyan-400" />
                  Baseline Engine
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Define your core income to initialize the financial allocation System.
                </p>
              </div>

              <div className="space-y-4">
                <div className="p-6 rounded-3xl bg-slate-900/50 border border-slate-800">
                  <label className="text-[10px] font-mono uppercase text-slate-500 block mb-3">Estimated Monthly Net Income</label>
                  <div className="flex items-center gap-4">
                    <input 
                      type="range" 
                      min="500" 
                      max="10000" 
                      step="100"
                      value={formData.monthlyIncome}
                      onChange={e => setFormData({...formData, monthlyIncome: parseInt(e.target.value)})}
                      className="flex-1 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                    />
                    <div className="text-xl font-black text-cyan-400 font-mono min-w-[100px] text-right">
                      {formData.currency}{formData.monthlyIncome.toLocaleString()}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20">
                  <Target className="w-5 h-5 text-amber-400 shrink-0" />
                  <p className="text-[11px] text-amber-200/70 leading-tight">
                    Initializing will set vectors to zero. You can restore sample data anytime via the <b>System Reset</b> in settings.
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Bot className="w-5 h-5 text-cyan-400" />
                  AI Coach Directive
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Customize how the Synergy Neural Core interacts with you.
                </p>
              </div>

              <div className="space-y-5">
                <div className="grid grid-cols-3 gap-3">
                  {(['drill', 'executive', 'medic'] as const).map(p => (
                    <button
                      key={p}
                      onClick={() => setFormData({...formData, coachPersona: p})}
                      className={`p-3 rounded-2xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                        formData.coachPersona === p 
                          ? 'bg-cyan-500/20 border-cyan-500 text-white' 
                          : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase tracking-widest">{p}</span>
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-mono uppercase text-slate-500 ml-1">Custom System Instruction (Optional)</label>
                  <textarea 
                    value={formData.customPrompt}
                    onChange={e => setFormData({...formData, customPrompt: e.target.value})}
                    placeholder="Provide a custom goal or personality trait for your AI coach..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-sm text-white focus:border-cyan-500 focus:outline-none transition-all h-24 resize-none"
                  />
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-8 bg-[#07070c] border-t border-slate-800 space-y-4">
          <div className="flex gap-3">
            {step > 1 && (
              <button
                onClick={() => setStep(step - 1)}
                className="flex-1 py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all border border-slate-800 cursor-pointer"
              >
                Back
              </button>
            )}
            
            {step < 3 ? (
              <button
                onClick={() => setStep(step + 1)}
                className="flex-[2] py-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-black font-black transition-all shadow-[0_0_20px_rgba(6,182,212,0.3)] cursor-pointer"
              >
                Next Step
              </button>
            ) : (
              <button
                onClick={handleInitialize}
                className="flex-[2] py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-black transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                Initialize Workspace
              </button>
            )}
          </div>

          <div className="pt-4 border-t border-slate-800/50 flex items-center justify-between gap-4">
            <div className="flex gap-2">
               <label className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 hover:bg-blue-500/20 transition-all cursor-pointer flex items-center gap-2 text-[10px] font-bold uppercase">
                <Upload className="w-4 h-4" />
                Import Backup
                <input type="file" accept=".json" onChange={handleImport} className="hidden" />
              </label>
              <button 
                onClick={handleExport}
                className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white transition-all cursor-pointer flex items-center gap-2 text-[10px] font-bold uppercase"
              >
                <Download className="w-4 h-4" />
                Export
              </button>
            </div>

            <button 
              onClick={() => {
                if (confirm('DANGER: This will wipe ALL data and reset to original Synergy sample presets. Proceed?')) {
                  hook.resetToSystemPhase();
                  onClose();
                }
              }}
              className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer flex items-center gap-2 text-[10px] font-bold uppercase"
            >
              <RotateCcw className="w-4 h-4" />
              Reset All
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
