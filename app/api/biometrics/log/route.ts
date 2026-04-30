import { NextRequest, NextResponse } from 'next/server';
import { db, TABLES } from '@/lib/zerodb';
import type { DailyBiometric } from '@/lib/types';

const strip = (r: any) => {
  const { _row_id, ...rest } = r;
  return rest;
};

// ---------------------------------------------------------------------------
// POST  - upsert today's biometric record
// ---------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      weight,
      bpSystolic,
      bpDiastolic,
      heartRate,
      temperature,
      bloodGlucose,
      spo2,
      notes,
    } = body;

    // Determine today's date boundaries (local midnight -> next midnight)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayISO = today.toISOString();
    const tomorrowISO = tomorrow.toISOString();

    // Check for an existing record created today
    const rows = await db.query(
      TABLES.BIOMETRICS,
      { date: { $gte: todayISO, $lt: tomorrowISO } },
      { limit: 1 },
    );

    const existing = rows?.[0];

    const fields = {
      weight: weight ?? null,
      bp_systolic: bpSystolic ?? null,
      bp_diastolic: bpDiastolic ?? null,
      heart_rate: heartRate ?? null,
      temperature: temperature ?? null,
      blood_glucose: bloodGlucose ?? null,
      spo2: spo2 ?? null,
      notes: notes ?? null,
    };

    let saved: DailyBiometric;

    if (existing && existing._row_id) {
      // Update the existing record
      const result = await db.update(TABLES.BIOMETRICS, existing._row_id, fields);
      saved = strip(result?.row_data ?? { ...existing, ...fields });
    } else {
      // Insert a new record
      const now = new Date().toISOString();
      const newRecord = {
        id: crypto.randomUUID(),
        date: now,
        created_at: now,
        ...fields,
      };

      const result = await db.insert(TABLES.BIOMETRICS, newRecord);
      saved = strip(result?.row_data ?? newRecord);
    }

    return NextResponse.json(saved);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// GET   - return biometric records from the last 30 days
// ---------------------------------------------------------------------------
export async function GET() {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoISO = thirtyDaysAgo.toISOString();

    const rows = await db.query(
      TABLES.BIOMETRICS,
      { date: { $gte: thirtyDaysAgoISO } },
      { limit: 100 },
    );

    // Sort by date ascending and strip _row_id from each row
    const sorted = (rows ?? [])
      .map(strip)
      .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return NextResponse.json(sorted);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
