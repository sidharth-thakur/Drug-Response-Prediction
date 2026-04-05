import axios from 'axios';
import type {
  PredictionRequest,
  PredictionResponse,
  Drug,
  HistoryEntry,
  ModelMetrics,
} from '@/types';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

export const predict = async (request: PredictionRequest): Promise<PredictionResponse> => {
  const res = await api.post('/predict', request);
  return res.data;
};

export const fetchDrugs = async (): Promise<Drug[]> => {
  const res = await api.get('/drugs');
  return res.data;
};

export const fetchDrugById = async (drugId: string): Promise<Drug> => {
  const res = await api.get(`/drugs/${drugId}`);
  return res.data;
};

export const searchDrugs = async (query: string): Promise<Drug[]> => {
  const res = await api.post(`/drugs/search?query=${encodeURIComponent(query)}`);
  return res.data;
};

export const fetchHistory = async (
  limit = 50, drug?: string, category?: string
): Promise<HistoryEntry[]> => {
  const params = new URLSearchParams({ limit: String(limit) });
  if (drug) params.append('drug', drug);
  if (category) params.append('category', category);
  const res = await api.get(`/history?${params.toString()}`);
  return res.data;
};

export const fetchModelMetrics = async (): Promise<ModelMetrics> => {
  const res = await api.get('/model/metrics');
  return res.data;
};

export const healthCheck = async () => {
  const res = await api.get('/health');
  return res.data;
};
