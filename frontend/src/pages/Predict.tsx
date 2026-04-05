import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Pill, User, Brain, Moon, Sun } from 'lucide-react';
import DrugSearch from '@/components/DrugSearch';
import PatientForm from '@/components/PatientForm';
import PredictionResult from '@/components/PredictionResult';
import MoleculeViewer from '@/components/MoleculeViewer';
import * as api from '@/services/api';
import type { Drug, PatientData, PredictionResponse } from '@/types';

interface Props {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

export default function Predict({ darkMode, toggleDarkMode }: Props) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [selectedDrug, setSelectedDrug] = useState<Drug | null>(null);
  const [patient, setPatient] = useState<PatientData>({
    age: 45,
    weight: 70,
    gfr: 90,
    ast: 25,
    alt: 30,
    cyp2d6_variant: 'normal',
    cyp3a4_variant: 'normal',
    comorbidities: [],
  });
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const updatePatient = (updates: Partial<PatientData>) => {
    setPatient((prev) => ({ ...prev, ...updates }));
  };

  const handlePredict = async () => {
    if (!selectedDrug) {
      setError('Please select a drug');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.predict({
        drug_id: selectedDrug.drug_id,
        patient,
      });
      setResult(res);
      setStep(3);
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Prediction failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { num: 1, label: 'Select Drug', icon: Pill },
    { num: 2, label: 'Patient Data', icon: User },
    { num: 3, label: 'Results', icon: Brain },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Nav */}
      <nav className="flex justify-between items-center mb-8">
        <button onClick={() => navigate('/')} className="flex items-center gap-1 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100">
          <ArrowLeft className="h-5 w-5" /> Back
        </button>
        <button onClick={toggleDarkMode} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
          {darkMode ? <Sun className="h-5 w-5 text-yellow-400" /> : <Moon className="h-5 w-5 text-gray-600" />}
        </button>
      </nav>

      {/* Progress */}
      <div className="flex items-center justify-center mb-8">
        {steps.map((s, i) => (
          <React.Fragment key={s.num}>
            <div className="flex flex-col items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                step >= s.num
                  ? 'bg-primary text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-500'
              }`}>
                <s.icon className="h-5 w-5" />
              </div>
              <span className="text-xs mt-1 text-gray-600 dark:text-gray-400">{s.label}</span>
            </div>
            {i < steps.length - 1 && (
              <div className={`w-16 h-0.5 mx-4 mt-0 ${
                step > s.num ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-700'
              }`} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Step Content */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
        {step === 1 && (
          <DrugSearch onSelect={(d) => { setSelectedDrug(d); }} selectedDrug={selectedDrug} />
        )}
        {step === 2 && (
          <PatientForm patient={patient} onChange={updatePatient} />
        )}
        {step === 3 && result && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <PredictionResult result={result} drug={selectedDrug} loading={loading} />
            </div>
            <div>
              {selectedDrug && (
                <MoleculeViewer smiles={selectedDrug.smiles} drugName={selectedDrug.name} />
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg text-sm">
            {error}
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex justify-between mt-4">
        {step > 1 && step < 3 && (
          <button
            onClick={() => setStep(step - 1)}
            className="px-6 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Back
          </button>
        )}
        <div className="ml-auto">
          {step === 1 && selectedDrug && (
            <button
              onClick={() => setStep(2)}
              className="px-6 py-2.5 bg-accent hover:bg-accent-dark text-white font-semibold rounded-xl transition"
            >
              Next: Patient Data
            </button>
          )}
          {step === 2 && (
            <button
              onClick={handlePredict}
              disabled={loading}
              className="px-6 py-2.5 bg-primary hover:bg-primary-light disabled:opacity-50 text-white font-semibold rounded-xl transition flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  Predicting...
                </>
              ) : (
                <>
                  <Brain className="h-5 w-5" /> Predict Response
                </>
              )}
            </button>
          )}
          {step === 3 && (
            <button
              onClick={() => { setStep(1); setResult(null); setSelectedDrug(null); }}
              className="px-6 py-2.5 bg-accent hover:bg-accent-dark text-white font-semibold rounded-xl transition"
            >
              New Prediction
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
