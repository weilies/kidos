# Kidos v2 – Family learning system (spec)

Owner: Weilies (parent). Two kids (one now Tahun 4, SJK(C) Nam Heng, Seri Alam; going to Tahun 5 in 2027).
Stack: Cloudflare Workers + Neon Postgres + Google SSO. Built and maintained with Claude Code.
**No Claude API.** AI work (reading materials, writing questions, analysing results) is done by Claude in the
parent's Claude Pro chat / Claude Code, which reads and writes the same Neon DB via the Neon MCP.
The web app never calls an LLM. See `docs/CLAUDE_JOBS.md`.

## 1. Goals
1. Track each kid's learning and progress over time.
2. Claude researches study material for the kid's profile (Tahun, subject) aligned to the Malaysian KSSR syllabus (DSKP).
3. Extensible to more subjects (BM now, then 历史/Sejarah, Maths, English…) and more kids. LMS-style structure.
4. Parent gives Claude current study material (photos/PDF attached in Claude chat); Claude learns the topics,
   generates assessments, results are tracked, learning is refined over time.
5. Parent adds kids, monitors results. Kids practise. Claude generates content and analysis.

## 2. Decisions (confirmed by parent)
- **Auth:** parents sign in with Google SSO. **Kids use profiles with a PIN** (no Google account for kids; they are under 13).
- **Content safety:** superseded by §9 (auto-approve with safeguards).
- **Uploads:** materials are attached to Claude in chat, not uploaded to the web app (Claude's sandbox cannot fetch from the Worker/R2).
  The app stores only metadata and the topics Claude extracted.
- Existing v1 code (single kid, hardcoded 50 BM questions) has no production data and is replaced; v1 questions are imported as seed data.

## 3. Roles and auth
| Actor | How | Can do |
|---|---|---|
| Parent | Google SSO (`verifyGoogle` in `src/auth.ts`), cookie `sid`, role `parent` | everything in their family |
| Kid device | Parent opens `/parent` → "Set up this device for kids" → cookie `dev` (180 days, role `device`, family_id) | list kid profiles (name, avatar), enter a PIN. Nothing else |
| Kid | `dev` cookie + choose profile + PIN → cookie `kid` (12 h, kid_id, family_id) | practise, take assessments, see own progress |

- First parent login: allowed only if email ∈ env `ALLOWED_PARENT_EMAILS`; creates a `family`. A parent can invite a co-parent by email (adds a `parents` row to the same family).
- PIN: 4-6 digits, PBKDF2-SHA256 (WebCrypto) with per-kid salt. Lockout after 5 wrong tries for 15 min (`pin_failures`).
- **Every query is scoped by `family_id`** (and `kid_id` for kids). No cross-family reads, ever.

## 4. Data model (Postgres)
```sql
families(id uuid pk default gen_random_uuid(), name text, created_at timestamptz default now())
parents(id uuid pk default gen_random_uuid(), family_id uuid fk, email text unique, name text, created_at)
kids(id uuid pk default gen_random_uuid(), family_id uuid fk, name text, year int,            -- Tahun 1-6
     avatar text, pin_salt text, pin_hash text, archived bool default false, created_at)
pin_failures(kid_id uuid fk, failed_at timestamptz default now())

subjects(id text pk, name text, language text)        -- 'bm','sejarah','math','english'; language of the quiz text: ms|zh|en
topics(id serial pk, subject_id text fk, year int, code text, title text, skill text, sort int,
       source text,                                   -- 'dskp' | 'material' | 'seed'
       unique(subject_id, year, code))
materials(id serial pk, family_id uuid fk, kid_id uuid null, subject_id text fk, year int, title text,
          kind text, summary text, topic_ids int[], created_at)   -- metadata only; written by Claude

questions(id serial pk, subject_id text fk, topic_id int fk, skill text, year int, level int check (level between 1 and 3),
          stem text, passage text null, options jsonb, answer int, explanation text,
          status text default 'draft',                -- draft | approved | retired | flagged
          source text,                                -- 'claude' | 'seed'
          material_id int null, family_id uuid null,  -- null = shared bank; set = private to a family
          flag_note text null, created_at, approved_at null, approved_by uuid null)
assessment_sets(id serial pk, family_id uuid fk, kid_id uuid fk, subject_id text, name text,
                question_ids int[], created_at, status text default 'draft')     -- Claude builds; parent approves

attempts(id serial pk, kid_id uuid fk, subject_id text, kind text,                -- practice | assessment
         assessment_set_id int null, taken_at timestamptz default now(), total int, score int, duration_sec int)
answers(id serial pk, attempt_id int fk on delete cascade, question_id int fk, topic_id int, skill text,
        level int, chosen int, correct bool)                                      -- chosen -1 = "Tak tahu"
mastery(kid_id uuid, subject_id text, skill text, level int default 1, updated_at, primary key(kid_id, subject_id, skill))

claude_requests(id serial pk, family_id uuid, kid_id uuid null, subject_id text null, kind text, -- ingest|generate|review|assessment
                note text, status text default 'pending', created_at, done_at null, result text null)
insights(id serial pk, kid_id uuid, subject_id text, created_at, body_md text)    -- weekly review written by Claude
```
Migration: write `schema.sql` (idempotent). v1 tables `attempts/answers/skill_state` hold **no real data**: drop and recreate
(ask the parent before running destructive SQL). Seed: import `src/questions.ts` (50 BM questions, Tahun 4) as `status='approved', source='seed'`,
create subject `bm` (language `ms`), then remove the hardcoded bank from code.

## 5. Adaptive engine (reuse `src/engine.ts`)
Per kid + subject: `pickSession` (3 retries of earlier misses, rest sampled toward weakest skills at current level), `nextLevel`
(≥80% up, ≤40% down), `streakOf`. Change inputs from in-code bank to rows from `questions` where
`status='approved' AND subject_id=$1 AND (family_id IS NULL OR family_id=$fam) AND (year = kid.year OR topic_id IN kid_missions of the kid)`.
Changed 2026-11-30 (owner): a kid sees their own Tahun only. A parent can assign a mission from another Tahun to a kid (`kid_missions`); nothing else mixes years. Skills come from the data (distinct `skill`), not a constant.

## 6. Screens / routes
- `/` – kid device landing: not set up → "Ask a parent to sign in"; set up → profile picker → PIN → kid home (subjects, streak, levels) → practice / assessment.
- `/parent` – family dashboard: kid cards (latest %, trend, streak), **Add kid** (name, Tahun, PIN, avatar), "Set up this device for kids", invite co-parent.
- `/parent/kids/:id` – per-subject report: baseline vs latest, per-skill accuracy + trend, per-topic mastery, most-missed questions, weekly insight (from `insights`), assessments, CSV export.
- `/parent/review` – **draft questions queue**: approve / edit / reject (bulk approve by batch). Shows flagged questions too.
- `/parent/requests` – "Ask Claude" buttons (generate more for topic, make an assessment, weekly review, ingest new material) → inserts `claude_requests(pending)`. Shows status and result text.
- `/parent/materials` – list of materials Claude has registered and the topics it extracted; coverage per topic (# approved questions).
- Kid UI: Malay UI text for BM (UI language per subject.language), big buttons, immediate feedback in practice, no feedback until the end in assessments, 🚩 "report this question" (sets `flagged`).

## 7. Non-functional
- Tiny Worker: only `@neondatabase/serverless`; vanilla TS; HTML rendered server-side or small inline JS. No frameworks unless justified.
- Escape all output; JSON endpoints require `content-type: application/json`; cookies `HttpOnly; Secure; SameSite=Lax`.
- Secrets (Cloudflare "Secret"): `DATABASE_URL, GOOGLE_CLIENT_ID, ALLOWED_PARENT_EMAILS, SESSION_SECRET`. Nothing secret in the repo.
- Store minimal child data: first name, Tahun, avatar, results. No photos, no school name needed.
- Assessment sets are fixed lists so results are comparable month to month; ≥3 weeks apart.

## 8. Build phases (each ends deployed and demo-able)
**Phase 1 – Multi-kid foundation.** New schema + seed import; parent SSO + family creation; add kid + PIN; kid login with first name + PIN on any device
(decided 2026-11-29; replaces the `device` cookie setup in §3 and §6; lockout 5 per 15 min and 20 per 24 h; a kid signing in clears the parent cookie); light/dark theme;
per-kid adaptive practice from DB; parent dashboard + per-kid report (port of v1 `/parent`). *Accept:* two kids with separate progress; kid cannot reach `/parent`; parent of family A cannot read family B; wrong PIN lockout works.
**Phase 2 – Claude content workflow.** `claude_requests`, `materials`, `topics`, `/parent/review` approve/edit/reject, flag button, assessment sets (draft→approved), coverage view.
*Accept:* a draft question is invisible to kids until approved; approved question appears in next practice.
**Phase 3 – Insights and more subjects.** `insights` display, per-topic mastery, Tahun 5 bridge (serve Tahun 4 weak skills), Sejarah (language `zh`) as second subject, CSV export, weekly scheduled review (optional).

## 9. Decisions of 2026-11-29 (override earlier sections where they conflict)
**Library, missions and MCP.** The parent may upload text and photos in the web app (replaces "Uploads" in §2), split by subject and Tahun.
The Worker serves a remote MCP server so the parent's own Claude can read them and publish **missions** (topics with `source` `mission`/`material`, always open, outside the ladder). Uploads may be photos or PDF. No voice API: the browser's text-to-speech only.

**AI tutor (overrides "No Claude API" at the top and in §1-§2).** Optional kid tutor on `claude-haiku-5-5`: explain, translate, comment on written answers, practice only. Off until the parent switches it on; safeguards as in `CLAUDE.md` rule 6. Content generation and analysis remain parent-Claude jobs.

**Scope.** Kid 1 only for Phases 1-2 (schema stays multi-kid; kid 2 is added later). Books are scanned later by the parent (Job A).
`ALLOWED_PARENT_EMAILS` is set as a Cloudflare secret (the owner's Gmail); do not commit it.

**Difficulty ladder = 4 rungs** (`questions.level` and `mastery.level` are 1-4):
1 guided (hint / word bank / worked example visible) · 2 easy · 3 standard · 4 book-level.
For every book exercise Claude writes original easier variants (rung 1-3) of the same skill; never store book text.

**Progression = hybrid.** Topics are ordered groups (`topics.sort`, optional `prereq_topic_id`; add `topic_progress(kid_id, topic_id, status locked|active|mastered, rung)`).
Each session: ~70% from the active group at the kid's rung, ~30% review from mastered groups (spaced: missed or >7 days old).
Rung up at ≥80% of the last 10 answers on that rung; down at ≤40%. Group is *mastered* at ≥80% on rung 3-4 (last 10); the next group unlocks.

**Starting point: Tahun 3, not Tahun 4.** The kid is weak, tuition and school have mostly given input (reading) and little output (thinking/producing).
- Onboarding = diagnostic over Tahun 3 and Tahun 4 topics (BM SJK); place him at the highest Tahun where he scores ≥70%; repair upward. Tahun 5 preview comes last.
- **Guided learning, input → output.** Each topic has a short `lessons` row (`topic_id, body_md, examples jsonb, worked jsonb`) shown before practice: I do (worked example) → we do (hinted) → you do (alone).
- **Output question types** beyond MCQ (`questions.type`): `mcq`, `cloze_typed` (type the missing word; compare to `accepted jsonb` after trim/lowercase), `order_words` (tap words into a sentence; compare to `accepted`), `write_sentence` (free text, not auto-graded; stored in `answers.text_answer`; Claude gives feedback in the weekly review → `answers.feedback`, shown to the kid next session).
  From rung 2 up, ≥30% of each session must be an output type. Rung 1 may be MCQ with hints.
- Syllabus sources (BM SJK, KSSR Semakan 2017; third-party mirrors of the official KPM/BPK documents, verify against the book): DSKP BM SJK Tahun 3 and Tahun 4; "Dokumen Penjajaran KSSR BM Tahap 1 SJK Edisi 3" (Tahun 1-3). Tahun 3 grammar covers kata nama, kata tugas (kata hubung, kata sendi nama, kata arah), kata ganda (penuh/separa/berentak), kata tanya/perintah/seru/pemeri/penguat/nafi. Tahun 4 adds kata nafi, kata bilangan, ayat aktif, ayat susunan biasa dan songsang.

**Auto-approve with safeguards** (replaces parent approval):
1. Claude only inserts `status='approved'` after an independent re-solve self-check (Job B); failures stay `draft` and are never served.
2. **Auto-quarantine:** a question with ≥4 answers and <25% correct becomes `flagged` (excluded from kids, listed in `/parent/review`) — a wrong answer key looks exactly like "he keeps missing it".
3. 🚩 button on every question sets `flagged`.
4. Parent dashboard shows a **random sample of 5 live questions with their keys** each week (2-minute glance) and 5 random questions from each new assessment set. Assessment sets go live automatically.
5. Claude's weekly review reports how many questions it quarantined/retired.

**Weekly review = scheduled Claude task** (uses the owner's Pro usage). Create after Phase 2 (needs the v2 schema). Prompt: run Job C for each active kid, Job B for weak topics, Job D if an assessment is due, then write `insights`.

**Deploy:** with Claude Code + wrangler (see README "Deploy with Claude Code").
