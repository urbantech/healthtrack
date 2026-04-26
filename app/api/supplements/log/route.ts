import { NextRequest, NextResponse } from 'next/server';

const ZERODB_BASE = 'https://api.ainative.studio';

/**
 * Helper to call the ZeroDB REST API with consistent auth and error handling.
 */
async function zerodbFetch(path: string, body: Record<string, unknown>) {
  const res = await fetch(`${ZERODB_BASE}${path}`, {
    method: path.includes('/query') ? 'POST' : /rows$/.test(path) ? 'POST' : 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.ZERODB_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`ZeroDB ${path} failed (${res.status}): ${detail}`);
  }

  return res.json();
}

async function zerodbQuery(table: string, filter: Record<string, unknown>) {
  return zerodbFetch(`/zerodb/tables/${table}/query`, { filter });
}

async function zerodbInsert(table: string, rows: Record<string, unknown>[]) {
  const res = await fetch(`${ZERODB_BASE}/zerodb/tables/${table}/rows`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.ZERODB_API_KEY}`,
    },
    body: JSON.stringify({ rows }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`ZeroDB insert into ${table} failed (${res.status}): ${detail}`);
  }

  return res.json();
}

/**
 * GET — Return all active supplements with their recent logs (last 7 days).
 *
 * Since ZeroDB does not support relational joins, we issue two queries and
 * merge the supplement_logs onto each supplement in application code.
 */
export async function GET() {
  try {
    // 1) Query active supplements
    const supplementsResult = await zerodbQuery('supplements', {
      is_active: true,
    });
    const supplements = supplementsResult.data ?? supplementsResult.rows ?? supplementsResult;

    if (!Array.isArray(supplements) || supplements.length === 0) {
      return NextResponse.json([]);
    }

    // 2) Query supplement_logs from the last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const logsResult = await zerodbQuery('supplement_logs', {
      taken_at: { $gte: sevenDaysAgo.toISOString() },
    });
    const logs = logsResult.data ?? logsResult.rows ?? logsResult;

    // 3) Group logs by supplement_id for efficient merging
    const logsBySupplementId: Record<string, typeof logs> = {};
    if (Array.isArray(logs)) {
      for (const log of logs) {
        const sid = log.supplement_id;
        if (!logsBySupplementId[sid]) {
          logsBySupplementId[sid] = [];
        }
        logsBySupplementId[sid].push(log);
      }
    }

    // 4) Merge logs onto their parent supplement
    const merged = supplements.map((supplement: { id: string }) => ({
      ...supplement,
      supplement_logs: logsBySupplementId[supplement.id] ?? [],
    }));

    return NextResponse.json(merged);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

/**
 * POST — Log a supplement intake (insert a new supplement_log row).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { supplementId, doseAmount, withFood, notes } = body;

    const row = {
      id: crypto.randomUUID(),
      supplement_id: supplementId,
      dose_amount: doseAmount,
      with_food: withFood ?? false,
      notes: notes ?? null,
      taken_at: new Date().toISOString(),
    };

    await zerodbInsert('supplement_logs', [row]);

    return NextResponse.json(row);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

/**
 * PUT — Create a new supplement definition.
 */
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, brand, form, doseAmount, doseUnit, frequency, purpose, notes } = body;

    const row = {
      id: crypto.randomUUID(),
      name,
      brand: brand ?? null,
      form: form ?? 'capsule',
      dose_amount: doseAmount,
      dose_unit: doseUnit,
      frequency,
      purpose: purpose ?? null,
      notes: notes ?? null,
      is_active: true,
      start_date: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };

    await zerodbInsert('supplements', [row]);

    return NextResponse.json(row);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
