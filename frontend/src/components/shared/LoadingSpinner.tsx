import React from 'react';

interface LoadingSpinnerProps {
  message?: string;
  fullPage?: boolean;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  message = 'Loading data...', 
  fullPage = false 
}) => {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-purple-500 border-t-transparent shadow-lg shadow-purple-500/10"></div>
      <p className="text-sm font-semibold tracking-wider text-slate-400 animate-pulse">{message}</p>
    </div>
  );

  if (fullPage) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 text-slate-100 z-50">
        {content}
      </div>
    );
  }

  return content;
};
