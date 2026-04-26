'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Minus, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import MoodEnergyChart from '@/components/charts/MoodEnergyChart';
import SupplementStack from '@/components/health/SupplementStack';
import SymptomBadge from '@/components/health/SymptomBadge';
import { DailyBiometric, Meal, MealItem, Supplement, SupplementLog, Symptom, MoodCheck, AIInsight } from '@/lib/types';
import { timeAgo, isToday } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  trend?: 'up' | 'down' | 'flat';
  accentColor?: string;
}

function StatCard({ label, value, sub, trend, accentColor = '#0FFFD4' }: StatCardProps) {
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  return (
    <div className="p-5 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
      <p className="text-xs text-[#9CA3AF] mb-2">{label}</p>
      <p className="text-3xl font-medium mb-1" style={{ fontFamily: 'var(--font-mono)', color: accentColor }}>
        {value}
      </p>
      {sub && (
        <div className="flex items-center gap-1 text-xs text-[#4B5563]">
          {trend && <TrendIcon size={12} />}
          {sub}
        </div>
      )}
    </div>
  );
}

function InsightCard({ insight, onDismiss }: { insight: AIInsight; onDismiss: (id: string) => void }) {
  const typeColors: Record<string, string> = {
    correlation: '#3B82F6',
    trend: '#0FFFD4',
    recommendation: '#10B981',
    warning: '#F59E0B',
  };
  const color = typeColors[insight.type] ?? '#9CA3AF';
  return (
    <div className="p-4 rounded-xl relative" style={{ background: '#1E2A3A', border: '1px solid rgba(255,255,255,0.06)' }}>
      <button
        onClick={() => onDismiss(insight.id)}
        className="absolute top-3 right-3 w-5 h-5 rounded flex items-center justify-center text-[#4B5563] hover:text-[#9CA3AF] transition-colors"
      >
        ×
      </button>
      <span
        className="inline-block text-xs px-2 py-0.5 rounded-full mb-2 capitalize"
        style={{ background: `${color}18`, color }}
      >
        {insight.type}
      </span>
      <p className="font-semibold text-[#F9FAFB] text-sm mb-1">{insight.title}</p>
      <p className="text-xs text-[#9CA3AF] leading-relaxed mb-3">{insight.body}</p>
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-[#4B5563]">
          <span>Confidence</span>
          <span style={{ fontFamily: 'var(--font-mono)' }}>{Math.round(insight.confidence_score * 100)}%</span>
        </div>
        <div className="h-1 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
          <div
            className="h-full rounded-full"
            style={{ width: `${insight.confidence_score * 100}%`, background: color }}
          />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [biometrics, setBiometrics] = useState<DailyBiometric[]>([]);
  const [meals, setMeals] = useState<(Meal & { meal_items: MealItem[] })[]>([]);
  const [supplements, setSupplements] = useState<(Supplement & { supplement_logs: SupplementLog[] })[]>([]);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [moods, setMoods] = useState<MoodCheck[]>([]);
  const [waterMl, setWaterMl] = useState(0);
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [generatingInsights, setGeneratingInsights] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAll() {
      const [bioRes, mealRes, supRes, symRes, moodRes, hydRes, insRes] = await Promise.all([
        fetch('/api/biometrics/log'),
        fetch('/api/food/log'),
        fetch('/api/supplements/log'),
        fetch('/api/symptoms/log'),
        fetch('/api/mood/log'),
        fetch('/api/hydration/log'),
        fetch('/api/insights/generate'),
      ]);
      const [bio, meal, sup, sym, mood, hyd, ins] = await Promise.all([
        bioRes.json(),
        mealRes.json(),
        supRes.json(),
        symRes.json(),
        moodRes.json(),
        hydRes.json(),
        insRes.json(),
      ]);
      setBiometrics(bio ?? []);
      setMeals(meal ?? []);
      setSupplements(sup ?? []);
      setSymptoms(sym ?? []);
      setMoods(mood ?? []);
      setWaterMl(hyd?.totalMl ?? 0);
      setInsights(ins?.insights ?? []);
      setLoading(false);
    }
    fetchAll();
  }, []);

  const todayMeals = meals.filter((m) => isToday(m.datetime));
  const todayCalories = todayMeals.reduce((sum, m) => {
    return sum + (m.meal_items ?? []).reduce((s, i) => s + i.calories, 0);
  }, 0);

  const todaySymptoms = symptoms.filter((s) => isToday(s.onset_time));

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const supsTakenToday = supplements.reduce((count, sup) => {
    const takenToday = (sup.supplement_logs ?? []).some(
      (l) => new Date(l.taken_at) >= today && new Date(l.taken_at) < tomorrow
    );
    return takenToday ? count + 1 : count;
  }, 0);

  const recentBio = biometrics.slice(-14);
  const bioChartData = recentBio.map((b) => ({
    date: new Date(b.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    weight: b.weight,
    heartRate: b.heart_rate,
    systolic: b.bp_systolic,
  }));

  const recentSymptoms = symptoms.slice(0, 5);
  const recentMoods = moods.slice(-7);

  const handleRefreshInsights = async () => {
    setGeneratingInsights(true);
    const res = await fetch('/api/insights/generate', { method: 'POST' });
    const data = await res.json();
    setInsights(data.insights ?? []);
    setGeneratingInsights(false);
  };

  const handleDismissInsight = async (id: string) => {
    const { supabase } = await import('@/lib/supabase');
    await supabase.from('ai_insights').update({ dismissed: true }).eq('id', id);
    setInsights((prev) => prev.filter((i) => i.id !== id));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-[#9CA3AF] text-sm">Loading health data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-semibold text-[#F9FAFB] mb-1">Dashboard</h1>
        <p className="text-sm text-[#4B5563]">Your health overview at a glance</p>
      </div>

      {/* Row 1: Stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Calories Today" value={todayCalories} sub="kcal consumed" trend="flat" />
        <StatCard
          label="Supplements Taken"
          value={`${supsTakenToday}/${supplements.length}`}
          sub="today"
          trend={supsTakenToday === supplements.length ? 'up' : 'flat'}
          accentColor="#3B82F6"
        />
        <StatCard
          label="Water Intake"
          value={`${waterMl}ml`}
          sub={`${Math.max(0, 2000 - waterMl)}ml remaining`}
          accentColor="#38BDF8"
        />
        <StatCard
          label="Symptoms Logged"
          value={todaySymptoms.length}
          sub="today"
          accentColor={todaySymptoms.length > 3 ? '#EF4444' : '#10B981'}
        />
      </div>

      {/* Row 2: Biometric Sparklines */}
      <div className="p-5 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
        <h2 className="text-sm font-semibold text-[#F9FAFB] mb-4">Biometric Trends (14 days)</h2>
        <ResponsiveContainer width="100%" height={140}>
          <LineChart data={bioChartData} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis
              dataKey="date"
              tick={{ fill: '#4B5563', fontSize: 10, fontFamily: 'var(--font-mono)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis tick={{ fill: '#4B5563', fontSize: 10 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
            <Tooltip
              contentStyle={{
                background: '#1E2A3A',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                color: '#F9FAFB',
              }}
            />
            <Line type="monotone" dataKey="weight" name="Weight (lbs)" stroke="#0FFFD4" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="heartRate" name="Heart Rate" stroke="#3B82F6" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="systolic" name="BP Systolic" stroke="#F59E0B" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
        <div className="flex gap-6 mt-3 text-xs">
          {[
            { label: 'Weight', color: '#0FFFD4' },
            { label: 'Heart Rate', color: '#3B82F6' },
            { label: 'BP Systolic', color: '#F59E0B' },
          ].map(({ label, color }) => (
            <div key={label} className="flex items-center gap-1.5">
              <div className="w-3 h-0.5 rounded" style={{ background: color }} />
              <span className="text-[#9CA3AF]">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Row 3: Mood & Supplement Adherence */}
      <div className="grid grid-cols-2 gap-4">
        <div className="p-5 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h2 className="text-sm font-semibold text-[#F9FAFB] mb-4">Mood & Energy (7 days)</h2>
          <MoodEnergyChart data={recentMoods} />
          <div className="flex gap-5 mt-3 text-xs">
            {[{ label: 'Mood', color: '#0FFFD4' }, { label: 'Energy', color: '#3B82F6' }].map(({ label, color }) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className="w-3 h-0.5 rounded" style={{ background: color }} />
                <span className="text-[#9CA3AF]">{label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="p-5 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h2 className="text-sm font-semibold text-[#F9FAFB] mb-4">Supplement Stack</h2>
          <SupplementStack supplements={supplements} />
        </div>
      </div>

      {/* Row 4: AI Insights */}
      <div className="p-5 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[#F9FAFB]">AI Health Insights</h2>
          <button
            onClick={handleRefreshInsights}
            disabled={generatingInsights}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:opacity-80 disabled:opacity-50"
            style={{ background: 'rgba(15,255,212,0.1)', color: '#0FFFD4', border: '1px solid rgba(15,255,212,0.2)' }}
          >
            <RefreshCw size={12} className={generatingInsights ? 'animate-spin' : ''} />
            {generatingInsights ? 'Analyzing...' : 'Refresh Insights'}
          </button>
        </div>
        {insights.length === 0 ? (
          <p className="text-[#4B5563] text-sm py-4 text-center">
            No insights yet. Add your Anthropic API key and click Refresh Insights.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {insights.map((ins) => (
              <InsightCard key={ins.id} insight={ins} onDismiss={handleDismissInsight} />
            ))}
          </div>
        )}
      </div>

      {/* Row 5: Recent Symptoms */}
      <div className="p-5 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
        <h2 className="text-sm font-semibold text-[#F9FAFB] mb-4">Recent Symptoms</h2>
        {recentSymptoms.length === 0 ? (
          <p className="text-[#4B5563] text-sm">No symptoms logged recently.</p>
        ) : (
          <div className="space-y-3">
            {recentSymptoms.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2 border-b" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                <div className="flex items-center gap-3">
                  <SymptomBadge severity={s.severity} name={s.symptom_name} />
                  <span
                    className="text-xs px-2 py-0.5 rounded-full capitalize"
                    style={{ background: 'rgba(255,255,255,0.05)', color: '#9CA3AF' }}
                  >
                    {s.category}
                  </span>
                </div>
                <span className="text-xs text-[#4B5563]">{timeAgo(s.onset_time)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
