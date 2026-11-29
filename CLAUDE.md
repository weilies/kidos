# CLAUDE.md – guide for Claude Code in this repo

**Read first:** `docs/SPEC.md` (what to build, decisions already made) and `docs/CLAUDE_JOBS.md` (how Claude produces content). The only LLM call in the web app is the kid AI tutor (`src/tutor.ts`).

## Project
Family learning system for the owner's two kids (Malaysian primary school, KSSR). Cloudflare Worker + Neon Postgres + Google SSO.
Parents sign in with Google; kids sign in with first name + PIN on any device. AI-generated questions go live automatically after Claude's self-check and are auto-quarantined if they look wrong (see SPEC §9).

## Current state
**Read `docs/HANDOFF.md` first**: Phase 1 is deployed; the owner's manual checklist is not yet passed. Do not start Phase 2 until Phase 1 passes.
- `src/mcp.ts` MCP server for the parent's Claude; `src/content.ts` question validation; `src/library.ts` library page; `scripts/missions.ts` starter missions.
- `src/index.ts` routes/SQL; `src/engine.ts` pure engine; `src/auth.ts` cookies/PIN/Google; `src/pages.ts` kid (Malay) + parent (English) HTML; `scripts/` seed generator; `test/` unit tests.

## Environment
- Neon project: `kidos` (`red-fog-08206612`, db `neondb`, ap-southeast-1). Org is managed via Vercel Marketplace, so create/delete projects from the Vercel dashboard, not the Neon MCP.
- Worker secrets (Cloudflare dashboard, type Secret): `DATABASE_URL` (pooled), `GOOGLE_CLIENT_ID`, `ALLOWED_PARENT_EMAILS`, `SESSION_SECRET`, and optional `ANTHROPIC_API_KEY` (AI tutor).
  Local dev: `.dev.vars` (gitignored) with the same names. Never commit secrets or print them.
- Deploy: push to `main` → Cloudflare Workers Git integration builds and deploys automatically. Claude Code runs in the browser, so no `wrangler` CLI. You have the Neon and Cloudflare MCP: use the **Neon MCP** to apply and verify `schema.sql`/`seed.sql` on project `kidos` (always pass `project_id`; ask before destructive SQL; never create/delete Neon projects). Use the **Cloudflare MCP** to inspect the Worker (list, code, logs); only set secrets or deploy through it if a tool clearly supports it, and never print secret values.
- Google OAuth client: Web application `Kidos` in the shared GCP project `next-novas` (In production; do not change its branding or audience), authorised JS origin = the Worker URL (+ `http://localhost:8787` for dev). ID-token flow only; no client secret.

## Commands
```
npm i
npx tsc --noEmit          # must pass before every commit
npm test                  # unit tests for engine/auth (pure functions, no network)
```

## Rules
1. Follow the phases in `docs/SPEC.md §8`; finish and deploy one phase before starting the next. Check acceptance criteria.
2. **Tenant isolation:** every SQL touching family data is scoped by `family_id` (kids also by `kid_id`). Write a test or a manual check for cross-family access each phase.
3. Kids must never receive `answer`/`explanation` for a question before answering (use `/api/check`), and never see `draft/flagged/retired` questions.
4. Keep dependencies minimal (`@neondatabase/serverless` and `@anthropic-ai/sdk` only). Vanilla TS. Escape all HTML output. Parameterised SQL only (tagged templates).
5. Schema changes go in `schema.sql` (idempotent) and seed data in `seed.sql` (`ON CONFLICT DO NOTHING`), then apply and verify them with the Neon MCP. List every DROP/DELETE/TRUNCATE and wait for the owner's OK first.
6. The only API calls to an LLM are the kid tutor and sentence translation in `src/tutor.ts` (Claude Haiku 5.5, owner decision 2026-11-29). Content and analysis still happen via `docs/CLAUDE_JOBS.md`. Keep the minors safeguards: off until a parent switches it on, AI disclosure, answered-first token, daily limit, concern flag, every exchange visible to the parent, no names sent.
7. UI text: Malay for BM kids (keep the playful tone: Transformers/Kirby/Terraria references in encouragement), English for parent pages.
8. Commit small, clear messages. Update `README.md` setup steps when env vars or flows change.

## Definition of done (per phase)
`tsc` clean · unit tests pass · schema/seed applied and verified via Neon MCP · pushed to `main` and deployed · README/spec updated · a short manual-check list for the owner to click through on the deployed Worker.
