import {
  CompilerInfo,
  ExecutionRequest,
  ExecutionResult,
  Flashcard,
  MasteryState,
  ScratchpadStroke,
  TestCase,
  TestSuiteResult,
  Topic,
} from "../types/dsa";

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
  }
}

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && Boolean(window.__TAURI_INTERNALS__);
}

async function invokeTauri<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

const LS_KEYS = {
  topics: "dryrun_topics_v1",
  flashcards: "dryrun_flashcards_v1",
  datasets: "dryrun_datasets_v1",
  scratchpads: "dryrun_scratchpads_v1",
  attempts: "dryrun_attempts_v1",
  mockSessions: "dryrun_mock_sessions_v1",
  prefs: "dryrun_prefs_v1",
  packs: "dryrun_packs_v1",
};

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLS(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore quota issues in fallback
  }
}

export async function detectLocalCompilers(): Promise<CompilerInfo[]> {
  if (isTauriRuntime()) {
    return invokeTauri<CompilerInfo[]>("detect_compilers");
  }
  return [
    { language: "cpp", available: false, binary_path: "", version: "Tauri desktop runtime required for clang++" },
    { language: "python", available: false, binary_path: "", version: "Tauri desktop runtime required for python3" },
    { language: "java", available: false, binary_path: "", version: "Tauri desktop runtime required for javac" },
  ];
}

export async function executeLocalCode(req: ExecutionRequest): Promise<ExecutionResult> {
  if (isTauriRuntime()) {
    return invokeTauri<ExecutionResult>("execute_local_code", { req });
  }
  return {
    success: false,
    compiled: false,
    timed_out: false,
    exit_code: null,
    stdout: "",
    stderr: "",
    compile_error:
      "Local compiler execution (`clang++`, `python3`, `javac`) runs inside the Tauri macOS desktop shell. Launch with `npm run tauri dev`.",
    compile_time_ms: 0,
    run_time_ms: 0,
  };
}

export async function runLocalTestSuite(
  language: string,
  sourceCode: string,
  testCases: TestCase[],
  timeoutMs = 2500
): Promise<TestSuiteResult> {
  if (isTauriRuntime()) {
    return invokeTauri<TestSuiteResult>("run_local_test_suite", {
      language,
      sourceCode,
      testCases: testCases.map((tc) => ({
        id: tc.id,
        label: tc.label,
        stdin_input: tc.stdinInput,
        expected_output: tc.expectedOutput,
      })),
      timeoutMs,
    });
  }
  return {
    compiled: false,
    compile_error:
      "Local test suite execution requires the Tauri Rust backend (`npm run tauri dev`).",
    compile_time_ms: 0,
    passed_count: 0,
    total_count: testCases.length,
    results: [],
  };
}

interface DbTopicRow {
  id: string;
  sprint_id: string;
  day: number;
  sprint_number: number;
  title: string;
  subtitle: string;
  weightage: number;
  estimated_minutes: number;
  exam_important: boolean;
  mastery_state: MasteryState;
  pinned_cheatsheet: boolean;
  custom_pack_id: string | null;
  payload_json: string;
}

export async function syncTopicsToStore(topics: Topic[]): Promise<Topic[]> {
  if (isTauriRuntime()) {
    const existing = await invokeTauri<DbTopicRow[]>("db_list_topics");
    const existingMap = new Map(existing.map((r) => [r.id, r]));

    const toUpsert: DbTopicRow[] = topics.map((t) => {
      const prev = existingMap.get(t.id);
      return {
        id: t.id,
        sprint_id: t.sprintId,
        day: t.day,
        sprint_number: t.sprintNumber,
        title: t.title,
        subtitle: t.subtitle,
        weightage: t.weightage,
        estimated_minutes: t.estimatedMinutes,
        exam_important: t.examImportant,
        mastery_state: prev ? prev.mastery_state : t.masteryState,
        pinned_cheatsheet: prev ? prev.pinned_cheatsheet : t.pinnedCheatsheet,
        custom_pack_id: t.customPackId ?? prev?.custom_pack_id ?? null,
        payload_json: JSON.stringify(t.payload),
      };
    });
    await invokeTauri("db_upsert_topics", { topics: toUpsert });
    const fresh = await invokeTauri<DbTopicRow[]>("db_list_topics");
    return fresh.map((r) => ({
      id: r.id,
      sprintId: r.sprint_id,
      day: (r.day === 2 ? 2 : 1) as 1 | 2,
      sprintNumber: (r.sprint_number === 2 ? 2 : r.sprint_number === 3 ? 3 : 1) as 1 | 2 | 3,
      title: r.title,
      subtitle: r.subtitle,
      weightage: r.weightage,
      estimatedMinutes: r.estimated_minutes,
      examImportant: r.exam_important,
      masteryState: r.mastery_state,
      pinnedCheatsheet: r.pinned_cheatsheet,
      customPackId: r.custom_pack_id,
      payload: JSON.parse(r.payload_json),
    }));
  }

  const saved = readLS<Record<string, { masteryState: MasteryState; pinnedCheatsheet: boolean }>>(
    LS_KEYS.topics,
    {}
  );
  const customTopics = readLS<Topic[]>("dryrun_custom_topics_v1", []);
  const merged = [...topics, ...customTopics.filter((ct) => !topics.some((t) => t.id === ct.id))].map((t) => ({
    ...t,
    masteryState: saved[t.id]?.masteryState ?? t.masteryState,
    pinnedCheatsheet: saved[t.id]?.pinnedCheatsheet ?? t.pinnedCheatsheet,
  }));
  return merged;
}

