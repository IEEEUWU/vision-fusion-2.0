import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../services/authService';
import {
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Sparkles,
  KeyRound,
  CheckCircle2,
  X,
  Copy,
  Check,
  Eye,
  EyeOff,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Forgot Password Modal State
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login({ email, password });
      navigate(from, { replace: true });
    } catch (err: any) {
      let msg = 'Authentication failed. Please verify your credentials.';
      if (err.response?.data?.detail) {
        if (typeof err.response.data.detail === 'string') {
          msg = err.response.data.detail;
        } else if (Array.isArray(err.response.data.detail)) {
          msg = err.response.data.detail.map((d: any) => d.msg).join(', ');
        }
      } else if (err.message === 'Network Error' || !err.response) {
        msg = 'Backend server is not running or connection was refused.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (demoEmail: string, demoPw: string) => {
    setEmail(demoEmail);
    setPassword(demoPw);
    setError(null);
  };

  const openForgotPasswordModal = () => {
    setForgotEmail(email.trim() || '');
    setForgotStep(1);
    setVerificationCode('');
    setResetToken('');
    setNewPassword('');
    setConfirmPassword('');
    setForgotError(null);
    setForgotSuccess(null);
    setIsForgotModalOpen(true);
  };

  // Step 1: Request reset code
  const handleRequestResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      setForgotError('Please enter your registered email address.');
      return;
    }

    setForgotLoading(true);
    setForgotError(null);

    try {
      const res = await authService.forgotPassword({ email: forgotEmail.trim() });
      setResetToken(res.reset_token);
      setVerificationCode(res.verification_code); // Pre-fill generated code for convenience
      setForgotStep(2);
      setForgotSuccess('A 6-digit verification code has been issued.');
    } catch (err: any) {
      console.error('Forgot password error:', err);
      setForgotError(err.response?.data?.detail || 'Failed to request password reset code.');
    } finally {
      setForgotLoading(false);
    }
  };

  // Step 2: Submit new password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationCode.trim() || verificationCode.trim().length !== 6) {
      setForgotError('Please enter the 6-digit verification code.');
      return;
    }
    if (newPassword.length < 6) {
      setForgotError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setForgotError('Passwords do not match. Please re-check.');
      return;
    }

    setForgotLoading(true);
    setForgotError(null);

    try {
      const res = await authService.resetPassword({
        email: forgotEmail.trim(),
        reset_token: resetToken,
        verification_code: verificationCode.trim(),
        new_password: newPassword,
      });

      // Update login form
      setEmail(forgotEmail.trim());
      setPassword(newPassword);
      setIsForgotModalOpen(false);

      // Show top alert
      setError(null);
      alert(res.message || 'Password successfully reset! You can now log in.');
    } catch (err: any) {
      console.error('Reset password error:', err);
      setForgotError(err.response?.data?.detail || 'Failed to reset password. Please verify the code.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleCopyCode = () => {
    if (verificationCode) {
      navigator.clipboard.writeText(verificationCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-darkest text-slate-100 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-md relative z-10">
        {/* Header Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center space-x-3 group">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center font-bold text-slate-950 font-mono text-xl shadow-glow-cyan group-hover:scale-105 transition-transform">
              VF2
            </div>
            <div className="text-left">
              <span className="font-extrabold text-xl tracking-wider cyber-gradient-text uppercase font-display block">
                Vision Fusion 2.0
              </span>
              <span className="text-xs text-slate-400 font-mono block">
                Tech Career Week • IEEE IAS & WIE UWU
              </span>
            </div>
          </Link>
          <h2 className="mt-6 text-2xl font-bold tracking-tight text-slate-100">
            Access Operative Portal
          </h2>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Log in to manage attendance, quizzes, and character XP
          </p>
        </div>

        {/* Form Card */}
        <div className="cyber-card p-8 border-cyber-border/80 shadow-2xl">
          {error && (
            <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-mono flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase text-slate-300 mb-1.5 tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@uwu.ac.lk"
                  className="w-full bg-cyber-dark/80 border border-cyber-border rounded-lg pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-colors font-mono"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-mono uppercase text-slate-300 tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={openForgotPasswordModal}
                  className="text-xs font-mono text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-cyber-dark/80 border border-cyber-border rounded-lg pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-colors font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full cyber-btn-primary py-3 flex items-center justify-center gap-2 mt-6 text-sm uppercase tracking-wider font-mono font-bold cursor-pointer transition-all"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying Credentials...
                </>
              ) : (
                <>
                  Authenticate <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Demo Logins */}
          <div className="mt-6 pt-6 border-t border-cyber-border/60">
            <span className="block text-[11px] font-mono uppercase text-slate-400 tracking-wider mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Quick Demo Fill:
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickFill('admin@visionfusion.ieee.lk', 'Admin@VF2026!')}
                className="px-2.5 py-1.5 text-left rounded bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-purple-300 text-xs font-mono transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-purple-400" /> Admin
                </div>
                <div className="text-[10px] text-slate-400 truncate">admin@vision...</div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('tharushagimhan01@gmail.com', 'Password123!')}
                className="px-2.5 py-1.5 text-left rounded bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-xs font-mono transition-colors cursor-pointer"
              >
                <div className="font-bold">Student</div>
                <div className="text-[10px] text-slate-400 truncate">tharushagim...</div>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Navigation */}
        <p className="text-center text-xs text-slate-400 mt-6 font-mono">
          Don&apos;t have an operative account?{' '}
          <Link to="/register" className="text-cyan-400 hover:text-cyan-300 underline font-semibold">
            Register here
          </Link>
        </p>
      </div>

      {/* ============================================================== */}
      {/* FORGOT PASSWORD MODAL                                          */}
      {/* ============================================================== */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="cyber-card p-6 md:p-8 w-full max-w-md border-cyan-500/60 relative shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-cyber-border mb-4">
              <div className="flex items-center gap-2.5 text-cyan-300 font-mono text-sm font-bold">
                <KeyRound className="w-4 h-4 text-cyan-400" />
                <span>Reset Operative Password</span>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Error Banner */}
            {forgotError && (
              <div className="mb-4 p-3 rounded-lg bg-red-950/70 border border-red-500/40 text-red-300 text-xs font-mono flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{forgotError}</span>
              </div>
            )}

            {/* Success Banner */}
            {forgotSuccess && forgotStep === 2 && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-mono flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                <span>{forgotSuccess}</span>
              </div>
            )}

            {/* Step Indicator */}
            <div className="flex items-center justify-between mb-5 text-[11px] font-mono">
              <span className={`flex items-center gap-1.5 ${forgotStep === 1 ? 'text-cyan-300 font-bold' : 'text-slate-500'}`}>
                <span className="w-5 h-5 rounded-full border flex items-center justify-center text-[10px] bg-slate-900 border-current">
                  1
                </span>
                Verify Email
              </span>
              <div className="h-px w-10 bg-slate-800" />
              <span className={`flex items-center gap-1.5 ${forgotStep === 2 ? 'text-cyan-300 font-bold' : 'text-slate-500'}`}>
                <span className="w-5 h-5 rounded-full border flex items-center justify-center text-[10px] bg-slate-900 border-current">
                  2
                </span>
                New Password
              </span>
            </div>

            {/* Step 1: Request Code */}
            {forgotStep === 1 && (
              <form onSubmit={handleRequestResetCode} className="space-y-4">
                <p className="text-xs text-slate-300 font-mono leading-relaxed">
                  Enter your registered institutional or student email address. A 6-digit security code will be generated to verify your identity.
                </p>

                <div>
                  <label className="block text-xs font-mono uppercase text-slate-300 mb-1.5">
                    Registered Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="student@uwu.ac.lk"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
                      autoFocus
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsForgotModalOpen(false)}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-slate-950 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {forgotLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Generating Code...
                      </>
                    ) : (
                      <>
                        Issue Verification Code <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* Step 2: Enter Code & New Password */}
            {forgotStep === 2 && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                {/* Instant Verification Code Chip */}
                {verificationCode && (
                  <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-mono text-cyan-400 block tracking-wider">
                        Your Verification Code:
                      </span>
                      <span className="text-xl font-black font-mono tracking-widest text-cyan-300">
                        {verificationCode}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="px-2.5 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-mono flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                )}

                {/* 6-Digit Code Input */}
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-300 mb-1.5">
                    6-Digit Verification Code
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    placeholder="123456"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-center text-lg tracking-[0.4em] font-mono font-bold text-cyan-300 focus:outline-none focus:border-cyan-400"
                  />
                </div>

                {/* New Password */}
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-300 mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-4 pr-10 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-300 mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
                  />
                  {confirmPassword && newPassword !== confirmPassword && (
                    <span className="text-[10px] text-red-400 font-mono block mt-1">
                      Passwords do not match
                    </span>
                  )}
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotStep(1);
                      setForgotError(null);
                    }}
                    className="text-xs font-mono text-slate-400 hover:text-slate-200 underline cursor-pointer"
                  >
                    ← Change Email
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsForgotModalOpen(false)}
                      className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-slate-950 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {forgotLoading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          Set New Password <Check className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
