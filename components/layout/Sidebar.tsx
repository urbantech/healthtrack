'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Pill,
  Activity,
  Heart,
  Sparkles,
  FileText,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/food', label: 'Food & Nutrition', icon: UtensilsCrossed },
  { href: '/supplements', label: 'Supplements', icon: Pill },
  { href: '/symptoms', label: 'Symptoms', icon: Activity },
  { href: '/biometrics', label: 'Biometrics', icon: Heart },
  { href: '/insights', label: 'Insights', icon: Sparkles },
  { href: '/reports', label: 'Reports', icon: FileText },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="flex flex-col w-60 shrink-0 h-screen border-r"
      style={{
        background: '#0D1220',
        borderColor: 'rgba(255,255,255,0.06)',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        <div
          className="flex items-center justify-center w-9 h-9 rounded-lg"
          style={{ background: 'rgba(15,255,212,0.12)', border: '1px solid rgba(15,255,212,0.25)' }}
        >
          <Zap size={18} style={{ color: '#0FFFD4' }} strokeWidth={2.5} />
        </div>
        <span className="font-semibold text-base tracking-tight" style={{ color: '#F9FAFB', fontFamily: 'var(--font-sans)' }}>
          HealthTrack
        </span>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-1 px-3 py-4 flex-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group relative',
                active
                  ? 'text-[#0FFFD4]'
                  : 'text-[#9CA3AF] hover:text-[#F9FAFB] hover:bg-white/5'
              )}
              style={
                active
                  ? {
                      background: 'rgba(15,255,212,0.08)',
                      borderLeft: '2px solid #0FFFD4',
                      paddingLeft: '10px',
                    }
                  : {}
              }
            >
              <Icon size={16} strokeWidth={active ? 2.5 : 2} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom area */}
      <div className="px-4 py-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold"
            style={{ background: 'rgba(15,255,212,0.15)', color: '#0FFFD4' }}
          >
            HT
          </div>
          <div>
            <p className="text-sm font-medium text-[#F9FAFB]">Health User</p>
            <p className="text-xs text-[#4B5563]">Personal Tracker</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
