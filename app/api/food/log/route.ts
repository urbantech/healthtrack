import { NextRequest, NextResponse } from 'next/server';
import { db, TABLES } from '@/lib/zerodb';

const strip = (r: any) => {
  const { _row_id, ...rest } = r;
  return rest;
};

// ---------------------------------------------------------------------------
// POST  - log a new meal
// ---------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, items, notes } = body;

    const now = new Date().toISOString();

    const mealRow = {
      id: crypto.randomUUID(),
      datetime: now,
      type,
      notes: notes ?? null,
      items: (items ?? []).map((item: Record<string, unknown>) => ({
        id: crypto.randomUUID(),
        ...item,
      })),
    };

    await db.insert(TABLES.MEALS, mealRow);

    // Return the meal shaped to match the frontend Meal type
    return NextResponse.json({
      ...mealRow,
      meal_items: mealRow.items,
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// GET   - return meals from the last 7 days
// ---------------------------------------------------------------------------
export async function GET() {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const sevenDaysAgoISO = sevenDaysAgo.toISOString();

    const rows = await db.query(
      TABLES.MEALS,
      { datetime: { $gte: sevenDaysAgoISO } },
      { limit: 100 },
    );

    // Map items -> meal_items, strip _row_id, sort by datetime desc
    const meals = (rows ?? [])
      .map((row: any) => {
        const { _row_id, items, ...rest } = row;
        return { ...rest, meal_items: items ?? [] };
      })
      .sort((a: any, b: any) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime());

    return NextResponse.json(meals);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
