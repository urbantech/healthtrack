import { NextRequest, NextResponse } from 'next/server';
import { db, TABLES } from '@/lib/zerodb';

const strip = (r: any) => {
  const { _row_id, ...rest } = r;
  return rest;
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const now = new Date().toISOString();

    const result = await db.insert(TABLES.HYDRATION, {
      id: crypto.randomUUID(),
      amount_ml: body.amountMl,
      beverage: body.beverage ?? 'water',
      logged_at: now,
    });

    return NextResponse.json(strip(result.row_data));
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function GET() {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStartISO = today.toISOString();

    const rows = await db.query(
      TABLES.HYDRATION,
      { logged_at: { $gte: todayStartISO } },
      { limit: 200 },
    );

    const logs = rows.map(strip);
    const totalMl = rows.reduce((sum: number, r: any) => sum + r.amount_ml, 0);

    return NextResponse.json({ logs, totalMl });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
