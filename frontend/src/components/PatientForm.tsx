import React from 'react';
import type { PatientData } from '@/types';
import { COMORBIDITIES, VARIANT_OPTIONS } from '@/types';

interface Props {
  patient: PatientData;
  onChange: (updates: Partial<PatientData>) => void;
}

const SliderInput: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}> = ({ label, value, min, max, step = 1, unit = '', onChange }) => (
  <div className="space-y-1">
    <div className="flex justify-between items-center">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
      <span className="text-sm font-semibold text-accent">
        {value}{unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-accent"
    />
    <div className="flex justify-between text-xs text-gray-400">
      <span>{min}{unit}</span>
      <span>{max}{unit}</span>
    </div>
  </div>
);

export default function PatientForm({ patient, onChange }: Props) {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
        Patient Information
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SliderInput
          label="Age"
          value={patient.age}
          min={18}
          max={100}
          unit=" yrs"
          onChange={(v) => onChange({ age: v })}
        />
        <SliderInput
          label="Body Weight"
          value={patient.weight}
          min={30}
          max={200}
          unit=" kg"
          onChange={(v) => onChange({ weight: v })}
        />
        <SliderInput
          label="Kidney Function (GFR)"
          value={patient.gfr}
          min={15}
          max={150}
          unit=""
          onChange={(v) => onChange({ gfr: v })}
        />
        <SliderInput
          label="AST Level"
          value={patient.ast}
          min={5}
          max={200}
          unit=" U/L"
          onChange={(v) => onChange({ ast: v })}
        />
        <SliderInput
          label="ALT Level"
          value={patient.alt}
          min={5}
          max={200}
          unit=" U/L"
          onChange={(v) => onChange({ alt: v })}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            CYP2D6 Variant
          </label>
          <select
            value={patient.cyp2d6_variant}
            onChange={(e) => onChange({ cyp2d6_variant: e.target.value as PatientData['cyp2d6_variant'] })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          >
            {VARIANT_OPTIONS.map((v) => (
              <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1).replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            CYP3A4 Variant
          </label>
          <select
            value={patient.cyp3a4_variant}
            onChange={(e) => onChange({ cyp3a4_variant: e.target.value as PatientData['cyp3a4_variant'] })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          >
            {VARIANT_OPTIONS.map((v) => (
              <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1).replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Comorbidities</label>
        <div className="flex flex-wrap gap-2">
          {COMORBIDITIES.map((c) => (
            <button
              key={c}
              onClick={() => {
                const list = patient.comorbidities.includes(c)
                  ? patient.comorbidities.filter((x) => x !== c)
                  : [...patient.comorbidities, c];
                onChange({ comorbidities: list });
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                patient.comorbidities.includes(c)
                  ? 'bg-accent text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {c.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
