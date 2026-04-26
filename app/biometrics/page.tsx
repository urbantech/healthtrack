'use client';

import { useEffect, useState } from 'react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import { DailyBiometric } from '@/lib/types';

type Unit = 'lbs' | 'kg';

function BioChart({ data, keys, colors, labels }: {
  data: DailyBiometric[];
  keys: (keyof DailyBiometric)[];
  colors: string[];
  labels: string[];
}) {
  const chartData = data.map((d) => ({
    date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    ...Object.fromEntries(keys.map((k) => [k, d[k]])),
  }));

  return (
    <div className="p-4 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
      <div className="flex items-center gap-4 mb-3">
        {labels.map((label, i) => (
          <div key={label} className="flex items-center gap-1.5 text-xs">
            <div className="w-3 h-0.5 rounded" style={{ background: colors[i] }} />
            <span className="text-[#9CA3AF]">{label}</span>
          </div>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={140}>
        <LineChart data={chartData} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey="date" tick={{ fill: '#4B5563', fontSize: 10, fontFamily: 'var(--font-mono)' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: '#4B5563', fontSize: 10 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
          <Tooltip
            contentStyle={{ background: '#1E2A3A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#F9FAFB' }}
          />
          {keys.map((k, i) => (
            <Line key={String(k)} type="monotone" dataKey={String(k)} name={labels[i]} stroke={colors[i]} strokeWidth={2} dot={{ r: 3, fill: colors[i], strokeWidth: 0 }} activeDot={{ r: 5 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function BiometricsPage() {
  const [biometrics, setBiometrics] = useState<DailyBiometric[]>([]);
  const [weightUnit, setWeightUnit] = useState<Unit>('lbs');
  const [todayData, setTodayData] = useState<DailyBiometric | null>(null);
  const [form, setForm] = useState({
    weight: '', bpSystolic: '', bpDiastolic: '', heartRate: '',
    temperature: '', bloodGlucose: '', spo2: '', notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch('/api/biometrics/log').then((r) => r.json()).then((data: DailyBiometric[]) => {
      setBiometrics(data ?? []);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
      const todayRec = (data ?? []).find((d) => new Date(d.date) >= today && new Date(d.date) < tomorrow);
      if (todayRec) {
        setTodayData(todayRec);
        setForm({
          weight: todayRec.weight?.toString() ?? '',
          bpSystolic: todayRec.bp_systolic?.toString() ?? '',
          bpDiastolic: todayRec.bp_diastolic?.toString() ?? '',
          heartRate: todayRec.heart_rate?.toString() ?? '',
          temperature: todayRec.temperature?.toString() ?? '',
          bloodGlucose: todayRec.blood_glucose?.toString() ?? '',
          spo2: todayRec.spo2?.toString() ?? '',
          notes: todayRec.notes ?? '',
        });
      }
    });
  }, []);

  const handleSubmit = async () => {
    setSubmitting(true);
    const payload = {
      weight: form.weight ? parseFloat(form.weight) : null,
      bpSystolic: form.bpSystolic ? parseInt(form.bpSystolic) : null,
      bpDiastolic: form.bpDiastolic ? parseInt(form.bpDiastolic) : null,
      heartRate: form.heartRate ? parseInt(form.heartRate) : null,
      temperature: form.temperature ? parseFloat(form.temperature) : null,
      bloodGlucose: form.bloodGlucose ? parseFloat(form.bloodGlucose) : null,
      spo2: form.spo2 ? parseInt(form.spo2) : null,
      notes: form.notes || null,
    };
    const res = await fetch('/api/biometrics/log', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
    const updated: DailyBiometric = await res.json();
    setTodayData(updated);
    setBiometrics((prev) => {
      const exists = prev.find((b) => b.id === updated.id);
      return exists ? prev.map((b) => b.id === updated.id ? updated : b) : [...prev, updated];
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
    setSubmitting(false);
  };

  const displayWeight = (w: number | null) => {
    if (w === null) return null;
    return weightUnit === 'kg' ? (w * 0.453592).toFixed(1) : w.toFixed(1);
  };

  const FIELDS = [
    { label: `Weight (${weightUnit})`, field: 'weight', placeholder: weightUnit === 'lbs' ? '185.0' : '83.9', suffix: weightUnit },
    { label: 'Systolic (mmHg)', field: 'bpSystolic', placeholder: '120' },
    { label: 'Diastolic (mmHg)', field: 'bpDiastolic', placeholder: '80' },
    { label: 'Heart Rate (bpm)', field: 'heartRate', placeholder: '62' },
    { label: 'Temperature (°F)', field: 'temperature', placeholder: '98.6' },
    { label: 'Blood Glucose (mg/dL)', field: 'bloodGlucose', placeholder: '95' },
    { label: 'SpO2 (%)', field: 'spo2', placeholder: '98' },
  ];

  return (
    <div className="max-w-5xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-[#F9FAFB]">Biometrics</h1>
        <p className="text-sm text-[#4B5563] mt-0.5">Track your daily health measurements</p>
      </div>

      {/* Check-in Form */}
      <div className="p-6 rounded-xl mb-6" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold text-[#F9FAFB]">
            Today's Check-in
            {todayData && <span className="ml-2 text-xs text-[#10B981] font-normal">Already logged today</span>}
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#9CA3AF]">Weight unit:</span>
            {(['lbs', 'kg'] as Unit[]).map((u) => (
              <button
                key={u}
                onClick={() => setWeightUnit(u)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium transition-all"
                style={
                  weightUnit === u
                    ? { background: 'rgba(15,255,212,0.12)', color: '#0FFFD4' }
                    : { background: 'rgba(255,255,255,0.04)', color: '#9CA3AF' }
                }
              >
                {u}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {FIELDS.map(({ label, field, placeholder }) => (
            <div key={field}>
              <label className="block text-xs text-[#9CA3AF] mb-1">{label}</label>
              <input
                type="number"
                step="0.1"
                className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                placeholder={placeholder}
                value={(form as Record<string, string>)[field]}
                onChange={(e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))}
                style={{ fontFamily: 'var(--font-mono)' }}
              />
            </div>
          ))}
          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1">Notes</label>
            <input
              className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
              placeholder="Any observations..."
              value={form.notes}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
            />
          </div>
        </div>
        <div className="flex items-center justify-between mt-5">
          {saved && <span className="text-sm text-[#10B981]">Biometrics saved!</span>}
          <div className="ml-auto">
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-6 py-2 rounded-xl text-sm font-medium disabled:opacity-50"
              style={{ background: '#0FFFD4', color: '#0A0F1E' }}
            >
              {submitting ? 'Saving...' : todayData ? 'Update Today' : 'Log Today'}
            </button>
          </div>
        </div>
      </div>

      {/* Trend Charts 2x2 Grid */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <h3 className="text-xs font-semibold text-[#9CA3AF] uppercase tracking-widest mb-2">Weight (30 days)</h3>
          <BioChart
            data={biometrics}
            keys={['weight']}
            colors={['#0FFFD4']}
            labels={[`Weight (${weightUnit})`]}
          />
        </div>
        <div>
          <h3 className="text-xs font-semibold text-[#9CA3AF] uppercase tracking-widest mb-2">Blood Pressure (30 days)</h3>
          <BioChart
            data={biometrics}
            keys={['bp_systolic', 'bp_diastolic']}
            colors={['#3B82F6', '#0FFFD4']}
            labels={['Systolic', 'Diastolic']}
          />
        </div>
        <div>
          <h3 className="text-xs font-semibold text-[#9CA3AF] uppercase tracking-widest mb-2">Heart Rate (30 days)</h3>
          <BioChart
            data={biometrics}
            keys={['heart_rate']}
            colors={['#EF4444']}
            labels={['BPM']}
          />
        </div>
        <div>
          <h3 className="text-xs font-semibold text-[#9CA3AF] uppercase tracking-widest mb-2">Blood Glucose (30 days)</h3>
          <BioChart
            data={biometrics}
            keys={['blood_glucose']}
            colors={['#F59E0B']}
            labels={['mg/dL']}
          />
        </div>
      </div>
    </div>
  );
}
