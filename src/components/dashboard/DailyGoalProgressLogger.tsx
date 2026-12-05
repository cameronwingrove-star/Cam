import React, { useState } from 'react';
import {
  Sparkles,
  Calendar,
  Send,
  Trash2,
  TrendingUp,
  Award,
  Zap,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
  Layers,
  Smile,
  Bot,
  ExternalLink,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { useToast } from '../toast/ToastContext';
import { DailyGoalProgressItem } from '../../types';
import { GeminiAppModal } from '../common/GeminiAppModal';
import { copyAndPrepareGeminiApp } from '../../services/geminiDeepLink';

interface Props {
  hook: AppStateHook;
  compact?: boolean;
}

const AVAILABLE_GOALS = [
  { id: 'Vector 01: Property & Deposit (£25k)', short: 'Property', color: 'purple' },
  { id: 'Vector 02: Driving & Autonomous Mobility', short: 'Driving', color: 'blue' },
  { id: 'Vector 03: £3,000 Car Vault Pot', short: 'Car Vault', color: 'amber' },
  { id: 'Vector 04: Shift Physiology & Nutrition', short: 'Nutrition', color: 'emerald' },
  { id: 'Vector 05: Workouts & VILPA Stairs', short: 'Conditioning', color: 'rose' },
  { id: 'Vector 06: Debt Burndown & Monzo Flex', short: 'Finances', color: 'cyan' },
];

export const DailyGoalProgressLogger: React.FC<Props> = ({ hook, compact = false }) => {
  const { state, logDailyGoalProgress, deleteDailyGoalProgress, sendToCoach } = hook;
  const toast = useToast();

  const [isOpen, setIsOpen] = useState<boolean>(!compact);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([
    'Vector 04: Shift Physiology & Nutrition',
    'Vector 05: Workouts & VILPA Stairs',
  ]);
  const [wins, setWins] = useState<string>('');
  const [energy, setEnergy] = useState<number>(8);
  const [notes, setNotes] = useState<string>('');

  const toggleGoalSelection = (goalId: string) => {
    setSelectedGoals((prev) =>
      prev.includes(goalId) ? prev.filter((g) => g !== goalId) : [...prev, goalId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedGoals.length === 0) {
      toast.warning('Select Goals', 'Please select at least one goal you advanced today.');
      return;
    }

    const todayStr = new Date().toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    logDailyGoalProgress({
      date: todayStr,
      goalsAdvanced: selectedGoals,
      wins: wins.trim() || 'Consistent daily execution maintained.',
      energy,
      notes: notes.trim(),
    });

    setWins('');
    setNotes('');
    toast.success('Daily Progress Recorded', `Logged progress across ${selectedGoals.length} goal vector(s).`);
  };

  const [geminiModalOpen, setGeminiModalOpen] = useState<boolean>(false);
  const [geminiPrompt, setGeminiPrompt] = useState<string>('');

  const handleSendDayToCoach = async (log: DailyGoalProgressItem, autoLaunch = true) => {
    const prompt = `Conduct an end-of-day tactical debrief on Cameron Wingrove's daily progress log in Synergy System for ${log.date}:

1. GOALS ADVANCED TODAY:
${log.goalsAdvanced.map((g) => `• ${g}`).join('\n')}

2. TODAY'S KEY WINS & BREAKTHROUGHS:
${log.wins}

3. ENERGY & EXECUTION STATE:
• Energy Rating: ${log.energy}/10
• Daily Notes: ${log.notes || 'None provided'}

4. CURRENT ACTIVE STATE:
• Night Shift Schedule: 01:00 AM – 11:30 AM (Mon-Thu, AMXL Logistics)
• Deposit Stash: £${state.depositCapital.toLocaleString()} / £${state.depositTarget.toLocaleString()}
• Monzo Flex Cleared This Month: ${state.monzoFlexClearedThisMonth ? 'YES' : `PENDING (£${state.personalBills['Monzo Flex'] ?? 200})`}
• Workplace Pension & ISA: £${state.pension?.workplacePensionBalance} (workplace) + £${state.pension?.stocksIsaBalance} (S&S ISA)

5. DIRECTIVES REQUESTED:
Evaluate my daily momentum, highlight any friction points, and give me 2 high-impact execution directives for tomorrow.`;

    await copyAndPrepareGeminiApp(prompt, autoLaunch);
    setGeminiPrompt(prompt);
    setGeminiModalOpen(true);
    toast.success('Dispatched to Gemini App', 'Copied daily log to clipboard! Opening official Gemini App gateway...');
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4 font-mono text-xs">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-cyan-400" />
          <div>
            <h3 className="font-bold text-white text-sm uppercase tracking-wider flex items-center gap-2">
              Daily Goal Progress & Win Logger
            </h3>
            <p className="text-[11px] text-slate-400">
              Log daily micro-wins, energy, and momentum towards your 6 primary life vectors.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
        >
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {isOpen && (
        <form onSubmit={handleSubmit} className="space-y-4 animate-fade-in">
          {/* Goal Selector Chips */}
          <div>
            <label className="text-slate-400 block mb-2 font-bold uppercase text-[10px] tracking-wider">
              Which Goals Did You Advance Today? (Select All That Apply)
            </label>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_GOALS.map((g) => {
                const isSelected = selectedGoals.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleGoalSelection(g.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
                      isSelected
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.25)]'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isSelected ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'
                      }`}
                    />
                    <span>{g.short}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Today's Key Wins */}
          <div>
            <label className="text-slate-400 block mb-1 font-bold uppercase text-[10px] tracking-wider">
              Today's Key Wins & Breakthroughs
            </label>
            <input
              type="text"
              value={wins}
              onChange={(e) => setWins(e.target.value)}
              placeholder="e.g. Cleared Monzo Flex, walked 12,000 steps on shift, reviewed parallel park theory."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white focus:border-cyan-400 focus:outline-none"
              required
            />
          </div>

          {/* Energy Rating & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1 p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Energy Rating</span>
                <span className="text-sm font-black text-amber-400">{energy} / 10</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={energy}
                onChange={(e) => setEnergy(parseInt(e.target.value, 10))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
              <span className="text-[9px] text-slate-500 block text-center">
                {energy >= 8 ? '⚡ High Drive' : energy >= 5 ? '⚖️ Balanced' : '💤 Fatigue/Recovery'}
              </span>
            </div>

            <div className="sm:col-span-2">
              <label className="text-slate-400 block mb-1 font-bold uppercase text-[10px] tracking-wider">
                Daily Observations / Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Night shift went smoothly. Drank 2.5L water and stuck to pre-shift meal window."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-black font-black uppercase tracking-wider rounded-xl transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] active:scale-95"
          >
            LOG TODAY'S GOAL PROGRESS & WINS
          </button>
        </form>
      )}

      {/* History of Past Daily Logs */}
      <div className="space-y-2 pt-2 border-t border-slate-800">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
            Recent Daily Progress Logs ({state.dailyProgressLogs?.length || 0})
          </span>
          <span className="text-[10px] text-slate-500 font-mono">1-Tap Coach Review</span>
        </div>

        <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-1">
          {state.dailyProgressLogs && state.dailyProgressLogs.length > 0 ? (
            state.dailyProgressLogs.map((log, idx) => (
              <div
                key={`${log.id}-${idx}`}
                className="p-3 bg-slate-950 rounded-xl border border-slate-800 hover:border-slate-700 transition-colors space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{log.date}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                      ⚡ {log.energy}/10 Energy
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleSendDayToCoach(log, true)}
                      className="px-2 py-1 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 rounded text-[10px] font-bold flex items-center gap-1 transition-colors active:scale-95"
                      title="Send daily report to Gemini App"
                    >
                      <Bot className="w-3 h-3 text-cyan-400" />
                      <span>To Gemini App ↗</span>
                    </button>
                    <button
                      onClick={() => deleteDailyGoalProgress(log.id)}
                      className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                      title="Delete log"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Goals touched chips */}
                <div className="flex flex-wrap gap-1">
                  {log.goalsAdvanced.map((g, idx) => (
                    <span
                      key={idx}
                      className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300"
                    >
                      {g.split(':')[0]}
                    </span>
                  ))}
                </div>

                <div className="text-[11px] text-slate-200">
                  <strong className="text-cyan-400">Wins: </strong>
                  {log.wins}
                </div>

                {log.notes && (
                  <div className="text-[10px] text-slate-400 italic">
                    Note: {log.notes}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800 text-center text-slate-500 text-xs">
              No daily progress logs recorded yet. Track today's wins above!
            </div>
          )}
        </div>
      </div>

      {/* Direct Gemini App Gateway Modal */}
      <GeminiAppModal
        isOpen={geminiModalOpen}
        prompt={geminiPrompt}
        title="Daily Progress Debrief in Gemini App"
        onClose={() => setGeminiModalOpen(false)}
      />
    </div>
  );
};
