/**
 * ZeroDB client for HealthTrack.
 *
 * Base: https://api.ainative.studio/api/v1
 * Auth: X-API-Key header (via @ainative/sdk AINativeClient)
 * All table paths: /projects/:projectId/database/tables/:tableName/rows
 *
 * Key gotchas:
 *  - INSERT: POST with { row_data: {...} } — one row at a time
 *  - QUERY:  GET with ?filter=JSON.stringify({...})&limit=N&skip=N
 *            response.data.data[] = [{ row_id, row_data }]
 *  - UPDATE: PUT /:rowId with { row_data: {...} } — needs internal row_id
 *  - DELETE: DELETE /:rowId — needs internal row_id, no bulk
 *  - row_id ≠ your id field — always use row_id for mutations
 */

import { AINativeClient } from '@ainative/sdk';

const client = new AINativeClient({ apiKey: process.env.ZERODB_API_KEY! });
const pid = process.env.ZERODB_PROJECT_ID!;

export const TABLES = {
  MEALS:           'meals',
  BIOMETRICS:      'daily_biometrics',
  SUPPLEMENTS:     'supplements',
  SUPPLEMENT_LOGS: 'supplement_logs',
  SYMPTOMS:        'symptoms',
  MOOD_CHECKS:     'mood_checks',
  HYDRATION:       'hydration',
  AI_INSIGHTS:     'ai_insights',
} as const;

export type TableName = (typeof TABLES)[keyof typeof TABLES];

const base = (table: string) =>
  `/projects/${pid}/database/tables/${table}/rows`;

export const db = {
  /** Insert a single row. Returns the internal row_id. */
  async insert(tableName: string, rowData: object): Promise<{ row_id: string; row_data: any }> {
    const res = await client.post(base(tableName), { row_data: rowData });
    return res.data;
  },

  /**
   * Query rows. Returns plain row_data objects with _row_id attached.
   * filter: plain object e.g. { date: { $gte: '...' } }
   */
  async query(
    tableName: string,
    filter?: object,
    opts?: { limit?: number; skip?: number },
  ): Promise<any[]> {
    const params = new URLSearchParams();
    if (filter && Object.keys(filter).length) {
      params.set('filter', JSON.stringify(filter));
    }
    if (opts?.limit !== undefined) params.set('limit', String(opts.limit));
    if (opts?.skip  !== undefined) params.set('skip',  String(opts.skip));

    const qs = params.toString();
    const url = `${base(tableName)}${qs ? `?${qs}` : ''}`;
    const res = await client.get(url);
    const items: { row_id: string; row_data: any }[] = res.data?.data ?? [];
    // Attach _row_id to each record so callers can do mutations
    return items.map(item => ({ ...item.row_data, _row_id: item.row_id }));
  },

  /** Update a single row by internal row_id. */
  async update(tableName: string, rowId: string, rowData: object): Promise<any> {
    const res = await client.put(`${base(tableName)}/${rowId}`, { row_data: rowData });
    return res.data;
  },

  /** Delete a single row by internal row_id. */
  async delete(tableName: string, rowId: string): Promise<void> {
    await (client as any).delete(`${base(tableName)}/${rowId}`);
  },

  /**
   * Delete ALL rows matching a filter.
   * Queries for row_ids first, then deletes each individually (no bulk API).
   */
  async deleteWhere(tableName: string, filter: object): Promise<void> {
    const params = new URLSearchParams();
    params.set('filter', JSON.stringify(filter));
    params.set('limit', '500');
    const res = await client.get(`${base(tableName)}?${params.toString()}`);
    const items: { row_id: string }[] = res.data?.data ?? [];
    await Promise.all(
      items.map(item => (client as any).delete(`${base(tableName)}/${item.row_id}`))
    );
  },
} as const;
