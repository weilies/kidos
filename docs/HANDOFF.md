# Handoff – where we are (updated 2026-11-29)

**Phase 1 (multi-kid foundation) is code-complete, DB applied and deployed. Parent sign-in and adding a kid work on the deployed Worker. The rest of the manual checklist is not yet passed.**
Do not start Phase 2 until the owner has clicked through the checklist below and says Phase 1 passes.

## Done
- Neon `kidos` (`red-fog-08206612`): v1 tables dropped (owner OK'd), `schema.sql` + `seed.sql` applied and verified: 1 subject (`bm`), 5 topics (`seed-*`, Tahun 4), 50 approved questions (source `seed`, rungs 2-4).
  `topic_progress.rung_since` was added after the first apply (also appended to `schema.sql`, applied live).
- App: parent Google SSO + family creation (allow-list), add kid + PIN (PBKDF2 100k, 5 tries / 15 min and 20 / 24 h lock, parent reset), kid name + PIN login on any device (`kid`, 12 h, signs parent out), light/dark theme,
  per-kid practice (70/30 hybrid, rungs 1-4, `/api/check`, 🚩 flag, auto-quarantine), monthly assessment (21 days), streak, parent dashboard (weekly 5-question sample with keys, flagged list, invite co-parent), per-kid report + CSV.
- Tests: `npm test` (engine 13, auth 8), `npx tsc --noEmit` clean. Tenant isolation checked with SQL on a throwaway Neon branch `phase1-isolation-test` (safe to delete).

## Deployment (set up 2026-11-29)
- Cloudflare Worker `kidos`: https://kidos.weilies-chok.workers.dev, Git integration on `weilies/kidos`, production branch `main`, no build command, deploy command `npx wrangler deploy`. Preview builds are on (default).
- Google OAuth: Web client `Kidos` in the existing GCP project `next-novas` (not a separate `kidos` project). JS origins: the Worker URL and `http://localhost:8787`; no redirect URIs.
  That project is shared with other apps and is External / In production: the consent screen shows "Next Novas" and no test users are needed. Do not change its branding or audience for Kidos. `ALLOWED_PARENT_EMAILS` controls who can create a family.
- Worker secrets set: `DATABASE_URL` (pooled), `GOOGLE_CLIENT_ID`, `ALLOWED_PARENT_EMAILS`, `SESSION_SECRET`. No old `KID_EMAIL`/`PARENT_EMAIL` existed. Never print or commit values.
- Verified: `/parent` shows the Google button; sign-in with an allow-listed account loads the dashboard with questions from the database.

## Open
1. Owner manual checklist below (not yet passed).
2. Not built (needs Claude content jobs, Phase 2): Tahun 3 diagnostic/placement questions, `lessons` rows, output-type questions (`cloze_typed`/`order_words`/`write_sentence`; UI exists, no data), `/parent/review`, `claude_requests` UI, weekly insights.
3. Talking tutor, asked for 2026-11-29, not built: after a wrong practice answer the kid asks why in Malay, asks for a word or sentence translation, and hears the reply. Needs an LLM API, which conflicts with `CLAUDE.md` rule 6 and `SPEC.md`; owner to decide. Free browser read-aloud is already in. `/parent` shows answer keys, so a kid's assistant must not use it.
4. Noticed, not changed: assessment answers count toward topic rungs, so the first practice afterwards can show "turun Tangga" messages for locked topics.

## Manual checklist (owner)
- [x] `/parent` sign-in with allow-listed Gmail creates a family; add a kid.
- [ ] Non-listed Gmail → "not allowed".
- [ ] On any device, `/` → first name + PIN → kid home; afterwards `/parent` on that device asks for sign-in.
- [ ] 5 wrong PINs → locked 15 min; parent PIN reset unlocks.
- [ ] Practice shows feedback per answer; report + CSV list the attempt.
- [ ] 🚩 on a question (tap twice) → appears under Flagged on dashboard.
- [ ] Second Gmail (temporarily allow-listed) gets an empty family; kid-A report URL → "Not found".
- [ ] Assessment: no feedback until the end; button disabled for 21 days after.
- [ ] 🌓 switches light/dark and stays after reload.

## Gotchas
- Cookies: `sid` (parent 30 d), `kid` (12 h); HMAC-signed, kind-checked. Changing `SESSION_SECRET` signs everyone out.
- Avoid `confirm()`/`alert()`: some embedded browsers swallow them and the button looks dead.
- POSTs must be `application/json` and same-origin (CSRF guard in `src/index.ts`).
- Workers cap PBKDF2 at 100k iterations; do not raise it.
- Kid `/api/check` is the only place answers/explanations leave the server; `/api/kid/session` strips them. Assessment results return keys only after submit.
- Neon org is managed via Vercel Marketplace: never create/delete projects with the Neon MCP. Ask before any DROP/DELETE/TRUNCATE.
- `scripts/v1-questions.ts` exists only to regenerate `seed.sql` (`npm run seed`); it is not imported by the app.
- Workers deploy on push to `main`; Claude on the web cannot run `wrangler`.
- Worker Logs/Traces are off (Settings → Observability). Turn Logs on before debugging a runtime error.
