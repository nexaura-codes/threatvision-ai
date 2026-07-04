import React from 'react';
import { AlertCircle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDestructive?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  isDestructive = false
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
      />
      
      {/* Modal Card */}
      <div className="relative glass border border-slate-800 bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl shadow-black text-left space-y-4">
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-xl border shrink-0
            ${isDestructive 
              ? 'bg-red-500/10 border-red-500/20 text-red-400' 
              : 'bg-purple-500/10 border-purple-500/20 text-purple-400'}
          `}>
            <AlertCircle size={20} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-100">{title}</h3>
            <p className="text-sm text-slate-400 mt-1 leading-relaxed">{message}</p>
          </div>
        </div>
        
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 transition-all duration-200"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-semibold rounded-xl text-white shadow-md transition-all duration-200
              ${isDestructive 
                ? 'bg-gradient-to-r from-red-600 to-rose-500 hover:opacity-90 shadow-red-500/10' 
                : 'bg-gradient-to-r from-purple-600 to-indigo-500 hover:opacity-90 shadow-purple-500/10'}
            `}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
