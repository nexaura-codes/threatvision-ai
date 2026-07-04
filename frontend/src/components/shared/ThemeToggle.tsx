import React from 'react';
import { useUiStore } from '../../store/uiStore';
import { Sun, Moon } from 'lucide-react';

export const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useUiStore();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-xl border border-slate-800/60 hover:bg-slate-800/40 text-slate-400 hover:text-white transition-all duration-200"
      title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
    >
      {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
};
