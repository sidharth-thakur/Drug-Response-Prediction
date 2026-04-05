import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { FeatureImportance } from '@/types';

interface Props {
  features: FeatureImportance[];
}

export default function ResponseChart({ features }: Props) {
  const data = features.map((f) => ({
    feature: f.feature.replace('morgan_fp_', 'FP-').replace('n_comorbidities', 'Comorbidities').replace(/_/g, ' '),
    importance: f.importance,
  })).reverse();

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} layout="vertical" margin={{ left: 10, right: 20 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" className="dark:stroke-gray-700" />
        <XAxis type="number" stroke="#9ca3af" fontSize={12} />
        <YAxis type="category" dataKey="feature" stroke="#374151" fontSize={11} width={120} className="dark:stroke-gray-400" />
        <Tooltip
          contentStyle={{
            backgroundColor: '#fff',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '12px',
          }}
        />
        <Bar dataKey="importance" fill="#0d9488" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
