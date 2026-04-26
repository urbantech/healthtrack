# HealthTrack — ZeroDB Migration Backlog

## Goal
Replace Supabase backend with ZeroDB. All 7 Next.js API routes rewritten to use
`@ainative/sdk`. Meals/meal_items denormalized into a single embedded-array table.

---

## Issues

### ISSUE-001 — Create ZeroDB project + scaffold 8 tables
**Priority:** P0 — Blocker for all other issues
**Agent:** backend-api-architect

Create the `healthtrack` ZeroDB project and all 8 tables via MCP:
- `meals` (with embedded `items[]` array)
- `daily_biometrics`
- `supplements`
- `supplement_logs`
- `symptoms`
- `mood_checks`
- `hydration`
- `ai_insights`

Each table needs appropriate field definitions and indexes (e.g. date fields for range queries).

**Acceptance:** All 8 tables exist in ZeroDB project, confirmed via `zerodb_list_tables`.

---

### ISSUE-002 — Install @ainative/sdk + write ZeroDB client
**Priority:** P0 — Blocker for ISSUE-003 through ISSUE-009
**Depends on:** ISSUE-001
**Agent:** backend-api-architect

- Run `npm install @ainative/sdk` in `/Users/aideveloper/Downloads/healthtrack`
- Create `/lib/zerodb.ts` — initialize and export the ZeroDB client
- Add `ZERODB_API_KEY` to `.env`
- Remove Supabase env vars from `.env` (keep as comments for reference)

---

### ISSUE-003 — Rewrite /api/biometrics/log route
**Priority:** P1
**Depends on:** ISSUE-002
**Agent:** backend-api-architect

Rewrite `/app/api/biometrics/log/route.ts`:
- `POST`: upsert logic — query for today's record, update if exists else insert
- `GET`: return last 30 days ordered by date ascending
- Remove all Supabase imports

---

### ISSUE-004 — Rewrite /api/food/log route
**Priority:** P1
**Depends on:** ISSUE-002
**Agent:** backend-api-architect

Rewrite `/app/api/food/log/route.ts`:
- `POST`: insert meal with `items[]` embedded array (no separate meal_items table)
- `GET`: return last 7 days ordered by datetime descending
- Remove all Supabase imports

---

### ISSUE-005 — Rewrite /api/supplements/log route
**Priority:** P1
**Depends on:** ISSUE-002
**Agent:** backend-api-architect

Rewrite `/app/api/supplements/log/route.ts`:
- `GET`: return all active supplements
- `POST` (log): insert a supplement_log row
- `PUT`: add a new supplement definition
- Remove all Supabase imports

---

### ISSUE-006 — Rewrite /api/mood/log route
**Priority:** P1
**Depends on:** ISSUE-002
**Agent:** backend-api-architect

Rewrite `/app/api/mood/log/route.ts`:
- `POST`: insert mood check row
- `GET`: return last 14 days ordered by recorded_at descending
- Remove all Supabase imports

---

### ISSUE-007 — Rewrite /api/hydration/log route
**Priority:** P1
**Depends on:** ISSUE-002
**Agent:** backend-api-architect

Rewrite `/app/api/hydration/log/route.ts`:
- `POST`: insert hydration row
- `GET`: return today's entries only
- Remove all Supabase imports

---

### ISSUE-008 — Rewrite /api/symptoms/log route
**Priority:** P1
**Depends on:** ISSUE-002
**Agent:** backend-api-architect

Rewrite `/app/api/symptoms/log/route.ts`:
- `POST`: insert symptom row
- `GET`: return last 30 days ordered by onset_time descending
- Remove all Supabase imports

---

### ISSUE-009 — Rewrite /api/insights/generate route
**Priority:** P1
**Depends on:** ISSUE-002
**Agent:** backend-api-architect

Rewrite `/app/api/insights/generate/route.ts`:
- `POST`: fetch 14-day data from all ZeroDB tables, send to Claude, store insights
- `GET`: return non-dismissed insights
- `DELETE` (dismiss): update `dismissed: true` on a single insight
- Remove all Supabase imports

---

### ISSUE-010 — Remove Supabase dependency + smoke test
**Priority:** P2
**Depends on:** ISSUE-003 through ISSUE-009
**Agent:** qa-bug-hunter

- Uninstall `@supabase/supabase-js`
- Delete `/lib/supabase.ts`
- Delete `/supabase/` directory (migrations no longer needed)
- Start app on port 9003, hit each API route, confirm 200 responses
- Fix any import errors or runtime issues

---

## Status

| Issue | Title | Status |
|-------|-------|--------|
| ISSUE-001 | Create ZeroDB project + tables | pending |
| ISSUE-002 | Install SDK + write client | pending |
| ISSUE-003 | Rewrite biometrics route | pending |
| ISSUE-004 | Rewrite food/log route | pending |
| ISSUE-005 | Rewrite supplements route | pending |
| ISSUE-006 | Rewrite mood route | pending |
| ISSUE-007 | Rewrite hydration route | pending |
| ISSUE-008 | Rewrite symptoms route | pending |
| ISSUE-009 | Rewrite insights route | pending |
| ISSUE-010 | Remove Supabase + smoke test | pending |
