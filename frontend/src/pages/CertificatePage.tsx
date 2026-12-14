import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { useAuth } from '../contexts/AuthContext';
import { certificateService, type CertificateStatus } from '../services/certificateService';
import confetti from 'canvas-confetti';
import {
  Award,
  Download,
  CheckCircle2,
  Lock,
  Sparkles,
  Shield,
  Loader2,
  Calendar,
  Zap
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const CertificatePage: React.FC = () => {
  const { user } = useAuth();
  const [status, setStatus] = useState<CertificateStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const fetchStatus = async () => {
    try {
      const data = await certificateService.getStatus();
      setStatus(data);
    } catch (err) {
      console.error('Failed to load certificate status', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await certificateService.downloadPdf();
      
      confetti({
        particleCount: 90,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#00f0ff', '#a855f7', '#10b981', '#f59e0b']
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `VisionFusion_Certificate_${user?.full_name?.replace(/\s+/g, '_') || 'Student'}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to download certificate. Ensure you have achieved at least 70% XP (280+ XP).');
    } finally {
      setDownloading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-cyber-darkest text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        {/* Banner */}
        <div className="cyber-card p-6 md:p-8 mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Official Certification Portal
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight mb-2">
              Vision Fusion 2.0 <span className="cyber-gradient-text">Digital Certificate</span>
            </h1>
            <p className="text-slate-400 text-sm font-mono leading-relaxed">
              Awarded jointly by IEEE IAS Student Branch Chapter & IEEE WIE Affinity Group of Uva Wellassa University. Reach at least 70% XP (280+ XP out of 400 XP) across events and quizzes to claim your verified certificate.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="cyber-card p-16 flex flex-col items-center justify-center text-cyan-400">
            <Loader2 className="w-8 h-8 animate-spin mb-3" />
            <span className="font-mono text-xs uppercase tracking-wider text-slate-400">
              Evaluating Certificate Status...
            </span>
          </div>
        ) : status && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Certificate Details & Eligibility Guide (No visual template preview) */}
            <div className="lg:col-span-7 cyber-card p-6 md:p-8 space-y-6 border-cyan-500/30">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-cyber-border">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-wider font-bold mb-1.5">
                    <Shield className="w-4 h-4 text-cyan-400" /> Official Certification Details
                  </div>
                  <h2 className="text-xl md:text-2xl font-extrabold text-slate-100">
                    Vision Fusion 2.0 – Certificate of Achievement
                  </h2>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase border shrink-0 ${
                    status.is_eligible
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-900 text-slate-400 border-slate-700'
                  }`}
                >
                  {status.is_eligible ? 'Unlocked' : 'Locked'}
                </span>
              </div>

              <div className="space-y-4 text-sm text-slate-300 font-sans leading-relaxed">
                <p>
                  This official digital certificate recognizes students who actively participate in{' '}
                  <span className="text-cyan-300 font-semibold">Vision Fusion 2.0 – Tech Career Week</span>{' '}
                  and demonstrate their technical &amp; career readiness across the 4 official sessions.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                    <div className="text-[11px] font-mono uppercase text-cyan-400 font-bold">
                      Issuing Bodies
                    </div>
                    <div className="text-xs text-slate-200 font-semibold">
                      IEEE IAS Student Branch Chapter &amp; IEEE WIE Affinity Group
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      Uva Wellassa University
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                    <div className="text-[11px] font-mono uppercase text-emerald-400 font-bold">
                      Qualification Threshold
                    </div>
                    <div className="text-xs text-slate-200 font-semibold">
                      70%+ Total XP (280+ XP out of 400 XP)
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      Attendance (30 XP) + Quizzes (70 XP) per event
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-cyan-500/5 border border-cyan-500/20 space-y-2 text-xs font-mono text-slate-300">
                  <div className="text-cyan-300 font-bold uppercase tracking-wider text-[11px]">
                    How Certification Works
                  </div>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-300 font-sans">
                    <li>Attend each unlocked session and click <span className="text-cyan-300 font-semibold">I Participated</span> to earn attendance XP.</li>
                    <li>Complete the linked knowledge quiz for each session to earn up to +70 XP per event.</li>
                    <li>Once your total reaches <span className="text-emerald-300 font-semibold">280+ XP</span>, your official PDF certificate unlocks automatically for download here.</li>
                  </ul>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400 border-t border-cyber-border">
                  <span>Recipient: <strong className="text-slate-200">{user.full_name}</strong></span>
                  <span>
                    Certificate ID:{' '}
                    <strong className={status.is_eligible ? 'text-emerald-300' : 'text-slate-400'}>
                      {status.is_eligible && status.certificate_id ? status.certificate_id : 'Issued upon reaching 280 XP'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Eligibility & Download Action Card */}
            <div className="lg:col-span-5 space-y-6">
              <div className="cyber-card p-6">
                <h2 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-400" /> Qualification Progress
                </h2>

                {/* Progress Bar */}
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-slate-300">Overall Progress</span>
                    <span className="text-cyan-400 font-bold">{status.overall_percentage}% / 70.0%</span>
                  </div>
                  <div className="w-full bg-cyber-dark h-3 rounded-full overflow-hidden border border-cyber-border">
                    <div
                      className={`h-full transition-all duration-500 ${
                        status.is_eligible
                          ? 'bg-gradient-to-r from-emerald-500 to-cyan-400 shadow-glow-emerald'
                          : 'bg-gradient-to-r from-amber-500 to-cyan-500'
                      }`}
                      style={{ width: `${Math.min(100, (status.current_xp / 280) * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center text-[11px] font-mono text-slate-500">
                    <span>Current: {status.current_xp} XP</span>
                    <span>Required: {status.threshold_xp} XP (70%)</span>
                  </div>
                </div>

                {/* Status Box */}
                {status.is_eligible ? (
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 space-y-3 mb-6">
                    <div className="flex items-center gap-2 text-xs font-bold font-mono">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      Congratulations! You have qualified for certification.
                    </div>
                    <p className="text-[11px] text-slate-300 font-sans">
                      Your cryptographic IEEE Certificate is ready for immediate download.
                    </p>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-3 mb-6">
                    <div className="flex items-center gap-2 text-xs font-bold font-mono">
                      <Lock className="w-4 h-4 text-amber-400" />
                      Certificate Locked ({Math.max(0, 280 - status.current_xp)} XP needed)
                    </div>
                    <p className="text-[11px] text-slate-300 font-sans">
                      Attend event sessions and take quizzes to reach the 280 XP threshold.
                    </p>
                  </div>
                )}

                {/* Action Button */}
                {status.is_eligible ? (
                  <button
                    onClick={handleDownload}
                    disabled={downloading}
                    className="w-full cyber-btn-primary py-3.5 text-xs font-mono uppercase font-bold flex items-center justify-center gap-2 shadow-glow-cyan"
                  >
                    {downloading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Generating PDF...
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" /> Download Official PDF Certificate
                      </>
                    )}
                  </button>
                ) : (
                  <div className="space-y-2">
                    <Link
                      to="/quizzes"
                      className="w-full cyber-btn-primary py-2.5 text-xs font-mono uppercase font-bold flex items-center justify-center gap-2"
                    >
                      <Zap className="w-4 h-4" /> Earn XP via Quizzes
                    </Link>
                    <Link
                      to="/events"
                      className="w-full cyber-btn-secondary py-2 text-xs font-mono flex items-center justify-center gap-2 text-slate-300"
                    >
                      <Calendar className="w-4 h-4 text-cyan-400" /> View Sessions Agenda
                    </Link>
                  </div>
                )}
              </div>

              {/* Security & Verification Card */}
              <div className="cyber-card p-4 text-xs font-mono text-slate-400 space-y-2">
                <div className="text-slate-200 font-bold flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-cyan-400" /> Tamper-Proof Digital Verification
                </div>
                <p className="text-[11px] leading-relaxed">
                  Every certificate includes a SHA-256 cryptographic verification token and is stored in PostgreSQL. Employers and academic institutions can verify authenticity.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default CertificatePage;
