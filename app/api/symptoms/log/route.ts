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

    const result = await db.insert(TABLES.SYMPTOMS, {
      id: crypto.randomUUID(),
      symptom_name: body.symptomName,
      category: body.category,
      severity: body.severity,
      body_location: body.bodyLocation,
      duration: body.duration,
      triggers: body.triggers,
      notes: body.notes,
      onset_time: now,
      created_at: now,
    });

    return NextResponse.json(strip(result.row_data));
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function GET() {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoISO = thirtyDaysAgo.toISOString();

    const rows = await db.query(
      TABLES.SYMPTOMS,
      { onset_time: { $gte: thirtyDaysAgoISO } },
      { limit: 200 },
    );

    const logs = rows
      .map(strip)
      .sort((a: any, b: any) =>
        new Date(b.onset_time).getTime() - new Date(a.onset_time).getTime()
      );

    return NextResponse.json(logs);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
