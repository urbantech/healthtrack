'use client';

import { useEffect, useState } from 'react';
import SymptomBadge from '@/components/health/SymptomBadge';
import SymptomFrequencyChart from '@/components/charts/SymptomFrequencyChart';
import MoodRing from '@/components/health/MoodRing';
import { Symptom, MoodCheck } from '@/lib/types';
import { timeAgo, formatDate } from '@/lib/utils';

const COMMON_SYMPTOMS = [
  'Headache', 'Fatigue', 'Bloating', 'Brain fog', 'Joint pain', 'Nausea', 'Anxiety',
  'Insomnia', 'Skin rash', 'Dizziness', 'Constipation', 'Diarrhea', 'Heartburn',
  'Muscle ache', 'Shortness of breath',
];
const CATEGORIES = ['digestive', 'cognitive', 'energy', 'mood', 'pain', 'skin', 'sleep', 'respiratory', 'cardiovascular', 'other'];
const MOODS = ['😞', '😕', '😐', '🙂', '😄'];

export default function SymptomsPage() {
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [moods, setMoods] = useState<MoodCheck[]>([]);
  const [activeTab, setActiveTab] = useState<'symptoms' | 'checkin'>('symptoms');
  const [filterCategory, setFilterCategory] = useState('all');

  // Symptom form
  const [sName, setSName] = useState('');
  const [sCategory, setSCategory] = useState('other');
  const [sSeverity, setSSeverity] = useState(5);
  const [sLocation, setSLocation] = useState('');
  const [sDuration, setSDuration] = useState('');
  const [sNotes, setSNotes] = useState('');
  const [sSuggestions, setSSuggestions] = useState<string[]>([]);
  const [submittingSymptom, setSubmittingSymptom] = useState(false);

  // Mood form
  const [mMood, setMMood] = useState(3);
  const [mEnergy, setMEnergy] = useState(5);
  const [mClarity, setMClarity] = useState(5);
  const [mStress, setMStress] = useState(5);
  const [mNotes, setMNotes] = useState('');
  const [submittingMood, setSubmittingMood] = useState(false);
  const [moodSuccess, setMoodSuccess] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch('/api/symptoms/log').then((r) => r.json()),
      fetch('/api/mood/log').then((r) => r.json()),
    ]).then(([sym, mood]) => {
      setSymptoms(sym ?? []);
      setMoods(mood ?? []);
    });
  }, []);

  const handleNameInput = (val: string) => {
    setSName(val);
    setSSuggestions(
      val.length > 0 ? COMMON_SYMPTOMS.filter((s) => s.toLowerCase().includes(val.toLowerCase())) : []
    );
  };

  const severityLabel = sSeverity <= 3 ? 'Mild' : sSeverity <= 6 ? 'Moderate' : 'Severe';
  const severityColor = sSeverity <= 3 ? '#10B981' : sSeverity <= 6 ? '#F59E0B' : '#EF4444';

  const handleSubmitSymptom = async () => {
    if (!sName.trim()) return;
    setSubmittingSymptom(true);
    const res = await fetch('/api/symptoms/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symptomName: sName, category: sCategory, severity: sSeverity, duration: sDuration, bodyLocation: sLocation, notes: sNotes }),
    });
    const newSymptom: Symptom = await res.json();
    setSymptoms((prev) => [newSymptom, ...prev]);
    setSName(''); setSCategory('other'); setSSeverity(5); setSLocation(''); setSDuration(''); setSNotes('');
    setSubmittingSymptom(false);
  };

  const handleSubmitMood = async () => {
    setSubmittingMood(true);
    const res = await fetch('/api/mood/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mood: mMood, energy: mEnergy, clarity: mClarity, stress: mStress, notes: mNotes }),
    });
    const newMood: MoodCheck = await res.json();
    setMoods((prev) => [...prev, newMood]);
    setMoodSuccess(true);
    setTimeout(() => setMoodSuccess(false), 3000);
    setSubmittingMood(false);
  };

  const filteredSymptoms = filterCategory === 'all' ? symptoms : symptoms.filter((s) => s.category === filterCategory);

  return (
    <div className="max-w-5xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-[#F9FAFB]">Symptoms</h1>
        <p className="text-sm text-[#4B5563] mt-0.5">Track symptoms and mood check-ins</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {[{ id: 'symptoms', label: 'Log Symptom' }, { id: 'checkin', label: 'Mood Check-in' }].map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id as 'symptoms' | 'checkin')}
            className="px-4 py-2 rounded-xl text-sm font-medium transition-all"
            style={
              activeTab === id
                ? { background: 'rgba(15,255,212,0.12)', color: '#0FFFD4', border: '1px solid rgba(15,255,212,0.25)' }
                : { background: 'rgba(255,255,255,0.04)', color: '#9CA3AF', border: '1px solid rgba(255,255,255,0.08)' }
            }
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'symptoms' && (
        <div className="space-y-6">
          {/* Log Form */}
          <div className="p-6 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
            <h2 className="text-sm font-semibold text-[#F9FAFB] mb-4">New Symptom</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="relative">
                <label className="block text-xs text-[#9CA3AF] mb-1">Symptom Name</label>
                <input
                  className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                  placeholder="e.g. Headache"
                  value={sName}
                  onChange={(e) => handleNameInput(e.target.value)}
                />
                {sSuggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 z-10 mt-1 rounded-lg overflow-hidden" style={{ background: '#1E2A3A', border: '1px solid rgba(255,255,255,0.1)' }}>
                    {sSuggestions.slice(0, 5).map((s) => (
                      <button key={s} className="w-full text-left px-3 py-2 text-sm text-[#9CA3AF] hover:text-[#F9FAFB] hover:bg-white/5 transition-colors"
                        onClick={() => { setSName(s); setSSuggestions([]); }}>
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Category</label>
                <select
                  className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F9FAFB] outline-none capitalize"
                  value={sCategory}
                  onChange={(e) => setSCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-[#9CA3AF] mb-2">
                  Severity: <span style={{ color: severityColor, fontFamily: 'var(--font-mono)' }}>{sSeverity}/10 — {severityLabel}</span>
                </label>
                <input
                  type="range" min={1} max={10} value={sSeverity}
                  onChange={(e) => setSSeverity(parseInt(e.target.value))}
                  style={{ accentColor: severityColor }}
                />
                <div className="flex justify-between text-xs text-[#4B5563] mt-1">
                  <span>1 Mild</span><span>5 Moderate</span><span>10 Severe</span>
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Body Location (optional)</label>
                <input
                  className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                  placeholder="e.g. Left temple"
                  value={sLocation}
                  onChange={(e) => setSLocation(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Duration (optional)</label>
                <input
                  className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                  placeholder="e.g. 2 hours, all day"
                  value={sDuration}
                  onChange={(e) => setSDuration(e.target.value)}
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-[#9CA3AF] mb-1">Notes</label>
                <textarea
                  className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40 resize-none"
                  rows={2}
                  placeholder="Any additional context..."
                  value={sNotes}
                  onChange={(e) => setSNotes(e.target.value)}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                onClick={handleSubmitSymptom}
                disabled={submittingSymptom || !sName.trim()}
                className="px-6 py-2 rounded-xl text-sm font-medium disabled:opacity-50"
                style={{ background: '#0FFFD4', color: '#0A0F1E' }}
              >
                {submittingSymptom ? 'Logging...' : 'Log Symptom'}
              </button>
            </div>
          </div>

          {/* History */}
          <div className="p-5 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-[#F9FAFB]">Symptom History (30 days)</h2>
              <select
                className="bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-[#9CA3AF] outline-none capitalize"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="all">All categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <SymptomFrequencyChart symptoms={symptoms} />
            <div className="mt-4 space-y-2">
              {filteredSymptoms.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-2.5 border-b" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                  <div className="flex items-center gap-3 flex-wrap">
                    <SymptomBadge severity={s.severity} name={s.symptom_name} />
                    <span className="text-xs px-2 py-0.5 rounded-full capitalize" style={{ background: 'rgba(255,255,255,0.05)', color: '#9CA3AF' }}>{s.category}</span>
                    {s.duration && <span className="text-xs text-[#4B5563]">{s.duration}</span>}
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#4B5563]">{formatDate(s.onset_time)}</p>
                    <p className="text-xs text-[#4B5563]">{timeAgo(s.onset_time)}</p>
                  </div>
                </div>
              ))}
              {filteredSymptoms.length === 0 && <p className="text-[#4B5563] text-sm py-4 text-center">No symptoms in this category.</p>}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'checkin' && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
            <h2 className="text-sm font-semibold text-[#F9FAFB] mb-5">Mood & Energy Check-in</h2>

            {/* Mood picker */}
            <div className="mb-5">
              <label className="block text-xs text-[#9CA3AF] mb-3">How are you feeling?</label>
              <div className="flex gap-4">
                {MOODS.map((emoji, idx) => (
                  <button
                    key={idx}
                    onClick={() => setMMood(idx + 1)}
                    className="flex flex-col items-center gap-1 transition-all"
                    style={{ opacity: mMood === idx + 1 ? 1 : 0.4, transform: mMood === idx + 1 ? 'scale(1.25)' : 'scale(1)' }}
                  >
                    <span className="text-2xl">{emoji}</span>
                    <span className="text-xs text-[#4B5563]">{idx + 1}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-5">
              {[
                { label: 'Energy', value: mEnergy, setter: setMEnergy, color: '#F59E0B', max: 10 },
                { label: 'Mental Clarity', value: mClarity, setter: setMClarity, color: '#3B82F6', max: 10 },
                { label: 'Stress Level', value: mStress, setter: setMStress, color: '#EF4444', max: 10 },
              ].map(({ label, value, setter, color, max }) => (
                <div key={label}>
                  <div className="flex justify-between mb-2">
                    <label className="text-xs text-[#9CA3AF]">{label}</label>
                    <span className="text-xs" style={{ fontFamily: 'var(--font-mono)', color }}>{value}/{max}</span>
                  </div>
                  <input
                    type="range" min={1} max={max} value={value}
                    onChange={(e) => setter(parseInt(e.target.value))}
                    style={{ accentColor: color }}
                  />
                </div>
              ))}
            </div>

            {/* Live rings */}
            <div className="flex gap-6 justify-center mt-6 py-4 rounded-xl" style={{ background: '#1E2A3A' }}>
              <MoodRing value={mMood} max={5} label="Mood" color="#0FFFD4" />
              <MoodRing value={mEnergy} max={10} label="Energy" color="#F59E0B" />
              <MoodRing value={mClarity} max={10} label="Clarity" color="#3B82F6" />
              <MoodRing value={mStress} max={10} label="Stress" color="#EF4444" />
            </div>

            <textarea
              className="w-full mt-4 bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40 resize-none"
              rows={2}
              placeholder="Any notes for today..."
              value={mNotes}
              onChange={(e) => setMNotes(e.target.value)}
            />

            <div className="flex items-center justify-between mt-4">
              {moodSuccess && <span className="text-sm text-[#10B981]">Check-in saved!</span>}
              <div className="ml-auto">
                <button
                  onClick={handleSubmitMood}
                  disabled={submittingMood}
                  className="px-6 py-2 rounded-xl text-sm font-medium disabled:opacity-50"
                  style={{ background: '#0FFFD4', color: '#0A0F1E' }}
                >
                  {submittingMood ? 'Saving...' : 'Save Check-in'}
                </button>
              </div>
            </div>
          </div>

          {/* Recent mood checks */}
          <div className="p-5 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
            <h2 className="text-sm font-semibold text-[#F9FAFB] mb-4">Recent Check-ins</h2>
            <div className="space-y-3">
              {[...moods].reverse().slice(0, 7).map((m) => (
                <div key={m.id} className="flex items-center justify-between py-2 border-b" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{MOODS[m.mood - 1]}</span>
                    <div className="flex gap-3 text-xs">
                      {[
                        { label: 'E', value: m.energy, color: '#F59E0B' },
                        { label: 'C', value: m.clarity, color: '#3B82F6' },
                        { label: 'S', value: m.stress, color: '#EF4444' },
                      ].map(({ label, value, color }) => (
                        <span key={label} className="flex items-center gap-1">
                          <span className="text-[#4B5563]">{label}:</span>
                          <span style={{ fontFamily: 'var(--font-mono)', color }}>{value}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-[#4B5563]">{timeAgo(m.recorded_at)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
