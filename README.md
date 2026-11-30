# Kidos – family learning system (v2, Phase 1)

Cloudflare Worker + Neon Postgres. Parents sign in with Google; kids sign in with first name + PIN on any device.
Content and analysis are produced by Claude through the Neon MCP (see `docs/CLAUDE_JOBS.md`); the app calls an LLM only for the optional kid tutor.

## Routes
- `/` – kid: first name (remembered on the device) → PIN pad → home (topics, rungs, streak) → practice (immediate feedback, 🚩 report) / monthly assessment.
- `/parent` – Google sign-in, then the family dashboard: kid cards, add kid, reset PIN/unlock,
  weekly spot-check of 5 live questions with keys, flagged/quarantined questions, invite co-parent.
- `/parent/library` – materials (notes + photos) and missions, split by subject and Tahun; each is tagged and can be retagged; a mission of another Tahun can be assigned to a kid; every attempt per mission is listed.
- `/mcp/<token>` – remote MCP server for the parent's own Claude (see below).
- `/parent/kids/:id` – per-kid report (baseline vs latest, topic ladder, per-skill accuracy + trend, most-missed, assessments) and `/export.csv`.

## How it works
- **Cookies** (HMAC-signed, HttpOnly, Secure, SameSite=Lax): `sid` parent (30 d), `kid` (12 h).
  A kid signing in **signs the parent out** on that device. The kid list is never sent to a signed-out browser.
- **Read aloud**: practice has 🔊 buttons that use the device's Malay voice (Indonesian as fallback) via the browser; no API. Not offered in assessments.
- **Line by line** (practice only): a passage or lesson can be split into sentences; each has its own listen button and, when the AI tutor is on, a 中文 translation (Malay for Chinese subjects) with its own voice. Translations are made once per sentence by Haiku and cached (`translations`); the browser sends only an id. The kid picks the speech speed.
- **Theme**: pages follow the device's light/dark setting; the 🌓 button overrides it and is remembered per device.
- **First login** creates a family only if the email is in `ALLOWED_PARENT_EMAILS`. Invited co-parents join the inviter's family.
- **PIN**: 4-6 digits (6 recommended: sign-in is reachable from any device), PBKDF2-SHA256 (100k iterations, per-kid salt).
  5 wrong tries → locked 15 min; 20 in 24 h → locked until the oldest ages out. A parent can reset the PIN, which also unlocks.
  Names are matched ignoring case and extra spaces; if two kids share a name and PIN, sign-in is refused until one PIN changes.
- **Practice** (`src/engine.ts`): approved questions for the kid's own Tahun only, plus missions a parent assigned from another Tahun (shared bank + own family). Topics are ordered groups;
  ~70% from the active topic at its rung, ~30% review from mastered topics. Rungs 1-4: up at ≥80%, down at ≤40% of the last 10 answers on the rung (min 5).
  A topic is mastered at ≥80% of the last 10 on rung 3-4; the next one unlocks. From rung 2, ≥30% output-type questions when available.
- **Question types**: `mcq`, `cloze_typed`, `order_words` (graded against `accepted`), `write_sentence` (stored, feedback by Claude → shown on kid home).
- **Safety**: kids never receive `answer/accepted/explanation` before answering (`/api/check`). 🚩 sets `flagged`.
  Auto-quarantine: ≥4 graded answers and <25% correct → `flagged`.
- **Assessment**: every ≥21 days. Uses the newest untaken `assessment_sets` row (Claude, Job D) or builds a fixed 20-question stratified set.

## Missions, library and the Claude connector
1. Parent adds material on `/parent/library` (pick subject and Tahun; paste text and/or add photos or a PDF, up to 20 pages per material; PDF pages are turned into images and text in the browser with pdf.js).
2. Parent presses **Create link** under "Connect your Claude" on `/parent`, adds it in claude.ai (Settings → Connectors → custom connector) and says "Check Kidos and turn my new materials into missions".
3. Claude reads the material and saves a lesson plus questions. The kid sees it under **Misi**, always unlocked. Starter missions ship in `seed.sql` (`scripts/missions.ts`).

- The link is a password: only its hash is stored, it is shown once, and it can be replaced or turned off. All tools are scoped to that family; none deletes data.
  It is for the parent's account only: it exposes answer keys and can change content. claude.ai accounts require users to be 18+.
- Questions are validated server-side (`src/content.ts`) before they go live.
- Assessments and "Latihan hari ini" use the topic ladder, not missions (a subject with only missions is assessed on those).
- **Voice on Android**: uses the phone's text-to-speech. If silent: Android Settings → Text-to-speech → Google engine → Install voice data → Bahasa Melayu; open the site in Chrome.

## Kidos AI tutor (optional)
- Needs the `ANTHROPIC_API_KEY` secret (console key, billed per token, separate from a claude.ai plan; set a monthly spend limit). Then switch it on at `/parent`; use **Test reply** to judge it first.
- After a practice answer the kid can ask why, ask for a translation or another example; written answers get an immediate comment, which is kept as feedback. Never in assessments.
- Model `claude-haiku-5-5`, effort medium, 30 replies per kid per day.
- Safeguards (see Anthropic's guidelines for organizations serving minors): parent opt-in, AI disclosure, lesson-only system prompt, answered-first token, concern flag and kid report button, all conversations on `/parent`, no names sent, `/privacy` note.

## Setup (browser only)
1. **Cloudflare**: Workers & Pages → Import repository `weilies/kidos`, deploy command `npx wrangler deploy`. Pushes to `main` redeploy.
2. **Google Cloud**: OAuth client (Web application), Authorized JavaScript origin = the Worker URL (+ `http://localhost:8787` for dev).
   The live client is `Kidos` in the shared project `next-novas` (In production, so no test users). A new Testing-mode project would need every parent Gmail as a test user. No client secret needed.
3. **Worker secrets** (Settings → Variables and Secrets, type Secret):
   `DATABASE_URL` (pooled Neon string), `GOOGLE_CLIENT_ID`, `ALLOWED_PARENT_EMAILS` (comma-separated), `SESSION_SECRET` (random, ≥32 chars). Optional: `ANTHROPIC_API_KEY`.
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
