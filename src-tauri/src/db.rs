use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::Mutex;

pub struct DbState {
    pub conn: Mutex<Connection>,
}

const INIT_SQL: &str = include_str!("../migrations/001_init.sql");

pub fn init_db(app_data_dir: PathBuf) -> Result<DbState, String> {
    std::fs::create_dir_all(&app_data_dir)
        .map_err(|e| format!("Failed to create app data directory: {}", e))?;
    let db_path = app_data_dir.join("dryrun_studio.sqlite");
    let conn = Connection::open(&db_path)
        .map_err(|e| format!("Failed to open SQLite database at {:?}: {}", db_path, e))?;
    conn.execute_batch(INIT_SQL)
        .map_err(|e| format!("Failed to run initial SQLite migration: {}", e))?;
    Ok(DbState {
        conn: Mutex::new(conn),
    })
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TopicRecord {
    pub id: String,
    pub sprint_id: String,
    pub day: i64,
    pub sprint_number: i64,
    pub title: String,
    pub subtitle: String,
    pub weightage: i64,
    pub estimated_minutes: i64,
    pub exam_important: bool,
    pub mastery_state: String,
    pub pinned_cheatsheet: bool,
    pub custom_pack_id: Option<String>,
    pub payload_json: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DryRunStepRecord {
    pub id: String,
    pub topic_id: String,
    pub step_index: i64,
    pub engine_input_hash: String,
    pub role: String,
    pub line_map_json: String,
    pub state_json: String,
    pub watch_json: String,
    pub explanation: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct UserDatasetRecord {
    pub topic_id: String,
    pub input_json: String,
    pub custom_tests_json: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AttemptRecord {
    pub id: String,
    pub topic_id: String,
    pub attempt_type: String,
    pub language: String,
    pub passed: bool,
    pub score: f64,
    pub duration_ms: i64,
    pub details_json: String,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct FlashcardRecord {
    pub id: String,
    pub topic_id: String,
    pub front_prompt: String,
    pub back_answer: String,
    pub analogy: String,
    pub boundary_trap: String,
    pub ease_factor: f64,
    pub interval_days: i64,
    pub repetitions: i64,
    pub due_at: String,
    pub last_rating: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ScratchpadRecord {
    pub topic_id: String,
    pub strokes_json: String,
    pub width: i64,
    pub height: i64,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct MockSessionRecord {
    pub id: String,
    pub started_at: String,
    pub duration_seconds: i64,
    pub completed_at: Option<String>,
    pub total_score: f64,
    pub max_score: f64,
    pub weak_topics_json: String,
    pub answers_json: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CustomPackRecord {
    pub id: String,
    pub name: String,
    pub version: String,
    pub description: String,
    pub topic_count: i64,
    pub imported_at: String,
}

pub fn upsert_topics(conn: &Connection, topics: &[TopicRecord]) -> Result<(), String> {
    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("Failed to start transaction: {}", e))?;
    {
        let mut stmt = tx
            .prepare(
                "INSERT INTO topics (
                    id, sprint_id, day, sprint_number, title, subtitle, weightage,
                    estimated_minutes, exam_important, mastery_state, pinned_cheatsheet,
                    custom_pack_id, payload_json
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)
                ON CONFLICT(id) DO UPDATE SET
                    sprint_id = excluded.sprint_id,
                    day = excluded.day,
                    sprint_number = excluded.sprint_number,
                    title = excluded.title,
                    subtitle = excluded.subtitle,
                    weightage = excluded.weightage,
                    estimated_minutes = excluded.estimated_minutes,
                    exam_important = excluded.exam_important,
                    custom_pack_id = COALESCE(excluded.custom_pack_id, topics.custom_pack_id),
                    payload_json = excluded.payload_json,
                    updated_at = datetime('now')",
            )
            .map_err(|e| format!("Failed to prepare topic upsert: {}", e))?;

        for t in topics {
            stmt.execute(params![
                t.id,
                t.sprint_id,
                t.day,
                t.sprint_number,
                t.title,
                t.subtitle,
                t.weightage,
                t.estimated_minutes,
                if t.exam_important { 1 } else { 0 },
                t.mastery_state,
                if t.pinned_cheatsheet { 1 } else { 0 },
                t.custom_pack_id,
                t.payload_json,
            ])
            .map_err(|e| format!("Failed to upsert topic {}: {}", t.id, e))?;
        }
    }
    tx.commit()
        .map_err(|e| format!("Failed to commit topic upsert: {}", e))?;
    Ok(())
}

pub fn list_topics(conn: &Connection) -> Result<Vec<TopicRecord>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, sprint_id, day, sprint_number, title, subtitle, weightage,
                    estimated_minutes, exam_important, mastery_state, pinned_cheatsheet,
                    custom_pack_id, payload_json
             FROM topics
             ORDER BY day ASC, sprint_number ASC, rowid ASC",
        )
        .map_err(|e| format!("Failed to prepare list_topics: {}", e))?;

    let rows = stmt
        .query_map([], |row| {
            Ok(TopicRecord {
                id: row.get(0)?,
                sprint_id: row.get(1)?,
                day: row.get(2)?,
                sprint_number: row.get(3)?,
                title: row.get(4)?,
                subtitle: row.get(5)?,
                weightage: row.get(6)?,
                estimated_minutes: row.get(7)?,
                exam_important: row.get::<_, i64>(8)? != 0,
                mastery_state: row.get(9)?,
                pinned_cheatsheet: row.get::<_, i64>(10)? != 0,
                custom_pack_id: row.get(11)?,
                payload_json: row.get(12)?,
            })
        })
        .map_err(|e| format!("Failed to query topics: {}", e))?;

    let mut result = Vec::new();
    for row in rows {
        result.push(row.map_err(|e| format!("Row decode error: {}", e))?);
    }
    Ok(result)
}

pub fn update_topic_progress(
    conn: &Connection,
    topic_id: &str,
    mastery_state: Option<&str>,
    pinned_cheatsheet: Option<bool>,
) -> Result<(), String> {
    if let Some(state) = mastery_state {
        conn.execute(
            "UPDATE topics SET mastery_state = ?1, updated_at = datetime('now') WHERE id = ?2",
            params![state, topic_id],
        )
        .map_err(|e| format!("Failed to update mastery_state: {}", e))?;
    }
    if let Some(pinned) = pinned_cheatsheet {
        conn.execute(
            "UPDATE topics SET pinned_cheatsheet = ?1, updated_at = datetime('now') WHERE id = ?2",
            params![if pinned { 1 } else { 0 }, topic_id],
        )
        .map_err(|e| format!("Failed to update pinned_cheatsheet: {}", e))?;
    }
    Ok(())
}

pub fn save_dryrun_steps(
    conn: &Connection,
    topic_id: &str,
    engine_input_hash: &str,
    steps: &[DryRunStepRecord],
) -> Result<(), String> {
    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("Failed to start dryrun step tx: {}", e))?;
    tx.execute(
        "DELETE FROM dryrun_steps WHERE topic_id = ?1 AND engine_input_hash = ?2",
        params![topic_id, engine_input_hash],
    )
    .map_err(|e| format!("Failed to clear prior dryrun steps: {}", e))?;

    {
        let mut stmt = tx
            .prepare(
                "INSERT INTO dryrun_steps (
                    id, topic_id, step_index, engine_input_hash, role,
                    line_map_json, state_json, watch_json, explanation
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            )
            .map_err(|e| format!("Failed to prepare dryrun step insert: {}", e))?;

        for s in steps {
            stmt.execute(params![
                s.id,
                s.topic_id,
                s.step_index,
                s.engine_input_hash,
                s.role,
                s.line_map_json,
                s.state_json,
                s.watch_json,
                s.explanation,
            ])
            .map_err(|e| format!("Failed to insert dryrun step: {}", e))?;
        }
    }

    tx.commit()
        .map_err(|e| format!("Failed to commit dryrun steps: {}", e))?;
    Ok(())
}

pub fn save_user_dataset(conn: &Connection, dataset: &UserDatasetRecord) -> Result<(), String> {
    conn.execute(
        "INSERT INTO user_datasets (topic_id, input_json, custom_tests_json, updated_at)
         VALUES (?1, ?2, ?3, datetime('now'))
         ON CONFLICT(topic_id) DO UPDATE SET
            input_json = excluded.input_json,
            custom_tests_json = excluded.custom_tests_json,
            updated_at = datetime('now')",
        params![dataset.topic_id, dataset.input_json, dataset.custom_tests_json],
    )
    .map_err(|e| format!("Failed to save user dataset: {}", e))?;
    Ok(())
}

pub fn list_user_datasets(conn: &Connection) -> Result<Vec<UserDatasetRecord>, String> {
    let mut stmt = conn
        .prepare("SELECT topic_id, input_json, custom_tests_json FROM user_datasets")
        .map_err(|e| format!("Failed to prepare list_user_datasets: {}", e))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(UserDatasetRecord {
                topic_id: row.get(0)?,
                input_json: row.get(1)?,
                custom_tests_json: row.get(2)?,
            })
        })
        .map_err(|e| format!("Failed to query user_datasets: {}", e))?;

    let mut out = Vec::new();
    for r in rows {
        out.push(r.map_err(|e| format!("Row error: {}", e))?);
    }
    Ok(out)
}

pub fn record_attempt(conn: &Connection, attempt: &AttemptRecord) -> Result<(), String> {
    conn.execute(
        "INSERT INTO attempts (id, topic_id, attempt_type, language, passed, score, duration_ms, details_json)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        params![
            attempt.id,
            attempt.topic_id,
            attempt.attempt_type,
            attempt.language,
            if attempt.passed { 1 } else { 0 },
            attempt.score,
            attempt.duration_ms,
            attempt.details_json,
        ],
    )
    .map_err(|e| format!("Failed to record attempt: {}", e))?;
    Ok(())
}

