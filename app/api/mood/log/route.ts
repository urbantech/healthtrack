import { NextRequest, NextResponse } from 'next/server';
import { db, TABLES } from '@/lib/zerodb';

const strip = (r: any) => {
  const { _row_id, ...rest } = r;
  return rest;
};

// ---------------------------------------------------------------------------
// POST  - log a mood check
// ---------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { mood, energy, clarity, stress, notes } = body;

    const row = {
      id: crypto.randomUUID(),
      mood,
      energy,
      clarity,
      stress,
      notes: notes ?? null,
      recorded_at: new Date().toISOString(),
    };

    await db.insert(TABLES.MOOD_CHECKS, row);

    return NextResponse.json(row);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// GET   - return mood checks from the last 14 days
// ---------------------------------------------------------------------------
export async function GET() {
  try {
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
    const fourteenDaysAgoISO = fourteenDaysAgo.toISOString();

    const rows = await db.query(
      TABLES.MOOD_CHECKS,
      { recorded_at: { $gte: fourteenDaysAgoISO } },
      { limit: 100 },
    );

    // Strip _row_id and sort by recorded_at desc
    const sorted = (rows ?? [])
      .map(strip)
      .sort((a: any, b: any) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());

    return NextResponse.json(sorted);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
