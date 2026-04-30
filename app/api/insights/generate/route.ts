import { NextRequest, NextResponse } from 'next/server';
import { db, TABLES } from '@/lib/zerodb';

/** Strip the internal _row_id before returning data to the client. */
const strip = (r: any) => {
  const { _row_id, ...rest } = r;
  return rest;
};

/**
 * POST /api/insights/generate
 *
 * 1. Fetch 14-day health data from all 6 tables in parallel
 * 2. Send to Claude for analysis
 * 3. Replace non-dismissed insights with fresh ones
 * 4. Return current non-dismissed insights
 */
export async function POST() {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ insights: [] });
    }

    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
    const sinceISO = fourteenDaysAgo.toISOString();

    // Fetch 14-day data from all 6 health tables in parallel
    const [biometrics, meals, symptoms, moodChecks, hydration, supplementLogs] =
      await Promise.all([
        db.query(TABLES.BIOMETRICS, { date: { $gte: sinceISO } }, { limit: 500 }),
        db.query(TABLES.MEALS, { datetime: { $gte: sinceISO } }, { limit: 500 }),
        db.query(TABLES.SYMPTOMS, { onset_time: { $gte: sinceISO } }, { limit: 500 }),
        db.query(TABLES.MOOD_CHECKS, { recorded_at: { $gte: sinceISO } }, { limit: 500 }),
        db.query(TABLES.HYDRATION, { logged_at: { $gte: sinceISO } }, { limit: 500 }),
        db.query(TABLES.SUPPLEMENT_LOGS, { taken_at: { $gte: sinceISO } }, { limit: 500 }),
      ]);

    // Strip _row_id from all rows before sending to Claude
    const healthData = {
      biometrics: biometrics.map(strip),
      meals: meals.map(strip),
      symptoms: symptoms.map(strip),
      moodChecks: moodChecks.map(strip),
      hydration: hydration.map(strip),
      supplementLogs: supplementLogs.map(strip),
    };

    // Send health data to Claude for insight generation
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: `Analyze this personal health data and return a JSON array of 3-5 insights. Each insight: { type: "correlation"|"trend"|"recommendation"|"warning", title: string (max 8 words), body: string (max 40 words), confidenceScore: 0.0-1.0 }. Return ONLY valid JSON array, no markdown. Data: ${JSON.stringify(healthData)}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.content?.[0]?.text ?? '[]';

    let insights: Array<{
      type: string;
      title: string;
      body: string;
      confidenceScore: number;
    }> = [];
    try {
      insights = JSON.parse(content);
    } catch {
      insights = [];
    }

    // Delete old non-dismissed insights before inserting new ones
    await db.deleteWhere(TABLES.AI_INSIGHTS, { dismissed: false });

    // Insert each insight one at a time (no bulk API)
    const now = new Date().toISOString();
    for (const ins of insights) {
      await db.insert(TABLES.AI_INSIGHTS, {
        id: crypto.randomUUID(),
        type: ins.type,
        title: ins.title,
        body: ins.body,
        confidence_score: ins.confidenceScore ?? 0.5,
        dismissed: false,
        generated_at: now,
      });
    }

    // Return all non-dismissed insights
    const final = await db.query(TABLES.AI_INSIGHTS, { dismissed: false }, { limit: 100 });

    return NextResponse.json({ insights: final.map(strip) });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

/**
 * GET /api/insights/generate
 *
 * Return all non-dismissed insights sorted by generated_at descending.
 */
export async function GET() {
  try {
    const rows = await db.query(TABLES.AI_INSIGHTS, { dismissed: false }, { limit: 100 });
    const sorted = rows
      .map(strip)
      .sort((a: any, b: any) =>
        (b.generated_at ?? '').localeCompare(a.generated_at ?? '')
      );
    return NextResponse.json({ insights: sorted });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

/**
 * DELETE /api/insights/generate?id=...
 *
 * Dismiss a single insight by marking it as dismissed.
 */
export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Missing id query parameter' }, { status: 400 });
    }

    const rows = await db.query(TABLES.AI_INSIGHTS, { id }, { limit: 1 });
    if (rows.length > 0) {
      await db.update(TABLES.AI_INSIGHTS, rows[0]._row_id, {
        ...strip(rows[0]),
        dismissed: true,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