pub fn list_attempts(conn: &Connection, limit: i64) -> Result<Vec<AttemptRecord>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, topic_id, attempt_type, language, passed, score, duration_ms, details_json, created_at
             FROM attempts
             ORDER BY created_at DESC
             LIMIT ?1",
        )
        .map_err(|e| format!("Failed to prepare list_attempts: {}", e))?;
    let rows = stmt
        .query_map(params![limit], |row| {
            Ok(AttemptRecord {
                id: row.get(0)?,
                topic_id: row.get(1)?,
                attempt_type: row.get(2)?,
                language: row.get(3)?,
                passed: row.get::<_, i64>(4)? != 0,
                score: row.get(5)?,
                duration_ms: row.get(6)?,
                details_json: row.get(7)?,
                created_at: row.get(8)?,
            })
        })
        .map_err(|e| format!("Failed to query attempts: {}", e))?;

    let mut out = Vec::new();
    for r in rows {
        out.push(r.map_err(|e| format!("Row error: {}", e))?);
    }
    Ok(out)
}

pub fn upsert_flashcards(conn: &Connection, cards: &[FlashcardRecord]) -> Result<(), String> {
    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("Failed to start flashcard tx: {}", e))?;
    {
        let mut stmt = tx
            .prepare(
                "INSERT INTO flashcards (
                    id, topic_id, front_prompt, back_answer, analogy, boundary_trap,
                    ease_factor, interval_days, repetitions, due_at, last_rating
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
                ON CONFLICT(id) DO UPDATE SET
                    front_prompt = excluded.front_prompt,
                    back_answer = excluded.back_answer,
                    analogy = excluded.analogy,
                    boundary_trap = excluded.boundary_trap",
            )
            .map_err(|e| format!("Failed to prepare flashcard upsert: {}", e))?;

        for c in cards {
            stmt.execute(params![
                c.id,
                c.topic_id,
                c.front_prompt,
                c.back_answer,
                c.analogy,
                c.boundary_trap,
                c.ease_factor,
                c.interval_days,
                c.repetitions,
                c.due_at,
                c.last_rating,
            ])
            .map_err(|e| format!("Failed to upsert flashcard {}: {}", c.id, e))?;
        }
    }
    tx.commit()
        .map_err(|e| format!("Failed to commit flashcards: {}", e))?;
    Ok(())
}

