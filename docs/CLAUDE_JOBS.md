# Claude jobs (run in the parent's Claude Pro chat or Claude Code – no API)

Prefer the **Kidos connector** (`/mcp/<token>`, tools `kidos_overview`, `get_material`, `create_mission`, …) for jobs A, B and E: it validates questions and is limited to the family. Materials the parent adds on `/parent/library` appear there.
Claude also has the Neon MCP for anything the connector cannot do. Project: **kidos** (id `red-fog-08206612`, database `neondb`, region ap-southeast-1).
Always pass `project_id`. Never `DROP`/`DELETE`/`TRUNCATE` without asking the parent first. Scope every query by `family_id`/`kid_id`.
Start every job with: `SELECT id, name, year FROM kids WHERE archived = false;` and `SELECT * FROM claude_requests WHERE status='pending';`

Trigger phrases the parent will use: **"process queue"**, **"weekly review for <kid>"**, **"ingest this"** (with attachments), **"make an assessment for <kid>"**.

## Job A – Ingest study material (parent attaches photos/PDFs in chat)
1. Read the attachments. Identify subject, Tahun, chapter/unit, and language of instruction (BM = `ms`, Sejarah at SJK(C) = `zh`).
2. Research the official syllabus: search for the KSSR DSKP for that subject/Tahun (Kementerian Pendidikan Malaysia / BPK; SJK versions where they exist). Note the content standard codes.
3. `INSERT INTO topics (...) ON CONFLICT (subject_id, year, code) DO UPDATE` for each topic; use `skill` = one of the subject's existing skills where possible.
4. `INSERT INTO materials (family_id, kid_id, subject_id, year, title, kind, summary, topic_ids)`.
5. Report: topics found, any not in DSKP, coverage gaps. Mark matching `claude_requests` done with a short `result`.
Do not copy long passages from the books into the DB; summarise and write original questions (copyright).

## Job B – Generate questions (auto-approved after self-check; see SPEC §9)
For each target topic (default: topics with fewest approved questions, or weak topics from the latest review):
- 8-12 questions per topic, spread over level 1/2/3 (1 recall, 2 apply, 3 inference/multi-step).
- MCQ, exactly 4 options, **one unambiguous correct answer**, plausible distractors from common child errors.
- Language/level of the Tahun and school type. For BM (SJK): simple vocabulary, local context (Johor, Seri Alam, pasar malam, sekolah); blend the kid's interests (Transformers, Kirby, Terraria) in ~1 of 4 questions, never at the cost of clarity.
- `explanation`: one short line in the quiz language; add a short English gloss for BM.
- Reading comprehension: self-contained `passage` per question (original text, 40-80 words).
- Avoid duplicates: `SELECT stem FROM questions WHERE topic_id=$1` first.
- **Self-check pass before inserting:** re-solve each question independently; drop any where the key is debatable or Malay/Chinese is unnatural.
- Insert with `status='approved', approved_by=NULL, source='claude'` ONLY for questions that passed the self-check; failures go in as `status='draft'` (never shown). `family_id=NULL` (shared) or the family id (private to a family's materials). Report: count inserted, count rejected, 3 sample questions.

## Job C – Weekly review for a kid
```sql
-- accuracy by skill, last 14 days vs previous 14
SELECT a.skill, count(*) n, sum(a.correct::int) ok
FROM answers a JOIN attempts t ON t.id=a.attempt_id
WHERE t.kid_id=$kid AND t.taken_at > now()-interval '14 days' GROUP BY a.skill;
-- repeated mistakes
SELECT q.stem, count(*) wrong FROM answers a JOIN questions q ON q.id=a.question_id
JOIN attempts t ON t.id=a.attempt_id WHERE t.kid_id=$kid AND NOT a.correct GROUP BY q.stem ORDER BY wrong DESC LIMIT 10;
-- practice habit
SELECT date_trunc('day', taken_at) d, count(*), sum(duration_sec)/60 mins FROM attempts WHERE kid_id=$kid GROUP BY 1 ORDER BY 1 DESC LIMIT 14;
```
Write `insights.body_md` (≤150 words, parent-facing, English): what improved, what's stuck and **why** (e.g. confuses me-/mem- prefixes), practice habit, what happens next week.
Then run Job B for the weakest 1-2 topics (target the specific confusions). Be honest if the data is too thin (<30 answers) to conclude anything.

## Job D – Build an assessment set
Pick 20 `approved` questions for the kid's subject/Tahun, stratified: equal per skill, levels roughly 1:2:1, not seen by the kid in the last 14 days.
`INSERT INTO assessment_sets (..., status='draft')`; the parent sees a 5-question sample on the dashboard. Next assessment ≥3 weeks later; compare per-skill % with the previous set, note that sets differ.

## Job E – Process queue
For each pending `claude_requests` row run the matching job, then `UPDATE claude_requests SET status='done', done_at=now(), result=$summary`.
