import React from 'react';

interface ScoreBarProps {
  score: number;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const ScoreBar: React.FC<ScoreBarProps> = ({ 
  score, 
  label, 
  size = 'md',
  showLabel = true
}) => {
  // Normalize score
  const cleanScore = Math.max(0, Math.min(100, score));

  // Determine color scheme
  let color = 'bg-green-500 shadow-green-500/20';
  let textClass = 'text-green-400';
  let trackGlow = 'from-green-950/20 to-green-900/10';

  if (cleanScore >= 75) {
    color = 'bg-red-500 shadow-red-500/20';
    textClass = 'text-red-400';
    trackGlow = 'from-red-950/20 to-red-900/10';
  } else if (cleanScore >= 40) {
    color = 'bg-yellow-500 shadow-yellow-500/20';
    textClass = 'text-yellow-400';
    trackGlow = 'from-yellow-950/20 to-yellow-900/10';
  }

  const barHeights = {
    sm: 'h-1.5',
    md: 'h-2.5',
    lg: 'h-4',
  }[size];

  return (
    <div className="w-full text-left space-y-1.5">
      {showLabel && (
        <div className="flex justify-between items-center text-xs font-semibold">
          <span className="text-slate-400">{label || 'Threat Confidence'}</span>
          <span className={`${textClass} font-mono font-bold`}>{cleanScore.toFixed(0)}%</span>
        </div>
      )}
      
      {/* Track progress container */}
      <div className={`w-full rounded-full bg-slate-900 border border-slate-800/80 overflow-hidden ${barHeights}`}>
        <div 
          className={`h-full rounded-full transition-all duration-500 ease-out bg-gradient-to-r ${color} shadow-lg`}
          style={{ width: `${cleanScore}%` }}
        />
      </div>
    </div>
  );
};
