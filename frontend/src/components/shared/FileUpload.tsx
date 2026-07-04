import React, { useState, useRef } from 'react';
import { Upload, FileText, Image as ImageIcon, X } from 'lucide-react';

interface FileUploadProps {
  onFileSelect: (file: File | null) => void;
  accept: string;
  maxSizeMB?: number;
  label?: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  onFileSelect,
  accept,
  maxSizeMB = 5,
  label = 'Drag & drop file here or click to browse'
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const validateFile = (file: File): boolean => {
    setError(null);
    
    // Check file size
    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`File size exceeds limit of ${maxSizeMB}MB.`);
      return false;
    }
    
    return true;
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
        onFileSelect(file);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
        onFileSelect(file);
      }
    }
  };

  const onButtonClick = () => {
    inputRef.current?.click();
  };

  const clearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedFile(null);
    onFileSelect(null);
    setError(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div className="w-full">
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={onButtonClick}
        className={`relative border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center gap-2 group
          ${dragActive 
            ? 'border-purple-500 bg-purple-500/5' 
            : 'border-slate-800 bg-slate-900/40 hover:bg-slate-900/80 hover:border-slate-700'}
        `}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept={accept}
          onChange={handleChange}
        />

        {!selectedFile ? (
          <>
            <div className="p-3 rounded-xl border border-slate-800 bg-slate-900 text-slate-400 group-hover:text-purple-400 group-hover:border-purple-500/20 group-hover:bg-purple-500/5 transition-all duration-300 shadow-inner">
              <Upload size={20} />
            </div>
            <p className="text-sm font-semibold text-slate-300">{label}</p>
            <p className="text-xs text-slate-500">Supports files up to {maxSizeMB}MB</p>
          </>
        ) : (
          <div className="flex items-center gap-3 w-full bg-slate-900 border border-slate-800 p-3 rounded-xl">
            <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400">
              {selectedFile.type.includes('image') ? <ImageIcon size={20} /> : <FileText size={20} />}
            </div>
            <div className="flex-1 text-left overflow-hidden">
              <p className="text-sm font-semibold text-slate-200 truncate">{selectedFile.name}</p>
              <p className="text-xs text-slate-500">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
            </div>
            <button
              onClick={clearFile}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-red-400 transition-colors"
              title="Remove File"
            >
              <X size={16} />
            </button>
          </div>
        )}
      </div>
      
      {error && (
        <p className="text-xs font-semibold text-red-400 mt-2 text-left">{error}</p>
      )}
    </div>
  );
};
