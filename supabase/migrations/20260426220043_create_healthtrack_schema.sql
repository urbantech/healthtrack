/*
  # HealthTrack Database Schema

  1. New Tables
    - `daily_biometrics` - Daily health measurements (weight, BP, HR, etc.)
    - `meals` - Meal records grouped by type and datetime
    - `meal_items` - Individual food items within a meal
    - `supplements` - Supplement definitions
    - `supplement_logs` - Individual supplement intake records
    - `symptoms` - Symptom entries with severity and category
    - `mood_checks` - Mood, energy, clarity, stress check-ins
    - `hydration` - Water/beverage intake logs
    - `ai_insights` - AI-generated health insights

  2. Security
    - RLS enabled on all tables
    - Public read/write for now (single-user health tracker, no auth)

  Note: This is a personal health tracker - RLS policies allow all operations
  as there is no user authentication in this MVP version.
*/

CREATE TABLE IF NOT EXISTS daily_biometrics (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  date timestamptz DEFAULT now(),
  weight float,
  bp_systolic int,
  bp_diastolic int,
  heart_rate int,
  temperature float,
  blood_glucose float,
  spo2 int,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE daily_biometrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on daily_biometrics"
  ON daily_biometrics
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow insert on daily_biometrics"
  ON daily_biometrics
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow update on daily_biometrics"
  ON daily_biometrics
  FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE TABLE IF NOT EXISTS meals (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  datetime timestamptz DEFAULT now(),
  type text NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE meals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select on meals"
  ON meals FOR SELECT TO anon USING (true);

CREATE POLICY "Allow insert on meals"
  ON meals FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow update on meals"
  ON meals FOR UPDATE TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Allow delete on meals"
  ON meals FOR DELETE TO anon USING (true);

CREATE TABLE IF NOT EXISTS meal_items (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  meal_id text NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  name text NOT NULL,
  brand text,
  quantity float NOT NULL DEFAULT 1,
  unit text NOT NULL DEFAULT 'serving',
  calories int NOT NULL DEFAULT 0,
  protein float NOT NULL DEFAULT 0,
  carbs float NOT NULL DEFAULT 0,
  fat float NOT NULL DEFAULT 0,
  fiber float,
  sodium float
);

ALTER TABLE meal_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select on meal_items"
  ON meal_items FOR SELECT TO anon USING (true);

CREATE POLICY "Allow insert on meal_items"
  ON meal_items FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow delete on meal_items"
  ON meal_items FOR DELETE TO anon USING (true);

CREATE TABLE IF NOT EXISTS supplements (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name text NOT NULL,
  brand text,
  form text NOT NULL DEFAULT 'capsule',
  dose_amount float NOT NULL DEFAULT 1,
  dose_unit text NOT NULL DEFAULT 'mg',
  frequency text NOT NULL DEFAULT 'daily',
  purpose text,
  is_active boolean NOT NULL DEFAULT true,
  start_date timestamptz DEFAULT now(),
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE supplements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select on supplements"
  ON supplements FOR SELECT TO anon USING (true);

CREATE POLICY "Allow insert on supplements"
  ON supplements FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow update on supplements"
  ON supplements FOR UPDATE TO anon USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS supplement_logs (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  supplement_id text NOT NULL REFERENCES supplements(id) ON DELETE CASCADE,
  taken_at timestamptz DEFAULT now(),
  dose_amount float NOT NULL DEFAULT 1,
  with_food boolean NOT NULL DEFAULT false,
  notes text
);

ALTER TABLE supplement_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select on supplement_logs"
  ON supplement_logs FOR SELECT TO anon USING (true);

CREATE POLICY "Allow insert on supplement_logs"
  ON supplement_logs FOR INSERT TO anon WITH CHECK (true);

CREATE TABLE IF NOT EXISTS symptoms (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  symptom_name text NOT NULL,
  category text NOT NULL DEFAULT 'other',
  severity int NOT NULL DEFAULT 5,
  onset_time timestamptz DEFAULT now(),
  duration text,
  body_location text,
  triggers text,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE symptoms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select on symptoms"
  ON symptoms FOR SELECT TO anon USING (true);

CREATE POLICY "Allow insert on symptoms"
  ON symptoms FOR INSERT TO anon WITH CHECK (true);

CREATE TABLE IF NOT EXISTS mood_checks (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  recorded_at timestamptz DEFAULT now(),
  mood int NOT NULL DEFAULT 3,
  energy int NOT NULL DEFAULT 5,
  clarity int NOT NULL DEFAULT 5,
  stress int NOT NULL DEFAULT 5,
  notes text
);

ALTER TABLE mood_checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select on mood_checks"
  ON mood_checks FOR SELECT TO anon USING (true);

CREATE POLICY "Allow insert on mood_checks"
  ON mood_checks FOR INSERT TO anon WITH CHECK (true);

CREATE TABLE IF NOT EXISTS hydration (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  logged_at timestamptz DEFAULT now(),
  amount_ml int NOT NULL DEFAULT 250,
  beverage text NOT NULL DEFAULT 'water'
);

ALTER TABLE hydration ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select on hydration"
  ON hydration FOR SELECT TO anon USING (true);

CREATE POLICY "Allow insert on hydration"
  ON hydration FOR INSERT TO anon WITH CHECK (true);

CREATE TABLE IF NOT EXISTS ai_insights (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  generated_at timestamptz DEFAULT now(),
  type text NOT NULL DEFAULT 'recommendation',
  title text NOT NULL,
  body text NOT NULL,
  confidence_score float NOT NULL DEFAULT 0.5,
  dismissed boolean NOT NULL DEFAULT false
);

ALTER TABLE ai_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow select on ai_insights"
  ON ai_insights FOR SELECT TO anon USING (true);

CREATE POLICY "Allow insert on ai_insights"
  ON ai_insights FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow update on ai_insights"
  ON ai_insights FOR UPDATE TO anon USING (true) WITH CHECK (true);
