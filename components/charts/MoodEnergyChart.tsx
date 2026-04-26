'use client';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { MoodCheck } from '@/lib/types';

interface Props {
  data: MoodCheck[];
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="px-3 py-2 rounded-lg text-sm space-y-1"
      style={{
        background: '#1E2A3A',
        border: '1px solid rgba(255,255,255,0.1)',
        fontFamily: 'var(--font-mono)',
      }}
    >
      <p className="text-xs text-[#9CA3AF]">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
}

export default function MoodEnergyChart({ data }: Props) {
  const chartData = data.map((d) => ({
    date: new Date(d.recorded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    mood: d.mood,
    energy: d.energy,
  }));

  return (
    <ResponsiveContainer width="100%" height={160}>
      <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
        <defs>
          <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#0FFFD4" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#0FFFD4" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis
          dataKey="date"
          tick={{ fill: '#4B5563', fontSize: 10, fontFamily: 'var(--font-mono)' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: '#4B5563', fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          domain={[0, 10]}
        />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey="mood"
          name="Mood"
          stroke="#0FFFD4"
          fill="url(#moodGrad)"
          strokeWidth={2}
          dot={false}
        />
        <Line
          type="monotone"
          dataKey="energy"
          name="Energy"
          stroke="#3B82F6"
          strokeWidth={2}
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
