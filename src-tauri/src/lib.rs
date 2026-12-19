mod db;
mod runner;

use db::{
    AttemptRecord, CustomPackRecord, DbState, DryRunStepRecord, FlashcardRecord,
    MockSessionRecord, ScratchpadRecord, TopicRecord, UserDatasetRecord,
};
use runner::{
    CompilerInfo, ExecutionRequest, ExecutionResult, TestCaseInput, TestSuiteResult,
};
use tauri::{Manager, State};

#[tauri::command]
fn detect_compilers() -> Vec<CompilerInfo> {
    runner::detect_compilers()
}

#[tauri::command]
fn execute_local_code(req: ExecutionRequest) -> Result<ExecutionResult, String> {
    runner::execute_code(req)
}

#[tauri::command]
fn run_local_test_suite(
    language: String,
    source_code: String,
    test_cases: Vec<TestCaseInput>,
    timeout_ms: Option<u64>,
) -> Result<TestSuiteResult, String> {
    runner::run_test_suite(language, source_code, test_cases, timeout_ms)
}

#[tauri::command]
fn db_upsert_topics(state: State<'_, DbState>, topics: Vec<TopicRecord>) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::upsert_topics(&conn, &topics)
}

#[tauri::command]
fn db_list_topics(state: State<'_, DbState>) -> Result<Vec<TopicRecord>, String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::list_topics(&conn)
}

#[tauri::command]
fn db_update_topic_progress(
    state: State<'_, DbState>,
    topic_id: String,
    mastery_state: Option<String>,
    pinned_cheatsheet: Option<bool>,
) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::update_topic_progress(
        &conn,
        &topic_id,
        mastery_state.as_deref(),
        pinned_cheatsheet,
    )
}

#[tauri::command]
fn db_save_dryrun_steps(
    state: State<'_, DbState>,
    topic_id: String,
    engine_input_hash: String,
    steps: Vec<DryRunStepRecord>,
) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::save_dryrun_steps(&conn, &topic_id, &engine_input_hash, &steps)
}

#[tauri::command]
fn db_save_user_dataset(state: State<'_, DbState>, dataset: UserDatasetRecord) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::save_user_dataset(&conn, &dataset)
}

#[tauri::command]
fn db_list_user_datasets(state: State<'_, DbState>) -> Result<Vec<UserDatasetRecord>, String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::list_user_datasets(&conn)
}

#[tauri::command]
fn db_record_attempt(state: State<'_, DbState>, attempt: AttemptRecord) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::record_attempt(&conn, &attempt)
}

#[tauri::command]
fn db_list_attempts(state: State<'_, DbState>, limit: Option<i64>) -> Result<Vec<AttemptRecord>, String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::list_attempts(&conn, limit.unwrap_or(50))
}

#[tauri::command]
fn db_upsert_flashcards(state: State<'_, DbState>, cards: Vec<FlashcardRecord>) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::upsert_flashcards(&conn, &cards)
}

#[tauri::command]
fn db_list_flashcards(state: State<'_, DbState>) -> Result<Vec<FlashcardRecord>, String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::list_flashcards(&conn)
}

#[tauri::command]
fn db_review_flashcard(
    state: State<'_, DbState>,
    card_id: String,
    rating: String,
) -> Result<FlashcardRecord, String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::review_flashcard(&conn, &card_id, &rating)
}

#[tauri::command]
fn db_save_scratchpad(state: State<'_, DbState>, pad: ScratchpadRecord) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::save_scratchpad(&conn, &pad)
}

#[tauri::command]
fn db_get_scratchpad(
    state: State<'_, DbState>,
    topic_id: String,
) -> Result<Option<ScratchpadRecord>, String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::get_scratchpad(&conn, &topic_id)
}

#[tauri::command]
fn db_save_mock_session(state: State<'_, DbState>, session: MockSessionRecord) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::save_mock_session(&conn, &session)
}

#[tauri::command]
fn db_list_mock_sessions(state: State<'_, DbState>) -> Result<Vec<MockSessionRecord>, String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::list_mock_sessions(&conn)
}

#[tauri::command]
fn db_register_custom_pack(state: State<'_, DbState>, pack: CustomPackRecord) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::register_custom_pack(&conn, &pack)
}

#[tauri::command]
fn db_list_custom_packs(state: State<'_, DbState>) -> Result<Vec<CustomPackRecord>, String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::list_custom_packs(&conn)
}

#[tauri::command]
fn db_set_preference(state: State<'_, DbState>, key: String, value: String) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::set_preference(&conn, &key, &value)
}

#[tauri::command]
fn db_get_preferences(state: State<'_, DbState>) -> Result<Vec<(String, String)>, String> {
    let conn = state.conn.lock().map_err(|_| "DB lock poisoned".to_string())?;
    db::get_preferences(&conn)
}

#[tauri::command]
fn export_cheatsheet_html(path: String, html_content: String) -> Result<(), String> {
    std::fs::write(&path, html_content).map_err(|e| format!("Failed to write cheat sheet: {}", e))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("Unable to resolve app_data_dir: {}", e))?;
            let db_state = db::init_db(app_data_dir)?;
            app.manage(db_state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            detect_compilers,
            execute_local_code,
            run_local_test_suite,
            db_upsert_topics,
            db_list_topics,
            db_update_topic_progress,
            db_save_dryrun_steps,
            db_save_user_dataset,
            db_list_user_datasets,
            db_record_attempt,
            db_list_attempts,
            db_upsert_flashcards,
            db_list_flashcards,
            db_review_flashcard,
            db_save_scratchpad,
            db_get_scratchpad,
            db_save_mock_session,
            db_list_mock_sessions,
            db_register_custom_pack,
            db_list_custom_packs,
            db_set_preference,
            db_get_preferences,
            export_cheatsheet_html
        ])
        .run(tauri::generate_context!())
        .expect("error while running DryRun Studio");
}
