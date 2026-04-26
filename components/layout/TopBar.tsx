'use client';

import { useState, useEffect } from 'react';
import { Calendar, Bell } from 'lucide-react';

export default function TopBar() {
  const [dateStr, setDateStr] = useState('');

  useEffect(() => {
    const now = new Date();
    setDateStr(
      now.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    );
  }, []);

  return (
    <header
      className="flex items-center justify-between px-6 py-4 border-b shrink-0"
      style={{
        background: '#0D1220',
        borderColor: 'rgba(255,255,255,0.06)',
        minHeight: '64px',
      }}
    >
      <div className="flex items-center gap-2 text-[#9CA3AF]">
        <Calendar size={14} />
        <span className="text-sm" style={{ fontFamily: 'var(--font-mono)' }}>
          {dateStr}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <button
          className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5"
          style={{ color: '#4B5563' }}
        >
          <Bell size={16} />
        </button>
      </div>
    </header>
  );
}
