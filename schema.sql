-- Kidos v2 schema (SPEC §4 + §9). Idempotent: safe to re-run. No DROPs here.
CREATE TABLE IF NOT EXISTS families (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS parents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), family_id uuid NOT NULL REFERENCES families(id),
  email text NOT NULL UNIQUE, name text, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS kids (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), family_id uuid NOT NULL REFERENCES families(id),
  name text NOT NULL, year int NOT NULL CHECK (year BETWEEN 1 AND 6), avatar text NOT NULL DEFAULT '🙂',
  pin_salt text NOT NULL, pin_hash text NOT NULL, archived bool NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS kids_family_idx ON kids(family_id);
CREATE TABLE IF NOT EXISTS pin_failures (
  kid_id uuid NOT NULL REFERENCES kids(id) ON DELETE CASCADE, failed_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS pin_failures_kid_idx ON pin_failures(kid_id, failed_at DESC);

CREATE TABLE IF NOT EXISTS subjects (id text PRIMARY KEY, name text NOT NULL, language text NOT NULL CHECK (language IN ('ms','zh','en')));
CREATE TABLE IF NOT EXISTS topics (
  id serial PRIMARY KEY, subject_id text NOT NULL REFERENCES subjects(id), year int NOT NULL, code text NOT NULL,
  title text NOT NULL, skill text NOT NULL, sort int NOT NULL DEFAULT 0, source text NOT NULL DEFAULT 'dskp',
  prereq_topic_id int NULL REFERENCES topics(id), UNIQUE (subject_id, year, code));
CREATE TABLE IF NOT EXISTS lessons (
  id serial PRIMARY KEY, topic_id int NOT NULL UNIQUE REFERENCES topics(id),
  body_md text NOT NULL, examples jsonb NOT NULL DEFAULT '[]', worked jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS materials (
  id serial PRIMARY KEY, family_id uuid NOT NULL REFERENCES families(id), kid_id uuid NULL REFERENCES kids(id),
  subject_id text NOT NULL REFERENCES subjects(id), year int, title text NOT NULL, kind text, summary text,
  topic_ids int[] NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE IF NOT EXISTS questions (
  id serial PRIMARY KEY, subject_id text NOT NULL REFERENCES subjects(id), topic_id int NOT NULL REFERENCES topics(id),
  skill text NOT NULL, year int NOT NULL, level int NOT NULL CHECK (level BETWEEN 1 AND 4),
  type text NOT NULL DEFAULT 'mcq' CHECK (type IN ('mcq','cloze_typed','order_words','write_sentence')),
  stem text NOT NULL, passage text NULL, hint text NULL,
  options jsonb NOT NULL DEFAULT '[]', answer int NULL, accepted jsonb NOT NULL DEFAULT '[]', explanation text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','retired','flagged')),
  source text NOT NULL DEFAULT 'claude', seed_key text NULL UNIQUE,
  material_id int NULL REFERENCES materials(id), family_id uuid NULL REFERENCES families(id),
  flag_note text NULL, created_at timestamptz NOT NULL DEFAULT now(), approved_at timestamptz NULL, approved_by uuid NULL);
CREATE INDEX IF NOT EXISTS questions_serve_idx ON questions(subject_id, status, year);

CREATE TABLE IF NOT EXISTS assessment_sets (
  id serial PRIMARY KEY, family_id uuid NOT NULL REFERENCES families(id), kid_id uuid NOT NULL REFERENCES kids(id),
  subject_id text NOT NULL REFERENCES subjects(id), name text NOT NULL, question_ids int[] NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), status text NOT NULL DEFAULT 'approved');

CREATE TABLE IF NOT EXISTS attempts (
  id serial PRIMARY KEY, family_id uuid NOT NULL REFERENCES families(id), kid_id uuid NOT NULL REFERENCES kids(id),
  subject_id text NOT NULL REFERENCES subjects(id), kind text NOT NULL CHECK (kind IN ('practice','assessment')),
  assessment_set_id int NULL REFERENCES assessment_sets(id), taken_at timestamptz NOT NULL DEFAULT now(),
  total int NOT NULL, score int NOT NULL, duration_sec int NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS attempts_kid_idx ON attempts(kid_id, subject_id, taken_at DESC);
CREATE TABLE IF NOT EXISTS answers (
  id serial PRIMARY KEY, attempt_id int NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  question_id int NOT NULL REFERENCES questions(id), topic_id int, skill text, level int,
  chosen int NOT NULL DEFAULT -1, text_answer text NULL, correct bool NULL,  -- NULL = not auto-graded (write_sentence)
  feedback text NULL);
CREATE INDEX IF NOT EXISTS answers_attempt_idx ON answers(attempt_id);
CREATE INDEX IF NOT EXISTS answers_question_idx ON answers(question_id);

CREATE TABLE IF NOT EXISTS mastery (
  kid_id uuid NOT NULL REFERENCES kids(id), subject_id text NOT NULL, skill text NOT NULL,
  level int NOT NULL DEFAULT 2 CHECK (level BETWEEN 1 AND 4), updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kid_id, subject_id, skill));
CREATE TABLE IF NOT EXISTS topic_progress (
  kid_id uuid NOT NULL REFERENCES kids(id), topic_id int NOT NULL REFERENCES topics(id),
  status text NOT NULL DEFAULT 'locked' CHECK (status IN ('locked','active','mastered')),
  rung int NOT NULL DEFAULT 2 CHECK (rung BETWEEN 1 AND 4), updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kid_id, topic_id));

CREATE TABLE IF NOT EXISTS claude_requests (
  id serial PRIMARY KEY, family_id uuid NOT NULL REFERENCES families(id), kid_id uuid NULL REFERENCES kids(id),
  subject_id text NULL, kind text NOT NULL, note text, status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(), done_at timestamptz NULL, result text NULL);
CREATE TABLE IF NOT EXISTS insights (
  id serial PRIMARY KEY, kid_id uuid NOT NULL REFERENCES kids(id), subject_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), body_md text NOT NULL);
