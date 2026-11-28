import React, { useState, useEffect } from 'react';
import {
  adminService,
  type AdminQuestionCreate,
  type AdminQuizCreate,
} from '../../services/adminService';
import type { EventSession } from '../../types/event';
import type { QuizSummary } from '../../types/quiz';
import {
  HelpCircle,
  X,
  AlertTriangle,
  Loader2,
  Plus,
  Trash2,
  Zap,
  CheckCircle2,
} from 'lucide-react';

interface AddQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (quiz: QuizSummary) => void;
  editingQuizId?: string | null;
}

const createEmptyQuestion = (orderIndex: number): AdminQuestionCreate => ({
  question_text: '',
  options: ['', '', '', ''],
  correct_option_index: 0,
  order_index: orderIndex,
});

const INITIAL_FORM: Omit<AdminQuizCreate, 'questions'> = {
  session_id: '',
  title: '',
  description: '',
  xp_reward: 70,
  pass_percentage: 40,
  allow_retakes: true,
  max_attempts: 10,
  is_active: true,
};

export const AddQuizModal: React.FC<AddQuizModalProps> = ({
  isOpen,
  onClose,
  onCreated,
  editingQuizId,
}) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [questions, setQuestions] = useState<AdminQuestionCreate[]>([createEmptyQuestion(1)]);
  const [sessions, setSessions] = useState<EventSession[]>([]);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    adminService
      .getSessions()
      .then(setSessions)
      .catch(() => setSessions([]));

    if (editingQuizId) {
      setLoadingQuiz(true);
      adminService
        .getQuizForAdmin(editingQuizId)
        .then((detail) => {
          setForm({
            session_id: detail.session_id || '',
            title: detail.title,
            description: detail.description || '',
            xp_reward: detail.xp_reward,
            pass_percentage: detail.pass_percentage,
            allow_retakes: detail.allow_retakes,
            max_attempts: detail.max_attempts,
            is_active: detail.is_active,
          });
          setQuestions(
            detail.questions.length > 0
              ? detail.questions.map((q, idx) => {
                  const padded = [...q.options];
                  while (padded.length < 4) padded.push('');
                  return {
                    question_text: q.question_text,
                    options: padded,
                    correct_option_index: q.correct_option_index,
                    order_index: idx + 1,
                  };
                })
              : [createEmptyQuestion(1)]
          );
        })
        .catch(() => setError('Failed to load quiz details for editing.'))
        .finally(() => setLoadingQuiz(false));
    } else {
      setForm(INITIAL_FORM);
      setQuestions([createEmptyQuestion(1)]);
    }
  }, [isOpen, editingQuizId]);

  if (!isOpen) return null;

  const updateQuestion = (qIdx: number, patch: Partial<AdminQuestionCreate>) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === qIdx ? { ...q, ...patch } : q))
    );
  };

  const updateOption = (qIdx: number, optIdx: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIdx) return q;
        const nextOpts = [...q.options];
        nextOpts[optIdx] = value;
        return { ...q, options: nextOpts };
      })
    );
  };

  const handleAddQuestion = () => {
    setQuestions((prev) => [...prev, createEmptyQuestion(prev.length + 1)]);
  };

  const handleRemoveQuestion = (qIdx: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) =>
      prev
        .filter((_, idx) => idx !== qIdx)
        .map((q, idx) => ({ ...q, order_index: idx + 1 }))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Quiz title is required.');
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question_text.trim()) {
        setError(`Question ${i + 1} text cannot be empty.`);
        return;
      }
      const nonEmptyOpts = q.options.map((o) => o.trim()).filter(Boolean);
      if (nonEmptyOpts.length < 2) {
        setError(`Question ${i + 1} must have at least 2 options.`);
        return;
      }
      if (!q.options[q.correct_option_index]?.trim()) {
        setError(`Question ${i + 1}: selected correct answer option cannot be empty.`);
        return;
      }
    }

    setSubmitting(true);
    setError(null);

    try {
      const normalizedQuestions: AdminQuestionCreate[] = questions.map((q, idx) => {
        const cleanedOpts: string[] = [];
        let mappedCorrectIdx = 0;
        q.options.forEach((opt, oIdx) => {
          const trimmed = opt.trim();
          if (trimmed) {
            if (oIdx === q.correct_option_index) {
              mappedCorrectIdx = cleanedOpts.length;
            }
            cleanedOpts.push(trimmed);
          }
        });
        return {
          question_text: q.question_text.trim(),
          options: cleanedOpts,
          correct_option_index: mappedCorrectIdx,
          order_index: idx + 1,
        };
      });

      const payload: AdminQuizCreate = {
        ...form,
        session_id: form.session_id || null,
        title: form.title.trim(),
        description: form.description?.trim() || undefined,
        xp_reward: Number(form.xp_reward) || 0,
        pass_percentage: Number(form.pass_percentage) || 40,
        max_attempts: Number(form.max_attempts) || 1,
        questions: normalizedQuestions,
      };
      const saved = editingQuizId
        ? await adminService.updateQuiz(editingQuizId, payload)
        : await adminService.createQuiz(payload);

      setForm(INITIAL_FORM);
      setQuestions([createEmptyQuestion(1)]);
      onCreated(saved);
      onClose();
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          `Failed to ${editingQuizId ? 'update' : 'create'} quiz. Please check your inputs.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="cyber-card w-full max-w-2xl p-6 border-purple-500/40 relative my-8 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold font-display text-white">
              {editingQuizId ? 'Edit Quiz & Questions' : 'Add New Quiz'}
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              {editingQuizId
                ? 'Modify quiz settings, questions, options, or correct answers'
                : 'Create a technical challenge with multiple-choice questions'}
            </p>
          </div>
        </div>

        {loadingQuiz ? (
          <div className="py-12 flex flex-col items-center justify-center text-purple-400">
            <Loader2 className="w-7 h-7 animate-spin mb-2" />
            <span className="text-xs font-mono text-slate-400">Loading quiz content...</span>
          </div>
        ) : (
        <>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-mono flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                Quiz Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g., CloudOps – Kubernetes & CI/CD Challenge"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-purple-500 font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={form.description || ''}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Topics covered in this challenge..."
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-purple-500 font-sans resize-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                Linked Event Session
              </label>
              <select
                value={form.session_id || ''}
                onChange={(e) => setForm((p) => ({ ...p, session_id: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-purple-500 font-mono"
              >
                <option value="">Standalone / General Quiz</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                  XP
                </label>
                <div className="relative">
                  <Zap className="w-3.5 h-3.5 text-amber-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={form.xp_reward}
                    onChange={(e) => setForm((p) => ({ ...p, xp_reward: Number(e.target.value) }))}
                    className="w-full pl-7 pr-2 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                  Pass %
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={form.pass_percentage}
                  onChange={(e) => setForm((p) => ({ ...p, pass_percentage: Number(e.target.value) }))}
                  className="w-full px-2.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                  Max Tries
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={form.max_attempts}
                  onChange={(e) => setForm((p) => ({ ...p, max_attempts: Number(e.target.value) }))}
                  className="w-full px-2.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <label className="flex items-center gap-2 text-xs font-mono text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allow_retakes}
                onChange={(e) => setForm((p) => ({ ...p, allow_retakes: e.target.checked }))}
                className="rounded border-slate-700 bg-slate-950 text-purple-500"
              />
              <span>Allow Retakes</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-mono text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
                className="rounded border-slate-700 bg-slate-950 text-purple-500"
              />
              <span>Publish Immediately</span>
            </label>
          </div>

          {/* Questions Builder */}
          <div className="pt-3 border-t border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-mono uppercase tracking-wider text-purple-300 font-bold">
                Questions ({questions.length})
              </h4>
              <button
                type="button"
                onClick={handleAddQuestion}
                className="px-3 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-300 text-xs font-mono font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Question
              </button>
            </div>

            {questions.map((q, qIdx) => (
              <div
                key={qIdx}
                className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-cyan-400">
                    Question #{qIdx + 1}
                  </span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(qIdx)}
                      className="text-red-400 hover:text-red-300 text-xs font-mono flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  required
                  value={q.question_text}
                  onChange={(e) => updateQuestion(qIdx, { question_text: e.target.value })}
                  placeholder="Enter question text..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500 font-sans"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => {
                    const isCorrect = q.correct_option_index === oIdx;
                    return (
                      <div key={oIdx} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateQuestion(qIdx, { correct_option_index: oIdx })}
                          title="Mark as correct answer"
                          className={`p-1.5 rounded-lg border shrink-0 cursor-pointer transition-colors ${
                            isCorrect
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                              : 'bg-slate-900 border-slate-700 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                          placeholder={`Option ${String.fromCharCode(65 + oIdx)}${isCorrect ? ' (Correct)' : ''}`}
                          className={`w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border text-xs text-white focus:outline-none font-sans ${
                            isCorrect ? 'border-emerald-500/50' : 'border-slate-700 focus:border-purple-500'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-mono text-emerald-300">
                    Correct Answer:
                  </span>
                  <select
                    value={q.correct_option_index}
                    onChange={(e) => updateQuestion(qIdx, { correct_option_index: Number(e.target.value) })}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 border border-emerald-500/40 text-xs font-mono text-emerald-300 focus:outline-none cursor-pointer"
                  >
                    {q.options.map((opt, oIdx) => (
                      <option key={oIdx} value={oIdx}>
                        Option {String.fromCharCode(65 + oIdx)}{opt.trim() ? `: ${opt.trim().slice(0, 30)}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-400 hover:to-cyan-400 text-slate-950 font-bold text-xs font-mono flex items-center gap-2 cursor-pointer shadow-glow-purple disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> {editingQuizId ? 'Saving...' : 'Creating...'}
                </>
              ) : (
                <>
                  <HelpCircle className="w-4 h-4" /> {editingQuizId ? 'Save Changes' : 'Create Quiz'}
                </>
              )}
            </button>
          </div>
        </form>
        </>
        )}
      </div>
    </div>
  );
};

