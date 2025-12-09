import React, { useRef } from 'react';
import { Upload, X } from 'lucide-react';

interface WeedDetectionUploaderProps {
  onImageUpload: (file: File) => void;
  isProcessing: boolean;
}

export const WeedDetectionUploader: React.FC<WeedDetectionUploaderProps> = ({
  onImageUpload,
  isProcessing,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragActive, setIsDragActive] = React.useState(false);

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileSelection(files[0]);
    }
  };

  const handleFileSelection = (file: File) => {
    if (file.type.startsWith('image/')) {
      onImageUpload(file);
    } else {
      alert('Please select a valid image file');
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files;
    if (files && files[0]) {
      handleFileSelection(files[0]);
    }
  };

  return (
    <div
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
        isDragActive
          ? 'border-emerald-500 bg-emerald-50'
          : 'border-slate-300 hover:border-emerald-400 bg-slate-50 hover:bg-emerald-50'
      } ${isProcessing ? 'opacity-50 pointer-events-none' : ''}`}
      onClick={() => fileInputRef.current?.click()}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
        disabled={isProcessing}
      />
      <div className="flex flex-col items-center">
        <Upload className="w-12 h-12 text-emerald-500 mb-3 mx-auto" />
        <h4 className="text-sm font-semibold text-slate-800 mb-1">Upload Field Image</h4>
        <p className="text-xs text-slate-500 mb-3">
          Drag and drop your image or click to browse
        </p>
        <p className="text-xs text-slate-400">
          Supports JPG, PNG, WebP up to 10MB
        </p>
      </div>
    </div>
  );
};
