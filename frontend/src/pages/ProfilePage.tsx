import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../services/authService';
import {
  User,
  Mail,
  GraduationCap,
  Hash,
  Key,
  Save,
  Award,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Sparkles,
  Camera,
  Trash2,
} from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();

  const [fullName, setFullName] = useState('');
  const [university, setUniversity] = useState('');
  const [studentId, setStudentId] = useState('');
  const [profilePicture, setProfilePicture] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setUniversity(user.university || 'Uva Wellassa University');
      setStudentId(user.student_id || '');
      setProfilePicture(user.profile_picture || '');
    }
  }, [user]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setStatusMsg({ type: 'error', text: 'Please select a valid image file (PNG, JPG, WebP).' });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Center-crop to square
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setProfilePicture(dataUrl);
        setStatusMsg(null);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    if (fullName.trim().length < 2) {
      setStatusMsg({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        setStatusMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
        return;
      }
      if (newPassword !== confirmPassword) {
        setStatusMsg({ type: 'error', text: 'New password and confirmation do not match.' });
        return;
      }
      if (!currentPassword) {
        setStatusMsg({ type: 'error', text: 'Please enter your current password to set a new one.' });
        return;
      }
    }

    setSaving(true);
    try {
      await authService.updateProfile({
        full_name: fullName.trim(),
        university: university.trim() || 'Uva Wellassa University',
        student_id: studentId.trim(),
        profile_picture: profilePicture,
        ...(newPassword ? { current_password: currentPassword, new_password: newPassword } : {}),
      });
      await refreshUser();
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStatusMsg({
        type: 'success',
        text: 'Profile updated! Your official certificate details are now up to date.',
      });
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to update profile. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-darkest text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-8">
        {/* Header Banner */}
        <div className="cyber-card p-6 md:p-8 relative overflow-hidden border-cyan-500/30">
          <div className="absolute top-0 right-0 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Operative Profile & Certificate Identity
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight mb-2">
              Maintain Your <span className="cyber-gradient-text">Student Profile</span>
            </h1>
            <p className="text-slate-400 text-xs md:text-sm font-mono leading-relaxed">
              Your Full Name, Student Registration ID, and University shown here are printed directly on your official IEEE Vision Fusion 2.0 digital certificate.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Profile Picture & Certificate Identity Live Preview */}
          <div className="space-y-6">
            <div className="cyber-card p-6 border-cyan-500/30 flex flex-col items-center text-center space-y-4">
              <div className="relative">
                <div className="w-28 h-28 rounded-full overflow-hidden border-2 border-cyan-400/60 bg-slate-900 flex items-center justify-center shadow-glow-cyan">
                  {profilePicture ? (
                    <img
                      src={profilePicture}
                      alt={fullName || 'Profile'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl font-extrabold text-cyan-300 font-mono">
                      {(fullName.trim() || user?.full_name || 'S').charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <label className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-colors">
                  <Camera className="w-3.5 h-3.5" />
                  <span>{profilePicture ? 'Change Photo' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </label>
                {profilePicture && (
                  <button
                    type="button"
                    onClick={() => setProfilePicture('')}
                    className="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-xs font-mono flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>
              <p className="text-[11px] font-mono text-slate-400">
                Click &quot;Save Profile&quot; after uploading to keep your new photo.
              </p>
            </div>

            <div className="cyber-card p-6 border-purple-500/30 space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-purple-300 font-bold">
                <Award className="w-4 h-4 text-purple-400" />
                <span>Operative Summary</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs font-mono">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Full Name:</span>
                  <span className="text-slate-100 font-bold text-right break-words">
                    {fullName.trim() || 'Not set'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Student ID:</span>
                  <span className="text-cyan-300 text-right">{studentId.trim() || 'Not set'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">University:</span>
                  <span className="text-slate-300 text-right">{university.trim() || 'Uva Wellassa University'}</span>
                </div>
                <div className="pt-2 border-t border-slate-800/80 flex justify-between gap-2 text-[11px]">
                  <span className="text-slate-400">Stage: <strong className="text-purple-300">{user?.character_stage || 'The Recruit'}</strong></span>
                  <span className="text-amber-300 font-bold">{user?.total_xp ?? 0} XP</span>
                </div>
              </div>

              <p className="text-[11px] font-mono text-slate-400 leading-relaxed">
                Make sure your name spelling and registration ID are accurate for official event records and certification.
              </p>
            </div>
          </div>

          {/* Right: Profile Edit Form */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="cyber-card p-6 space-y-6">
              {statusMsg && (
                <div
                  className={`p-3.5 rounded-xl border text-xs font-mono flex items-center gap-2.5 ${
                    statusMsg.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-red-500/10 border-red-500/30 text-red-300'
                  }`}
                >
                  {statusMsg.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  )}
                  <span>{statusMsg.text}</span>
                </div>
              )}

              <div className="space-y-4">
                <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-cyan-300 border-b border-cyber-border pb-2">
                  Personal & Certificate Details
                </h2>

                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase mb-1">
                    Full Name (Printed on Certificate) *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Tharusha Gimhan"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase mb-1">
                    Account Email (Read-Only)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-sm text-slate-400 font-mono cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-slate-400 uppercase mb-1">
                      Student Registration ID
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="e.g., UWU/CST/22/045"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white font-mono focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-slate-400 uppercase mb-1">
                      University / Institution
                    </label>
                    <div className="relative">
                      <GraduationCap className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={university}
                        onChange={(e) => setUniversity(e.target.value)}
                        placeholder="Uva Wellassa University"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Optional Password Change */}
              <div className="space-y-4 pt-2">
                <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-purple-300 border-b border-cyber-border pb-2 flex items-center gap-2">
                  <Key className="w-4 h-4 text-purple-400" />
                  <span>Change Password (Optional)</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      Current Password
                    </label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-purple-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 6 chars"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-purple-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-purple-400"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-cyber-border">
                <button
                  type="submit"
                  disabled={saving}
                  className="cyber-btn-primary px-6 py-2.5 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" /> Save Profile
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ProfilePage;

