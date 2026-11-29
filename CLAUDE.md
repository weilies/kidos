# CLAUDE.md – guide for Claude Code in this repo

**Read first:** `docs/SPEC.md` (what to build, decisions already made) and `docs/CLAUDE_JOBS.md` (how Claude produces content; the web app never calls an LLM).

## Project
Family learning system for the owner's two kids (Malaysian primary school, KSSR). Cloudflare Worker + Neon Postgres + Google SSO.
Parents sign in with Google; kids use PIN profiles. AI-generated questions go live automatically after Claude's self-check and are auto-quarantined if they look wrong (see SPEC §9).

## Current state (v1, to be replaced by Phase 1)
- `src/index.ts` – routes, Neon queries, submit; `src/engine.ts` – adaptive picker/level/streak (**reuse, make per-kid/subject**);
  `src/auth.ts` – cookie HMAC + Google ID token verification (**reuse**); `src/pages.ts` – kid quiz HTML + parent report;
  `src/questions.ts` – 50 hardcoded BM Tahun 4 questions (**import to DB as seed, then delete**).
- v1 was never used by real users; the DB tables `attempts/answers/skill_state` in Neon project `kidos` are empty and may be dropped/recreated **after asking the owner**.

## Environment
- Neon project: `kidos` (`red-fog-08206612`, db `neondb`, ap-southeast-1). Org is managed via Vercel Marketplace, so create/delete projects from the Vercel dashboard, not the Neon MCP.
- Worker secrets (Cloudflare dashboard, type Secret): `DATABASE_URL` (pooled), `GOOGLE_CLIENT_ID`, `ALLOWED_PARENT_EMAILS`, `SESSION_SECRET`.
  Local dev: `.dev.vars` (gitignored) with the same names. Never commit secrets or print them.
- Deploy: push to `main` → Cloudflare Workers Git integration runs `npx wrangler deploy`.
- Google OAuth client: Web application, "Testing" mode, authorised JS origin = the Worker URL (+ `http://localhost:8787` for dev). ID-token flow only; no client secret.

## Commands
```
npm i
npx tsc --noEmit          # must pass before every commit
npx wrangler dev          # local, needs .dev.vars
npx -y tsx test/*.ts      # unit tests for engine/auth (add them; pure functions, no network)
```

## Rules
1. Follow the phases in `docs/SPEC.md §8`; finish and deploy one phase before starting the next. Check acceptance criteria.
2. **Tenant isolation:** every SQL touching family data is scoped by `family_id` (kids also by `kid_id`). Write a test or a manual check for cross-family access each phase.
3. Kids must never receive `answer`/`explanation` for a question before answering (use `/api/check`), and never see `draft/flagged/retired` questions.
4. Keep dependencies minimal (`@neondatabase/serverless` only). Vanilla TS. Escape all HTML output. Parameterised SQL only (tagged templates).
5. Schema changes go in `schema.sql` (idempotent) **and** are applied to Neon; ask before any DROP/DELETE/TRUNCATE.
6. No Claude/OpenAI API calls anywhere in the app. AI work happens via the jobs in `docs/CLAUDE_JOBS.md`.
7. UI text: Malay for BM kids (keep the playful tone: Transformers/Kirby/Terraria references in encouragement), English for parent pages.
8. Commit small, clear messages. Update `README.md` setup steps when env vars or flows change.

## Definition of done (per phase)
`tsc` clean · unit tests pass · deployed on the Worker URL · manual walkthrough of acceptance criteria · README/spec updated.
