import { NextRequest, NextResponse } from 'next/server';
import { TABLES } from '@/lib/zerodb';
import type { DailyBiometric } from '@/lib/types';

const ZERODB_BASE = 'https://api.ainative.studio';
const TABLE = TABLES.BIOMETRICS;

/**
 * Helper: execute a ZeroDB REST call and return the parsed JSON body.
 * Throws on non-2xx responses so callers can rely on a single catch block.
 */
async function zerodbFetch<T = unknown>(
  path: string,
  method: 'POST' | 'PUT',
  body: Record<string, unknown>,
): Promise<T> {
  const res = await fetch(`${ZERODB_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.ZERODB_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`ZeroDB ${method} ${path} failed (${res.status}): ${text}`);
  }

  return res.json() as Promise<T>;
}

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

    // Determine today's date boundaries (local midnight → next midnight)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Check for an existing record created today
    const queryResult = await zerodbFetch<{ rows: DailyBiometric[] }>(
      `/zerodb/tables/${TABLE}/query`,
      'POST',
      {
        filter: {
          date: {
            $gte: today.toISOString(),
            $lt: tomorrow.toISOString(),
          },
        },
        sort: { date: 1 },
        limit: 1,
      },
    );

    const existing = queryResult.rows?.[0];

    const fields = {
      weight,
      bp_systolic: bpSystolic,
      bp_diastolic: bpDiastolic,
      heart_rate: heartRate,
      temperature,
      blood_glucose: bloodGlucose,
      spo2,
      notes,
    };

    let saved: DailyBiometric;

    if (existing) {
      // Update the existing record
      const updateResult = await zerodbFetch<{ rows: DailyBiometric[] }>(
        `/zerodb/tables/${TABLE}/rows`,
        'PUT',
        {
          filter: { id: existing.id },
          update: { $set: fields },
        },
      );
      saved = updateResult.rows?.[0] ?? { ...existing, ...fields };
    } else {
      // Insert a new record
      const now = new Date().toISOString();
      const newRecord: DailyBiometric = {
        id: crypto.randomUUID(),
        date: now,
        created_at: now,
        weight: weight ?? null,
        bp_systolic: bpSystolic ?? null,
        bp_diastolic: bpDiastolic ?? null,
        heart_rate: heartRate ?? null,
        temperature: temperature ?? null,
        blood_glucose: bloodGlucose ?? null,
        spo2: spo2 ?? null,
        notes: notes ?? null,
      };

      const insertResult = await zerodbFetch<{ rows: DailyBiometric[] }>(
        `/zerodb/tables/${TABLE}/rows`,
        'POST',
        { rows: [newRecord] },
      );
      saved = insertResult.rows?.[0] ?? newRecord;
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

    const queryResult = await zerodbFetch<{ rows: DailyBiometric[] }>(
      `/zerodb/tables/${TABLE}/query`,
      'POST',
      {
        filter: {
          date: { $gte: thirtyDaysAgo.toISOString() },
        },
        sort: { date: 1 },
        limit: 100,
      },
    );

    return NextResponse.json(queryResult.rows ?? []);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
