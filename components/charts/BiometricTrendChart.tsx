'use client';

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { DailyBiometric } from '@/lib/types';

interface Props {
  data: DailyBiometric[];
  metric: keyof DailyBiometric;
  color?: string;
  label?: string;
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
        color: '#F9FAFB',
      }}
    >
      <p className="text-xs text-[#9CA3AF] mb-0.5">{label}</p>
      <p style={{ color: '#0FFFD4' }}>{payload[0]?.value?.toFixed(1)}</p>
    </div>
  );
}

export default function BiometricTrendChart({ data, metric, color = '#0FFFD4' }: Props) {
  const chartData = data
    .filter((d) => d[metric] !== null)
    .map((d) => ({
      date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: d[metric] as number,
    }));

  return (
    <ResponsiveContainer width="100%" height={120}>
      <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis
          dataKey="date"
          tick={{ fill: '#4B5563', fontSize: 10, fontFamily: 'var(--font-mono)' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: '#4B5563', fontSize: 10, fontFamily: 'var(--font-mono)' }}
          axisLine={false}
          tickLine={false}
          domain={['auto', 'auto']}
        />
        <Tooltip content={<CustomTooltip />} />
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={{ fill: color, r: 3, strokeWidth: 0 }}
          activeDot={{ r: 5, strokeWidth: 0 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