pub fn list_flashcards(conn: &Connection) -> Result<Vec<FlashcardRecord>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, topic_id, front_prompt, back_answer, analogy, boundary_trap,
                    ease_factor, interval_days, repetitions, due_at, last_rating
             FROM flashcards
             ORDER BY due_at ASC, id ASC",
        )
        .map_err(|e| format!("Failed to prepare list_flashcards: {}", e))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(FlashcardRecord {
                id: row.get(0)?,
                topic_id: row.get(1)?,
                front_prompt: row.get(2)?,
                back_answer: row.get(3)?,
                analogy: row.get(4)?,
                boundary_trap: row.get(5)?,
                ease_factor: row.get(6)?,
                interval_days: row.get(7)?,
                repetitions: row.get(8)?,
                due_at: row.get(9)?,
                last_rating: row.get(10)?,
            })
        })
        .map_err(|e| format!("Failed to query flashcards: {}", e))?;
    let mut out = Vec::new();
    for r in rows {
        out.push(r.map_err(|e| format!("Row error: {}", e))?);
    }
    Ok(out)
}

pub fn review_flashcard(conn: &Connection, card_id: &str, rating: &str) -> Result<FlashcardRecord, String> {
    let mut card: FlashcardRecord = conn
        .query_row(
            "SELECT id, topic_id, front_prompt, back_answer, analogy, boundary_trap,
                    ease_factor, interval_days, repetitions, due_at, last_rating
             FROM flashcards WHERE id = ?1",
            params![card_id],
            |row| {
                Ok(FlashcardRecord {
                    id: row.get(0)?,
                    topic_id: row.get(1)?,
                    front_prompt: row.get(2)?,
                    back_answer: row.get(3)?,
                    analogy: row.get(4)?,
                    boundary_trap: row.get(5)?,
                    ease_factor: row.get(6)?,
                    interval_days: row.get(7)?,
                    repetitions: row.get(8)?,
                    due_at: row.get(9)?,
                    last_rating: row.get(10)?,
                })
            },
        )
        .map_err(|e| format!("Flashcard not found ({}): {}", card_id, e))?;

    // SM-2 adapted for 2-day sprint + spaced repetition
    let (new_rep, new_interval, new_ease) = match rating {
        "Again" => (0, 0, (card.ease_factor - 0.2).max(1.3)),
        "Hard" => {
            let rep = card.repetitions + 1;
            let interval = if rep <= 1 { 1 } else { ((card.interval_days as f64) * 1.2).ceil() as i64 };
            (rep, interval.max(1), (card.ease_factor - 0.08).max(1.3))
        }
        "Easy" => {
            let rep = card.repetitions + 1;
            let interval = match rep {
                1 => 1,
                2 => 3,
                _ => ((card.interval_days as f64) * card.ease_factor).round() as i64,
            };
            (rep, interval.max(1), (card.ease_factor + 0.1).min(3.0))
        }
        other => return Err(format!("Invalid rating '{}'", other)),
    };

    let modifier = if new_interval == 0 {
        "+5 minutes".to_string()
    } else {
        format!("+{} days", new_interval)
    };

    conn.execute(
        "UPDATE flashcards
         SET repetitions = ?1,
             interval_days = ?2,
             ease_factor = ?3,
             due_at = datetime('now', ?4),
             last_rating = ?5,
             updated_at = datetime('now')
         WHERE id = ?6",
        params![new_rep, new_interval, new_ease, modifier, rating, card_id],
    )
    .map_err(|e| format!("Failed to update flashcard review: {}", e))?;

    card.repetitions = new_rep;
    card.interval_days = new_interval;
    card.ease_factor = new_ease;
    card.last_rating = Some(rating.to_string());
    card.due_at = conn
        .query_row(
            "SELECT due_at FROM flashcards WHERE id = ?1",
            params![card_id],
            |r| r.get(0),
        )
        .unwrap_or(card.due_at);

    Ok(card)
}

