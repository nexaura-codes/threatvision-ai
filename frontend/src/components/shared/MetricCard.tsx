import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  glowColor?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({ 
  title, 
  value, 
  icon: Icon, 
  description, 
  trend,
  glowColor = 'purple'
}) => {
  const glowStyles = {
    purple: 'shadow-purple-500/5 border-purple-500/10 hover:border-purple-500/30',
    green: 'shadow-green-500/5 border-green-500/10 hover:border-green-500/30',
    yellow: 'shadow-yellow-500/5 border-yellow-500/10 hover:border-yellow-500/30',
    blue: 'shadow-blue-500/5 border-blue-500/10 hover:border-blue-500/30',
    red: 'shadow-red-500/5 border-red-500/10 hover:border-red-500/30',
  }[glowColor] || 'shadow-slate-500/5 border-slate-800 hover:border-slate-700';

  const iconColors = {
    purple: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    green: 'text-green-400 bg-green-500/10 border-green-500/20',
    yellow: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
    blue: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    red: 'text-red-400 bg-red-500/10 border-red-500/20',
  }[glowColor] || 'text-slate-400 bg-slate-800';

  return (
    <div 
      className={`glass rounded-2xl p-5 border text-left transition-all duration-300 hover:translate-y-[-2px] shadow-lg ${glowStyles}`}
    >
      <div className="flex justify-between items-start">
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{title}</p>
          <h3 className="text-3xl font-bold text-white mt-2 tracking-tight">{value}</h3>
        </div>
        <div className={`p-2.5 rounded-xl border ${iconColors} shadow-inner`}>
          <Icon size={20} />
        </div>
      </div>
      
      {(description || trend) && (
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-900/60 pt-3">
          {description && (
            <span className="text-xs text-slate-500 truncate">{description}</span>
          )}
          {trend && (
            <span 
              className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0
                ${trend.isPositive 
                  ? 'bg-green-500/10 text-green-400 border border-green-500/10' 
                  : 'bg-red-500/10 text-red-400 border border-red-500/10'}
              `}
            >
              {trend.value}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
