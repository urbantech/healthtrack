'use client';

import { useEffect, useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { Supplement, SupplementLog } from '@/lib/types';
import { formatTime, isToday, timeAgo } from '@/lib/utils';

interface SupplementWithLogs extends Supplement {
  supplement_logs: SupplementLog[];
}

function AdherenceRing({ pct }: { pct: number }) {
  const size = 52;
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(pct, 100) / 100);
  const color = pct >= 80 ? '#10B981' : pct >= 50 ? '#F59E0B' : '#EF4444';
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={26} cy={26} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={5} />
      <circle cx={26} cy={26} r={radius} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round"
        strokeDasharray={circumference} strokeDashoffset={offset} />
      <text x={26} y={26} textAnchor="middle" dominantBaseline="middle"
        style={{ transform: 'rotate(90deg)', transformOrigin: '26px 26px', fill: color, fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 500 }}>
        {pct}%
      </text>
    </svg>
  );
}

const FORM_COLORS: Record<string, string> = {
  capsule: '#3B82F6', powder: '#F59E0B', liquid: '#38BDF8', gummy: '#EC4899', tablet: '#8B5CF6',
};

export default function SupplementsPage() {
  const [supplements, setSupplements] = useState<SupplementWithLogs[]>([]);
  const [loggedToday, setLoggedToday] = useState<Record<string, boolean>>({});
  const [withFood, setWithFood] = useState<Record<string, boolean>>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', brand: '', form: 'capsule', doseAmount: '', doseUnit: 'mg', frequency: 'daily', purpose: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/supplements/log').then((r) => r.json()).then((data: SupplementWithLogs[]) => {
      setSupplements(data ?? []);
      const todayMap: Record<string, boolean> = {};
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
      (data ?? []).forEach((sup) => {
        todayMap[sup.id] = (sup.supplement_logs ?? []).some(
          (l) => new Date(l.taken_at) >= today && new Date(l.taken_at) < tomorrow
        );
      });
      setLoggedToday(todayMap);
    });
  }, []);

  const handleMarkTaken = async (sup: SupplementWithLogs) => {
    const res = await fetch('/api/supplements/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supplementId: sup.id, doseAmount: sup.dose_amount, withFood: withFood[sup.id] ?? false }),
    });
    const log: SupplementLog = await res.json();
    setSupplements((prev) => prev.map((s) =>
      s.id === sup.id ? { ...s, supplement_logs: [log, ...(s.supplement_logs ?? [])] } : s
    ));
    setLoggedToday((prev) => ({ ...prev, [sup.id]: true }));
  };

  const handleAddSupplement = async () => {
    setSubmitting(true);
    const res = await fetch('/api/supplements/log', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, doseAmount: parseFloat(form.doseAmount) || 1 }),
    });
    const newSup = await res.json();
    setSupplements((prev) => [...prev, { ...newSup, supplement_logs: [] }]);
    setShowModal(false);
    setForm({ name: '', brand: '', form: 'capsule', doseAmount: '', doseUnit: 'mg', frequency: 'daily', purpose: '', notes: '' });
    setSubmitting(false);
  };

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#F9FAFB]">Supplements</h1>
          <p className="text-sm text-[#4B5563] mt-0.5">Track your supplement stack and adherence</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all hover:opacity-90"
          style={{ background: '#0FFFD4', color: '#0A0F1E' }}
        >
          <Plus size={16} /> Add Supplement
        </button>
      </div>

      {/* Supplement Stack Cards */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        {supplements.map((sup) => {
          const logs = sup.supplement_logs ?? [];
          const sevenDaysAgo = new Date(); sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          const recentLogs = logs.filter((l) => new Date(l.taken_at) > sevenDaysAgo);
          const adherence = Math.round((recentLogs.length / 7) * 100);
          const lastLog = [...logs].sort((a, b) => new Date(b.taken_at).getTime() - new Date(a.taken_at).getTime())[0];
          const formColor = FORM_COLORS[sup.form] ?? '#6B7280';

          return (
            <div key={sup.id} className="p-5 rounded-xl flex items-start gap-4" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
              <AdherenceRing pct={Math.min(adherence, 100)} />
              <div className="flex-1">
                <p className="font-semibold text-[#F9FAFB]">{sup.name}</p>
                {sup.brand && <p className="text-xs text-[#4B5563]">{sup.brand}</p>}
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs px-2 py-0.5 rounded-full capitalize" style={{ background: `${formColor}20`, color: formColor }}>{sup.form}</span>
                  <span className="text-xs text-[#9CA3AF]" style={{ fontFamily: 'var(--font-mono)' }}>{sup.dose_amount}{sup.dose_unit}</span>
                  <span className="text-xs text-[#4B5563]">{sup.frequency}</span>
                </div>
                {sup.purpose && <p className="text-xs text-[#9CA3AF] mt-1">{sup.purpose}</p>}
                {lastLog && <p className="text-xs text-[#4B5563] mt-1">Last taken: {timeAgo(lastLog.taken_at)}</p>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Today's Log Checklist */}
      <div className="p-5 rounded-xl mb-6" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
        <h2 className="text-sm font-semibold text-[#F9FAFB] mb-4">Today's Schedule</h2>
        <div className="space-y-3">
          {supplements.map((sup) => {
            const taken = loggedToday[sup.id];
            const todayLogs = (sup.supplement_logs ?? []).filter((l) => isToday(l.taken_at));
            const lastTaken = todayLogs[0];
            return (
              <div key={sup.id} className="flex items-center justify-between py-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${taken ? '' : 'border'}`}
                    style={taken ? { background: '#10B981' } : { borderColor: 'rgba(255,255,255,0.15)' }}>
                    {taken && <Check size={12} color="white" strokeWidth={3} />}
                  </div>
                  <div>
                    <p className={`text-sm font-medium ${taken ? 'text-[#4B5563]' : 'text-[#F9FAFB]'}`}>{sup.name}</p>
                    <p className="text-xs text-[#4B5563]" style={{ fontFamily: 'var(--font-mono)' }}>{sup.dose_amount} {sup.dose_unit}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {taken ? (
                    <span className="text-xs text-[#10B981]">Taken at {lastTaken ? formatTime(lastTaken.taken_at) : ''}</span>
                  ) : (
                    <>
                      <label className="flex items-center gap-1.5 text-xs text-[#9CA3AF] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={withFood[sup.id] ?? false}
                          onChange={(e) => setWithFood((prev) => ({ ...prev, [sup.id]: e.target.checked }))}
                          className="w-3 h-3 accent-[#0FFFD4]"
                        />
                        With food
                      </label>
                      <button
                        onClick={() => handleMarkTaken(sup)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:opacity-90"
                        style={{ background: 'rgba(15,255,212,0.1)', color: '#0FFFD4', border: '1px solid rgba(15,255,212,0.2)' }}
                      >
                        Mark Taken
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Supplement Modal */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
          <div className="w-full max-w-md rounded-2xl p-6" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-[#F9FAFB]">Add Supplement</h2>
              <button onClick={() => setShowModal(false)} className="text-[#4B5563] hover:text-[#9CA3AF]"><X size={20} /></button>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Name *', field: 'name', placeholder: 'Magnesium Glycinate' },
                { label: 'Brand', field: 'brand', placeholder: 'Pure Encapsulations' },
                { label: 'Purpose', field: 'purpose', placeholder: 'Sleep quality, muscle recovery' },
              ].map(({ label, field, placeholder }) => (
                <div key={field}>
                  <label className="block text-xs text-[#9CA3AF] mb-1">{label}</label>
                  <input
                    className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                    placeholder={placeholder}
                    value={(form as Record<string, string>)[field]}
                    onChange={(e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))}
                  />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Form</label>
                  <select
                    className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F9FAFB] outline-none"
                    value={form.form}
                    onChange={(e) => setForm((prev) => ({ ...prev, form: e.target.value }))}
                  >
                    {['capsule', 'powder', 'liquid', 'gummy', 'tablet'].map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Frequency</label>
                  <select
                    className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F9FAFB] outline-none"
                    value={form.frequency}
                    onChange={(e) => setForm((prev) => ({ ...prev, frequency: e.target.value }))}
                  >
                    {['daily', 'twice daily', 'weekly', 'as needed'].map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Dose Amount</label>
                  <input
                    type="number"
                    className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                    placeholder="400"
                    value={form.doseAmount}
                    onChange={(e) => setForm((prev) => ({ ...prev, doseAmount: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Unit</label>
                  <input
                    className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                    placeholder="mg"
                    value={form.doseUnit}
                    onChange={(e) => setForm((prev) => ({ ...prev, doseUnit: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-5">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl text-sm text-[#9CA3AF]">Cancel</button>
              <button
                onClick={handleAddSupplement}
                disabled={submitting || !form.name}
                className="px-6 py-2 rounded-xl text-sm font-medium disabled:opacity-50"
                style={{ background: '#0FFFD4', color: '#0A0F1E' }}
              >
                {submitting ? 'Saving...' : 'Add Supplement'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
