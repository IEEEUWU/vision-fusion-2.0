import React, { useState, useEffect } from 'react';
import { adminService, type AdminSessionCreate } from '../../services/adminService';
import type { EventSession } from '../../types/event';
import {
  CalendarPlus,
  X,
  AlertTriangle,
  Loader2,
  MapPin,
  Video,
  Zap,
  Clock,
  Calendar,
} from 'lucide-react';

interface AddSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (session: EventSession) => void;
  editingSession?: EventSession | null;
}

const INITIAL_FORM: AdminSessionCreate = {
  title: '',
  description: '',
  session_type: 'PHYSICAL',
  session_date: '2026-12-15',
  start_time: '09:00',
  end_time: '12:00',
  venue: '',
  meeting_url: '',
  joining_instructions: '',
  xp_reward: 30,
  is_featured: false,
  is_active: true,
};

export const AddSessionModal: React.FC<AddSessionModalProps> = ({
  isOpen,
  onClose,
  onCreated,
  editingSession,
}) => {
  const [form, setForm] = useState<AdminSessionCreate>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingSession) {
      setForm({
        title: editingSession.title,
        description: editingSession.description || '',
        session_type: editingSession.session_type,
        session_date: editingSession.session_date,
        start_time: editingSession.start_time.slice(0, 5),
        end_time: editingSession.end_time.slice(0, 5),
        venue: editingSession.venue || '',
        meeting_url: editingSession.meeting_url || '',
        joining_instructions: editingSession.joining_instructions || '',
        xp_reward: editingSession.xp_reward,
        is_featured: Boolean(editingSession.is_featured),
        is_active: editingSession.is_active,
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [isOpen, editingSession]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Session title is required.');
      return;
    }
    if (!form.session_date || !form.start_time || !form.end_time) {
      setError('Date, start time, and end time are required.');
      return;
    }
    const isTbaDate = form.session_date.startsWith('2099-');
    if (!isTbaDate && form.end_time <= form.start_time) {
      setError('End time must be after start time.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const payload: AdminSessionCreate = {
        ...form,
        title: form.title.trim(),
        description: form.description?.trim() || undefined,
        venue: form.session_type === 'PHYSICAL' ? form.venue?.trim() || undefined : undefined,
        meeting_url: form.session_type === 'ONLINE' ? form.meeting_url?.trim() || undefined : undefined,
        joining_instructions:
          form.session_type === 'ONLINE' ? form.joining_instructions?.trim() || undefined : undefined,
        xp_reward: Number(form.xp_reward) || 0,
      };
      const saved = editingSession
        ? await adminService.updateSession(editingSession.id, payload)
        : await adminService.createSession(payload);
      setForm(INITIAL_FORM);
      onCreated(saved);
      onClose();
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          `Failed to ${editingSession ? 'update' : 'create'} session. Please check your inputs.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="cyber-card w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 border-cyan-500/40 relative my-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <CalendarPlus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold font-display text-white">
              {editingSession ? 'Edit Event Session' : 'Add New Event Session'}
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              {editingSession
                ? 'Update event schedule, venue, or XP settings'
                : 'Create a physical or online session for Tech Career Week'}
            </p>
          </div>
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
              Session Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., CloudOps - Production Kubernetes Workshop"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description || ''}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Brief overview of what students will learn..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500 font-sans resize-none"
            />
          </div>

          {/* Session Type & XP Reward */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                Session Mode *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['PHYSICAL', 'ONLINE'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, session_type: mode }))}
                    className={`py-2 px-3 rounded-xl text-xs font-mono font-bold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      form.session_type === mode
                        ? mode === 'PHYSICAL'
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {mode === 'PHYSICAL' ? <MapPin className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                    {mode === 'PHYSICAL' ? 'Physical' : 'Online'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                XP Reward *
              </label>
              <div className="relative">
                <Zap className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min={0}
                  max={500}
                  required
                  value={form.xp_reward}
                  onChange={(e) => setForm((p) => ({ ...p, xp_reward: Number(e.target.value) }))}
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>
            </div>
          </div>

          {/* TBA Quick Toggle + Date and Time */}
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-mono font-bold text-slate-200 block">
                Schedule Status: {form.session_date.startsWith('2099-') ? 'To Be Announced (Locked)' : 'Confirmed Date & Time'}
              </span>
              <span className="text-[11px] text-slate-400 font-sans">
                Events with TBA dates keep Attendance &amp; Quizzes locked until you set a real date.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (form.session_date.startsWith('2099-')) {
                  const today = new Date().toISOString().slice(0, 10);
                  setForm((p) => ({ ...p, session_date: today, start_time: '09:00', end_time: '17:00' }));
                } else {
                  setForm((p) => ({ ...p, session_date: '2099-12-01', start_time: '00:00', end_time: '00:00' }));
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold shrink-0 cursor-pointer"
            >
              {form.session_date.startsWith('2099-') ? 'Set Real Date' : 'Set as TBA'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                Date *
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  required
                  value={form.session_date}
                  onChange={(e) => setForm((p) => ({ ...p, session_date: e.target.value }))}
                  className="w-full pl-9 pr-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                Start Time *
              </label>
              <div className="relative">
                <Clock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="time"
                  required
                  value={form.start_time}
                  onChange={(e) => setForm((p) => ({ ...p, start_time: e.target.value }))}
                  className="w-full pl-9 pr-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                End Time *
              </label>
              <div className="relative">
                <Clock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="time"
                  required
                  value={form.end_time}
                  onChange={(e) => setForm((p) => ({ ...p, end_time: e.target.value }))}
                  className="w-full pl-9 pr-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Conditional Venue vs Online Link */}
          {form.session_type === 'PHYSICAL' ? (
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                Venue / Location
              </label>
              <input
                type="text"
                value={form.venue || ''}
                onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))}
                placeholder="e.g., Main Auditorium, Uva Wellassa University"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                  Meeting URL
                </label>
                <input
                  type="url"
                  value={form.meeting_url || ''}
                  onChange={(e) => setForm((p) => ({ ...p, meeting_url: e.target.value }))}
                  placeholder="https://meet.google.com/..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                  Joining Instructions
                </label>
                <input
                  type="text"
                  value={form.joining_instructions || ''}
                  onChange={(e) => setForm((p) => ({ ...p, joining_instructions: e.target.value }))}
                  placeholder="e.g., Join using your university email"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>
            </div>
          )}

          {/* Active & Featured Toggles */}
          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2.5 text-xs font-mono text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
                className="rounded border-slate-700 bg-slate-950 text-cyan-500 focus:ring-cyan-500"
              />
              <span>Publish immediately (visible on Events & Schedule)</span>
            </label>
            <label className="flex items-center gap-2.5 text-xs font-mono text-cyan-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.is_featured)}
                onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))}
                className="rounded border-slate-700 bg-slate-950 text-cyan-500 focus:ring-cyan-500"
              />
              <span>Highlight as Next / Main Event (featured badge on student pages)</span>
            </label>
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
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-slate-950 font-bold text-xs font-mono flex items-center gap-2 cursor-pointer shadow-glow-cyan disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> {editingSession ? 'Saving...' : 'Creating...'}
                </>
              ) : (
                <>
                  <CalendarPlus className="w-4 h-4" /> {editingSession ? 'Save Changes' : 'Create Session'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

