import { NextResponse } from 'next/server';

const ZERODB_BASE_URL = 'https://api.ainative.studio';

/**
 * Query rows from a ZeroDB table with a date filter.
 */
async function queryTable(
  table: string,
  dateField: string,
  sinceISO: string
): Promise<unknown[]> {
  const res = await fetch(`${ZERODB_BASE_URL}/zerodb/tables/${table}/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.ZERODB_API_KEY}`,
    },
    body: JSON.stringify({
      filter: { [dateField]: { $gte: sinceISO } },
    }),
  });

  if (!res.ok) {
    throw new Error(`ZeroDB query error on ${table}: ${res.status}`);
  }

  const json = await res.json();
  return json.data ?? json.rows ?? json ?? [];
}

/**
 * Delete rows from a ZeroDB table matching a filter.
 */
async function deleteRows(
  table: string,
  filter: Record<string, unknown>
): Promise<void> {
  const res = await fetch(`${ZERODB_BASE_URL}/zerodb/tables/${table}/rows`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.ZERODB_API_KEY}`,
    },
    body: JSON.stringify({ filter }),
  });

  if (!res.ok) {
    throw new Error(`ZeroDB delete error on ${table}: ${res.status}`);
  }
}

/**
 * Insert rows into a ZeroDB table.
 */
async function insertRows(
  table: string,
  rows: Record<string, unknown>[]
): Promise<void> {
  const res = await fetch(`${ZERODB_BASE_URL}/zerodb/tables/${table}/rows`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.ZERODB_API_KEY}`,
    },
    body: JSON.stringify({ rows }),
  });

  if (!res.ok) {
    throw new Error(`ZeroDB insert error on ${table}: ${res.status}`);
  }
}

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
      return NextResponse.json(
        { error: 'ANTHROPIC_API_KEY not configured', insights: [] },
        { status: 200 }
      );
    }

    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
    const sinceISO = fourteenDaysAgo.toISOString();

    // Fetch 14-day data from all 6 health tables in parallel
    const [biometrics, meals, symptoms, moodChecks, hydration, supplementLogs] =
      await Promise.all([
        queryTable('daily_biometrics', 'date', sinceISO),
        queryTable('meals', 'datetime', sinceISO),
        queryTable('symptoms', 'onset_time', sinceISO),
        queryTable('mood_checks', 'recorded_at', sinceISO),
        queryTable('hydration', 'logged_at', sinceISO),
        queryTable('supplement_logs', 'taken_at', sinceISO),
      ]);

    const healthData = {
      biometrics,
      meals,
      symptoms,
      moodChecks,
      hydration,
      supplementLogs,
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
    await deleteRows('ai_insights', { dismissed: false });

    if (insights.length > 0) {
      const now = new Date().toISOString();
      const insightRows = insights.map((ins) => ({
        id: crypto.randomUUID(),
        type: ins.type,
        title: ins.title,
        body: ins.body,
        confidence_score: ins.confidenceScore ?? 0.5,
        dismissed: false,
        generated_at: now,
      }));
      await insertRows('ai_insights', insightRows);
    }

    // Return all non-dismissed insights sorted by generated_at descending
    const freshData = await queryNonDismissedInsights();

    return NextResponse.json({ insights: freshData });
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
    const data = await queryNonDismissedInsights();
    return NextResponse.json({ insights: data });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

/**
 * Fetch non-dismissed insights from ZeroDB, sorted by generated_at descending.
 */
async function queryNonDismissedInsights(): Promise<unknown[]> {
  const res = await fetch(
    `${ZERODB_BASE_URL}/zerodb/tables/ai_insights/query`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.ZERODB_API_KEY}`,
      },
      body: JSON.stringify({
        filter: { dismissed: false },
        sort: { generated_at: -1 },
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`ZeroDB query error on ai_insights: ${res.status}`);
  }

  const json = await res.json();
  return json.data ?? json.rows ?? json ?? [];
}
