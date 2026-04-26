'use client';

import { useEffect, useRef } from 'react';

interface Props {
  value: number;
  max?: number;
  label: string;
  color?: string;
  size?: number;
}

export default function MoodRing({ value, max = 10, label, color = '#0FFFD4', size = 80 }: Props) {
  const circleRef = useRef<SVGCircleElement>(null);
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = value / max;

  useEffect(() => {
    if (!circleRef.current) return;
    const offset = circumference * (1 - pct);
    circleRef.current.style.strokeDashoffset = String(offset);
  }, [circumference, pct]);

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={8}
        />
        <circle
          ref={circleRef}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference}
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
        <text
          x={size / 2}
          y={size / 2 + 1}
          textAnchor="middle"
          dominantBaseline="middle"
          style={{
            transform: 'rotate(90deg)',
            transformOrigin: `${size / 2}px ${size / 2}px`,
            fill: color,
            fontSize: size / 4.5,
            fontFamily: 'var(--font-mono)',
            fontWeight: 500,
          }}
        >
          {value}
        </text>
      </svg>
      <span className="text-xs text-[#9CA3AF] text-center">{label}</span>
    </div>
  );
}
