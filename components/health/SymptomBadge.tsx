interface Props {
  severity: number;
  name: string;
}

export default function SymptomBadge({ severity, name }: Props) {
  let bg: string, color: string, label: string;
  if (severity <= 3) {
    bg = 'rgba(16,185,129,0.1)';
    color = '#10B981';
    label = 'Mild';
  } else if (severity <= 6) {
    bg = 'rgba(245,158,11,0.1)';
    color = '#F59E0B';
    label = 'Moderate';
  } else {
    bg = 'rgba(239,68,68,0.1)';
    color = '#EF4444';
    label = 'Severe';
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
      style={{ background: bg, color }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ background: color }}
      />
      {name} · {label} {severity}/10
    </span>
  );
}