pub fn save_scratchpad(conn: &Connection, pad: &ScratchpadRecord) -> Result<(), String> {
    conn.execute(
        "INSERT INTO scratchpads (topic_id, strokes_json, width, height, updated_at)
         VALUES (?1, ?2, ?3, ?4, datetime('now'))
         ON CONFLICT(topic_id) DO UPDATE SET
            strokes_json = excluded.strokes_json,
            width = excluded.width,
            height = excluded.height,
            updated_at = datetime('now')",
        params![pad.topic_id, pad.strokes_json, pad.width, pad.height],
    )
    .map_err(|e| format!("Failed to save scratchpad: {}", e))?;
    Ok(())
}

pub fn get_scratchpad(conn: &Connection, topic_id: &str) -> Result<Option<ScratchpadRecord>, String> {
    let mut stmt = conn
        .prepare("SELECT topic_id, strokes_json, width, height, updated_at FROM scratchpads WHERE topic_id = ?1")
        .map_err(|e| format!("Failed to prepare get_scratchpad: {}", e))?;
    let mut rows = stmt
        .query_map(params![topic_id], |row| {
            Ok(ScratchpadRecord {
                topic_id: row.get(0)?,
                strokes_json: row.get(1)?,
                width: row.get(2)?,
                height: row.get(3)?,
                updated_at: row.get(4)?,
            })
        })
        .map_err(|e| format!("Failed to query scratchpad: {}", e))?;

    if let Some(row) = rows.next() {
        Ok(Some(row.map_err(|e| format!("Row error: {}", e))?))
    } else {
        Ok(None)
    }
}

