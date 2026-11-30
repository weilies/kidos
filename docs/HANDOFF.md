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

## Added 2026-11-29: library, missions, MCP
- `/parent/library` (subject × Tahun, text + photo upload, delete material, view keys, retire own questions); `/mcp/<token>` connector (9 tools, tenant-scoped, no deletes); kid home has subject chips, 🎯 Misi, lesson read-aloud and a voice test.
- DB: `topics.family_id`, `materials.body/status`, `material_files`, `mcp_tokens`; 5 more subjects; 3 starter missions (21 questions, all four types, incl. a reading passage with written answers; the kid report lists written answers).
- Tested locally on in-memory Postgres, including the official MCP client. Not yet tested: a real claude.ai connector, an Android phone.

## Added 2026-11-29: AI tutor and PDF upload
- `src/tutor.ts`, `/api/tutor/ask|report`, `/api/parent/tutor[/test]`, dashboard section; DB `families.tutor_on`, `tutor_messages`. Tested with a mock AI only.
- Library accepts PDF (pdf.js 4.10.38 from cdnjs, `isEvalSupported:false`), optional page range, 20 pages per material.

## Added 2026-11-29: line-by-line reading
- Speech speed (remembered per device); "Pecah ayat demi ayat" on passages and lessons; per-sentence listen + translation (`/api/translate`, table `translations`, needs the tutor switched on). Tested with a mock AI; real translation quality and Android Mandarin voice not yet checked.

## Added 2026-11-30: BM Tahun 3-5 grammar missions
- `scripts/bm-curriculum.ts` (9 missions, 72 original questions, DSKP 5.1-5.3 grammar standards taken from public RPTs and a Tahun 3 sample test; no text copied) and `scripts/bm-validate.ts` (`check | blind | keys | sql`).
- Validation: `cleanQuestion` + structural checks, MCQ keys built from the correct text, then a blind re-solve by a separate agent (67/72 identical; the 5 differences were extra acceptable word orders, now added; two songsang items reworded).
- Applied to Neon for the owner's family only (`fam-bm-t*` topics, status approved, source claude): T3 x2, T4 x4, T5 x3. The BPK page returned 503 and AnyFlip/Pelangi blocked fetching, so Tahun 3 standards are partly from knowledge: owner or a teacher should skim the lessons.
- Correction: those topics were first stored with `source='dskp'` (treated as the locked ladder); now `source='mission'` like `create_mission`.
- Not done: reading-comprehension passages, Tahun 3 DSKP codes from the official PDF.

## Added 2026-11-30: library tags, no year mixing, attempt history
- Library: each material and mission shows a `Subject · Tahun` tag; materials and the family's own missions can be retagged (`/api/parent/{materials|topics}/:id/tag`). A mission of another Tahun can be shown to a kid with a checkbox (`/api/parent/missions/:id/assign`, table `kid_missions`, applied to Neon).
- Kids now get their own Tahun only (was Tahun and Tahun-1; SPEC §5 updated). Shared seed topics are Tahun 4, so a Tahun 3 kid would no longer see them: check before adding a younger kid.
- Retake: unchanged (a mission can be replayed, unseen/wrong questions first). Every attempt is kept: kid home shows `Cubaan: 5/8 → 7/8 → 8/8 · terbaik`, the library lists attempts per kid under each mission, the kid report has "Missions: every attempt". Written answers are shown as "+N written" because they have no score.

## Open
1. Owner manual checklist below (not yet passed).
2. Not built (Phase 2): Tahun 3 diagnostic/placement questions, `/parent/review` approve/edit, `claude_requests` UI, weekly insights.
3. AI tutor: `ANTHROPIC_API_KEY` is set and a live parent **Test reply** worked. The owner still has to switch it on, let the kid try it and judge the Malay (the first sample used "anda", mixed in English "because" and left one food word untranslated in the Chinese line).
   Next from the owner: feedback from the kid's trial, then PDFs of current school material (first real use of the claude.ai connector). Anthropic's guidance also expects privacy-law compliance to be stated; `/privacy` describes data handling but makes no compliance claim, and Anthropic's child-safety system prompt (if offered) is not included.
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
- Add every Worker value as type **Secret**. A plain "Variable" added in the dashboard is readable there and is not in `wrangler.toml`, so a Git deploy can remove it.
