'use client';

import { useEffect, useState, useRef } from 'react';
import { Plus, X, Clock } from 'lucide-react';
import MacroDonutChart from '@/components/charts/MacroDonutChart';
import { Meal, MealItem, MacroTotals } from '@/lib/types';
import { formatTime, isToday } from '@/lib/utils';

interface MealItemForm {
  name: string;
  quantity: string;
  unit: string;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
}

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];
const GOALS = { calories: 2000, protein: 150, carbs: 200, fat: 65 };

function MacroProgressBar({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  const pct = Math.min((value / goal) * 100, 100);
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span style={{ color: '#9CA3AF' }}>{label}</span>
        <span style={{ fontFamily: 'var(--font-mono)', color: '#F9FAFB' }}>
          {Math.round(value)}
          <span className="text-[#4B5563]"> / {goal}{label === 'Calories' ? 'kcal' : 'g'}</span>
        </span>
      </div>
      <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

function MealCard({ meal }: { meal: Meal & { meal_items: MealItem[] } }) {
  const items = meal.meal_items ?? [];
  const totals = items.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return (
    <div className="p-4 rounded-xl mb-3" style={{ background: '#1E2A3A', border: '1px solid rgba(255,255,255,0.06)' }}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span
            className="text-xs px-2 py-0.5 rounded-full capitalize font-medium"
            style={{ background: 'rgba(15,255,212,0.1)', color: '#0FFFD4' }}
          >
            {meal.type}
          </span>
          <span className="text-xs text-[#4B5563] flex items-center gap-1">
            <Clock size={10} /> {formatTime(meal.datetime)}
          </span>
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', color: '#F9FAFB', fontSize: '13px' }}>
          {totals.calories} kcal
        </span>
      </div>
      <div className="space-y-1 mb-3">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between text-xs">
            <span className="text-[#9CA3AF]">{item.name} <span className="text-[#4B5563]">({item.quantity} {item.unit})</span></span>
            <span style={{ fontFamily: 'var(--font-mono)', color: '#F9FAFB' }}>{item.calories} cal</span>
          </div>
        ))}
      </div>
      <div className="flex gap-3 pt-2 border-t" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
        {[
          { label: 'P', value: totals.protein, color: '#3B82F6' },
          { label: 'C', value: totals.carbs, color: '#F59E0B' },
          { label: 'F', value: totals.fat, color: '#0FFFD4' },
        ].map(({ label, value, color }) => (
          <span
            key={label}
            className="text-xs px-2 py-0.5 rounded-full"
            style={{ background: `${color}15`, color }}
          >
            {label} {Math.round(value)}g
          </span>
        ))}
      </div>
    </div>
  );
}

