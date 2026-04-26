import { AINativeClient } from '@ainative/sdk';

/**
 * ZeroDB client for HealthTrack.
 *
 * Replaces the previous Supabase client (see lib/supabase.ts).
 * All database operations now go through the AINative SDK's ZeroDB interface,
 * which provides row-level CRUD via the MCP-backed table endpoints as well as
 * vector, memory, event, and file operations through the typed SDK client.
 *
 * Environment requirement:
 *   ZERODB_API_KEY  - AINative Studio API key with ZeroDB access
 */

const apiKey = process.env.ZERODB_API_KEY;

if (!apiKey) {
  throw new Error(
    'Missing ZERODB_API_KEY environment variable. ' +
      'Set it in .env or your deployment environment before starting the app.'
  );
}

const client = new AINativeClient({
  apiKey,
  timeout: 30_000,
  maxRetries: 3,
  retryDelay: 1_000,
});

/**
 * Pre-configured ZeroDB client instance.
 * Usage:
 *   import { zerodb } from '@/lib/zerodb';
 *   const projects = await zerodb.projects.list();
 */
export const zerodb = client.zerodb;

/**
 * The underlying AINativeClient, exported for cases where direct HTTP
 * helpers (get/post/put/delete/patch) or the Agent Swarm client are needed.
 */
export const ainativeClient = client;

/**
 * Canonical table names used across the HealthTrack application.
 * Import these instead of hardcoding table name strings in route handlers.
 */
export const TABLES = {
  MEALS: 'meals',
  BIOMETRICS: 'daily_biometrics',
  SUPPLEMENTS: 'supplements',
  SUPPLEMENT_LOGS: 'supplement_logs',
  SYMPTOMS: 'symptoms',
  MOOD_CHECKS: 'mood_checks',
  HYDRATION: 'hydration',
  AI_INSIGHTS: 'ai_insights',
} as const;

/** Union type of all valid table names. */
export type TableName = (typeof TABLES)[keyof typeof TABLES];

// ---------------------------------------------------------------------------
// REST-based table CRUD helper
// ---------------------------------------------------------------------------
//
// The @ainative/sdk ZeroDBClient does NOT expose typed methods for row-level
// table operations (insert, query, update, delete). Those go through the REST
// API directly. The `db` helper below wraps native `fetch` calls so that every
// API route can simply `import { db } from '@/lib/zerodb'` and call
// `db.insert(...)`, `db.query(...)`, etc.
// ---------------------------------------------------------------------------

const ZERODB_BASE_URL = 'https://api.ainative.studio';

interface QueryOpts {
  sort?: Record<string, 'asc' | 'desc' | 1 | -1>;
  limit?: number;
  offset?: number;
}

async function zerodbFetch<T = any>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  body?: unknown,
): Promise<T> {
  const url = `${ZERODB_BASE_URL}${path}`;

  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(
      `ZeroDB API error [${res.status}] ${method} ${path}: ${text}`,
    );
  }

  // Some DELETE responses may return 204 No Content
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

/**
 * Lightweight wrapper around ZeroDB's table-row REST endpoints.
 *
 * Usage:
 *   import { db, TABLES } from '@/lib/zerodb';
 *
 *   await db.insert(TABLES.MEALS, [{ name: 'Oatmeal', calories: 300 }]);
 *   const rows = await db.query(TABLES.MEALS, { name: 'Oatmeal' });
 *   await db.update(TABLES.MEALS, { id: 1 }, { calories: 350 });
 *   await db.delete(TABLES.MEALS, { id: 1 });
 */
export const db = {
  /**
   * Insert one or more rows into a table.
   *
   * POST /zerodb/tables/{table_name}/rows
   */
  async insert(tableName: string, rows: object[]): Promise<any> {
    return zerodbFetch(
      `/zerodb/tables/${encodeURIComponent(tableName)}/rows`,
      'POST',
      { rows },
    );
  },

  /**
   * Query rows from a table with optional filter, sort, limit, and offset.
   *
   * POST /zerodb/tables/{table_name}/query
   */
  async query(
    tableName: string,
    filter?: object,
    opts?: QueryOpts,
  ): Promise<any[]> {
    return zerodbFetch(
      `/zerodb/tables/${encodeURIComponent(tableName)}/query`,
      'POST',
      {
        filter: filter ?? {},
        ...(opts?.sort !== undefined ? { sort: opts.sort } : {}),
        ...(opts?.limit !== undefined ? { limit: opts.limit } : {}),
        ...(opts?.offset !== undefined ? { offset: opts.offset } : {}),
      },
    );
  },

  /**
   * Update rows matching a filter.
   *
   * PUT /zerodb/tables/{table_name}/rows
   */
  async update(
    tableName: string,
    filter: object,
    update: object,
  ): Promise<any> {
    return zerodbFetch(
      `/zerodb/tables/${encodeURIComponent(tableName)}/rows`,
      'PUT',
      { filter, update },
    );
  },

  /**
   * Delete rows matching a filter.
   *
   * DELETE /zerodb/tables/{table_name}/rows
   */
  async delete(tableName: string, filter: object): Promise<any> {
    return zerodbFetch(
      `/zerodb/tables/${encodeURIComponent(tableName)}/rows`,
      'DELETE',
      { filter },
    );
  },
} as const;
