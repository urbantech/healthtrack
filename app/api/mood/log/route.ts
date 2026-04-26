import { NextRequest, NextResponse } from 'next/server';

const ZERODB_BASE = 'https://api.ainative.studio';
const TABLE = 'mood_checks';

function headers() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${process.env.ZERODB_API_KEY}`,
  };
}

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
      notes,
      recorded_at: new Date().toISOString(),
    };

    const res = await fetch(`${ZERODB_BASE}/zerodb/tables/${TABLE}/rows`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ rows: [row] }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`ZeroDB insert failed (${res.status}): ${err}`);
    }

    return NextResponse.json(row);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function GET() {
  try {
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const res = await fetch(`${ZERODB_BASE}/zerodb/tables/${TABLE}/query`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        filter: {
          recorded_at: { $gte: fourteenDaysAgo.toISOString() },
        },
        sort: { recorded_at: -1 },
        limit: 1000,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`ZeroDB query failed (${res.status}): ${err}`);
    }

    const data = await res.json();
    return NextResponse.json(data.rows ?? data);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
