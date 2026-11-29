CREATE TABLE IF NOT EXISTS attempts (
  id           SERIAL PRIMARY KEY,
  quiz_id      TEXT        NOT NULL,                 -- subject, e.g. 'bm'
  kind         TEXT        NOT NULL DEFAULT 'practice', -- 'practice' | 'assessment'
  user_email   TEXT,
  taken_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  total        INT         NOT NULL,
  score        INT         NOT NULL,
  duration_sec INT         NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS answers (
  id          SERIAL PRIMARY KEY,
  attempt_id  INT     NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  question_id TEXT    NOT NULL,
  skill       TEXT    NOT NULL,
  level       INT,
  chosen      INT     NOT NULL,  -- -1 = "Tak tahu" / unanswered
  correct     BOOLEAN NOT NULL
);

CREATE TABLE IF NOT EXISTS skill_state (
  user_email TEXT NOT NULL,
  skill      TEXT NOT NULL,
  level      INT  NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_email, skill)
);

CREATE INDEX IF NOT EXISTS answers_attempt_idx ON answers(attempt_id);
CREATE INDEX IF NOT EXISTS attempts_quiz_idx ON attempts(quiz_id, taken_at DESC);
CREATE INDEX IF NOT EXISTS attempts_user_idx ON attempts(user_email, taken_at DESC);