export async function updateTopicProgress(
  topicId: string,
  masteryState?: MasteryState,
  pinnedCheatsheet?: boolean
): Promise<void> {
  if (isTauriRuntime()) {
    await invokeTauri("db_update_topic_progress", {
      topicId,
      masteryState: masteryState ?? null,
      pinnedCheatsheet: pinnedCheatsheet ?? null,
    });
    return;
  }
  const saved = readLS<Record<string, { masteryState?: MasteryState; pinnedCheatsheet?: boolean }>>(
    LS_KEYS.topics,
    {}
  );
  saved[topicId] = {
    masteryState: masteryState ?? saved[topicId]?.masteryState,
    pinnedCheatsheet: pinnedCheatsheet ?? saved[topicId]?.pinnedCheatsheet,
  };
  writeLS(LS_KEYS.topics, saved);
}

export async function saveDryRunSnapshot(
  topicId: string,
  inputHash: string,
  steps: {
    index: number;
    role: string;
    lineMap: Record<string, number>;
    visual: unknown;
    watch: unknown;
    explanation: string;
  }[]
): Promise<void> {
  if (!isTauriRuntime()) return;
  const records = steps.map((s) => ({
    id: `${topicId}_${inputHash}_${s.index}`,
    topic_id: topicId,
    step_index: s.index,
    engine_input_hash: inputHash,
    role: s.role,
    line_map_json: JSON.stringify(s.lineMap),
    state_json: JSON.stringify(s.visual),
    watch_json: JSON.stringify(s.watch),
    explanation: s.explanation,
  }));
  await invokeTauri("db_save_dryrun_steps", {
    topicId,
    engineInputHash: inputHash,
    steps: records,
  });
}

export async function saveUserDataset(
  topicId: string,
  inputObj: Record<string, unknown>,
  customTests: TestCase[]
): Promise<void> {
  if (isTauriRuntime()) {
    await invokeTauri("db_save_user_dataset", {
      dataset: {
        topic_id: topicId,
        input_json: JSON.stringify(inputObj),
        custom_tests_json: JSON.stringify(customTests),
      },
    });
    return;
  }
  const all = readLS<Record<string, { input: Record<string, unknown>; customTests: TestCase[] }>>(
    LS_KEYS.datasets,
    {}
  );
  all[topicId] = { input: inputObj, customTests };
  writeLS(LS_KEYS.datasets, all);
}

export async function loadAllUserDatasets(): Promise<
  Record<string, { input: Record<string, unknown>; customTests: TestCase[] }>
> {
  if (isTauriRuntime()) {
    const rows = await invokeTauri<
      { topic_id: string; input_json: string; custom_tests_json: string }[]
    >("db_list_user_datasets");
    const out: Record<string, { input: Record<string, unknown>; customTests: TestCase[] }> = {};
    for (const r of rows) {
      out[r.topic_id] = {
        input: JSON.parse(r.input_json),
        customTests: JSON.parse(r.custom_tests_json),
      };
    }
    return out;
  }
  return readLS(LS_KEYS.datasets, {});
}

export async function recordAttempt(params: {
  topicId: string;
  attemptType: "spot_bug" | "code_run" | "mock_exam" | "dryrun_complete";
  language: string;
  passed: boolean;
  score: number;
  durationMs: number;
  details?: Record<string, unknown>;
}): Promise<void> {
  const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  if (isTauriRuntime()) {
    await invokeTauri("db_record_attempt", {
      attempt: {
        id,
        topic_id: params.topicId,
        attempt_type: params.attemptType,
        language: params.language,
        passed: params.passed,
        score: params.score,
        duration_ms: params.durationMs,
        details_json: JSON.stringify(params.details ?? {}),
        created_at: new Date().toISOString(),
      },
    });
    return;
  }
  const existing = readLS<unknown[]>(LS_KEYS.attempts, []);
  existing.unshift({ id, ...params, createdAt: new Date().toISOString() });
  writeLS(LS_KEYS.attempts, existing.slice(0, 100));
}

