import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Bell,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Clock,
  X,
  AlertTriangle,
  Plus,
} from 'lucide-react';
import { AppStateHook } from '../../state/useAppState';
import { analyzeTheoryStudyIntelligence } from '../../services/theoryStudyIntelligence';
import { useToast } from '../toast/ToastContext';

interface Props {
  hook: AppStateHook;
}

export const TheoryMockReminderModal: React.FC<Props> = ({ hook }) => {
  const {
    state,
    mockReminderModal,
    closeMockTheoryReminder,
    updateTheoryStudyBlockMockResult,
    generateIntelligentStudyBlocks,
    navigateToNotificationTarget,
  } = hook;
  const toast = useToast();

  const intelligence = useMemo(
    () => analyzeTheoryStudyIntelligence(state),
    [state]
  );

  const pendingBlocks = intelligence.pendingMockBlocks;
  const activeBlock = useMemo(() => {
    if (mockReminderModal?.studyBlockId) {
      const found = (state.driving.theoryStudyBlocks || []).find(
        (b) => b.id === mockReminderModal.studyBlockId
      );
      if (found) return found;
    }
    return pendingBlocks[0] || (state.driving.theoryStudyBlocks || [])[0] || null;
  }, [mockReminderModal?.studyBlockId, pendingBlocks, state.driving.theoryStudyBlocks]);

  const [selectedBlockId, setSelectedBlockId] = useState<string>(activeBlock?.id || '');
  const [mcScore, setMcScore] = useState<number>(46);
  const [hpScore, setHpScore] = useState<number>(54);
  const [passOverride, setPassOverride] = useState<'auto' | 'pass' | 'fail'>('auto');
  const [notes, setNotes] = useState<string>('');

  useEffect(() => {
    if (activeBlock) {
      setSelectedBlockId(activeBlock.id);
      setMcScore(activeBlock.multipleChoiceScore ?? 46);
      setHpScore(activeBlock.hazardPerceptionScore ?? 54);
      setPassOverride('auto');
      setNotes(activeBlock.notes || '');
    }
  }, [activeBlock?.id, mockReminderModal?.isOpen]);

  if (!mockReminderModal?.isOpen) return null;

  const targetBlock =
    (state.driving.theoryStudyBlocks || []).find((b) => b.id === selectedBlockId) ||
    activeBlock;

  const computedPass =
    passOverride === 'auto'
      ? mcScore >= 43 && hpScore >= 44
      : passOverride === 'pass';

  return (
    <div className="fixed inset-0 z-[135] bg-black/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 font-mono text-xs animate-fade-in">
      <div className="w-full max-w-xl bg-slate-950 border-2 border-cyan-400 rounded-3xl shadow-[0_0_50px_rgba(6,182,212,0.35)] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-cyan-950/80 via-slate-900 to-purple-950/80 border-b border-cyan-500/40 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 shrink-0 animate-pulse">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-black uppercase">
                  📝 DVSA MOCK THEORY TEST REMINDER
                </span>
                <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[10px] font-bold">
                  {pendingBlocks.length} Pending Mock{pendingBlocks.length === 1 ? '' : 's'}
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-white uppercase mt-1">
                Complete & Log Your DVSA Mock Theory Test
              </h3>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {mockReminderModal.reason ||
                  'Your scheduled Theory Study Block is ready for its 50-question Multiple Choice & 75-point Hazard Perception mock test.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => closeMockTheoryReminder()}
            className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Intelligent Weak-Area Briefing */}
          <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-purple-500/40 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black text-purple-300 uppercase flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Intelligent Study & Mock Calibration</span>
              </span>
              <span className="text-[10px] font-bold text-cyan-300">
                Pass Marks: 43+/50 MC · 44+/75 HP
              </span>
            </div>
            <div className="text-xs font-black text-white">{intelligence.diagnosisTitle}</div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {intelligence.diagnosisDetail}
            </p>
          </div>

          {targetBlock ? (
            <div className="p-4 rounded-2xl bg-slate-900/95 border border-cyan-500/40 space-y-3.5">
              {/* Study Block Selector if multiple blocks are awaiting mock scores */}
              {pendingBlocks.length > 1 && (
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    Select Study Block to Update with Mock Result ({pendingBlocks.length} Awaiting Mock)
                  </label>
                  <select
                    value={targetBlock.id}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedBlockId(nextId);
                      const found = (state.driving.theoryStudyBlocks || []).find(
                        (b) => b.id === nextId
                      );
                      if (found) {
                        setMcScore(found.multipleChoiceScore ?? 46);
                        setHpScore(found.hazardPerceptionScore ?? 54);
                        setNotes(found.notes || '');
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold text-xs"
                  >
                    {pendingBlocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.date} ({b.scheduledTime || '19:30'}) — {b.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Active Study Block Info */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-black text-cyan-400 uppercase">
                    🎯 Active Study Block Target
                  </span>
                  <span className="text-[10px] text-amber-300 font-bold">
                    {targetBlock.date} · {targetBlock.scheduledTime || '21:45'} ·{' '}
                    {targetBlock.durationMins} mins
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-black text-white">
                  {targetBlock.title}
                </div>
                {targetBlock.notes && (
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    {targetBlock.notes}
                  </p>
                )}
              </div>

              {/* Score Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                    Multiple Choice (/50){' '}
                    <span className="text-cyan-400">(Pass: 43+)</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={mcScore}
                    onChange={(e) =>
                      setMcScore(Math.max(0, Math.min(50, parseInt(e.target.value, 10) || 0)))
                    }
                    className={`w-full bg-slate-950 border rounded-xl px-3 py-2 font-black text-sm focus:outline-none ${
                      mcScore >= 43
                        ? 'border-emerald-500/60 text-emerald-300'
                        : 'border-rose-500/60 text-rose-300'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                    Hazard Perception (/75){' '}
                    <span className="text-cyan-400">(Pass: 44+)</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={75}
                    value={hpScore}
                    onChange={(e) =>
                      setHpScore(Math.max(0, Math.min(75, parseInt(e.target.value, 10) || 0)))
                    }
                    className={`w-full bg-slate-950 border rounded-xl px-3 py-2 font-black text-sm focus:outline-none ${
                      hpScore >= 44
                        ? 'border-emerald-500/60 text-emerald-300'
                        : 'border-rose-500/60 text-rose-300'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                    Mock Test Result
                  </label>
                  <select
                    value={passOverride}
                    onChange={(e) =>
                      setPassOverride(e.target.value as 'auto' | 'pass' | 'fail')
                    }
                    className={`w-full bg-slate-950 border rounded-xl px-3 py-2 font-black text-xs focus:outline-none ${
                      computedPass
                        ? 'border-emerald-500/60 text-emerald-300'
                        : 'border-rose-500/60 text-rose-300'
                    }`}
                  >
                    <option value="auto">
                      Auto ({mcScore >= 43 && hpScore >= 44 ? 'PASSED ✓' : 'FAILED ✗'})
                    </option>
                    <option value="pass">PASSED ✓</option>
                    <option value="fail">FAILED ✗</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">
                  Mock Reflection / Topics to Review Next
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Scored 47/50 MC & 58/75 HP — review braking distances on ice..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    closeMockTheoryReminder();
                    navigateToNotificationTarget({
                      tab: 'driving',
                      sectionId: `study-block-${targetBlock.id}`,
                      studyBlockId: targetBlock.id,
                      taskId: `task-study-${targetBlock.id}`,
                      taskTitle: targetBlock.title,
                      label: `Study Block: ${targetBlock.title}`,
                    });
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Open Study Block in Mobility Tab</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    updateTheoryStudyBlockMockResult(targetBlock.id, {
                      multipleChoiceScore: mcScore,
                      hazardPerceptionScore: hpScore,
                      passed: computedPass,
                      notes,
                    });
                    closeMockTheoryReminder();
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase flex items-center gap-1.5 shadow-[0_0_20px_rgba(16,185,129,0.35)] cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save Mock Result & Seal Today&apos;s Gate</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
              <p className="text-slate-300 text-xs">
                No pending study block found. Click below to intelligently generate today&apos;s DVSA Theory Study Block tailored to your shift schedule!
              </p>
              <button
                type="button"
                onClick={() => {
                  generateIntelligentStudyBlocks('today');
                  toast.success(
                    'Smart Study Block Created',
                    'Created today’s optimal DVSA study block and armed your mock test reminder!'
                  );
                }}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Auto-Create Today&apos;s Smart Study Block</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-900/90 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              generateIntelligentStudyBlocks('week-plan');
            }}
            className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-300" />
            <span>+ Generate 3-Day Smart Study Plan</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                closeMockTheoryReminder(120);
                toast.info(
                  'Mock Test Reminder Snoozed',
                  'We will remind you again in 2 hours to complete your DVSA Mock Theory Test.'
                );
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Snooze 2 Hrs</span>
            </button>
            <button
              type="button"
              onClick={() => closeMockTheoryReminder()}
              className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-white text-[11px] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
