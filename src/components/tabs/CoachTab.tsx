import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Loader2,
  RotateCcw,
  ExternalLink,
  MessageSquare,
  ShieldCheck,
  Building2,
  Car,
  TrendingUp,
  CreditCard,
  Apple,
  FileText,
  Search,
  Zap,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { ChatMessage } from '../../types';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';
import { mobileSpeech } from '../../services/mobileSpeech';
import { useToast } from '../toast/ToastContext';
import { GeminiAppModal } from '../common/GeminiAppModal';
import { copyAndPrepareGeminiApp } from '../../services/geminiDeepLink';

interface Props {
  hook: AppStateHook;
}

const getWelcomeMessage = (isDepositSecured: boolean, isPracticalPassed: boolean): string => `👋 **Welcome to the Synergy System Gemini Chatbot Intelligence.**

I am your personal sentient co-pilot, now upgraded with **Gemini 4 Argon & 3.8 Flash** capabilities. I have full real-time access to your entire life system, financial telemetry, and physical shift biometrics.

🏡 **Advanced Property Intelligence**
${
  isDepositSecured
    ? `• I now use **Google Search Grounding** to analyze real-world property listings in Rushden.
• I can stress-test 30-year UK mortgage affordability and calculate LTV/Interest correlations.`
    : `• I am monitoring your **£25k Deposit Sprint**. Search intelligence unlocks once your capital is secured.`
}

🚗 **Mobility & Search Grounding**
${
  isPracticalPassed
    ? `• Upgraded car analysis: I can search for real-world automatic listings, MOT histories, and insurance groups.`
    : `• DVSA Pipeline monitoring: I track your 30h roadmap and Bedford test centre readiness.`
}

💰 **Financial Forensic Engine**
• Real-time auditing of your £705/wk wage allocation and staged pot evolutions.
• Compound growth forecasting to **Retirement Age 63**.

🥗 **Shift Discipline & Biometrics**
• Optimization of Mon–Thu AMXL night shifts and 14:00–20:30 blackout sleep windows.

---
💡 *How to use: Select an **Expert Persona** below or ask me a specific forensic question about your System.*`;

