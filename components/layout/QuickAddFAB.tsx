'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X, UtensilsCrossed, Pill, Activity, Droplets, ClipboardList } from 'lucide-react';
import { cn } from '@/lib/utils';

const actions = [
  { icon: UtensilsCrossed, label: 'Log Meal', href: '/food', color: '#3B82F6' },
  { icon: Pill, label: 'Log Supplement', href: '/supplements', color: '#0FFFD4' },
  { icon: Activity, label: 'Log Symptom', href: '/symptoms', color: '#F59E0B' },
  { icon: Droplets, label: 'Log Water', href: '/symptoms?tab=checkin', color: '#38BDF8' },
  { icon: ClipboardList, label: 'Check-in', href: '/symptoms?tab=checkin', color: '#10B981' },
];

export default function QuickAddFAB() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const handleAction = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <div className="fixed bottom-6 right-6 flex flex-col items-end gap-3 no-print z-50">
      {open && (
        <div className="flex flex-col items-end gap-2">
          {actions.map(({ icon: Icon, label, href, color }, i) => (
            <button
              key={label}
              onClick={() => handleAction(href)}
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95"
              style={{
                background: '#1E2A3A',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#F9FAFB',
                animationDelay: `${i * 40}ms`,
                boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
              }}
            >
              <Icon size={14} style={{ color }} />
              {label}
            </button>
          ))}
        </div>
      )}
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          'w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 hover:scale-105 active:scale-95',
          open ? 'rotate-45' : ''
        )}
        style={{
          background: '#0FFFD4',
          color: '#0A0F1E',
          boxShadow: '0 0 24px rgba(15,255,212,0.35)',
        }}
      >
        {open ? <X size={22} strokeWidth={2.5} /> : <Plus size={22} strokeWidth={2.5} />}
      </button>
    </div>
  );
}
