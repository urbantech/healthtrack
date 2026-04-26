'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { AIInsight } from '@/lib/types';
import { timeAgo } from '@/lib/utils';

const TYPE_COLORS: Record<string, string> = {
  correlation: '#3B82F6',
  trend: '#0FFFD4',
  recommendation: '#10B981',
  warning: '#F59E0B',
};

function InsightCard({ insight, onDismiss }: { insight: AIInsight; onDismiss: (id: string) => void }) {
  const color = TYPE_COLORS[insight.type] ?? '#9CA3AF';
  return (
    <div className="p-5 rounded-xl relative" style={{ background: '#1E2A3A', border: '1px solid rgba(255,255,255,0.06)' }}>
      <button
        onClick={() => onDismiss(insight.id)}
        className="absolute top-4 right-4 w-6 h-6 rounded-lg flex items-center justify-center text-[#4B5563] hover:text-[#9CA3AF] hover:bg-white/5 transition-all"
      >
        <X size={14} />
      </button>
      <div className="flex items-center gap-2 mb-3">
        <span
          className="text-xs px-2.5 py-1 rounded-full capitalize font-medium"
          style={{ background: `${color}18`, color }}
        >
          {insight.type}
        </span>
      </div>
      <h3 className="font-semibold text-[#F9FAFB] text-sm mb-2 leading-snug pr-8">{insight.title}</h3>
      <p className="text-xs text-[#9CA3AF] leading-relaxed mb-4">{insight.body}</p>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-[#4B5563]">Confidence</span>
          <span style={{ fontFamily: 'var(--font-mono)', color }}>{Math.round(insight.confidence_score * 100)}%</span>
        </div>
        <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${insight.confidence_score * 100}%`, background: color }} />
        </div>
      </div>
      <p className="text-xs text-[#4B5563] mt-3">{timeAgo(insight.generated_at)}</p>
    </div>
  );
}

export default function InsightsPage() {
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({ biometricDays: 0, mealsLogged: 0, supplementsLogged: 0, symptomsRecorded: 0 });

  useEffect(() => {
    fetch('/api/insights/generate').then((r) => r.json()).then((d) => setInsights(d.insights ?? []));

    const sevenDaysAgo = new Date(); sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    Promise.all([
      supabase.from('daily_biometrics').select('id', { count: 'exact', head: true }),
      supabase.from('meals').select('id', { count: 'exact', head: true }).gte('datetime', sevenDaysAgo.toISOString()),
      supabase.from('supplement_logs').select('id', { count: 'exact', head: true }),
      supabase.from('symptoms').select('id', { count: 'exact', head: true }),
    ]).then(([bio, meals, sups, syms]) => {
      setStats({
        biometricDays: bio.count ?? 0,
        mealsLogged: meals.count ?? 0,
        supplementsLogged: sups.count ?? 0,
        symptomsRecorded: syms.count ?? 0,
      });
    });
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    const res = await fetch('/api/insights/generate', { method: 'POST' });
    const data = await res.json();
    if (data.error && data.error.includes('ANTHROPIC_API_KEY')) {
      setError('Add ANTHROPIC_API_KEY to your environment to enable AI insights.');
    } else if (data.error) {
      setError(data.error);
    }
    setInsights(data.insights ?? []);
    setGenerating(false);
  };

  const handleDismiss = async (id: string) => {
    await supabase.from('ai_insights').update({ dismissed: true }).eq('id', id);
    setInsights((prev) => prev.filter((i) => i.id !== id));
  };

  return (
    <div className="max-w-6xl">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#F9FAFB]">AI Health Insights</h1>
          <p className="text-sm text-[#4B5563] mt-0.5">Powered by Claude — analyzing your data for patterns</p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all hover:opacity-90 disabled:opacity-50"
          style={{ background: '#0FFFD4', color: '#0A0F1E' }}
        >
          <RefreshCw size={15} className={generating ? 'animate-spin' : ''} />
          {generating ? 'Analyzing...' : 'Generate Insights'}
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl text-sm" style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', color: '#F59E0B' }}>
          {error}
        </div>
      )}

      <div className="grid grid-cols-4 gap-6">
        {/* Insights Grid */}
        <div className="col-span-3">
          {insights.length === 0 ? (
            <div className="p-12 rounded-xl text-center" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div className="text-4xl mb-4">✨</div>
              <p className="text-[#9CA3AF] font-medium mb-2">No insights yet</p>
              <p className="text-sm text-[#4B5563]">Add your Anthropic API key and click Generate Insights to see AI-powered health analysis.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {insights.map((insight) => (
                <InsightCard key={insight.id} insight={insight} onDismiss={handleDismiss} />
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Stats */}
        <div className="space-y-4">
          <div className="p-4 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
            <h3 className="text-xs font-semibold text-[#F9FAFB] uppercase tracking-widest mb-4">Data Summary</h3>
            <div className="space-y-3">
              {[
                { label: 'Biometric days', value: stats.biometricDays },
                { label: 'Meals (7 days)', value: stats.mealsLogged },
                { label: 'Supplement logs', value: stats.supplementsLogged },
                { label: 'Symptoms recorded', value: stats.symptomsRecorded },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-xs text-[#9CA3AF]">{label}</span>
                  <span className="text-sm font-medium" style={{ fontFamily: 'var(--font-mono)', color: '#0FFFD4' }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="p-4 rounded-xl" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.15)' }}>
            <p className="text-xs text-[#F59E0B] leading-relaxed">
              Minimum 7 days of data required for best insights.
            </p>
          </div>
          <div className="p-4 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
            <h3 className="text-xs font-semibold text-[#9CA3AF] uppercase tracking-widest mb-3">Legend</h3>
            {Object.entries(TYPE_COLORS).map(([type, color]) => (
              <div key={type} className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 rounded-full" style={{ background: color }} />
                <span className="text-xs text-[#9CA3AF] capitalize">{type}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
