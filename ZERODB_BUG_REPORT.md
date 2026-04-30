# ZeroDB API Bug Report

**Date:** 2026-04-27  
**Reporter:** mina.j.park@gmail.com  
**Project:** healthtrack (ID: `0eea0054-8df7-474f-a3a6-5d2cfe4cb77d`)  
**API Base:** https://api.ainative.studio  

---

## Summary

All documented REST endpoints for NoSQL table row operations (insert, query, update, delete) return 404. The deprecated endpoint redirects to a canonical path that also returns 404. The API is completely unusable for table CRUD via REST.

---

## Issue 1 — Documented endpoints return 404

The documentation at https://docs.ainative.studio/docs/zerodb/tables/ specifies:

```
Base: https://api.ainative.studio/api/v1/public/zerodb/tables
POST /{name}/rows     → Insert rows
POST /{name}/query    → Query rows
PUT  /{name}/rows     → Update rows
DELETE /{name}/rows   → Delete rows
GET  /                → List tables
```

**All of these return 404:**

```bash
# Auth: both Bearer and X-API-Key tested

curl -X POST https://api.ainative.studio/api/v1/public/zerodb/tables/daily_biometrics/rows \
  -H "Authorization: Bearer sk_IWptAd_..." \
  -H "Content-Type: application/json" \
  -d '{"rows": [{"id": "test"}]}'
# → 404 Not found: /v1/public/zerodb/tables/daily_biometrics/rows

curl -X POST https://api.ainative.studio/api/v1/public/zerodb/tables/daily_biometrics/query \
  -H "Authorization: Bearer sk_IWptAd_..." \
  -H "Content-Type: application/json" \
  -d '{"filters": {}, "limit": 2}'
# → 404 Not found: /v1/public/zerodb/tables/daily_biometrics/query
```

---

## Issue 2 — Deprecated endpoint advertises a canonical path that also 404s

The only endpoint that responds (non-404) is `GET /zerodb/tables`, which returns a 410 Gone with this body:

```json
{
  "error": {
    "code": 410,
    "warning": "DEPRECATED",
    "deprecated_path": "/zerodb/tables",
    "canonical_path": "/v1/projects/{project_id}/database/tables",
    "deprecation_date": "2026-01-08",
    "removal_date": "2026-02-07",
    "message": "This endpoint has been deprecated. Please use the canonical path.",
    "issue": "#729"
  }
}
```

Following the advertised canonical path also returns 404:

```bash
curl https://api.ainative.studio/v1/projects/0eea0054-8df7-474f-a3a6-5d2cfe4cb77d/database/tables \
  -H "Authorization: Bearer sk_IWptAd_..."
# → 404 Not found: /v1/projects/0eea0054-8df7-474f-a3a6-5d2cfe4cb77d/database/tables

curl -X POST https://api.ainative.studio/v1/projects/0eea0054-8df7-474f-a3a6-5d2cfe4cb77d/database/tables/daily_biometrics/query \
  -H "Authorization: Bearer sk_IWptAd_..." \
  -H "Content-Type: application/json" \
  -d '{"filters": {}, "limit": 2}'
# → 404 Not found: /v1/projects/.../database/tables/daily_biometrics/query
```

---

## Issue 3 — MCP execute endpoint unreachable via REST

The MCP server source (`ainative-zerodb-mcp-server@2.0.8`) internally calls:

```
POST https://api.ainative.studio/v1/public/zerodb/mcp/execute
```

This endpoint also returns 404 when called directly with both API key and JWT token:

```bash
curl -X POST https://api.ainative.studio/v1/public/zerodb/mcp/execute \
  -H "Authorization: Bearer <valid-jwt>" \
  -H "Content-Type: application/json" \
  -d '{"operation": "query_rows", "params": {"project_id": "...", "table_name": "daily_biometrics", "filter": {}, "limit": 1}}'
# → 404 Not found: /v1/public/zerodb/mcp/execute
```

Note: The MCP tools themselves work fine when called through Claude Code's MCP integration (e.g. `zerodb_list_tables`, `zerodb_insert_rows`). The issue is specifically with direct REST API access.

---

## What Works

| Operation | Status |
|-----------|--------|
| `GET /health` | ✅ 200 |
| `POST /v1/public/auth/login-json` | ✅ 200 — JWT auth works |
| MCP tools via Claude Code integration | ✅ Working |
| `GET /zerodb/tables` (deprecated) | ✅ 410 with redirect hint |
| Any table row CRUD via REST | ❌ 404 |

---

## Impact

This blocks all direct REST API usage for table operations. Any application that needs to read/write ZeroDB tables outside of the MCP tooling (e.g. Next.js API routes, Python backends, CI scripts) is completely blocked.

---

## Request

1. Fix or document the correct working REST endpoint for table row CRUD
2. Update https://docs.ainative.studio/docs/zerodb/tables/ to reflect the actual working paths
3. Either make `/v1/projects/{project_id}/database/tables` work as advertised, or correct the 410 redirect to point to the real canonical path

---

## Environment

- API Key: `sk_IWptAd_...` (user: mina.j.park@gmail.com)  
- Project ID: `0eea0054-8df7-474f-a3a6-5d2cfe4cb77d`  
- Tables confirmed to exist via MCP `zerodb_list_tables`: `daily_biometrics`, `meals`, `supplements`, `supplement_logs`, `symptoms`, `mood_checks`, `hydration`, `ai_insights`  
- Tested from: macOS Darwin 25.4.0, curl, Node.js  
- Date: 2026-04-27
