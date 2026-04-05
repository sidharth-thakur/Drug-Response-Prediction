import React from 'react';
import { AlertTriangle, CheckCircle, Shield, Pill } from 'lucide-react';
import type { PredictionResponse, Drug } from '@/types';
import ResponseChart from './ResponseChart';

interface Props {
  result: PredictionResponse;
  drug: Drug | null;
  loading: boolean;
}

const getCategoryColor = (cat: string) => {
  if (cat === 'High Response') return 'from-green-500 to-emerald-600';
  if (cat === 'Moderate Response') return 'from-yellow-500 to-amber-600';
  if (cat === 'Low Response') return 'from-orange-500 to-orange-600';
  return 'from-red-500 to-red-600';
};

const getCategoryBadge = (cat: string) => {
  if (cat === 'High Response') return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
  if (cat === 'Moderate Response') return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
  if (cat === 'Low Response') return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
  return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
};

export default function PredictionResult({ result, drug, loading }: Props) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-accent border-t-transparent" />
        <p className="mt-4 text-gray-600 dark:text-gray-400">Analyzing drug-patient interaction...</p>
      </div>
    );
  }

  const gradient = getCategoryColor(result.response_category);
  const badgeClass = getCategoryBadge(result.response_category);

  return (
    <div className="space-y-6">
      {/* Gauge & Category */}
      <div className="text-center">
        <div className="relative inline-flex items-center justify-center">
          <svg className="w-40 h-40 transform -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="#e5e7eb" strokeWidth="10" className="dark:stroke-gray-700" />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="url(#gaugeGradient)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${result.response_probability * 3.267} ${326.7 - result.response_probability * 3.267}`}
              className="transition-all duration-1000"
            />
            <defs>
              <linearGradient id="gaugegradient" x1="0%" y1="0%" x2="100%">
                <stop offset="0%" className={result.response_probability >= 70 ? 'stop-green' : result.response_probability >= 55 ? 'stop-yellow' : result.response_probability >= 40 ? 'stop-orange' : 'stop-red'}
                  style={{ stopColor: result.response_probability >= 70 ? '#22c55e' : result.response_probability >= 55 ? '#eab308' : result.response_probability >= 40 ? '#f97316' : '#ef4444' }} />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute">
            <span className="text-3xl font-bold text-gray-900 dark:text-gray-100">{result.response_probability}%</span>
          </div>
        </div>
        <p className="mt-3">
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${badgeClass}`}>
            {result.response_category}
          </span>
        </p>
        <p className="text-sm text-gray-500 mt-1">
          Confidence: {(result.confidence * 100).toFixed(1)}%
        </p>
      </div>

      {/* Dosage */}
      <div className="bg-blue-50 dark:bg-blue-900/30 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
        <div className="flex items-start gap-2">
          <Pill className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-blue-900 dark:text-blue-100">Dosage Recommendation</h4>
            <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">{result.dosage_recommendation}</p>
          </div>
        </div>
      </div>

      {/* Warnings */}
      {result.warnings.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/30 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-amber-900 dark:text-amber-100">Warnings</h4>
              <ul className="mt-1 space-y-1">
                {result.warnings.map((w, i) => (
                  <li key={i} className="text-sm text-amber-700 dark:text-amber-300 flex items-start gap-1">
                    <span className="mt-1.5 w-1 h-1 rounded-full bg-amber-500 flex-shrink-0" />
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Feature Importance Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
        <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Top Feature Importance</h4>
        <ResponseChart features={result.feature_importance} />
      </div>

      {/* Drug Info */}
      {drug && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
          <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Drug Information</h4>
          <p className="text-sm text-gray-600 dark:text-gray-400">{drug.mechanism}</p>
          <div className="mt-3">
            <h5 className="text-xs font-semibold text-gray-500 uppercase">Dosage Range</h5>
            <p className="text-sm text-gray-700 dark:text-gray-300">{drug.dosage_range}</p>
          </div>
        </div>
      )}
    </div>
  );
}
