import React, { useState, useRef, useEffect } from 'react';
import { Search, Pill } from 'lucide-react';
import { fetchDrugs, searchDrugs } from '@/services/api';
import type { Drug } from '@/types';

interface Props {
  onSelect: (drug: Drug) => void;
  selectedDrug: Drug | null;
}

export default function DrugSearch({ onSelect, selectedDrug }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Drug[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    fetchDrugs().then(setResults).catch(() => {});
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearch = (value: string) => {
    setQuery(value);
    setShowDropdown(true);
    if (timer.current) clearTimeout(timer.current);
    if (!value.trim()) {
      fetchDrugs().then(setResults).catch(() => {});
      return;
    }
    setLoading(true);
    timer.current = setTimeout(() => {
      searchDrugs(value).then((r) => {
        setResults(r);
        setLoading(false);
      }).catch(() => {
        fetchDrugs().then(setResults).catch(() => {});
        setLoading(false);
      });
    }, 300);
  };

  return (
    <div ref={ref} className="relative">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        Select a Drug
      </label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => setShowDropdown(true)}
          placeholder="Search by name, class..."
          className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
        />
      </div>

      {showDropdown && results.length > 0 && (
        <div className="absolute z-50 mt-2 w-full bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 max-h-64 overflow-y-auto">
          {results.map((drug) => (
            <button
              key={drug.drug_id}
              onClick={() => {
                onSelect(drug);
                setQuery(drug.name);
                setShowDropdown(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition ${
                selectedDrug?.drug_id === drug.drug_id
                  ? 'bg-accent/10 border-l-4 border-accent'
                  : ''
              }`}
            >
              <Pill className="h-5 w-5 text-accent flex-shrink-0" />
              <div className="text-left">
                <div className="font-medium text-gray-900 dark:text-gray-100">{drug.name}</div>
                <div className="text-xs text-gray-500">{drug.drug_class}</div>
              </div>
            </button>
          ))}
        </div>
      )}
      {loading && <p className="text-sm text-gray-500 mt-1">Searching...</p>}
    </div>
  );
}
