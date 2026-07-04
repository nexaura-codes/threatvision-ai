import React from 'react';
import { useUiStore } from '../../store/uiStore';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';

interface PageWrapperProps {
  children: React.ReactNode;
  requireAuth?: boolean;
}

export const PageWrapper: React.FC<PageWrapperProps> = ({ children }) => {
  const { sidebarOpen } = useUiStore();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative overflow-x-hidden">
      {/* Cyber Grid Overlay Effect */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 pointer-events-none z-0" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none z-0" />

      <Sidebar />
      <Navbar />

      <main 
        className={`flex-1 pt-16 min-h-screen relative z-10 transition-all duration-300 px-6 py-8
          ${sidebarOpen ? 'pl-64' : 'pl-20'}
        `}
      >
        <div className="max-w-7xl mx-auto space-y-6">
          {children}
        </div>
      </main>
    </div>
  );
};
