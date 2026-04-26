import './globals.css';
import type { Metadata } from 'next';
import Sidebar from '@/components/layout/Sidebar';
import TopBar from '@/components/layout/TopBar';
import QuickAddFAB from '@/components/layout/QuickAddFAB';

export const metadata: Metadata = {
  title: 'HealthTrack',
  description: 'Personal health tracking app',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head />
      <body>
        <div className="flex h-screen overflow-hidden" style={{ background: '#0A0F1E' }}>
          <Sidebar />
          <div className="flex flex-col flex-1 overflow-hidden">
            <TopBar />
            <main className="flex-1 overflow-y-auto p-6">
              {children}
            </main>
          </div>
        </div>
        <QuickAddFAB />
      </body>
    </html>
  );
}
