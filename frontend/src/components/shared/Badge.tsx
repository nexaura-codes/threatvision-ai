import React from 'react';

interface BadgeProps {
  label: string;
  variant?: 'severity' | 'status' | 'type' | 'default';
  value: string;
}

export const Badge: React.FC<BadgeProps> = ({ label, variant = 'default', value }) => {
  const normalizedValue = value.toLowerCase().trim();

  let colors = 'bg-slate-800 text-slate-300 border-slate-700';

  if (variant === 'severity') {
    switch (normalizedValue) {
      case 'critical':
        colors = 'bg-red-500/10 text-red-400 border-red-500/20';
        break;
      case 'high':
        colors = 'bg-orange-500/10 text-orange-400 border-orange-500/20';
        break;
      case 'medium':
        colors = 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
        break;
      case 'low':
        colors = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
        break;
      case 'info':
        colors = 'bg-slate-500/10 text-slate-400 border-slate-500/20';
        break;
    }
  } else if (variant === 'status') {
    switch (normalizedValue) {
      case 'verified_malicious':
        colors = 'bg-red-950/20 text-red-400 border-red-500/30';
        break;
      case 'suspicious':
        colors = 'bg-yellow-950/20 text-yellow-400 border-yellow-500/30';
        break;
      case 'safe':
        colors = 'bg-green-950/20 text-green-400 border-green-500/30';
        break;
      case 'submitted':
        colors = 'bg-blue-950/20 text-blue-400 border-blue-500/30';
        break;
      case 'verifying':
        colors = 'bg-purple-950/20 text-purple-400 border-purple-500/30 animate-pulse';
        break;
      case 'false_positive':
        colors = 'bg-cyan-950/20 text-cyan-400 border-cyan-500/30';
        break;
      case 'duplicate':
        colors = 'bg-zinc-950/20 text-zinc-400 border-zinc-500/30';
        break;
      case 'archived':
        colors = 'bg-slate-950/20 text-slate-500 border-slate-800/30';
        break;
    }
  } else if (variant === 'type') {
    switch (normalizedValue) {
      case 'url':
        colors = 'bg-sky-500/10 text-sky-400 border-sky-500/20';
        break;
      case 'domain':
        colors = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
        break;
      case 'ip':
        colors = 'bg-teal-500/10 text-teal-400 border-teal-500/20';
        break;
      case 'file_hash':
        colors = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
        break;
      case 'email':
        colors = 'bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/20';
        break;
      case 'apk':
        colors = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
        break;
      case 'qr':
        colors = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
        break;
    }
  }

  return (
    <span 
      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase border ${colors}`}
    >
      {label}
    </span>
  );
};
