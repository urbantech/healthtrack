'use client';

import { useState, useEffect } from 'react';
import { Copy, Printer } from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { DailyBiometric, Meal, MealItem, Supplement, SupplementLog, Symptom, AIInsight } from '@/lib/types';
import SymptomBadge from '@/components/health/SymptomBadge';
import { formatDate } from '@/lib/utils';

type Preset = '7' | '30' | '90';

function avg(arr: number[]): number {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

export default function ReportsPage() {
  const [from, setFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().split('T')[0];
  });
  const [to, setTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [biometrics, setBiometrics] = useState<DailyBiometric[]>([]);
  const [meals, setMeals] = useState<(Meal & { meal_items: MealItem[] })[]>([]);
  const [supplements, setSupplements] = useState<(Supplement & { supplement_logs: SupplementLog[] })[]>([]);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [copied, setCopied] = useState(false);

  const setPreset = (days: Preset) => {
    const end = new Date();
    const start = new Date(); start.setDate(start.getDate() - parseInt(days));
    setFrom(start.toISOString().split('T')[0]);
    setTo(end.toISOString().split('T')[0]);
  };

  useEffect(() => {
    Promise.all([
      fetch('/api/biometrics/log').then((r) => r.json()),
      fetch('/api/food/log').then((r) => r.json()),
      fetch('/api/supplements/log').then((r) => r.json()),
      fetch('/api/symptoms/log').then((r) => r.json()),
      fetch('/api/insights/generate').then((r) => r.json()),
    ]).then(([bio, meal, sup, sym, ins]) => {
      setBiometrics(bio ?? []);
      setMeals(meal ?? []);
      setSupplements(sup ?? []);
      setSymptoms(sym ?? []);
      setInsights(ins?.insights ?? []);
    });
  }, []);

  const fromDate = new Date(from);
  const toDate = new Date(to); toDate.setHours(23, 59, 59);

  const filteredBio = biometrics.filter((b) => new Date(b.date) >= fromDate && new Date(b.date) <= toDate);
  const filteredMeals = meals.filter((m) => new Date(m.datetime) >= fromDate && new Date(m.datetime) <= toDate);
  const filteredSymptoms = symptoms.filter((s) => new Date(s.onset_time) >= fromDate && new Date(s.onset_time) <= toDate);

  const avgWeight = avg(filteredBio.map((b) => b.weight).filter((w): w is number => w !== null));
  const avgCalories = filteredMeals.length
    ? avg(filteredMeals.map((m) => (m.meal_items ?? []).reduce((s, i) => s + i.calories, 0)))
    : 0;

  const bioChartData = filteredBio.map((b) => ({
    date: new Date(b.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    weight: b.weight, heartRate: b.heart_rate, systolic: b.bp_systolic, glucose: b.blood_glucose,
  }));

  const dailyMacros = filteredMeals.reduce((acc, m) => {
    const date = new Date(m.datetime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (!acc[date]) acc[date] = { date, calories: 0, protein: 0, carbs: 0, fat: 0 };
    (m.meal_items ?? []).forEach((i) => {
      acc[date].calories += i.calories; acc[date].protein += i.protein;
      acc[date].carbs += i.carbs; acc[date].fat += i.fat;
    });
    return acc;
  }, {} as Record<string, { date: string; calories: number; protein: number; carbs: number; fat: number }>);
  const macroChartData = Object.values(dailyMacros);

  const handleCopyText = () => {
    const lines = [
      `HealthTrack Report: ${from} to ${to}`,
      '',
      '=== SUMMARY ===',
      `Avg Calories/Day: ${Math.round(avgCalories)} kcal`,
      `Avg Weight: ${avgWeight.toFixed(1)} lbs`,
      `Symptoms Recorded: ${filteredSymptoms.length}`,
      '',
      '=== SYMPTOMS ===',
      ...filteredSymptoms.map((s) => `${formatDate(s.onset_time)} - ${s.symptom_name} (Severity: ${s.severity}/10, ${s.category})`),
      '',
      '=== SUPPLEMENTS ===',
      ...supplements.map((s) => `${s.name}: ${s.dose_amount}${s.dose_unit} ${s.frequency}`),
      '',
      '=== AI INSIGHTS ===',
      ...insights.map((i) => `[${i.type.toUpperCase()}] ${i.title}: ${i.body}`),
    ].join('\n');
    navigator.clipboard.writeText(lines);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const PRESETS: { label: string; value: Preset }[] = [
    { label: 'Last 7 days', value: '7' },
    { label: 'Last 30 days', value: '30' },
    { label: 'Last 90 days', value: '90' },
  ];

  return (
    <div className="max-w-5xl">
      <div className="flex items-start justify-between mb-6 no-print">
        <div>
          <h1 className="text-2xl font-semibold text-[#F9FAFB]">Reports</h1>
          <p className="text-sm text-[#4B5563] mt-0.5">Generate and export comprehensive health reports</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleCopyText}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all"
            style={{ background: 'rgba(255,255,255,0.06)', color: '#9CA3AF', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            <Copy size={14} />{copied ? 'Copied!' : 'Copy as Text'}
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all hover:opacity-90"
            style={{ background: '#0FFFD4', color: '#0A0F1E' }}
          >
            <Printer size={14} /> Print / PDF
          </button>
        </div>
      </div>

      {/* Date Range */}
      <div className="p-4 rounded-xl mb-6 no-print" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-xs text-[#9CA3AF]">From</label>
            <input
              type="date"
              className="bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-1.5 text-sm text-[#F9FAFB] outline-none"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-[#9CA3AF]">To</label>
            <input
              type="date"
              className="bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-1.5 text-sm text-[#F9FAFB] outline-none"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            {PRESETS.map(({ label, value }) => (
              <button
                key={value}
                onClick={() => setPreset(value)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                style={{ background: 'rgba(255,255,255,0.04)', color: '#9CA3AF', border: '1px solid rgba(255,255,255,0.08)' }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Avg Calories/Day', value: `${Math.round(avgCalories)}`, unit: 'kcal', color: '#0FFFD4' },
          { label: 'Avg Weight', value: avgWeight > 0 ? avgWeight.toFixed(1) : '--', unit: 'lbs', color: '#3B82F6' },
          { label: 'Symptoms', value: filteredSymptoms.length, unit: 'total', color: '#F59E0B' },
          { label: 'Active Supplements', value: supplements.length, unit: 'items', color: '#10B981' },
        ].map(({ label, value, unit, color }) => (
          <div key={label} className="p-4 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
            <p className="text-xs text-[#4B5563] mb-1">{label}</p>
            <p className="text-2xl font-medium" style={{ fontFamily: 'var(--font-mono)', color }}>{value}</p>
            <p className="text-xs text-[#4B5563]">{unit}</p>
          </div>
        ))}
      </div>

      {/* Biometric Trends */}
      <div className="p-5 rounded-xl mb-6" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
        <h2 className="text-sm font-semibold text-[#F9FAFB] mb-4">Biometric Trends</h2>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={bioChartData} margin={{ top: 5, right: 10, bottom: 5, left: -15 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="date" tick={{ fill: '#4B5563', fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#4B5563', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: '#1E2A3A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '12px', color: '#F9FAFB' }} />
            <Legend iconType="line" wrapperStyle={{ fontSize: '11px', color: '#9CA3AF' }} />
            <Line type="monotone" dataKey="weight" name="Weight" stroke="#0FFFD4" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="heartRate" name="Heart Rate" stroke="#3B82F6" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="systolic" name="BP Systolic" stroke="#F59E0B" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Nutrition */}
      <div className="p-5 rounded-xl mb-6" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
        <h2 className="text-sm font-semibold text-[#F9FAFB] mb-4">Daily Nutrition</h2>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={macroChartData} margin={{ top: 5, right: 10, bottom: 5, left: -15 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="date" tick={{ fill: '#4B5563', fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#4B5563', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: '#1E2A3A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '12px', color: '#F9FAFB' }} />
            <Legend wrapperStyle={{ fontSize: '11px', color: '#9CA3AF' }} />
            <Bar dataKey="protein" name="Protein (g)" fill="#3B82F6" radius={[2, 2, 0, 0]} />
            <Bar dataKey="carbs" name="Carbs (g)" fill="#F59E0B" radius={[2, 2, 0, 0]} />
            <Bar dataKey="fat" name="Fat (g)" fill="#0FFFD4" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Supplements Table */}
      <div className="p-5 rounded-xl mb-6" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
        <h2 className="text-sm font-semibold text-[#F9FAFB] mb-4">Supplement Report</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-[#4B5563] border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <th className="text-left pb-3">Supplement</th>
              <th className="text-left pb-3">Dose</th>
              <th className="text-left pb-3">Frequency</th>
              <th className="text-right pb-3">Total Doses</th>
              <th className="text-right pb-3">7-Day %</th>
            </tr>
          </thead>
          <tbody>
            {supplements.map((sup) => {
              const logs = sup.supplement_logs ?? [];
              const sevenDaysAgo = new Date(); sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
              const recent = logs.filter((l) => new Date(l.taken_at) > sevenDaysAgo);
              const adherence = Math.round((recent.length / 7) * 100);
              return (
                <tr key={sup.id} className="border-b" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                  <td className="py-2.5 text-[#F9FAFB]">{sup.name}</td>
                  <td className="py-2.5 text-[#9CA3AF]" style={{ fontFamily: 'var(--font-mono)' }}>{sup.dose_amount}{sup.dose_unit}</td>
                  <td className="py-2.5 text-[#9CA3AF] capitalize">{sup.frequency}</td>
                  <td className="py-2.5 text-right text-[#9CA3AF]" style={{ fontFamily: 'var(--font-mono)' }}>{logs.length}</td>
                  <td className="py-2.5 text-right" style={{ fontFamily: 'var(--font-mono)', color: adherence >= 80 ? '#10B981' : adherence >= 50 ? '#F59E0B' : '#EF4444' }}>
                    {adherence}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Symptom Log */}
      <div className="p-5 rounded-xl mb-6" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
        <h2 className="text-sm font-semibold text-[#F9FAFB] mb-4">Symptom Log</h2>
        {filteredSymptoms.length === 0 ? (
          <p className="text-[#4B5563] text-sm">No symptoms in selected period.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-[#4B5563] border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <th className="text-left pb-3">Date</th>
                <th className="text-left pb-3">Symptom</th>
                <th className="text-left pb-3">Category</th>
                <th className="text-left pb-3">Severity</th>
                <th className="text-left pb-3">Duration</th>
              </tr>
            </thead>
            <tbody>
              {filteredSymptoms.map((s) => (
                <tr key={s.id} className="border-b" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                  <td className="py-2.5 text-[#9CA3AF]" style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>{formatDate(s.onset_time)}</td>
                  <td className="py-2.5"><SymptomBadge severity={s.severity} name={s.symptom_name} /></td>
                  <td className="py-2.5 text-[#9CA3AF] capitalize">{s.category}</td>
                  <td className="py-2.5 text-[#9CA3AF]" style={{ fontFamily: 'var(--font-mono)' }}>{s.severity}/10</td>
                  <td className="py-2.5 text-[#4B5563]">{s.duration ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* AI Insights */}
      {insights.length > 0 && (
        <div className="p-5 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
          <h2 className="text-sm font-semibold text-[#F9FAFB] mb-4">AI Insights</h2>
          <div className="space-y-3">
            {insights.map((ins) => {
              const color = { correlation: '#3B82F6', trend: '#0FFFD4', recommendation: '#10B981', warning: '#F59E0B' }[ins.type] ?? '#9CA3AF';
              return (
                <div key={ins.id} className="flex items-start gap-3 py-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                  <span className="text-xs px-2 py-0.5 rounded-full capitalize shrink-0 mt-0.5" style={{ background: `${color}18`, color }}>{ins.type}</span>
                  <div>
                    <p className="text-sm font-medium text-[#F9FAFB]">{ins.title}</p>
                    <p className="text-xs text-[#9CA3AF] mt-0.5">{ins.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
