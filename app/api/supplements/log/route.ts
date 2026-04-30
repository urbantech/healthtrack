import { NextRequest, NextResponse } from 'next/server';
import { db, TABLES } from '@/lib/zerodb';

const strip = (r: any) => {
  const { _row_id, ...rest } = r;
  return rest;
};

/**
 * GET -- Return all active supplements with their recent logs (last 7 days).
 *
 * Since ZeroDB does not support relational joins, we issue two queries and
 * merge the supplement_logs onto each supplement in application code.
 */
export async function GET() {
  try {
    // 1) Query active supplements
    const supplements = await db.query(
      TABLES.SUPPLEMENTS,
      { is_active: true },
      { limit: 100 },
    );

    if (supplements.length === 0) {
      return NextResponse.json([]);
    }

    // 2) Query supplement_logs from the last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const sevenDaysAgoISO = sevenDaysAgo.toISOString();

    const logs = await db.query(
      TABLES.SUPPLEMENT_LOGS,
      { taken_at: { $gte: sevenDaysAgoISO } },
      { limit: 500 },
    );

    // 3) Group logs by supplement_id for efficient merging
    const logsBySupplementId: Record<string, any[]> = {};
    for (const log of logs) {
      const sid = log.supplement_id;
      if (!logsBySupplementId[sid]) {
        logsBySupplementId[sid] = [];
      }
      logsBySupplementId[sid].push(strip(log));
    }

    // 4) Merge logs onto their parent supplement and strip _row_id
    const merged = supplements.map((supplement: any) => ({
      ...strip(supplement),
      supplement_logs: logsBySupplementId[supplement.id] ?? [],
    }));

    return NextResponse.json(merged);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

/**
 * POST -- Log a supplement intake (insert a new supplement_log row).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const now = new Date().toISOString();

    const result = await db.insert(TABLES.SUPPLEMENT_LOGS, {
      id: crypto.randomUUID(),
      supplement_id: body.supplementId,
      dose_amount: body.doseAmount,
      with_food: body.withFood ?? false,
      notes: body.notes ?? null,
      taken_at: now,
    });

    return NextResponse.json(strip(result.row_data));
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

/**
 * PUT -- Create a new supplement definition.
 */
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const now = new Date().toISOString();

    const result = await db.insert(TABLES.SUPPLEMENTS, {
      id: crypto.randomUUID(),
      name: body.name,
      brand: body.brand ?? null,
      form: body.form ?? 'capsule',
      dose_amount: body.doseAmount,
      dose_unit: body.doseUnit,
      frequency: body.frequency,
      purpose: body.purpose ?? null,
      notes: body.notes ?? null,
      is_active: true,
      start_date: now,
      created_at: now,
    });

    return NextResponse.json(strip(result.row_data));
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