export async function syncFlashcards(topics: Topic[]): Promise<Flashcard[]> {
  if (isTauriRuntime()) {
    const rows = topics.map((t) => ({
      id: `fc_${t.id}`,
      topic_id: t.id,
      front_prompt: t.payload.flashcard.frontPrompt,
      back_answer: t.payload.flashcard.backAnswer,
      analogy: t.payload.flashcard.analogy,
      boundary_trap: t.payload.flashcard.boundaryTrap,
      ease_factor: 2.5,
      interval_days: 0,
      repetitions: 0,
      due_at: new Date().toISOString(),
      last_rating: null,
    }));
    await invokeTauri("db_upsert_flashcards", { cards: rows });
    const dbCards = await invokeTauri<
      {
        id: string;
        topic_id: string;
        front_prompt: string;
        back_answer: string;
        analogy: string;
        boundary_trap: string;
        ease_factor: number;
        interval_days: number;
        repetitions: number;
        due_at: string;
        last_rating: "Again" | "Hard" | "Easy" | null;
      }[]
    >("db_list_flashcards");
    return dbCards.map((c) => ({
      id: c.id,
      topicId: c.topic_id,
      frontPrompt: c.front_prompt,
      backAnswer: c.back_answer,
      analogy: c.analogy,
      boundaryTrap: c.boundary_trap,
      easeFactor: c.ease_factor,
      intervalDays: c.interval_days,
      repetitions: c.repetitions,
      dueAt: c.due_at,
      lastRating: c.last_rating,
    }));
  }

  const saved = readLS<Record<string, Partial<Flashcard>>>(LS_KEYS.flashcards, {});
  return topics.map((t) => {
    const id = `fc_${t.id}`;
    const prev = saved[id];
    return {
      id,
      topicId: t.id,
      frontPrompt: t.payload.flashcard.frontPrompt,
      backAnswer: t.payload.flashcard.backAnswer,
      analogy: t.payload.flashcard.analogy,
      boundaryTrap: t.payload.flashcard.boundaryTrap,
      easeFactor: prev?.easeFactor ?? 2.5,
      intervalDays: prev?.intervalDays ?? 0,
      repetitions: prev?.repetitions ?? 0,
      dueAt: prev?.dueAt ?? new Date().toISOString(),
      lastRating: prev?.lastRating ?? null,
    };
  });
}

export async function reviewFlashcard(
  card: Flashcard,
  rating: "Again" | "Hard" | "Easy"
): Promise<Flashcard> {
  if (isTauriRuntime()) {
    const updated = await invokeTauri<{
      id: string;
      topic_id: string;
      front_prompt: string;
      back_answer: string;
      analogy: string;
      boundary_trap: string;
      ease_factor: number;
      interval_days: number;
      repetitions: number;
      due_at: string;
      last_rating: "Again" | "Hard" | "Easy" | null;
    }>("db_review_flashcard", { cardId: card.id, rating });
    return {
      id: updated.id,
      topicId: updated.topic_id,
      frontPrompt: updated.front_prompt,
      backAnswer: updated.back_answer,
      analogy: updated.analogy,
      boundaryTrap: updated.boundary_trap,
      easeFactor: updated.ease_factor,
      intervalDays: updated.interval_days,
      repetitions: updated.repetitions,
      dueAt: updated.due_at,
      lastRating: updated.last_rating,
    };
  }

  let rep = card.repetitions;
  let interval = card.intervalDays;
  let ease = card.easeFactor;
  if (rating === "Again") {
    rep = 0;
    interval = 0;
    ease = Math.max(1.3, ease - 0.2);
  } else if (rating === "Hard") {
    rep += 1;
    interval = rep <= 1 ? 1 : Math.max(1, Math.ceil(interval * 1.2));
    ease = Math.max(1.3, ease - 0.08);
  } else {
    rep += 1;
    interval = rep === 1 ? 1 : rep === 2 ? 3 : Math.max(1, Math.round(interval * ease));
    ease = Math.min(3.0, ease + 0.1);
  }
  const due = new Date(
    Date.now() + (interval === 0 ? 5 * 60_000 : interval * 86_400_000)
  ).toISOString();
  const next: Flashcard = {
    ...card,
    repetitions: rep,
    intervalDays: interval,
    easeFactor: ease,
    dueAt: due,
    lastRating: rating,
  };
  const saved = readLS<Record<string, Flashcard>>(LS_KEYS.flashcards, {});
  saved[card.id] = next;
  writeLS(LS_KEYS.flashcards, saved);
  return next;
}