-- 2026-11-29: when the current rung started (rung up/down uses answers since then)
ALTER TABLE topic_progress ADD COLUMN IF NOT EXISTS rung_since timestamptz NOT NULL DEFAULT now();
-- 2026-11-29: parent library, missions and the MCP connector (all additive)
ALTER TABLE topics ADD COLUMN IF NOT EXISTS family_id uuid NULL REFERENCES families(id);  -- null = shared
ALTER TABLE materials ADD COLUMN IF NOT EXISTS body text NOT NULL DEFAULT '';             -- parent's notes / pasted text
ALTER TABLE materials ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending';    -- pending | done
CREATE TABLE IF NOT EXISTS material_files (
  id serial PRIMARY KEY, material_id int NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  family_id uuid NOT NULL REFERENCES families(id), mime text NOT NULL, data text NOT NULL,  -- base64, resized in the browser
  created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS material_files_material_idx ON material_files(material_id);
CREATE TABLE IF NOT EXISTS mcp_tokens (
  family_id uuid PRIMARY KEY REFERENCES families(id), token_hash text NOT NULL UNIQUE,      -- SHA-256 of the URL secret
  created_at timestamptz NOT NULL DEFAULT now(), last_used_at timestamptz NULL);
-- 2026-11-29: Kidos AI tutor (additive). Off until a parent switches it on.
ALTER TABLE families ADD COLUMN IF NOT EXISTS tutor_on bool NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS tutor_messages (
  id serial PRIMARY KEY, family_id uuid NOT NULL REFERENCES families(id), kid_id uuid NOT NULL REFERENCES kids(id),
  question_id int NOT NULL REFERENCES questions(id), kind text NOT NULL CHECK (kind IN ('ask','mark')),
  kid_text text NOT NULL, reply text NULL, flagged bool NOT NULL DEFAULT false, flag_note text NULL,
  input_tokens int NULL, output_tokens int NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS tutor_messages_kid_idx ON tutor_messages(kid_id, created_at DESC);
-- 2026-11-29: cached line-by-line translations (additive)
CREATE TABLE IF NOT EXISTS translations (
  family_id uuid NOT NULL REFERENCES families(id), target text NOT NULL CHECK (target IN ('zh','ms')),
  hash text NOT NULL, source text NOT NULL, translated text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (family_id, target, hash));
-- 2026-11-30: a mission from another Tahun reaches a kid only when a parent assigns it (kids otherwise see their own Tahun only)
CREATE TABLE IF NOT EXISTS kid_missions (
  kid_id uuid NOT NULL REFERENCES kids(id), topic_id int NOT NULL REFERENCES topics(id), family_id uuid NOT NULL REFERENCES families(id),
  created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (kid_id, topic_id));
