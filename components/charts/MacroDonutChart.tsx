'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { MacroTotals } from '@/lib/types';

interface Props {
  macros: MacroTotals;
}

const COLORS = ['#3B82F6', '#F59E0B', '#0FFFD4'];

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number }>;
}

function CustomTooltip({ active, payload }: TooltipProps) {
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
      <p style={{ color: '#F9FAFB' }}>
        {payload[0].name}: {payload[0].value}g
      </p>
    </div>
  );
}

export default function MacroDonutChart({ macros }: Props) {
  const data = [
    { name: 'Protein', value: Math.round(macros.protein) },
    { name: 'Carbs', value: Math.round(macros.carbs) },
    { name: 'Fat', value: Math.round(macros.fat) },
  ].filter((d) => d.value > 0);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <ResponsiveContainer width={180} height={180}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={3}
              dataKey="value"
            >
              {data.map((_entry, index) => (
                <Cell key={index} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-medium" style={{ fontFamily: 'var(--font-mono)', color: '#0FFFD4' }}>
            {macros.calories}
          </span>
          <span className="text-xs text-[#4B5563]">kcal</span>
        </div>
      </div>
      <div className="flex gap-4 text-xs">
        {[
          { label: 'Protein', color: '#3B82F6', value: macros.protein },
          { label: 'Carbs', color: '#F59E0B', value: macros.carbs },
          { label: 'Fat', color: '#0FFFD4', value: macros.fat },
        ].map(({ label, color, value }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ background: color }} />
            <span className="text-[#9CA3AF]">{label}</span>
            <span style={{ fontFamily: 'var(--font-mono)', color: '#F9FAFB' }}>{Math.round(value)}g</span>
          </div>
        ))}
      </div>
    </div>
  );
}