export async function loadScratchpad(topicId: string): Promise<ScratchpadStroke[]> {
  if (isTauriRuntime()) {
    const rec = await invokeTauri<{ strokes_json: string } | null>("db_get_scratchpad", {
      topicId,
    });
    return rec ? (JSON.parse(rec.strokes_json) as ScratchpadStroke[]) : [];
  }
  const all = readLS<Record<string, ScratchpadStroke[]>>(LS_KEYS.scratchpads, {});
  return all[topicId] ?? [];
}

export async function saveScratchpad(
  topicId: string,
  strokes: ScratchpadStroke[],
  width = 1200,
  height = 720
): Promise<void> {
  if (isTauriRuntime()) {
    await invokeTauri("db_save_scratchpad", {
      pad: {
        topic_id: topicId,
        strokes_json: JSON.stringify(strokes),
        width,
        height,
        updated_at: new Date().toISOString(),
      },
    });
    return;
  }
  const all = readLS<Record<string, ScratchpadStroke[]>>(LS_KEYS.scratchpads, {});
  all[topicId] = strokes;
  writeLS(LS_KEYS.scratchpads, all);
}

export async function saveMockSession(params: {
  id: string;
  startedAt: string;
  durationSeconds: number;
  totalScore: number;
  maxScore: number;
  weakTopics: string[];
  answers: Record<string, unknown>;
}): Promise<void> {
  if (isTauriRuntime()) {
    await invokeTauri("db_save_mock_session", {
      session: {
        id: params.id,
        started_at: params.startedAt,
        duration_seconds: params.durationSeconds,
        completed_at: new Date().toISOString(),
        total_score: params.totalScore,
        max_score: params.maxScore,
        weak_topics_json: JSON.stringify(params.weakTopics),
        answers_json: JSON.stringify(params.answers),
      },
    });
    return;
  }
  const existing = readLS<unknown[]>(LS_KEYS.mockSessions, []);
  existing.unshift(params);
  writeLS(LS_KEYS.mockSessions, existing.slice(0, 20));
}

export async function registerImportedPack(params: {
  packId: string;
  name: string;
  version: string;
  description: string;
  topics: Topic[];
}): Promise<void> {
  if (isTauriRuntime()) {
    const rows: DbTopicRow[] = params.topics.map((t) => ({
      id: t.id,
      sprint_id: t.sprintId,
      day: t.day,
      sprint_number: t.sprintNumber,
      title: t.title,
      subtitle: t.subtitle,
      weightage: t.weightage,
      estimated_minutes: t.estimatedMinutes,
      exam_important: t.examImportant,
      mastery_state: t.masteryState,
      pinned_cheatsheet: t.pinnedCheatsheet,
      custom_pack_id: params.packId,
      payload_json: JSON.stringify(t.payload),
    }));
    await invokeTauri("db_upsert_topics", { topics: rows });
    await invokeTauri("db_register_custom_pack", {
      pack: {
        id: params.packId,
        name: params.name,
        version: params.version,
        description: params.description,
        topic_count: params.topics.length,
        imported_at: new Date().toISOString(),
      },
    });
    return;
  }
  const custom = readLS<Topic[]>("dryrun_custom_topics_v1", []);
  const filtered = custom.filter((c) => !params.topics.some((nt) => nt.id === c.id));
  writeLS("dryrun_custom_topics_v1", [...filtered, ...params.topics]);
  const packs = readLS<unknown[]>(LS_KEYS.packs, []);
  packs.unshift({ ...params, topics: undefined, topicCount: params.topics.length });
  writeLS(LS_KEYS.packs, packs);
}

export async function setPreference(key: string, value: string): Promise<void> {
  if (isTauriRuntime()) {
    await invokeTauri("db_set_preference", { key, value });
    return;
  }
  const prefs = readLS<Record<string, string>>(LS_KEYS.prefs, {});
  prefs[key] = value;
  writeLS(LS_KEYS.prefs, prefs);
}

export async function getPreferences(): Promise<Record<string, string>> {
  if (isTauriRuntime()) {
    const pairs = await invokeTauri<[string, string][]>("db_get_preferences");
    return Object.fromEntries(pairs);
  }
  return readLS<Record<string, string>>(LS_KEYS.prefs, {});
}
