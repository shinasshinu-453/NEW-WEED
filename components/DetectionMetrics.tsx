import React from 'react';
import { AlertTriangle, Leaf, TrendingUp, Zap } from 'lucide-react';

interface DetectionSummary {
  total_detections: number;
  weeds: number;
  crops: number;
  average_confidence: number;
}

interface DetectionMetricsProps {
  summary: DetectionSummary;
}

export const DetectionMetrics: React.FC<DetectionMetricsProps> = ({ summary }) => {
  const weedPercentage = summary.total_detections > 0 
    ? ((summary.weeds / summary.total_detections) * 100).toFixed(1)
    : 0;

  const confidencePercentage = (summary.average_confidence * 100).toFixed(1);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
        <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
          <TrendingUp size={20} className="text-emerald-600" />
          Detection Summary
        </h3>

        <div className="grid grid-cols-2 gap-4">
          {/* Total Detections */}
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Total Objects</p>
              <Zap size={16} className="text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-blue-900">{summary.total_detections}</p>
            <p className="text-xs text-blue-600 mt-1">objects detected</p>
          </div>

          {/* Weeds */}
          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-4 border border-red-200">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-red-700 uppercase tracking-wide">Weeds</p>
              <AlertTriangle size={16} className="text-red-600" />
            </div>
            <p className="text-2xl font-bold text-red-900">{summary.weeds}</p>
            <p className="text-xs text-red-600 mt-1">{weedPercentage}% of detections</p>
          </div>

          {/* Crops */}
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-green-700 uppercase tracking-wide">Crops</p>
              <Leaf size={16} className="text-green-600" />
            </div>
            <p className="text-2xl font-bold text-green-900">{summary.crops}</p>
            <p className="text-xs text-green-600 mt-1">healthy plants detected</p>
          </div>

          {/* Average Confidence */}
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-purple-700 uppercase tracking-wide">Confidence</p>
              <Zap size={16} className="text-purple-600" />
            </div>
            <p className="text-2xl font-bold text-purple-900">{confidencePercentage}%</p>
            <p className="text-xs text-purple-600 mt-1">average accuracy</p>
          </div>
        </div>
      </div>

      {/* Infestation Level */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
        <h4 className="text-sm font-bold text-slate-800 mb-4">Infestation Level</h4>
        <div className="space-y-3">
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-medium text-slate-700">Weed Coverage</span>
              <span className="text-xs font-bold text-slate-900">{weedPercentage}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  parseFloat(weedPercentage) > 50
                    ? 'bg-red-500'
                    : parseFloat(weedPercentage) > 25
                    ? 'bg-yellow-500'
                    : 'bg-green-500'
                }`}
                style={{ width: `${weedPercentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
        <h4 className="text-sm font-bold text-amber-900 mb-3">Recommendations</h4>
        <ul className="space-y-2 text-xs text-amber-800">
          {summary.weeds > summary.crops ? (
            <li>• High weed density detected - Consider immediate weeding or herbicide application</li>
          ) : (
            <li>• Moderate weed presence - Continue monitoring and plan control measures</li>
          )}
          {summary.average_confidence < 0.7 && (
            <li>• Low detection confidence - Re-capture image with better lighting for accurate results</li>
          )}
          <li>• Regular monitoring recommended for early weed detection</li>
        </ul>
      </div>
    </div>
  );
};
