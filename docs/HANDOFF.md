# Handoff – where we are (updated 2026-11-29)

**Phase 1 (multi-kid foundation) is code-complete, pushed to `main`, DB applied. Deployment/Google/secrets are NOT yet confirmed.**
Do not start Phase 2 until the owner has clicked through the checklist below and says Phase 1 passes.

## Done
- Neon `kidos` (`red-fog-08206612`): v1 tables dropped (owner OK'd), `schema.sql` + `seed.sql` applied and verified: 1 subject (`bm`), 5 topics (`seed-*`, Tahun 4), 50 approved questions (source `seed`, rungs 2-4).
  `topic_progress.rung_since` was added after the first apply (also appended to `schema.sql`, applied live).
- App: parent Google SSO + family creation (allow-list), add kid + PIN (PBKDF2 100k, 5 tries / 15 min lock, parent reset), device cookie (`dev`, signs parent out), kid PIN login (`kid`, 12 h),
  per-kid practice (70/30 hybrid, rungs 1-4, `/api/check`, 🚩 flag, auto-quarantine), monthly assessment (21 days), streak, parent dashboard (weekly 5-question sample with keys, flagged list, invite co-parent), per-kid report + CSV.
- Tests: `npm test` (engine 13, auth 7), `npx tsc --noEmit` clean. Tenant isolation checked with SQL on a throwaway Neon branch `phase1-isolation-test` (safe to delete).

## Not done / open
1. **Cloudflare Worker** `kidos` – not confirmed to exist (Cloudflare MCP could not fetch it). Create via Workers & Pages → Import repository `weilies/kidos`, deploy command `npx wrangler deploy`.
2. **Google OAuth client** (Testing mode, authorised JS origin = Worker URL, every parent Gmail added as test user) – not created.
3. **Worker secrets**: `DATABASE_URL` (pooled), `GOOGLE_CLIENT_ID`, `ALLOWED_PARENT_EMAILS`, `SESSION_SECRET` (32+ chars). Delete old `KID_EMAIL`/`PARENT_EMAIL`. Never print or commit values.
4. Owner manual checks (not yet run): see README "Setup" and the list below.
5. Not built (needs Claude content jobs, Phase 2): Tahun 3 diagnostic/placement questions, `lessons` rows, output-type questions (`cloze_typed`/`order_words`/`write_sentence`; UI exists, no data), `/parent/review`, `claude_requests` UI, weekly insights.

## Manual checklist (owner)
- [ ] `/parent` sign-in with allow-listed Gmail creates a family; add a kid.
- [ ] Non-listed Gmail → "not allowed".
- [ ] "Set up this device for kids" → profiles shown; `/parent` now shows sign-in (parent signed out).
- [ ] 5 wrong PINs → locked 15 min; parent PIN reset unlocks.
- [ ] Practice shows feedback per answer; report + CSV list the attempt.
- [ ] 🚩 on a question → appears under Flagged on dashboard.
- [ ] Second Gmail (temporarily allow-listed) gets an empty family; kid-A report URL → "Not found".
- [ ] Assessment: no feedback until the end; button disabled for 21 days after.

## Gotchas
- Cookies: `sid` (parent 30 d), `dev` (device 180 d), `kid` (12 h); HMAC-signed, kind-checked. Changing `SESSION_SECRET` invalidates all, kid devices need re-setup.
- POSTs must be `application/json` and same-origin (CSRF guard in `src/index.ts`).
- Workers cap PBKDF2 at 100k iterations; do not raise it.
- Kid `/api/check` is the only place answers/explanations leave the server; `/api/kid/session` strips them. Assessment results return keys only after submit.
- Neon org is managed via Vercel Marketplace: never create/delete projects with the Neon MCP. Ask before any DROP/DELETE/TRUNCATE.
- `scripts/v1-questions.ts` exists only to regenerate `seed.sql` (`npm run seed`); it is not imported by the app.
- Workers deploy on push to `main`; Claude on the web cannot run `wrangler`.
