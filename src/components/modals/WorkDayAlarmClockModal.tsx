import React from 'react';
import { BellRing, Clock, CheckCircle2, AlarmClockOff, Sparkles, ArrowRight, Bot } from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface WorkDayAlarmClockModalProps {
  hook: AppStateHook;
}

export const WorkDayAlarmClockModal: React.FC<WorkDayAlarmClockModalProps> = ({ hook }) => {
  const {
    activeAlarmModal,
    dismissWorkDayAlarm,
    snoozeWorkDayAlarm,
    navigateToNotificationTarget,
    sendToCoach,
    isWorkingToday,
  } = hook;

  if (!activeAlarmModal) return null;

  return (
    <div className="fixed inset-0 z-[140] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4 animate-fadeIn">
      <div
        className={`w-full max-w-md rounded-3xl border-2 p-6 shadow-2xl relative overflow-hidden ${
          isWorkingToday
            ? 'bg-gradient-to-b from-[#071824] via-[#090d16] to-[#05070c] border-cyan-400 shadow-[0_0_60px_rgba(0,242,255,0.35)]'
            : 'bg-gradient-to-b from-[#1a1305] via-[#0e0b06] to-[#05070c] border-amber-400 shadow-[0_0_60px_rgba(251,191,36,0.35)]'
        }`}
      >
        <div className="flex flex-col items-center text-center space-y-4">
          <div
            className={`w-20 h-20 rounded-full flex items-center justify-center border-2 animate-bounce ${
              isWorkingToday
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_30px_rgba(0,242,255,0.4)]'
                : 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-[0_0_30px_rgba(251,191,36,0.4)]'
            }`}
          >
            <BellRing className="w-10 h-10" />
          </div>

          <div className="space-y-1">
            <span
              className={`px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold border ${
                isWorkingToday
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              }`}
            >
              {isWorkingToday ? '⚡ AMXL SHIFT / SCHEDULED ALARM' : '☀️ RECOVERY DAY / SCHEDULED ALARM'}
            </span>
            <div className="text-4xl sm:text-5xl font-black font-mono text-white tracking-tight pt-2 flex items-center justify-center gap-2">
              <Clock className="w-7 h-7 text-cyan-400" />
              <span>{activeAlarmModal.time}</span>
            </div>
          </div>

          <div className="space-y-2 bg-slate-950/80 border border-slate-800/90 rounded-2xl p-4 w-full">
            <h3 className="text-base font-bold text-white">{activeAlarmModal.title}</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{activeAlarmModal.body}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full pt-2">
            <button
              onClick={() => {
                mobileHaptics.tap();
                mobileAudio.click();
                snoozeWorkDayAlarm();
              }}
              className="py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <AlarmClockOff className="w-4 h-4 text-amber-400" />
              <span>Snooze (+5m)</span>
            </button>

            <button
              onClick={() => {
                mobileHaptics.success();
                dismissWorkDayAlarm(true);
              }}
              className={`py-3 px-4 rounded-2xl font-mono text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                isWorkingToday
                  ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(0,242,255,0.4)]'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.4)]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Acknowledge</span>
            </button>
          </div>

          {activeAlarmModal.geminiPrompt && (
            <button
              onClick={() => {
                const prompt = activeAlarmModal.geminiPrompt!;
                dismissWorkDayAlarm(true);
                sendToCoach(prompt);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 font-mono text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Launch AI Briefing for This Alarm</span>
            </button>
          )}

          <button
            onClick={() => {
              mobileHaptics.tap();
              mobileAudio.click();
              dismissWorkDayAlarm(false);
              navigateToNotificationTarget({
                tab: 'dashboard',
                sectionId: 'dashboard-tasks-alarms-hub',
                label: 'Tasks & Alarms Hub',
              });
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-mono text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Open Tasks, Alarms & Shift Protocol</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
