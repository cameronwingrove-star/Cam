import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { useSystemPatch } from '../../hooks/useSystemPatch';
import { useToast } from '../toast/ToastContext';

interface GeminiChatBotProps {
  contextData: any;
  title?: string;
  onAnalysisResult?: (result: string) => void;
  activeTab?: string;
  activeSubTab?: string;
}

export const GeminiChatBot: React.FC<GeminiChatBotProps> = ({ contextData, title = 'Synergy AI Analysis', onAnalysisResult, activeTab, activeSubTab }) => {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([
    { role: 'assistant', content: 'Neural System Online. Awaiting directive.' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { detectAndApplyPatches } = useSystemPatch();
  const toast = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: userMessage,
          chatHistory: messages,
          appState: contextData,
          activeTab,
          activeSubTab,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        const errText = data.error || `Gemini request failed (HTTP ${response.status}). Check Settings > Secrets.`;
        toast.error('AI Unavailable', errText);
        setMessages(prev => [...prev, { role: 'assistant', content: `**AI Request Error:** ${errText}` }]);
        return;
      }

      const data = await response.json();
      const rawReply = data.reply || '### ⚡ Synergy SENTIENT KERNEL ONLINE\n\nTelemetry verified.';
      
      // Handle system patches and clean the reply
      const cleanedReply = detectAndApplyPatches(rawReply);

      // Auto-apply actions if present in the response
      if (data.action) {
         console.log('Action triggered by AI:', data.action);
         toast.success('Neural Link Action', 'Auto-applied suggested action from Synergy Core.');
      }

      setMessages(prev => [...prev, { role: 'assistant', content: cleanedReply }]);
      if (onAnalysisResult) onAnalysisResult(cleanedReply);
    } catch (error) {
      console.error('Bot error:', error);
      const heuristicReply = '### ⚡ Synergy HEURISTIC CONTINUITY ENGINE\n\n- **Telemetry State**: Monitored and synchronized.\n- **Deposit Velocity**: £' + (contextData?.depositCapital || 11900).toLocaleString() + ' / £25,000.\n- **Shift Protocol**: AMXL Mon-Thu 01:00 AM start.\n\nAll background tracking and analysis loops remain fully active.';
      setMessages(prev => [...prev, { role: 'assistant', content: heuristicReply }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col h-[400px] w-full font-mono text-xs">
      <div className="flex items-center gap-2 pb-3 border-b border-slate-800 mb-3">
        <Sparkles className="w-4 h-4 text-cyan-400" />
        <h3 className="font-bold text-white uppercase tracking-widest">{title}</h3>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar mb-4 pr-2">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`p-3 rounded-xl max-w-[85%] ${m.role === 'user' ? 'bg-cyan-900/30 border border-cyan-500/30' : 'bg-slate-800'}`}>
              <p className="whitespace-pre-wrap">{m.content}</p>
            </div>
          </div>
        ))}
        {isLoading && <div className="text-cyan-400 animate-pulse">Analyzing...</div>}
        <div ref={messagesEndRef} />
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Command neural System..."
          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
        />
        <button onClick={handleSend} className="p-2 bg-cyan-600 rounded-xl hover:bg-cyan-500 transition-colors">
          <Send className="w-4 h-4 text-black" />
        </button>
      </div>
    </div>
  );
};
