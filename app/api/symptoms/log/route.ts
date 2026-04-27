import { NextRequest, NextResponse } from 'next/server';

const ZERODB_BASE = 'https://api.ainative.studio';
const TABLE = 'symptoms';

function headers() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${process.env.ZERODB_API_KEY}`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { symptomName, category, severity, duration, bodyLocation, triggers, notes } = body;

    const row = {
      id: crypto.randomUUID(),
      symptom_name: symptomName,
      category,
      severity,
      duration,
      body_location: bodyLocation,
      triggers,
      notes,
      onset_time: new Date().toISOString(),
      created_at: new Date().toISOString(),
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
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const res = await fetch(`${ZERODB_BASE}/zerodb/tables/${TABLE}/query`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        filter: {
          onset_time: { $gte: thirtyDaysAgo.toISOString() },
        },
        sort: { onset_time: -1 },
        limit: 200,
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
