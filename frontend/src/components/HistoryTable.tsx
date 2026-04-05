import React, { useState } from 'react';
import { Download, Filter } from 'lucide-react';
import type { HistoryEntry } from '@/types';

interface Props {
  history: HistoryEntry[];
  loading: boolean;
}

const getCategoryBadge = (cat: string) => {
  if (cat?.includes('High')) return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
  if (cat?.includes('Moderate')) return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
  if (cat?.includes('Low')) return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
  return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
};

export default function HistoryTable({ history, loading }: Props) {
  const [filterDrug, setFilterDrug] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const filtered = history.filter((e) => {
    if (filterDrug && !e.drug_name.toLowerCase().includes(filterDrug.toLowerCase())) return false;
    if (filterCategory && e.response_category !== filterCategory) return false;
    return true;
  });

  const exportCSV = () => {
    const headers = ['Drug', 'Response %', 'Category', 'Confidence', 'Dosage', 'Date'];
    const rows = filtered.map((e) => [
      e.drug_name,
      e.response_probability,
      e.response_category,
      e.confidence,
      e.dosage_recommendation,
      e.created_at || 'N/A',
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'drug_response_history.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-accent border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Prediction History ({filtered.length})
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
          >
            <Filter className="h-4 w-4" /> Filters
          </button>
          <button
            onClick={exportCSV}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-accent text-white rounded-lg hover:bg-accent-dark"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="flex gap-4 mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <input
            type="text"
            placeholder="Filter by drug name..."
            value={filterDrug}
            onChange={(e) => setFilterDrug(e.target.value)}
            className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100"
          />
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100"
          >
            <option value="">All Categories</option>
            <option>High Response</option>
            <option>Moderate Response</option>
            <option>Low Response</option>
            <option>Non-Responder</option>
          </select>
        </div>
      )}

      <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-xl">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">Drug</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">Response</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">Category</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">Confidence</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">Date</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((entry) => (
              <tr key={entry.id} className="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{entry.drug_name}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{entry.response_probability}%</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getCategoryBadge(entry.response_category)}`}>
                    {entry.response_category}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{(entry.confidence * 100).toFixed(1)}%</td>
                <td className="px-4 py-3 text-gray-500 text-xs">
                  {entry.created_at ? new Date(entry.created_at).toLocaleDateString() : 'N/A'}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                  No predictions found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
