# Kidos – family learning system (v2, Phase 1)

Cloudflare Worker + Neon Postgres. Parents sign in with Google; kids sign in with first name + PIN on any device.
Content and analysis are produced by Claude through the Neon MCP (see `docs/CLAUDE_JOBS.md`); the app never calls an LLM.

## Routes
- `/` – kid: first name (remembered on the device) → PIN pad → home (topics, rungs, streak) → practice (immediate feedback, 🚩 report) / monthly assessment.
- `/parent` – Google sign-in, then the family dashboard: kid cards, add kid, reset PIN/unlock,
  weekly spot-check of 5 live questions with keys, flagged/quarantined questions, invite co-parent.
- `/parent/kids/:id` – per-kid report (baseline vs latest, topic ladder, per-skill accuracy + trend, most-missed, assessments) and `/export.csv`.

## How it works
- **Cookies** (HMAC-signed, HttpOnly, Secure, SameSite=Lax): `sid` parent (30 d), `kid` (12 h).
  A kid signing in **signs the parent out** on that device. The kid list is never sent to a signed-out browser.
- **Read aloud**: practice has 🔊 buttons that use the device's Malay voice (Indonesian as fallback) via the browser; no API. Not offered in assessments.
- **Theme**: pages follow the device's light/dark setting; the 🌓 button overrides it and is remembered per device.
- **First login** creates a family only if the email is in `ALLOWED_PARENT_EMAILS`. Invited co-parents join the inviter's family.
- **PIN**: 4-6 digits (6 recommended: sign-in is reachable from any device), PBKDF2-SHA256 (100k iterations, per-kid salt).
  5 wrong tries → locked 15 min; 20 in 24 h → locked until the oldest ages out. A parent can reset the PIN, which also unlocks.
  Names are matched ignoring case and extra spaces; if two kids share a name and PIN, sign-in is refused until one PIN changes.
- **Practice** (`src/engine.ts`): approved questions for the kid's Tahun and Tahun-1 (shared bank + own family). Topics are ordered groups;
  ~70% from the active topic at its rung, ~30% review from mastered topics. Rungs 1-4: up at ≥80%, down at ≤40% of the last 10 answers on the rung (min 5).
  A topic is mastered at ≥80% of the last 10 on rung 3-4; the next one unlocks. From rung 2, ≥30% output-type questions when available.
- **Question types**: `mcq`, `cloze_typed`, `order_words` (graded against `accepted`), `write_sentence` (stored, feedback by Claude → shown on kid home).
- **Safety**: kids never receive `answer/accepted/explanation` before answering (`/api/check`). 🚩 sets `flagged`.
  Auto-quarantine: ≥4 graded answers and <25% correct → `flagged`.
- **Assessment**: every ≥21 days. Uses the newest untaken `assessment_sets` row (Claude, Job D) or builds a fixed 20-question stratified set.

## Setup (browser only)
1. **Cloudflare**: Workers & Pages → Import repository `weilies/kidos`, deploy command `npx wrangler deploy`. Pushes to `main` redeploy.
2. **Google Cloud**: OAuth client (Web application), Authorized JavaScript origin = the Worker URL (+ `http://localhost:8787` for dev).
   The live client is `Kidos` in the shared project `next-novas` (In production, so no test users). A new Testing-mode project would need every parent Gmail as a test user. No client secret needed.
3. **Worker secrets** (Settings → Variables and Secrets, type Secret):
   `DATABASE_URL` (pooled Neon string), `GOOGLE_CLIENT_ID`, `ALLOWED_PARENT_EMAILS` (comma-separated), `SESSION_SECRET` (random, ≥32 chars).
   v1's `KID_EMAIL`/`PARENT_EMAIL` are no longer used and can be deleted.
4. **Database** (applied by Claude Code via the Neon MCP, project `kidos`): `migrations/001_drop_v1.sql` (one-off, done 2026-11-29), `schema.sql`, `seed.sql`.
   Regenerate the seed with `npm run seed` (source: `scripts/v1-questions.ts`, v1 levels 1/2/3 → rungs 2/3/4).
5. Sign in at `/parent` and add a kid. The kid opens `/` on any device and enters their first name and PIN.

## Dev
```
npm i
npx tsc --noEmit
npm test
```