export const CoachTab: React.FC<Props> = ({ hook }) => {
  const { state, applyStateUpdates, triggerCelebration, consumePendingCoachPrompt } = hook;
  const toast = useToast();
  const isDepositSecured = Boolean(
    state.testingUnlockMode || state.depositCapital >= (state.depositTarget || 25000)
  );
  const isPracticalPassed = Boolean(
    state.testingUnlockMode || state.driving.practicalPassed
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    // Try to load from session storage for persistence within session
    const saved = sessionStorage.getItem('synergy_chat_history');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [
      {
        id: 'init-1',
        role: 'model',
        content: getWelcomeMessage(isDepositSecured, isPracticalPassed),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ];
  });

  const [input, setInput] = useState<string>('');
  const [activePersona, setActivePersona] = useState<'executive' | 'drill' | 'medic'>('executive');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [geminiModalOpen, setGeminiModalOpen] = useState<boolean>(false);
  const [geminiPrompt, setGeminiPrompt] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
    sessionStorage.setItem('synergy_chat_history', JSON.stringify(messages));
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading) return;

    mobileAudio.click();
    mobileHaptics.tap();

    const userMsg: ChatMessage = {
      id: Math.random().toString(36).substring(2, 9),
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setIsLoading(true);
    setIsThinking(true);

    try {
      // Simulate thinking progression for "Advanced Analysis" feel
      const thinkSteps = ['ACCESSING TELEMETRY...', 'RUNNING FORENSIC AUDIT...', 'CONSULTING GROUNDING DATA...', 'SYNTHESIZING DIRECTIVE...'];
      let stepIdx = 0;
      const thinkInterval = setInterval(() => {
        stepIdx = (stepIdx + 1) % thinkSteps.length;
      }, 2000);

      const response = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          chatHistory: messages.slice(-15), // Pass longer history for better context
          appState: state,
          persona: activePersona,
        }),
      });

      clearInterval(thinkInterval);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errMsg = data?.error || `Gemini Coach request failed (HTTP ${response.status}).`;
        toast.error('AI Coach Unavailable', errMsg);
        setMessages((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).substring(2, 9),
            role: 'model',
            content: `**AI Request Error:** ${errMsg}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        return;
      }
      let rawReply = data.reply || 'State verified. How else can I assist with your System?';

      // Detect and handle synergy-actions
      const actionMatch = rawReply.match(/```synergy-action\s*([\s\S]*?)\s*```/);
      if (actionMatch) {
        try {
          const actionData = JSON.parse(actionMatch[1]);
          if (actionData.action === 'UPDATE_STATE' && actionData.updates) {
            applyStateUpdates(actionData.updates);
            triggerCelebration();
            toast.success('Gemini Directive Applied', 'State telemetry updated directly via chatbot interaction.');
          }
        } catch {}
        rawReply = rawReply.replace(/```synergy-action\s*[\s\S]*?\s*```/, '').trim();
      }

      // Detect and handle system-patches
      const patchMatch = rawReply.match(/```system-patch\s*([\s\S]*?)\s*```/);
      if (patchMatch) {
        try {
          const patchData = JSON.parse(patchMatch[1]);
          hook.applyMatrixPatch(patchData);
        } catch (e) {
          console.error('Failed to parse system patch:', e);
        }
        rawReply = rawReply.replace(/```system-patch\s*[\s\S]*?\s*```/, '').trim();
      }

      const botMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2, 9),
        role: 'model',
        content: rawReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMsg]);
      mobileAudio.success();
      mobileHaptics.success();

      if (state.ttsEnabled) {
        mobileSpeech.speak(rawReply.replace(/[*#_`]/g, ''));
      }
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2, 9),
        role: 'model',
        content: '### ⚠️ NEURAL LINK ANOMALY\n\nI encountered a synchronization error while processing your request. This is likely due to a high volume of telemetry data. Please attempt to re-establish the link.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
      setIsThinking(false);
    }
  };

  useEffect(() => {
    const prompt = consumePendingCoachPrompt();
    if (prompt) {
      handleSendMessage(prompt);
    }
  }, []);

  const handleResetChat = () => {
    mobileAudio.click();
    mobileHaptics.tap();
    const initMsg: ChatMessage = {
      id: `init-${Date.now()}`,
      role: 'model',
      content: getWelcomeMessage(isDepositSecured, isPracticalPassed),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages([initMsg]);
    sessionStorage.removeItem('synergy_chat_history');
    toast.info('Gemini Link Reset', 'Restored initial system overview.');
  };

  const handleOpenInGeminiApp = async () => {
    const securedHousesCount = (state.securedHouseViewings || []).filter((h) => h.viewingSecured).length;
    const prompt = `Conduct an in-depth forensic analysis for Cameron Wingrove in Synergy System:
• Lifecycle Stage: ${state.currentLifecycleStage}
• Property: £${state.depositCapital.toLocaleString()} / £${(state.depositTarget || 25000).toLocaleString()} Deposit, £${state.emergencyFund || 0} Emergency Buffer${isDepositSecured ? `, ${securedHousesCount} Viewings Secured` : ''}
• Mobility: ${state.driving.hoursLogged}/30 Automatic Hours, TheoryPassed=${state.driving.theoryPassed}, PracticalPassed=${state.driving.practicalPassed}
• Car Vault: Day ${state.vaultDay}/365 (£${hook.vault.vaultBuyingPower.toFixed(2)})
• Pension & ISA: S&S ISA £${state.pension?.stocksIsaBalance}, Workplace Pension £${state.pension?.workplacePensionBalance} (Target Age 63)
• Night Shifts: 00:15 / 04:30 / 11:30 gates, 14:00-20:30 daytime sleep window.

Please provide strategic execution directives and answers.`;

    await copyAndPrepareGeminiApp(prompt, true);
    setGeminiPrompt(prompt);
    setGeminiModalOpen(true);
    toast.success('Opening External Gemini', 'Copied full System context to clipboard.');
  };

  const QUICK_QUESTIONS = [
    isDepositSecured
      ? { label: '🏠 Search Real Rushden Listings', prompt: 'Gemini, use Google Search grounding to find the latest 2-3 bed freehold properties in Rushden within my budget. Focus on those with off-road parking and private gardens.' }
      : { label: '💷 Review Deposit Velocity', prompt: `Analyse my £25,000 house deposit pacing (currently £${state.depositCapital.toLocaleString()}). At my current joint surplus, when exactly will I hit the milestone?` },
    { label: '📈 Stress-Test Pension 63', prompt: 'Perform a complex stress-test on my Retirement Age 63 compounding. What happens if I increase my Workplace Pension contribution by 2% now?' },
    isPracticalPassed
      ? { label: '🚗 Search Automatic Car Listings', prompt: 'Gemini, use Google Search grounding to find reliable automatic cars under £3,340 in Bedfordshire. Check for common MOT advisories like timing chains or suspension for suggested models.' }
      : { label: '🚦 Bedford Test Centre Strategy', prompt: `Analyse my Bedford automatic driving roadmap (${state.driving.hoursLogged}/30 hrs). What should I prioritize to clear the practical test on the first attempt?` },
    { label: '🛌 Circadian Sleep Audit', prompt: 'Review my 14:00-20:30 sleep window adherence and 01:00 AM night shift cortisol management. Suggest recovery protocols for the upcoming shift block.' },
  ];

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-3 pb-2 animate-fade-in font-mono">
      {/* Dynamic Gemini Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 border-2 border-emerald-500/50 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(57,255,20,0.2)] shrink-0 relative overflow-hidden group">
            <div className="absolute inset-0 bg-emerald-500/10 animate-pulse" />
            <Bot className="w-6 h-6 relative z-10 group-hover:scale-110 transition-transform" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-white uppercase tracking-tighter">
                Synergy GEMINI CORE
              </h2>
              <div className="flex gap-1">
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-black tracking-widest">
                  4 ARGON
                </span>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 font-black tracking-widest">
                  3.8 FLASH
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 max-w-md line-clamp-1">
              Autonomous Life System Intelligence with Google Search Grounding.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetChat}
            className="px-3 py-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white text-xs rounded-xl flex items-center gap-2 transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset Link</span>
          </button>

          <button
            type="button"
            onClick={handleOpenInGeminiApp}
            className="px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-emerald-500/5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Advanced Chat ↗</span>
          </button>
        </div>
      </div>

      {/* Expert Persona Selection Hub */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1 shrink-0 font-mono no-scrollbar">
        <span className="text-[10px] text-slate-500 uppercase font-black shrink-0 tracking-widest">PERSONA_CORE:</span>
        <button
          onClick={() => setActivePersona('executive')}
          className={`px-3 py-1.5 rounded-xl text-[10px] font-black transition-all border shrink-0 cursor-pointer uppercase tracking-wider ${
            activePersona === 'executive'
              ? 'bg-blue-500/20 border-blue-400 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.3)]'
              : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-white'
          }`}
        >
          🏛️ Executive
        </button>
        <button
          onClick={() => setActivePersona('drill')}
          className={`px-3 py-1.5 rounded-xl text-[10px] font-black transition-all border shrink-0 cursor-pointer uppercase tracking-wider ${
            activePersona === 'drill'
              ? 'bg-rose-500/20 border-rose-400 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.3)]'
              : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-white'
          }`}
        >
          ⚡ Drill_Sergeant
        </button>
        <button
          onClick={() => setActivePersona('medic')}
          className={`px-3 py-1.5 rounded-xl text-[10px] font-black transition-all border shrink-0 cursor-pointer uppercase tracking-wider ${
            activePersona === 'medic'
              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
              : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-white'
          }`}
        >
          🛌 Medic
        </button>
      </div>

      {/* Main Forensic Chat Terminal */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative bg-slate-950/60 border border-slate-800/80 rounded-3xl backdrop-blur-xl">
        {/* Messages Thread */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 space-y-6 flex flex-col">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-4 max-w-[95%] sm:max-w-[85%] ${
                  isUser ? 'ml-auto flex-row-reverse' : ''
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center font-mono font-black text-[10px] shrink-0 border transition-all ${
                    isUser
                      ? 'bg-emerald-500 border-emerald-400 text-black shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                      : 'bg-slate-900 border-slate-700 text-emerald-400'
                  }`}
                >
                  {isUser ? 'USR' : 'GEM'}
                </div>

                <div
                  className={`p-4 sm:p-5 rounded-[2rem] text-xs sm:text-[13.5px] leading-relaxed space-y-3 transition-all relative group ${
                    isUser
                      ? 'bg-emerald-500/10 border border-emerald-500/30 text-white rounded-tr-none'
                      : 'bg-slate-900/40 border border-slate-800/80 text-slate-200 rounded-tl-none'
                  }`}
                >
                  {!isUser && (
                    <div className="absolute -top-3 -left-2 px-2 py-0.5 bg-slate-900 border border-slate-800 rounded-lg text-[8px] font-black text-slate-500 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                      // GEMINI_OUTPUT_STREAM
                    </div>
                  )}
                  <div className="whitespace-pre-line prose prose-invert prose-emerald prose-sm max-w-none">
                    {msg.content}
                  </div>
                  <div className={`text-[9px] font-bold font-mono tracking-widest ${isUser ? 'text-emerald-500/60' : 'text-slate-600'} text-right`}>
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-center gap-4 bg-emerald-500/10 border border-emerald-500/30 px-5 py-3 rounded-2xl w-max animate-pulse shadow-lg">
              <Loader2 className="w-5 h-5 text-emerald-400 animate-spin" />
              <div className="flex flex-col">
                <span className="text-[10px] text-emerald-400 font-black tracking-widest uppercase">
                  {isThinking ? 'Forensic Thinking Active...' : 'Synthesizing Directive...'}
                </span>
                <span className="text-[8px] text-emerald-500/70 font-mono">
                  {messages[messages.length - 1]?.content?.includes('Search') ? 'ENGAGING SEARCH GROUNDING ENGINE' : 'AUDITING TELEMETRY & SYSTEM STATE'}
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* SYSTEM RECODE NOTIFICATION (If any patches exist) */}
        {state.systemPatches && state.systemPatches.length > 0 && (
          <div className="px-4 py-2 bg-amber-500/10 border-t border-amber-500/20 flex items-center justify-between font-mono text-[9px] text-amber-300">
            <div className="flex items-center gap-2">
              <Zap className="w-3 h-3 animate-pulse" />
              <span>SYSTEM RECODE ACTIVE: {state.systemPatches.length} PATCHES DEPLOYED</span>
            </div>
            <span className="opacity-50">INTEGRITY_SHIELD: 100%</span>
          </div>
        )}

        {/* Suggestion Engine Chips */}
        <div className="px-4 py-2 border-t border-slate-900/80 flex items-center gap-3 overflow-x-auto no-scrollbar shrink-0 bg-slate-950/40">
          <div className="flex items-center gap-1.5 text-slate-500 shrink-0">
            <Sparkles className="w-3 h-3" />
            <span className="text-[9px] font-black uppercase tracking-widest">Suggestions:</span>
          </div>
          {QUICK_QUESTIONS.map((q, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isLoading}
              onClick={() => handleSendMessage(q.prompt)}
              className="px-3 py-1.5 rounded-xl bg-slate-900/60 hover:bg-slate-850 border border-slate-800 hover:border-emerald-500/40 text-slate-400 hover:text-white text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 group"
            >
              {q.label.includes('Search') && <Search className="w-3 h-3 text-cyan-400 group-hover:scale-110 transition-transform" />}
              {q.label}
            </button>
          ))}
        </div>

        {/* Command Input Area */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="p-4 bg-slate-950/80 border-t border-slate-800/60 flex gap-3 shrink-0"
        >
          <div className="flex-1 relative group">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter command or forensic query (e.g. 'Audit my Rushden deposit trajectory')..."
              className="w-full bg-slate-900/60 border border-slate-800 group-focus-within:border-emerald-500/50 rounded-2xl pl-4 pr-10 py-3 text-xs text-white placeholder-slate-600 focus:outline-none transition-all font-mono"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2 text-slate-700 font-mono text-[10px] font-bold select-none group-focus-within:text-emerald-500/40">
              CMD_IN
            </div>
          </div>
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-5 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-600 text-black font-black text-xs rounded-2xl transition-all shadow-xl shadow-emerald-500/10 flex items-center gap-2 cursor-pointer group"
          >
            <span className="hidden sm:inline">EXECUTE</span>
            <Send className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
          </button>
        </form>
      </div>

      {/* External Gateway Modal */}
      <GeminiAppModal
        isOpen={geminiModalOpen}
        prompt={geminiPrompt}
        title="Synergy Forensic Export Hub"
        onClose={() => setGeminiModalOpen(false)}
      />
    </div>
  );
};

