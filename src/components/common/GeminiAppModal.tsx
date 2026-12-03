import React, { useState } from 'react';
import {
  Bot,
  ExternalLink,
  Copy,
  Check,
  X,
  Sparkles,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  isOpen: boolean;
  prompt: string;
  title?: string;
  onClose: () => void;
}

export const GeminiAppModal: React.FC<Props> = ({
  isOpen,
  prompt,
  title = 'Direct Report Forwarding to Gemini App',
  onClose,
}) => {
  const [copied, setCopied] = useState<boolean>(true);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(prompt);
        setCopied(true);
        mobileAudio.success();
        mobileHaptics.tap();
        setTimeout(() => setCopied(false), 3000);
      }
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in font-mono">
      <div className="bg-slate-900 border-2 border-cyan-500/50 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-[0_0_40px_rgba(6,182,212,0.25)] relative text-xs">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pr-8">
          <div className="p-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-300">
            <Bot className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider block">
              Gemini Link Gateway
            </span>
            <h3 className="text-sm font-black text-white uppercase">{title}</h3>
          </div>
        </div>

        {/* Status Badge */}
        <div className="p-3 bg-emerald-500/15 border border-emerald-500/40 rounded-xl flex items-center justify-between text-emerald-300">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-bold">Prompt Copied to Clipboard!</span>
          </div>
          <span className="text-[10px] text-slate-400">Ready to paste</span>
        </div>

        {/* Instructions */}
        <p className="text-slate-300 text-[11px] leading-relaxed">
          Click the link below to open the official Gemini App (<strong className="text-cyan-300">gemini.google.com</strong>), then simply paste (<strong className="text-white">Ctrl+V / Cmd+V</strong>) to receive your personalized strategic debrief.
        </p>

        {/* Prompt Preview */}
        <div className="space-y-1">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
            Report Payload Preview:
          </span>
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-[11px] text-slate-300 max-h-36 overflow-y-auto custom-scrollbar whitespace-pre-wrap leading-relaxed select-all">
            {prompt}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <button
            onClick={handleCopy}
            className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
          >
            <Copy className="w-4 h-4 text-slate-400" />
            <span>{copied ? 'Copied Again!' : 'Copy Prompt'}</span>
          </button>

          <a
            href="https://gemini.google.com/app"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              mobileAudio.success();
              mobileHaptics.alert();
            }}
            className="py-2.5 px-4 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-black font-black rounded-xl flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(6,182,212,0.4)] active:scale-95"
          >
            <span>OPEN GEMINI APP</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
};
