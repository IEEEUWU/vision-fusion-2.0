import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-cyber-border bg-cyber-darkest/95 text-slate-400 text-xs font-mono py-12 px-4 mt-auto">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        {/* Col 1: Brand & Affiliation */}
        <div className="space-y-3 md:col-span-2">
          <div className="flex items-center space-x-3">
            <img
              src="/images/logos/vision-fusion-logo.png"
              alt="Vision Fusion 2.0 – Tech Career Week 2026"
              className="h-10 w-auto object-contain"
            />
          </div>
          <p className="text-slate-400 text-xs leading-relaxed max-w-md font-sans">
            A gamified technology career development platform organized by IEEE IAS Student Branch Chapter and IEEE WIE Student Branch Affinity Group of Uva Wellassa University.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="bg-white/95 px-3 py-1.5 rounded-lg border border-cyan-500/30">
              <img
                src="/images/logos/ias-uwu-logo.png"
                alt="IEEE IAS UWU"
                className="h-8 w-auto object-contain"
              />
            </div>
            <div className="bg-white/95 px-3 py-1.5 rounded-lg border border-purple-500/30">
              <img
                src="/images/logos/wie-uwu-logo.png"
                alt="IEEE WIE UWU"
                className="h-8 w-auto object-contain"
              />
            </div>
          </div>
        </div>

        {/* Col 2: Navigation */}
        <div>
          <h3 className="font-bold text-slate-200 uppercase tracking-wider mb-3">
            Quick Navigation
          </h3>
          <ul className="space-y-2">
            <li><Link to="/events" className="hover:text-cyan-400 transition-colors">Event Sessions</Link></li>
            <li><Link to="/quizzes" className="hover:text-cyan-400 transition-colors">Quizzes & Activities</Link></li>
            <li><Link to="/leaderboard" className="hover:text-cyan-400 transition-colors">Live Leaderboard</Link></li>
            <li><Link to="/certificate" className="hover:text-cyan-400 transition-colors">Certificate Portal</Link></li>
          </ul>
        </div>

        {/* Col 3: Gamification Specs */}
        <div>
          <h3 className="font-bold text-slate-200 uppercase tracking-wider mb-3">
            Gamification Rules
          </h3>
          <ul className="space-y-1.5 text-[11px] text-slate-400">
            <li>• 30% XP via Event Participation</li>
            <li>• 70% XP via Quizzes & Challenges</li>
            <li>• 5 Character Stages (25 Official Poses)</li>
            <li>• &ge;70% Overall XP for Certificate (350+ XP)</li>
            <li>• Zero manual admin attendance</li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-6 border-t border-cyber-border/60 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-4">
        <div>
          © 2026 Vision Fusion 2.0. Organized with pride by IEEE IAS & IEEE WIE UWU.
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-emerald-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />

          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