export default function FoodPage() {
  const [meals, setMeals] = useState<(Meal & { meal_items: MealItem[] })[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [mealType, setMealType] = useState('breakfast');
  const [items, setItems] = useState<MealItemForm[]>([{ name: '', quantity: '1', unit: 'serving', calories: '', protein: '', carbs: '', fat: '' }]);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fastingStart, setFastingStart] = useState<Date | null>(null);
  const [fastingElapsed, setFastingElapsed] = useState('00:00:00');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    fetch('/api/food/log').then((r) => r.json()).then((d) => setMeals(d ?? []));
  }, []);

  useEffect(() => {
    if (fastingStart) {
      timerRef.current = setInterval(() => {
        const diff = Date.now() - fastingStart.getTime();
        const h = Math.floor(diff / 3600000).toString().padStart(2, '0');
        const m = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
        const s = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
        setFastingElapsed(`${h}:${m}:${s}`);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [fastingStart]);

  const todayMeals = meals.filter((m) => isToday(m.datetime));
  const grouped: Record<string, typeof todayMeals> = {};
  MEAL_TYPES.forEach((t) => { grouped[t] = todayMeals.filter((m) => m.type === t); });

  const todayTotals: MacroTotals = todayMeals.reduce(
    (acc, m) => {
      const items = m.meal_items ?? [];
      return {
        calories: acc.calories + items.reduce((s, i) => s + i.calories, 0),
        protein: acc.protein + items.reduce((s, i) => s + i.protein, 0),
        carbs: acc.carbs + items.reduce((s, i) => s + i.carbs, 0),
        fat: acc.fat + items.reduce((s, i) => s + i.fat, 0),
        fiber: acc.fiber + items.reduce((s, i) => s + (i.fiber ?? 0), 0),
      };
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
  );

  const addItemRow = () => setItems((prev) => [...prev, { name: '', quantity: '1', unit: 'serving', calories: '', protein: '', carbs: '', fat: '' }]);
  const removeItem = (idx: number) => setItems((prev) => prev.filter((_, i) => i !== idx));
  const updateItem = (idx: number, field: keyof MealItemForm, val: string) => {
    setItems((prev) => prev.map((item, i) => i === idx ? { ...item, [field]: val } : item));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const payload = {
      type: mealType,
      notes,
      items: items
        .filter((i) => i.name.trim())
        .map((i) => ({
          name: i.name,
          quantity: parseFloat(i.quantity) || 1,
          unit: i.unit,
          calories: parseInt(i.calories) || 0,
          protein: parseFloat(i.protein) || 0,
          carbs: parseFloat(i.carbs) || 0,
          fat: parseFloat(i.fat) || 0,
        })),
    };
    const res = await fetch('/api/food/log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const newMeal = await res.json();
    setMeals((prev) => [newMeal, ...prev]);
    setShowModal(false);
    setItems([{ name: '', quantity: '1', unit: 'serving', calories: '', protein: '', carbs: '', fat: '' }]);
    setNotes('');
    setSubmitting(false);
  };

  return (
    <div className="max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#F9FAFB]">Food & Nutrition</h1>
          <p className="text-sm text-[#4B5563] mt-0.5">Track your daily meals and macros</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all hover:opacity-90"
          style={{ background: '#0FFFD4', color: '#0A0F1E' }}
        >
          <Plus size={16} /> Add Meal
        </button>
      </div>

      <div className="grid grid-cols-5 gap-6">
        {/* Left: Meal Timeline */}
        <div className="col-span-3">
          {MEAL_TYPES.map((type) => (
            <div key={type} className="mb-6">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#4B5563] mb-3 capitalize">{type}</h3>
              {grouped[type]?.length === 0 ? (
                <p className="text-xs text-[#4B5563] py-2">Nothing logged yet</p>
              ) : (
                grouped[type]?.map((m) => <MealCard key={m.id} meal={m} />)
              )}
            </div>
          ))}
        </div>

        {/* Right: Macros + Fasting */}
        <div className="col-span-2 space-y-4">
          <div className="p-5 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
            <h3 className="text-sm font-semibold text-[#F9FAFB] mb-4">Today's Macros</h3>
            <MacroDonutChart macros={todayTotals} />
            <div className="mt-5 space-y-3">
              <MacroProgressBar label="Calories" value={todayTotals.calories} goal={GOALS.calories} color="#0FFFD4" />
              <MacroProgressBar label="Protein" value={todayTotals.protein} goal={GOALS.protein} color="#3B82F6" />
              <MacroProgressBar label="Carbs" value={todayTotals.carbs} goal={GOALS.carbs} color="#F59E0B" />
              <MacroProgressBar label="Fat" value={todayTotals.fat} goal={GOALS.fat} color="#EC4899" />
            </div>
          </div>

          <div className="p-5 rounded-xl" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.08)' }}>
            <h3 className="text-sm font-semibold text-[#F9FAFB] mb-3">Fasting Tracker</h3>
            <div className="text-center py-4">
              <div
                className="text-4xl font-medium mb-4"
                style={{ fontFamily: 'var(--font-mono)', color: fastingStart ? '#0FFFD4' : '#4B5563' }}
              >
                {fastingElapsed}
              </div>
              <button
                onClick={() => setFastingStart(fastingStart ? null : new Date())}
                className="px-6 py-2 rounded-xl text-sm font-medium transition-all"
                style={
                  fastingStart
                    ? { background: 'rgba(239,68,68,0.15)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)' }
                    : { background: 'rgba(15,255,212,0.1)', color: '#0FFFD4', border: '1px solid rgba(15,255,212,0.2)' }
                }
              >
                {fastingStart ? 'Stop Fast' : 'Start Fast'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add Meal Modal */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
          <div className="w-full max-w-2xl rounded-2xl p-6 max-h-[90vh] overflow-y-auto" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-[#F9FAFB]">Log Meal</h2>
              <button onClick={() => setShowModal(false)} className="text-[#4B5563] hover:text-[#9CA3AF] transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Meal type tabs */}
            <div className="flex gap-2 mb-5">
              {MEAL_TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setMealType(t)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all"
                  style={
                    mealType === t
                      ? { background: 'rgba(15,255,212,0.15)', color: '#0FFFD4', border: '1px solid rgba(15,255,212,0.3)' }
                      : { background: 'rgba(255,255,255,0.04)', color: '#9CA3AF', border: '1px solid rgba(255,255,255,0.08)' }
                  }
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Food items */}
            <div className="space-y-3 mb-4">
              <div className="grid grid-cols-8 gap-2 text-xs text-[#4B5563] mb-1">
                <span className="col-span-2">Food Item</span>
                <span>Qty</span>
                <span>Unit</span>
                <span>Cal</span>
                <span>Prot</span>
                <span>Carbs</span>
                <span>Fat</span>
              </div>
              {items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-8 gap-2 items-center">
                  <input
                    className="col-span-2 bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-xs text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                    placeholder="e.g. Chicken Breast"
                    value={item.name}
                    onChange={(e) => updateItem(idx, 'name', e.target.value)}
                  />
                  <input
                    className="bg-[#1E2A3A] border border-white/10 rounded-lg px-2 py-2 text-xs text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                    placeholder="1"
                    value={item.quantity}
                    onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                  />
                  <input
                    className="bg-[#1E2A3A] border border-white/10 rounded-lg px-2 py-2 text-xs text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                    placeholder="serving"
                    value={item.unit}
                    onChange={(e) => updateItem(idx, 'unit', e.target.value)}
                  />
                  <input
                    className="bg-[#1E2A3A] border border-white/10 rounded-lg px-2 py-2 text-xs text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                    placeholder="0"
                    value={item.calories}
                    onChange={(e) => updateItem(idx, 'calories', e.target.value)}
                    type="number"
                  />
                  <input
                    className="bg-[#1E2A3A] border border-white/10 rounded-lg px-2 py-2 text-xs text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                    placeholder="0"
                    value={item.protein}
                    onChange={(e) => updateItem(idx, 'protein', e.target.value)}
                    type="number"
                  />
                  <input
                    className="bg-[#1E2A3A] border border-white/10 rounded-lg px-2 py-2 text-xs text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                    placeholder="0"
                    value={item.carbs}
                    onChange={(e) => updateItem(idx, 'carbs', e.target.value)}
                    type="number"
                  />
                  <div className="flex gap-1 items-center">
                    <input
                      className="flex-1 bg-[#1E2A3A] border border-white/10 rounded-lg px-2 py-2 text-xs text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40"
                      placeholder="0"
                      value={item.fat}
                      onChange={(e) => updateItem(idx, 'fat', e.target.value)}
                      type="number"
                    />
                    {items.length > 1 && (
                      <button onClick={() => removeItem(idx)} className="text-[#4B5563] hover:text-[#EF4444] transition-colors">
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <button
                onClick={addItemRow}
                className="flex items-center gap-2 text-xs text-[#9CA3AF] hover:text-[#0FFFD4] transition-colors"
              >
                <Plus size={12} /> Add item
              </button>
            </div>

            <textarea
              className="w-full bg-[#1E2A3A] border border-white/10 rounded-lg px-3 py-2 text-sm text-[#F9FAFB] outline-none focus:border-[#0FFFD4]/40 resize-none mb-5"
              placeholder="Notes (optional)"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl text-sm text-[#9CA3AF] hover:text-[#F9FAFB] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="px-6 py-2 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
                style={{ background: '#0FFFD4', color: '#0A0F1E' }}
              >
                {submitting ? 'Saving...' : 'Log Meal'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
