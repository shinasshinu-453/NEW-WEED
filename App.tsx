import React, { useState, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { ImageUploader } from './components/ImageUploader';
import { ResultsOverlay } from './components/ResultsOverlay';
import { MetricsPanel } from './components/MetricsPanel';
import { analyzeImage } from './services/geminiService';
import { AnalysisResult } from './types';
import { Sprout, AlertCircle, Key, Loader2, BarChart3, Flower } from 'lucide-react';

const App: React.FC = () => {
  const [apiKey, setApiKey] = useState<string>('');
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [cropType, setCropType] = useState<string>('Wheat');

  // Helper to convert file to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleImageUpload = useCallback(async (file: File) => {
    try {
      setIsProcessing(true);
      setError(null);
      setResult(null);

      // 1. Preview
      const base64 = await fileToBase64(file);
      setImageSrc(base64);

      // 2. Prepare for API (strip header)
      const base64Data = base64.split(',')[1];
      const mimeType = file.type;

      // 3. Call Gemini
      const data = await analyzeImage(
        apiKey || process.env.API_KEY || '', 
        base64Data, 
        mimeType,
        cropType
      );
      
      // 4. Set Results
      setResult(data);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to analyze image. Ensure API Key is valid.");
    } finally {
      setIsProcessing(false);
    }
  }, [apiKey, cropType]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="bg-emerald-600 p-2 rounded-lg text-white">
              <Sprout size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">AgriVision</h1>
              <p className="text-xs text-slate-500 hidden sm:block">PD-YOLO Implementation via Gemini</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="relative hidden md:block">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Key size={14} />
              </div>
              <input
                type="password"
                placeholder="Enter Gemini API Key"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="pl-9 pr-4 py-1.5 border border-slate-300 rounded-md text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none w-64"
              />
            </div>
            <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="text-xs text-emerald-600 hover:text-emerald-700 font-medium">
              Get Key
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        
        {/* Intro / Context from Paper */}
        <div className="mb-8 p-6 bg-emerald-900 rounded-2xl text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <BarChart3 size={128} />
          </div>
          <h2 className="text-2xl font-bold mb-2">Multi-Scale Feature Fusion Weed Detection</h2>
          <p className="text-emerald-100 max-w-2xl text-sm leading-relaxed">
            This system implements the core concepts of the <strong>PD-YOLO research paper</strong>. 
            Instead of a custom CNN, we utilize <strong>Gemini 2.5 Flash</strong> to perform "Feature Filtering" (FFAM) 
            and "Hierarchical Fusion" (HARFM) via advanced multimodal reasoning. It excels at detecting 
            small seedlings and occluded weeds in complex agricultural environments.
          </p>
        </div>

        {/* Input Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Controls & Upload */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-lg font-bold text-slate-800 mb-4">Input Data</h3>
              
              <div className="mb-6">
                <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  <Flower size={16} className="text-emerald-500" />
                  Target Crop
                </label>
                <input 
                  type="text" 
                  value={cropType}
                  onChange={(e) => setCropType(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                  placeholder="e.g. Cotton, Wheat, Corn"
                />
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  Specifying the crop helps the model separate <strong>{cropType || 'Crop'}</strong> from weeds using morphology and row alignment logic.
                </p>
              </div>

              <ImageUploader onImageUpload={handleImageUpload} isProcessing={isProcessing} />
              
              {/* Mobile API Key Input */}
              <div className="mt-6 md:hidden">
                <label className="block text-xs font-semibold text-slate-500 mb-2">API KEY</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                  placeholder="Paste Key Here"
                />
              </div>
            </div>

            {/* Processing Status */}
            {isProcessing && (
              <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-center space-x-3 text-blue-700 animate-pulse">
                <Loader2 className="animate-spin" size={20} />
                <span className="text-sm font-medium">Applying PF-FPN Logic...</span>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-start space-x-3 text-red-700">
                <AlertCircle size={20} className="mt-0.5 flex-shrink-0" />
                <span className="text-sm">{error}</span>
              </div>
            )}
          </div>

          {/* Right Column: Visualization & Metrics */}
          <div className="lg:col-span-8">
            {imageSrc ? (
              <div className="space-y-6">
                {result && <MetricsPanel result={result} />}
                <ResultsOverlay imageSrc={imageSrc} result={result} />
              </div>
            ) : (
              <div className="h-96 bg-slate-100 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400">
                <Sprout size={48} className="mb-4 opacity-50" />
                <p>No image analyzed yet</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;