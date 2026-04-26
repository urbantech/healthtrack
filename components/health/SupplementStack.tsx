import { Supplement, SupplementLog } from '@/lib/types';
import { timeAgo } from '@/lib/utils';

interface Props {
  supplements: (Supplement & { supplement_logs?: SupplementLog[] })[];
}

function AdherenceRing({ pct }: { pct: number }) {
  const size = 48;
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct / 100);
  const color = pct >= 80 ? '#10B981' : pct >= 50 ? '#F59E0B' : '#EF4444';

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={24} cy={24} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={5} />
      <circle
        cx={24}
        cy={24}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={5}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
      />
      <text
        x={24}
        y={24}
        textAnchor="middle"
        dominantBaseline="middle"
        style={{
          transform: 'rotate(90deg)',
          transformOrigin: '24px 24px',
          fill: color,
          fontSize: 9,
          fontFamily: 'var(--font-mono)',
          fontWeight: 500,
        }}
      >
        {pct}%
      </text>
    </svg>
  );
}

const FORM_COLORS: Record<string, string> = {
  capsule: '#3B82F6',
  powder: '#F59E0B',
  liquid: '#38BDF8',
  gummy: '#EC4899',
  tablet: '#8B5CF6',
};

export default function SupplementStack({ supplements }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {supplements.map((sup) => {
        const logs = sup.supplement_logs ?? [];
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const recentLogs = logs.filter((l) => new Date(l.taken_at) > sevenDaysAgo);
        const adherence = Math.round((recentLogs.length / 7) * 100);
        const lastLog = logs.sort((a, b) => new Date(b.taken_at).getTime() - new Date(a.taken_at).getTime())[0];
        const formColor = FORM_COLORS[sup.form] ?? '#6B7280';

        return (
          <div
            key={sup.id}
            className="p-4 rounded-xl flex items-start gap-3"
            style={{ background: '#1E2A3A', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <AdherenceRing pct={Math.min(adherence, 100)} />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-[#F9FAFB] text-sm truncate">{sup.name}</p>
              {sup.brand && <p className="text-xs text-[#4B5563] truncate">{sup.brand}</p>}
              <div className="flex items-center gap-2 mt-1.5">
                <span
                  className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: `${formColor}20`, color: formColor }}
                >
                  {sup.form}
                </span>
                <span className="text-xs text-[#9CA3AF]" style={{ fontFamily: 'var(--font-mono)' }}>
                  {sup.dose_amount}{sup.dose_unit}
                </span>
              </div>
              {lastLog && (
                <p className="text-xs text-[#4B5563] mt-1">Last: {timeAgo(lastLog.taken_at)}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
