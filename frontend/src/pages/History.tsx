import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import HistoryTable from '@/components/HistoryTable';
import * as api from '@/services/api';
import type { HistoryEntry } from '@/types';

interface Props {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

export default function History({ darkMode, toggleDarkMode }: Props) {
  const navigate = useNavigate();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.fetchHistory().then((h) => {
      setHistory(h);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-4xl mx-auto">
      <nav className="flex justify-between items-center mb-8">
        <button onClick={() => navigate('/')} className="flex items-center gap-1 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100">
          <ArrowLeft className="h-5 w-5" /> Back to Dashboard
        </button>
        <button onClick={toggleDarkMode} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
          {darkMode ? <Sun className="h-5 w-5 text-yellow-400" /> : <Moon className="h-5 w-5 text-gray-600" />}
        </button>
      </nav>

      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">Prediction History</h2>
      <HistoryTable history={history} loading={loading} />
    </div>
  );
}
