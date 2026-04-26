'use client';

import { Hydration } from '@/lib/types';

interface Props {
  logs: Hydration[];
  totalMl: number;
  goal?: number;
}

const BEVERAGE_COLORS: Record<string, string> = {
  water: '#38BDF8',
  coffee: '#92400E',
  tea: '#78350F',
  juice: '#F59E0B',
  other: '#6B7280',
};

export default function HydrationBar({ logs, totalMl, goal = 2000 }: Props) {
  const pct = Math.min((totalMl / goal) * 100, 100);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span style={{ color: '#9CA3AF' }}>Today</span>
        <span style={{ fontFamily: 'var(--font-mono)', color: '#38BDF8' }}>
          {totalMl}ml
          <span className="text-[#4B5563]"> / {goal}ml</span>
        </span>
      </div>
      <div
        className="relative h-4 rounded-full overflow-hidden"
        style={{ background: 'rgba(255,255,255,0.06)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            background: 'linear-gradient(90deg, #0284C7, #38BDF8)',
          }}
        />
        {/* Segment markers */}
        <div className="absolute inset-0 flex">
          {logs.map((log, i) => {
            const segPct = (log.amount_ml / goal) * 100;
            return (
              <div
                key={log.id}
                title={`${log.beverage}: ${log.amount_ml}ml`}
                className="h-full border-r"
                style={{
                  width: `${segPct}%`,
                  borderColor: 'rgba(0,0,0,0.2)',
                  background: BEVERAGE_COLORS[log.beverage] ?? '#38BDF8',
                  opacity: 0.8,
                }}
              />
            );
          })}
        </div>
      </div>
      <div className="flex items-center justify-between text-xs text-[#4B5563]">
        <span>{Math.round(pct)}% of daily goal</span>
        <span>{Math.max(0, goal - totalMl)}ml remaining</span>
      </div>
    </div>
  );
}
