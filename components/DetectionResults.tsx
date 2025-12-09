import React, { useEffect, useRef } from 'react';
import { WeedDetection } from '../services/weedDetectionService';
import { Download, Eye, EyeOff } from 'lucide-react';

interface DetectionResultsProps {
  imageSrc: string;
  detections: WeedDetection[];
  isLoading: boolean;
}

export const DetectionResults: React.FC<DetectionResultsProps> = ({
  imageSrc,
  detections,
  isLoading,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showBoundingBoxes, setShowBoundingBoxes] = React.useState(true);

  useEffect(() => {
    if (!imageSrc || !canvasRef.current) return;

    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current!;
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');

      if (!ctx) return;

      ctx.drawImage(img, 0, 0);

      if (showBoundingBoxes) {
        detections.forEach((detection) => {
          const { bbox, confidence, class: detectionClass } = detection;
          const color = detectionClass === 'weed' ? '#FF0000' : '#00FF00';
          const lineWidth = 2;

          ctx.strokeStyle = color;
          ctx.lineWidth = lineWidth;
          ctx.strokeRect(bbox.x_min, bbox.y_min, bbox.x_max - bbox.x_min, bbox.y_max - bbox.y_min);

          const label = `${detectionClass}: ${(confidence * 100).toFixed(1)}%`;
          const fontSize = 14;
          ctx.font = `${fontSize}px Arial`;
          const textMetrics = ctx.measureText(label);
          const textWidth = textMetrics.width;
          const textHeight = fontSize + 4;

          ctx.fillStyle = color;
          ctx.fillRect(
            bbox.x_min,
            bbox.y_min - textHeight - 4,
            textWidth + 8,
            textHeight + 4
          );

          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(label, bbox.x_min + 4, bbox.y_min - 6);
        });
      }
    };

    img.src = imageSrc;
  }, [imageSrc, detections, showBoundingBoxes]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.href = canvasRef.current.toDataURL('image/png');
    link.download = `weed-detection-${Date.now()}.png`;
    link.click();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">Detection Visualization</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowBoundingBoxes(!showBoundingBoxes)}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600"
              title={showBoundingBoxes ? 'Hide boxes' : 'Show boxes'}
            >
              {showBoundingBoxes ? <Eye size={18} /> : <EyeOff size={18} />}
            </button>
            <button
              onClick={handleDownload}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600 flex items-center gap-2"
            >
              <Download size={18} />
              <span className="text-xs font-medium hidden sm:inline">Download</span>
            </button>
          </div>
        </div>
        <div className="bg-slate-50 p-4 overflow-auto max-h-96">
          {isLoading ? (
            <div className="flex items-center justify-center h-64 text-slate-400">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                <p className="mt-2 text-sm">Processing image...</p>
              </div>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              className="w-full mx-auto rounded-lg"
              style={{ maxHeight: '500px', height: 'auto' }}
            />
          )}
        </div>
      </div>

      {/* Detection List */}
      {detections.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4">
          <h4 className="font-bold text-slate-800 mb-4">Detected Objects ({detections.length})</h4>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {detections.map((detection, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg border ${
                  detection.class === 'weed'
                    ? 'bg-red-50 border-red-200'
                    : 'bg-green-50 border-green-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-800 capitalize">
                      {detection.class}
                    </p>
                    <p className="text-xs text-slate-600">
                      Position: ({Math.round(detection.bbox.x_min)}, {Math.round(detection.bbox.y_min)})
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-bold ${
                        detection.class === 'weed' ? 'text-red-600' : 'text-green-600'
                      }`}
                    >
                      {(detection.confidence * 100).toFixed(1)}%
                    </p>
                    <p className="text-xs text-slate-500">confidence</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
