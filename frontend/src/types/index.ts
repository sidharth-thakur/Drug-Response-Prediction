export interface PatientData {
  age: number;
  weight: number;
  gfr: number;
  ast: number;
  alt: number;
  cyp2d6_variant: 'normal' | 'poor' | 'ultra_rapid';
  cyp3a4_variant: 'normal' | 'poor' | 'ultra_rapid';
  comorbidities: string[];
}

export interface PredictionRequest {
  drug_id: string;
  patient: PatientData;
}

export interface FeatureImportance {
  feature: string;
  importance: number;
}

export interface PredictionResponse {
  drug_name: string;
  response_probability: number;
  response_category: string;
  confidence: number;
  feature_importance: FeatureImportance[];
  dosage_recommendation: string;
  warnings: string[];
  model_version: string;
}

export interface Drug {
  drug_id: string;
  name: string;
  smiles: string;
  drug_class: string;
  mechanism: string;
  side_effects: string[];
  contraindications: string[];
  dosage_range: string;
}

export interface HistoryEntry {
  id: number;
  drug_name: string;
  response_probability: number;
  response_category: string;
  confidence: number;
  dosage_recommendation: string;
  created_at: string | null;
}

export interface ModelMetrics {
  accuracy: number;
  auc_roc: number;
  precision: number;
  recall: number;
  f1_score: number;
  n_samples: number;
  model_version: string;
}

export const COMORBIDITIES = [
  'hypertension', 'diabetes', 'obesity', 'asthma',
  'chronic_kidney_disease', 'liver_disease', 'heart_failure',
  'depression', 'anxiety', 'hyperthyroidism',
] as const;

export const VARIANT_OPTIONS = ['normal', 'poor', 'ultra_rapid'] as const;
