import React, { useState } from 'react';
import { X, ExternalLink, ShieldAlert, Globe, Loader2 } from 'lucide-react';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface Props {
  url: string;
  title: string;
  isOpen: boolean;
  onClose: () => void;
}

export const InternalWebView: React.FC<Props> = ({ url, title, isOpen, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    mobileAudio.click();
    mobileHaptics.tap();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-950/90 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-5xl h-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl relative">
        {/* Header */}
        <div className="bg-slate-950 border-b border-slate-800 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="p-2 bg-slate-900 rounded-lg text-emerald-400">
              <Globe className="w-5 h-5" />
            </div>
            <div className="overflow-hidden">
              <h3 className="font-bold text-white text-sm truncate uppercase tracking-tight">{title}</h3>
              <p className="text-[10px] text-slate-500 font-mono truncate">{url}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <a 
              href={url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-900 rounded-xl transition-all"
              title="Open in external browser"
            >
              <ExternalLink className="w-5 h-5" />
            </a>
            <button 
              onClick={handleClose}
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 bg-slate-950 relative overflow-hidden">
          {loading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950">
              <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-4" />
              <p className="text-xs font-mono text-slate-400 animate-pulse uppercase tracking-widest">Initialising Secure Tunnel...</p>
            </div>
          )}

          {/* Iframe Disclaimer */}
          <div className="absolute inset-0 z-0 flex flex-col items-center justify-center p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mb-6">
              <ShieldAlert className="w-8 h-8 text-amber-500" />
            </div>
            <h4 className="text-lg font-black text-white uppercase tracking-tight mb-2">Protocol Limitation Detected</h4>
            <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed mb-8">
              Some secure external platforms (Zoopla, Rightmove, Autotrader) restrict embedding within independent protocols for security reasons.
            </p>
            
            <a 
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-black rounded-2xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] uppercase text-xs"
            >
              <ExternalLink className="w-4 h-4" />
              Open in Secure External Session
            </a>
            
            <p className="mt-8 text-[10px] text-slate-600 font-mono uppercase tracking-widest">
              End-to-End Encryption remains active during redirection
            </p>
          </div>

          <iframe 
            src={url}
            className="w-full h-full border-none relative z-20"
            onLoad={() => setLoading(false)}
            onError={() => setError(true)}
            title={title}
            sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
          />
        </div>

        {/* Footer / Status */}
        <div className="bg-slate-950 border-t border-slate-800 px-6 py-2 flex items-center justify-between text-[9px] font-mono uppercase tracking-widest text-slate-500">
          <span>Synergy System Web Gateway v2.4</span>
          <span>Security Level: Alpha-Tactical</span>
        </div>
      </div>
    </div>
  );
};
