-- DryRun Studio SQLite Schema (v1)
-- Local-first persistence for 2-day DSA curriculum, live dry-run snapshots,
-- execution attempts, spaced-repetition flashcards, trackpad scratchpads, and mock exams.

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS topics (
    id TEXT PRIMARY KEY,
    sprint_id TEXT NOT NULL,
    day INTEGER NOT NULL CHECK (day IN (1, 2)),
    sprint_number INTEGER NOT NULL CHECK (sprint_number IN (1, 2, 3)),
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    weightage INTEGER NOT NULL DEFAULT 5 CHECK (weightage BETWEEN 1 AND 10),
    estimated_minutes INTEGER NOT NULL DEFAULT 25,
    exam_important INTEGER NOT NULL DEFAULT 0 CHECK (exam_important IN (0, 1)),
    mastery_state TEXT NOT NULL DEFAULT 'Unseen' CHECK (
        mastery_state IN ('Unseen', 'Visualized', 'Dry-Run Passed', 'Exam Ready')
    ),
    pinned_cheatsheet INTEGER NOT NULL DEFAULT 0 CHECK (pinned_cheatsheet IN (0, 1)),
    custom_pack_id TEXT DEFAULT NULL,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_topics_day_sprint ON topics(day, sprint_number);
CREATE INDEX IF NOT EXISTS idx_topics_mastery ON topics(mastery_state);
CREATE INDEX IF NOT EXISTS idx_topics_pinned ON topics(pinned_cheatsheet);

CREATE TABLE IF NOT EXISTS dryrun_steps (
    id TEXT PRIMARY KEY,
    topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    step_index INTEGER NOT NULL,
    engine_input_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('Init', 'Guard', 'State Update', 'Return')),
    line_map_json TEXT NOT NULL,
    state_json TEXT NOT NULL,
    watch_json TEXT NOT NULL,
    explanation TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(topic_id, engine_input_hash, step_index)
);

CREATE INDEX IF NOT EXISTS idx_dryrun_steps_topic ON dryrun_steps(topic_id, step_index);

CREATE TABLE IF NOT EXISTS user_datasets (
    topic_id TEXT PRIMARY KEY REFERENCES topics(id) ON DELETE CASCADE,
    input_json TEXT NOT NULL,
    custom_tests_json TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS attempts (
    id TEXT PRIMARY KEY,
    topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    attempt_type TEXT NOT NULL CHECK (attempt_type IN ('spot_bug', 'code_run', 'mock_exam', 'dryrun_complete')),
    language TEXT NOT NULL DEFAULT 'pseudocode',
    passed INTEGER NOT NULL DEFAULT 0 CHECK (passed IN (0, 1)),
    score REAL NOT NULL DEFAULT 0.0,
    duration_ms INTEGER NOT NULL DEFAULT 0,
    details_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_attempts_topic ON attempts(topic_id, created_at DESC);

CREATE TABLE IF NOT EXISTS flashcards (
    id TEXT PRIMARY KEY,
    topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    front_prompt TEXT NOT NULL,
    back_answer TEXT NOT NULL,
    analogy TEXT NOT NULL DEFAULT '',
    boundary_trap TEXT NOT NULL DEFAULT '',
    ease_factor REAL NOT NULL DEFAULT 2.5,
    interval_days INTEGER NOT NULL DEFAULT 0,
    repetitions INTEGER NOT NULL DEFAULT 0,
    due_at TEXT NOT NULL DEFAULT (datetime('now')),
    last_rating TEXT DEFAULT NULL CHECK (last_rating IN ('Again', 'Hard', 'Easy') OR last_rating IS NULL),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_flashcards_due ON flashcards(due_at);
CREATE INDEX IF NOT EXISTS idx_flashcards_topic ON flashcards(topic_id);

CREATE TABLE IF NOT EXISTS scratchpads (
    topic_id TEXT PRIMARY KEY REFERENCES topics(id) ON DELETE CASCADE,
    strokes_json TEXT NOT NULL DEFAULT '[]',
    width INTEGER NOT NULL DEFAULT 1200,
    height INTEGER NOT NULL DEFAULT 720,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mock_sessions (
    id TEXT PRIMARY KEY,
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    duration_seconds INTEGER NOT NULL DEFAULT 7200,
    completed_at TEXT DEFAULT NULL,
    total_score REAL NOT NULL DEFAULT 0.0,
    max_score REAL NOT NULL DEFAULT 100.0,
    weak_topics_json TEXT NOT NULL DEFAULT '[]',
    answers_json TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS custom_packs (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT '1.0.0',
    description TEXT NOT NULL DEFAULT '',
    topic_count INTEGER NOT NULL DEFAULT 0,
    imported_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS app_preferences (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
