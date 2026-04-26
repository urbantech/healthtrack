export interface DailyBiometric {
  id: string;
  date: string;
  weight: number | null;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  heart_rate: number | null;
  temperature: number | null;
  blood_glucose: number | null;
  spo2: number | null;
  notes: string | null;
  created_at: string;
}

export interface MealItem {
  id: string;
  meal_id: string;
  name: string;
  brand: string | null;
  quantity: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number | null;
  sodium: number | null;
}

export interface Meal {
  id: string;
  datetime: string;
  type: string;
  notes: string | null;
  created_at: string;
  meal_items: MealItem[];
}

export interface Supplement {
  id: string;
  name: string;
  brand: string | null;
  form: string;
  dose_amount: number;
  dose_unit: string;
  frequency: string;
  purpose: string | null;
  is_active: boolean;
  start_date: string;
  notes: string | null;
  created_at: string;
  supplement_logs?: SupplementLog[];
}

export interface SupplementLog {
  id: string;
  supplement_id: string;
  taken_at: string;
  dose_amount: number;
  with_food: boolean;
  notes: string | null;
}

export interface Symptom {
  id: string;
  symptom_name: string;
  category: string;
  severity: number;
  onset_time: string;
  duration: string | null;
  body_location: string | null;
  triggers: string | null;
  notes: string | null;
  created_at: string;
}

export interface MoodCheck {
  id: string;
  recorded_at: string;
  mood: number;
  energy: number;
  clarity: number;
  stress: number;
  notes: string | null;
}

export interface Hydration {
  id: string;
  logged_at: string;
  amount_ml: number;
  beverage: string;
}

export interface AIInsight {
  id: string;
  generated_at: string;
  type: string;
  title: string;
  body: string;
  confidence_score: number;
  dismissed: boolean;
}

export interface TodaySummary {
  calories: number;
  waterMl: number;
  supplementsTaken: number;
  supplementsTotal: number;
  symptomsCount: number;
  latestMood: number | null;
  latestEnergy: number | null;
}

export interface MacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}
