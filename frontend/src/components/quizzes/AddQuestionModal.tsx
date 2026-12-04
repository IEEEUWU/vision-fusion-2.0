import React, { useState } from 'react';
import { adminService } from '../../services/adminService';
import type { QuizSummary } from '../../types/quiz';
import { X, Plus, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';

interface AddQuestionModalProps {
  quiz: QuizSummary | null;
  onClose: () => void;
  onAdded: () => void;
}

export const AddQuestionModal: React.FC<AddQuestionModalProps> = ({
  quiz,
  onClose,
  onAdded,
}) => {
  const [questionText, setQuestionText] = useState('');
  const [options, setOptions] = useState<string[]>(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!quiz) return null;

  const handleOptionChange = (idx: number, value: string) => {
    setOptions((prev) => prev.map((o, i) => (i === idx ? value : o)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) {
      setError('Question text is required.');
      return;
    }

    const cleanedOpts: string[] = [];
    let mappedCorrectIdx = 0;
    options.forEach((opt, idx) => {
      const trimmed = opt.trim();
      if (trimmed) {
        if (idx === correctIndex) mappedCorrectIdx = cleanedOpts.length;
        cleanedOpts.push(trimmed);
      }
    });

    if (cleanedOpts.length < 2) {
      setError('Please enter at least 2 options.');
      return;
    }
    if (!options[correctIndex]?.trim()) {
      setError('The selected correct answer option cannot be empty.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await adminService.addQuestionToQuiz(quiz.id, {
        question_text: questionText.trim(),
        options: cleanedOpts,
        correct_option_index: mappedCorrectIdx,
      });
      setQuestionText('');
      setOptions(['', '', '', '']);
      setCorrectIndex(0);
      onAdded();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to add question.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="cyber-card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 border-purple-500/40 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-4">
          <span className="text-[11px] font-mono uppercase tracking-wider text-purple-400">
            Add Question To Quiz
          </span>
          <h3 className="text-base font-bold text-white mt-0.5 line-clamp-1">{quiz.title}</h3>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-mono flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
              Question Text *
            </label>
            <textarea
              rows={2}
              required
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Enter your question..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-purple-500 font-sans resize-none"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-mono uppercase text-slate-400">
              Options (click checkmark or select below to set Correct Answer)
            </label>
            {options.map((opt, idx) => {
              const isCorrect = correctIndex === idx;
              return (
                <div key={idx} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCorrectIndex(idx)}
                    title="Mark as correct answer"
                    className={`p-2 rounded-lg border shrink-0 cursor-pointer transition-colors ${
                      isCorrect
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-slate-900 border-slate-700 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + idx)}${isCorrect ? ' (Correct Answer)' : ''}`}
                    className={`w-full px-3 py-2 rounded-lg bg-slate-950 border text-xs text-white focus:outline-none font-sans ${
                      isCorrect ? 'border-emerald-500/50' : 'border-slate-800 focus:border-purple-500'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-mono text-emerald-300">Correct Answer:</span>
            <select
              value={correctIndex}
              onChange={(e) => setCorrectIndex(Number(e.target.value))}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/40 text-xs font-mono text-emerald-300 focus:outline-none cursor-pointer"
            >
              {options.map((opt, idx) => (
                <option key={idx} value={idx}>
                  Option {String.fromCharCode(65 + idx)}{opt.trim() ? `: ${opt.trim().slice(0, 30)}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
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
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-400 hover:to-cyan-400 text-slate-950 font-bold text-xs font-mono flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Add Question
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddQuestionModal;

