import { NextRequest, NextResponse } from 'next/server';

const ZERODB_BASE = 'https://api.ainative.studio';
const TABLE = 'hydration';

function headers() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${process.env.ZERODB_API_KEY}`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { amountMl, beverage } = body;

    const row = {
      id: crypto.randomUUID(),
      amount_ml: amountMl,
      beverage: beverage ?? 'water',
      logged_at: new Date().toISOString(),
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
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const res = await fetch(`${ZERODB_BASE}/zerodb/tables/${TABLE}/query`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        filter: {
          logged_at: { $gte: today.toISOString() },
        },
        sort: { logged_at: 1 },
        limit: 1000,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`ZeroDB query failed (${res.status}): ${err}`);
    }

    const data = await res.json();
    const logs = data.rows ?? data;
    const totalMl = (logs ?? []).reduce(
      (sum: number, h: { amount_ml: number }) => sum + h.amount_ml,
      0
    );

    return NextResponse.json({ logs, totalMl });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
