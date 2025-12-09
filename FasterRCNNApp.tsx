import React, { useState, useCallback, useEffect } from 'react';
import { WeedDetectionUploader } from './components/WeedDetectionUploader';
import { DetectionResults } from './components/DetectionResults';
import { DetectionMetrics } from './components/DetectionMetrics';
import {
  detectWeeds,
  healthCheck,
  getModelInfo,
  WeedDetection,
  DetectionResponse,
} from './services/weedDetectionService';
import { AlertCircle, CheckCircle2, Loader2, Network, Cpu } from 'lucide-react';

interface ModelInfo {
  model: string;
  num_classes: number;
  classes: string[];
  confidence_threshold: number;
  nms_threshold: number;
  device: string;
}

const FasterRCNNApp: React.FC = () => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [detections, setDetections] = useState<WeedDetection[]>([]);
  const [summary, setSummary] = useState<DetectionResponse['summary'] | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverStatus, setServerStatus] = useState<'checking' | 'connected' | 'disconnected'>('checking');
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);

  useEffect(() => {
    checkServerStatus();
    const interval = setInterval(checkServerStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkServerStatus = async () => {
    try {
      await healthCheck();
      setServerStatus('connected');
    } catch {
      setServerStatus('disconnected');
    }
  };

  const loadModelInfo = async () => {
    try {
      const info = await getModelInfo();
      setModelInfo(info);
    } catch (err) {
      console.error('Failed to load model info:', err);
    }
  };

  const handleImageUpload = useCallback(async (file: File) => {
    try {
      setIsProcessing(true);
      setError(null);
      setDetections([]);
      setSummary(null);

      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = e.target?.result as string;
        setImageSrc(base64);

        try {
          const result = await detectWeeds(file);
          setDetections(result.detections);
          setSummary(result.summary);

          if (!modelInfo) {
            await loadModelInfo();
          }
        } catch (err: any) {
          setError(err.message || 'Failed to detect weeds');
          setDetections([]);
          setSummary(null);
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setError(err.message || 'Failed to process image');
    } finally {
      setIsProcessing(false);
    }
  }, [modelInfo]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 p-2 rounded-lg text-white shadow-lg">
              <Cpu size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-emerald-700 bg-clip-text text-transparent">
                WeedVision
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                Faster R-CNN Weed Detection
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {modelInfo && (
              <div className="text-xs hidden md:block bg-slate-50 px-3 py-1 rounded-lg border border-slate-200">
                <p className="text-slate-600">
                  <strong>Model:</strong> {modelInfo.model}
                </p>
                <p className="text-slate-600">
                  <strong>Device:</strong> {modelInfo.device.toUpperCase()}
                </p>
              </div>
            )}

            <div
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium text-sm ${
                serverStatus === 'connected'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : serverStatus === 'disconnected'
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'
              }`}
            >
              {serverStatus === 'checking' && (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  <span>Checking...</span>
                </>
              )}
              {serverStatus === 'connected' && (
                <>
                  <CheckCircle2 size={16} />
                  <span>API Ready</span>
                </>
              )}
              {serverStatus === 'disconnected' && (
                <>
                  <AlertCircle size={16} />
                  <span>API Offline</span>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {serverStatus === 'disconnected' && (
          <div className="mb-8 p-6 bg-red-50 rounded-xl border border-red-200 flex items-start space-x-3">
            <Network className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <h3 className="font-semibold text-red-900 mb-1">Backend Not Connected</h3>
              <p className="text-sm text-red-700">
                Please ensure the FastAPI server is running. Start it with: <code className="bg-red-100 px-2 py-1 rounded">python app.py</code>
              </p>
            </div>
          </div>
        )}

        <div className="mb-8 p-6 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <Cpu size={128} />
          </div>
          <h2 className="text-2xl font-bold mb-2 relative z-10">Faster R-CNN Weed Detection</h2>
          <p className="text-emerald-100 max-w-2xl text-sm leading-relaxed relative z-10">
            Advanced deep learning model for precise weed and crop detection in agricultural fields.
            Upload a field image to detect weeds, analyze infestation levels, and get actionable insights.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
              <h3 className="text-lg font-bold text-slate-800 mb-4">Upload Image</h3>
              <WeedDetectionUploader onImageUpload={handleImageUpload} isProcessing={isProcessing} />

              {isProcessing && (
                <div className="mt-4 bg-blue-50 border border-blue-100 p-4 rounded-lg flex items-center space-x-3 text-blue-700">
                  <Loader2 className="animate-spin" size={20} />
                  <span className="text-sm font-medium">Detecting weeds...</span>
                </div>
              )}

              {error && (
                <div className="mt-4 bg-red-50 border border-red-100 p-4 rounded-lg flex items-start space-x-3 text-red-700">
                  <AlertCircle size={20} className="mt-0.5 flex-shrink-0" />
                  <span className="text-sm">{error}</span>
                </div>
              )}
            </div>

            {summary && (
              <DetectionMetrics summary={summary} />
            )}
          </div>

          <div className="lg:col-span-8">
            {imageSrc ? (
              <DetectionResults
                imageSrc={imageSrc}
                detections={detections}
                isLoading={isProcessing}
              />
            ) : (
              <div className="h-96 bg-white rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 shadow-sm">
                <Cpu size={48} className="mb-4 opacity-30" />
                <p className="font-medium">No image uploaded yet</p>
                <p className="text-sm">Upload an image to begin detection</p>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center text-xs text-slate-500">
          <p>
            WeedVision © 2024 | Powered by Faster R-CNN with PyTorch |{' '}
            <a href="http://localhost:8000/docs" target="_blank" rel="noreferrer" className="text-emerald-600 hover:text-emerald-700 font-medium">
              API Documentation
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
};

export default FasterRCNNApp;
