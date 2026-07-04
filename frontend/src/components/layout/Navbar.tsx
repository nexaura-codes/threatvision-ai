import React from 'react';
import { useAuthStore } from '../../store/authStore';
import { useUiStore } from '../../store/uiStore';
import { ThemeToggle } from '../shared/ThemeToggle';
import { NotificationBell } from '../shared/NotificationBell';
import { Shield, Award } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user } = useAuthStore();
  const { sidebarOpen } = useUiStore();

  return (
    <header 
      className={`glass h-16 fixed top-0 right-0 z-30 border-b border-slate-800/40 text-slate-100 flex items-center justify-between px-6 transition-all duration-300
        ${sidebarOpen ? 'left-64' : 'left-20'}
      `}
    >
      {/* Title / Brand Header */}
      <div className="flex items-center gap-2">
        <Shield size={20} className="text-purple-400" />
        <span className="font-bold text-sm tracking-wide text-slate-200 hidden sm:inline-block">
          CyberSentinel Threat Network
        </span>
      </div>

      {/* Right Header items */}
      <div className="flex items-center gap-4">
        {/* User reputation stats */}
        {user && (
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full border border-yellow-500/20 bg-yellow-500/5 text-yellow-500 text-xs font-semibold shadow-sm">
            <Award size={14} />
            <span>Reputation: {user.reputation_score} XP</span>
          </div>
        )}

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Notifications Bell */}
        {user && <NotificationBell />}

        {/* Profile Avatar (Guest / Authenticated) */}
        <div className="flex items-center gap-2 border-l border-slate-800/60 pl-4">
          <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center text-xs font-bold text-white shadow shadow-purple-500/10">
            {user ? user.username.substring(0, 2).toUpperCase() : 'G'}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-medium leading-none text-slate-200">{user ? user.username : 'Guest User'}</p>
            <p className="text-[10px] text-slate-400 leading-none mt-1 capitalize">{user ? user.role.replace('_', ' ') : 'Visitor'}</p>
          </div>
        </div>
      </div>
    </header>
  );
};