pub fn save_mock_session(conn: &Connection, session: &MockSessionRecord) -> Result<(), String> {
    conn.execute(
        "INSERT INTO mock_sessions (
            id, started_at, duration_seconds, completed_at, total_score, max_score,
            weak_topics_json, answers_json
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
        ON CONFLICT(id) DO UPDATE SET
            completed_at = excluded.completed_at,
            total_score = excluded.total_score,
            max_score = excluded.max_score,
            weak_topics_json = excluded.weak_topics_json,
            answers_json = excluded.answers_json",
        params![
            session.id,
            session.started_at,
            session.duration_seconds,
            session.completed_at,
            session.total_score,
            session.max_score,
            session.weak_topics_json,
            session.answers_json,
        ],
    )
    .map_err(|e| format!("Failed to save mock session: {}", e))?;
    Ok(())
}

pub fn list_mock_sessions(conn: &Connection) -> Result<Vec<MockSessionRecord>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, started_at, duration_seconds, completed_at, total_score, max_score,
                    weak_topics_json, answers_json
             FROM mock_sessions
             ORDER BY started_at DESC
             LIMIT 20",
        )
        .map_err(|e| format!("Failed to prepare list_mock_sessions: {}", e))?;

    let rows = stmt
        .query_map([], |row| {
            Ok(MockSessionRecord {
                id: row.get(0)?,
                started_at: row.get(1)?,
                duration_seconds: row.get(2)?,
                completed_at: row.get(3)?,
                total_score: row.get(4)?,
                max_score: row.get(5)?,
                weak_topics_json: row.get(6)?,
                answers_json: row.get(7)?,
            })
        })
        .map_err(|e| format!("Failed to query mock_sessions: {}", e))?;

    let mut out = Vec::new();
    for r in rows {
        out.push(r.map_err(|e| format!("Row error: {}", e))?);
    }
    Ok(out)
}

pub fn register_custom_pack(conn: &Connection, pack: &CustomPackRecord) -> Result<(), String> {
    conn.execute(
        "INSERT INTO custom_packs (id, name, version, description, topic_count, imported_at)
         VALUES (?1, ?2, ?3, ?4, ?5, datetime('now'))
         ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            version = excluded.version,
            description = excluded.description,
            topic_count = excluded.topic_count,
            imported_at = datetime('now')",
        params![pack.id, pack.name, pack.version, pack.description, pack.topic_count],
    )
    .map_err(|e| format!("Failed to register custom pack: {}", e))?;
    Ok(())
}

pub fn list_custom_packs(conn: &Connection) -> Result<Vec<CustomPackRecord>, String> {
    let mut stmt = conn
        .prepare("SELECT id, name, version, description, topic_count, imported_at FROM custom_packs ORDER BY imported_at DESC")
        .map_err(|e| format!("Failed to prepare list_custom_packs: {}", e))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(CustomPackRecord {
                id: row.get(0)?,
                name: row.get(1)?,
                version: row.get(2)?,
                description: row.get(3)?,
                topic_count: row.get(4)?,
                imported_at: row.get(5)?,
            })
        })
        .map_err(|e| format!("Failed to query custom_packs: {}", e))?;

    let mut out = Vec::new();
    for r in rows {
        out.push(r.map_err(|e| format!("Row error: {}", e))?);
    }
    Ok(out)
}

pub fn set_preference(conn: &Connection, key: &str, value: &str) -> Result<(), String> {
    conn.execute(
        "INSERT INTO app_preferences (key, value) VALUES (?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![key, value],
    )
    .map_err(|e| format!("Failed to set preference: {}", e))?;
    Ok(())
}

pub fn get_preferences(conn: &Connection) -> Result<Vec<(String, String)>, String> {
    let mut stmt = conn
        .prepare("SELECT key, value FROM app_preferences")
        .map_err(|e| format!("Failed to prepare get_preferences: {}", e))?;
    let rows = stmt
        .query_map([], |row| Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?)))
        .map_err(|e| format!("Failed to query preferences: {}", e))?;
    let mut out = Vec::new();
    for r in rows {
        out.push(r.map_err(|e| format!("Row error: {}", e))?);
    }
    Ok(out)
}
