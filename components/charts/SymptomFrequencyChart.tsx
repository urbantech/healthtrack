'use client';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Symptom } from '@/lib/types';

interface Props {
  symptoms: Symptom[];
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="px-3 py-2 rounded-lg text-sm"
      style={{
        background: '#1E2A3A',
        border: '1px solid rgba(255,255,255,0.1)',
        fontFamily: 'var(--font-mono)',
      }}
    >
      <p className="text-[#F9FAFB] capitalize">{label}</p>
      <p style={{ color: '#F59E0B' }}>{payload[0].value} occurrences</p>
    </div>
  );
}

export default function SymptomFrequencyChart({ symptoms }: Props) {
  const counts: Record<string, number> = {};
  symptoms.forEach((s) => {
    counts[s.category] = (counts[s.category] ?? 0) + 1;
  });

  const data = Object.entries(counts).map(([category, count]) => ({ category, count }));

  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 5, right: 5, bottom: 25, left: -20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis
          dataKey="category"
          tick={{ fill: '#9CA3AF', fontSize: 10, fontFamily: 'var(--font-mono)' }}
          axisLine={false}
          tickLine={false}
          angle={-30}
          textAnchor="end"
        />
        <YAxis
          tick={{ fill: '#4B5563', fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
        />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="count" fill="#F59E0B" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
