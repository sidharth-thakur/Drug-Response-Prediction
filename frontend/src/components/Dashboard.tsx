import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pill, Users, TrendingUp, ArrowRight, Sun, Moon } from 'lucide-react';
import * as api from '@/services/api';
import type { ModelMetrics, HistoryEntry, Drug } from '@/types';

interface Props {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

export default function Dashboard({ darkMode, toggleDarkMode }: Props) {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [drugCount, setDrugCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.fetchModelMetrics().catch(() => null),
      api.fetchHistory(5).catch(() => []),
      api.fetchDrugs().catch(() => []),
    ]).then(([m, h, d]) => {
      setMetrics(m);
      setHistory(h);
      setDrugCount(d.length);
      setLoading(false);
    });
  }, []);

  return (
    <div>
      {/* Nav */}
      <nav className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-2">
          <Pill className="h-8 w-8 text-accent" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Drug Response AI</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggleDarkMode} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
            {darkMode ? <Sun className="h-5 w-5 text-yellow-400" /> : <Moon className="h-5 w-5 text-gray-600" />}
          </button>
          <button
            onClick={() => navigate('/history')}
            className="text-sm text-accent hover:underline"
          >
            History
          </button>
        </div>
      </nav>

      {/* Hero */}
      <div className="bg-gradient-to-r from-primary to-primary-light dark:from-primary-dark dark:to-primary rounded-2xl p-8 mb-8 text-white">
        <h2 className="text-3xl font-bold mb-2">AI-Powered Drug Response Prediction</h2>
        <p className="text-primary-100 dark:text-gray-300 mb-6 max-w-xl">
          Predict how patients might respond to specific drugs based on molecular structure, pharmacogenomics, and clinical features.
        </p>
        <button
          onClick={() => navigate('/predict')}
          className="inline-flex items-center gap-2 bg-accent hover:bg-accent-dark text-white font-semibold px-6 py-3 rounded-xl transition"
        >
          Start Prediction <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <StatCard
            icon={<Pill className="h-6 w-6 text-accent" />}
            label="Drugs in Database"
            value={drugCount}
          />
          <StatCard
            icon={<Users className="h-6 w-6 text-blue-500" />}
            label="Predictions Made"
            value={history.length > 0 ? `${history.length}+` : '0'}
          />
          <StatCard
            icon={<TrendingUp className="h-6 w-6 text-green-500" />}
            label="Model Accuracy"
            value={metrics ? `${(metrics.accuracy * 100).toFixed(1)}%` : 'N/A'}
          />
        </div>
      )}

      {/* Recent Predictions */}
      {!loading && history.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">Recent Predictions</h3>
            <button onClick={() => navigate('/history')} className="text-sm text-accent hover:underline">
              View All
            </button>
          </div>
          <div className="space-y-2">
            {history.map((h) => (
              <div key={h.id} className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                <span className="font-medium text-gray-900 dark:text-gray-100">{h.drug_name}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">{h.response_probability}%</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    h.response_category.includes('High') ? 'bg-green-100 text-green-800' :
                    h.response_category.includes('Moderate') ? 'bg-yellow-100 text-yellow-800' :
                    h.response_category.includes('Low') ? 'bg-orange-100 text-orange-800' :
                    'bg-red-100 text-red-800'
                  }`}>{h.response_category}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">{value}</p>
        </div>
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-xl">{icon}</div>
      </div>
    </div>
  );
}
