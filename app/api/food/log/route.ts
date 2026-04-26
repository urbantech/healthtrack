import { NextRequest, NextResponse } from 'next/server';

const ZERODB_BASE_URL = 'https://api.ainative.studio';

function zerodbHeaders(): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${process.env.ZERODB_API_KEY}`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, items, notes } = body;

    const now = new Date().toISOString();
    const mealId = crypto.randomUUID();

    // Build embedded items with their own IDs and the parent meal_id
    const embeddedItems = (items ?? []).map((item: Record<string, unknown>) => ({
      id: crypto.randomUUID(),
      meal_id: mealId,
      ...item,
    }));

    const mealRow = {
      id: mealId,
      type,
      notes: notes ?? null,
      datetime: now,
      created_at: now,
      items: embeddedItems,
    };

    const insertRes = await fetch(`${ZERODB_BASE_URL}/zerodb/tables/meals/rows`, {
      method: 'POST',
      headers: zerodbHeaders(),
      body: JSON.stringify({ rows: [mealRow] }),
    });

    if (!insertRes.ok) {
      const errBody = await insertRes.text();
      throw new Error(`ZeroDB insert failed (${insertRes.status}): ${errBody}`);
    }

    // Return the meal shaped to match the frontend Meal type
    const responseMeal = {
      id: mealRow.id,
      datetime: mealRow.datetime,
      type: mealRow.type,
      notes: mealRow.notes,
      created_at: mealRow.created_at,
      meal_items: mealRow.items,
    };

    return NextResponse.json(responseMeal);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function GET() {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const queryRes = await fetch(`${ZERODB_BASE_URL}/zerodb/tables/meals/query`, {
      method: 'POST',
      headers: zerodbHeaders(),
      body: JSON.stringify({
        filter: {
          datetime: { $gte: sevenDaysAgo.toISOString() },
        },
        sort: { datetime: -1 },
      }),
    });

    if (!queryRes.ok) {
      const errBody = await queryRes.text();
      throw new Error(`ZeroDB query failed (${queryRes.status}): ${errBody}`);
    }

    const { rows } = await queryRes.json();

    // Map each row: rename embedded items to meal_items for frontend compatibility
    const meals = (rows ?? []).map((row: Record<string, unknown>) => {
      const { items, ...rest } = row;
      return { ...rest, meal_items: items ?? [] };
    });

    return NextResponse.json(meals);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
