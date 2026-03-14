---
name: journal-entry-api-feature-builder
description: Implements and updates /api/entries features end-to-end, including request validation, database persistence, sentiment linkage, and response contracts. Use when changing journal entry creation/read/update/delete behavior or when ensuring compatibility with dashboard-client.tsx entry/sentiment data expectations.
---

# Journal Entry API Feature Builder

## Purpose

Use this skill to safely change the journal entry backend workflow around `app/api/entries/route.ts` while preserving client compatibility with `app/dashboard/dashboard-client.tsx`.

## Trigger Conditions

Apply this skill when the user asks to:

- add or modify behavior in `/api/entries`
- change entry validation rules (content length, tags, required fields)
- alter entry persistence or sentiment persistence logic
- change API response shape consumed by dashboard
- debug entry save/delete/update issues tied to dashboard rendering

## Source of Truth Files

- API route: `app/api/entries/route.ts`
- Dashboard consumer: `app/dashboard/dashboard-client.tsx`
- Server data loader: `lib/dashboard-data.ts`
- Admin Supabase client: `server/supabase/admin.ts`
- Session/auth Supabase client: `server/supabase/server-client.ts`
- AI helpers: `server/ai/openai.ts`, `server/ai/sentiment.ts`
- Shared types: `types/index.ts`

## Required Workflow

1. Read the API route and dashboard consumer before editing anything.
2. Identify contract-critical fields exchanged between API and dashboard.
3. Make API changes with backward-compatible response shape unless explicitly asked to break compatibility.
4. Keep authentication checks server-side and never trust client-provided user identifiers.
5. Preserve graceful AI failure fallbacks so entry persistence still succeeds when analysis fails.
6. Validate changes against dashboard assumptions and server data loader behavior.
7. Run focused verification commands after edits.

## Contract Checklist (Do Not Break)

For `POST /api/entries`, ensure response remains:

- top-level: `{ ok: boolean, data?: ..., error?: string }`
- `data` includes entry identity and content fields used by dashboard
- sentiment payload remains reachable at `data.sentiment` (array or object tolerated by dashboard), with fields:
  - `id`
  - `entry_id`
  - `score`
  - `label`
  - `confidence`
  - `summary`
  - `ai_feedback`
  - `emotions`
  - `comprehensive_analysis`

For `GET /api/entries`, ensure joined sentiment fields used in entry cards remain available.

For `DELETE /api/entries`, preserve `entryId` query parameter behavior unless explicitly changing API contract.

## Implementation Rules

- Enforce input validation before DB writes.
- Keep content limits explicit and error messages user-safe.
- Sanitize optional arrays (e.g., tags) defensively.
- Keep ownership checks on mutating operations (`DELETE`, `PUT`).
- Use admin client for privileged server-side operations only.
- Avoid exposing internal errors directly to clients.

## AI + Sentiment Linkage Rules

- Entry creation must not fail solely because AI analysis fails.
- On AI failure, write fallback sentiment defaults when applicable.
- Log enough server context for debugging without leaking secrets.
- Preserve `comprehensive_analysis` shape when present.

## Compatibility Validation Steps

After changes, verify:

1. `dashboard-client.tsx` can still read new entry response from `POST /api/entries`.
2. Mood graph and insights still compute from returned sentiment fields.
3. Existing entries load correctly via `GET /api/entries`.
4. Delete flow still works from dashboard.

Use these checks when available:

- `npm run lint`
- `npm run build` (preferred for contract/type regressions)

If build is too heavy, at minimum run lint and inspect TypeScript errors touching:

- `app/api/entries/route.ts`
- `app/dashboard/dashboard-client.tsx`
- `lib/dashboard-data.ts`

## Change Output Format

When reporting completed work, include:

1. What behavior changed in `/api/entries`
2. Any contract-sensitive fields added/removed/renamed
3. Compatibility status with `dashboard-client.tsx`
4. Validation commands run and results
5. Follow-up risks or migration notes (if any)
