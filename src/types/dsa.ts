export type LanguageKey = "cpp" | "python" | "java" | "pseudocode";

export type StepRole = "Init" | "Guard" | "State Update" | "Return";

export type MasteryState =
  | "Unseen"
  | "Visualized"
  | "Dry-Run Passed"
  | "Exam Ready";

export type WorkspaceMode = "learn" | "lab" | "flashcards" | "mock";

export type EngineId =
  | "complexity-loop"
  | "array-kadane"
  | "prefix-sum"
  | "two-pointers"
  | "sliding-window"
  | "string-palindrome"
  | "binary-search"
  | "bubble-sort"
  | "insertion-sort"
  | "merge-sort"
  | "quick-sort"
  | "linked-list-reverse"
  | "linked-list-cycle"
  | "stack-parentheses"
  | "infix-postfix"
  | "recursion-factorial"
  | "backtracking-subsets"
  | "bst-search-insert"
  | "tree-traversals"
  | "graph-bfs-dfs"
  | "graph-dijkstra"
  | "hashing-two-sum"
  | "heap-min-insert"
  | "dp-knapsack"
  | "dp-lcs";

export interface WatchEntry {
  name: string;
  value: string;
  changed?: boolean;
}

export interface ArrayPointer {
  name: string;
  index: number;
  color: "sky" | "amber" | "emerald" | "purple" | "rose";
}

export type VisualState =
  | {
      kind: "array";
      label: string;
      items: (number | string)[];
      pointers: ArrayPointer[];
      activeIndices?: number[];
      comparedIndices?: number[];
      sortedIndices?: number[];
      windowRange?: [number, number];
      auxLabel?: string;
      auxItems?: (number | string)[];
      callout?: string;
    }
  | {
      kind: "linked_list";
      nodes: { id: string; value: number | string; nextId: string | null }[];
      pointers: { name: string; nodeId: string | null; color: "sky" | "amber" | "emerald" | "purple" | "rose" }[];
      reversedEdgeIds?: string[];
      cycleTargetId?: string | null;
      callout?: string;
    }
  | {
      kind: "stack_queue";
      mode: "stack" | "queue" | "infix";
      inputTokens: string[];
      activeTokenIndex: number;
      structureItems: string[];
      outputTokens: string[];
      callout?: string;
    }
  | {
      kind: "recursion";
      frames: { id: string; label: string; depth: number; status: "active" | "returning" | "done"; result?: string }[];
      treeNodes: { id: string; label: string; parentId: string | null; status: "active" | "done" | "pruned" }[];
      outputList?: string[];
      callout?: string;
    }
  | {
      kind: "binary_tree";
      nodes: { id: string; value: number; leftId: string | null; rightId: string | null; x: number; y: number }[];
      rootId: string | null;
      activeNodeId: string | null;
      visitedIds: string[];
      traversalOrder: (number | string)[];
      callout?: string;
    }
  | {
      kind: "graph";
      nodes: { id: string; label: string; x: number; y: number }[];
      edges: { from: string; to: string; weight?: number }[];
      directed?: boolean;
      activeNodeId: string | null;
      visitedIds: string[];
      frontierLabel: string;
      frontier: string[];
      distances?: Record<string, string>;
      callout?: string;
    }
  | {
      kind: "hash_heap";
      mode: "hash" | "heap";
      arrayItems: (number | string)[];
      activeIndices?: number[];
      buckets?: { key: string; value: string; highlight?: boolean }[];
      callout?: string;
    }
  | {
      kind: "dp_table";
      rowLabels: string[];
      colLabels: string[];
      cells: (number | string | null)[][];
      activeCell: [number, number] | null;
      dependencyCells?: [number, number][];
      callout?: string;
    };

export interface DryRunStep {
  index: number;
  role: StepRole;
  lineMap: Record<LanguageKey, number>;
  explanation: string;
  hinglishExplanation?: string;
  watch: WatchEntry[];
  visual: VisualState;
}

export interface CodeLine {
  lineNumber: number;
  text: string;
  role?: StepRole;
}

export interface SpotTheBugChallenge {
  promptEn: string;
  promptHi: string;
  language: LanguageKey;
  codeLines: string[];
  bugLineNumber: number; // 1-indexed
  buggyFragment: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedbackEn: string;
    feedbackHi: string;
  }[];
}

export interface HintLadder {
  intuition: string;
  dataStructure: string;
  pseudocode: string;
}

export interface TestCase {
  id: string;
  label: string;
  stdinInput: string;
  expectedOutput: string;
}

export interface TopicInputSchemaField {
  key: string;
  label: string;
  type: "number_array" | "number" | "string" | "knapsack_items" | "graph_edges";
  helper?: string;
}

export interface TopicPayload {
  engineId: EngineId;
  defaultInput: Record<string, unknown>;
  inputSchema: TopicInputSchemaField[];
  concept: {
    en: string;
    hinglish: string;
    analogyTitle: string;
    analogyEn: string;
    analogyHinglish: string;
    examObjective: string;
  };
  code: Record<LanguageKey, CodeLine[]>;
  hints: HintLadder;
  spotTheBug: SpotTheBugChallenge;
  rapidRevision: {
    timeBest: string;
    timeAverage: string;
    timeWorst: string;
    space: string;
    examTrap: string;
    keyTakeaway: string;
  };
  starterCode: {
    cpp: string;
    python: string;
    java: string;
  };
  testCases: TestCase[];
  flashcard: {
    frontPrompt: string;
    backAnswer: string;
    analogy: string;
    boundaryTrap: string;
  };
}

export interface Topic {
  id: string;
  sprintId: string;
  day: 1 | 2;
  sprintNumber: 1 | 2 | 3;
  title: string;
  subtitle: string;
  weightage: number;
  estimatedMinutes: number;
  examImportant: boolean;
  masteryState: MasteryState;
  pinnedCheatsheet: boolean;
  customPackId?: string | null;
  payload: TopicPayload;
}

export interface SprintMeta {
  id: string;
  day: 1 | 2;
  sprintNumber: 1 | 2 | 3;
  title: string;
  durationLabel: string;
  focusSummary: string;
}

export interface Flashcard {
  id: string;
  topicId: string;
  frontPrompt: string;
  backAnswer: string;
  analogy: string;
  boundaryTrap: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: string;
  lastRating?: "Again" | "Hard" | "Easy" | null;
}

export interface ComparisonRow {
  criterion: string;
  left: string;
  right: string;
}

export interface ComparisonEntry {
  id: string;
  title: string;
  leftTitle: string;
  rightTitle: string;
  examRuleOfThumb: string;
  rows: ComparisonRow[];
}

export interface MockQuestion {
  id: string;
  topicId: string;
  title: string;
  kind: "mcq" | "code";
  marks: number;
  prompt: string;
  options?: { id: string; label: string; isCorrect: boolean; explanation: string }[];
  starterCode?: {
    cpp: string;
    python: string;
    java: string;
  };
  testCases?: TestCase[];
}

export interface ScratchpadStroke {
  id: string;
  tool: "pen" | "highlighter" | "arrow" | "eraser";
  color: string;
  width: number;
  points: { x: number; y: number }[];
}

export interface CompilerInfo {
  language: string;
  available: boolean;
  binary_path: string;
  version: string;
}

export interface ExecutionResult {
  success: boolean;
  compiled: boolean;
  timed_out: boolean;
  exit_code: number | null;
  stdout: string;
  stderr: string;
  compile_error: string;
  compile_time_ms: number;
  run_time_ms: number;
}

export interface TestCaseResult {
  id: string;
  label: string;
  passed: boolean;
  timed_out: boolean;
  actual_output: string;
  expected_output: string;
  stderr: string;
  run_time_ms: number;
}

export interface TestSuiteResult {
  compiled: boolean;
  compile_error: string;
  compile_time_ms: number;
  passed_count: number;
  total_count: number;
  results: TestCaseResult[];
}

export interface ImportantQuestionsPack {
  packId: string;
  name: string;
  version: string;
  description: string;
  topics: {
    id: string;
    sprintId: string;
    day: 1 | 2;
    sprintNumber: 1 | 2 | 3;
    title: string;
    subtitle: string;
    weightage: number;
    estimatedMinutes: number;
    examImportant: boolean;
    payload: TopicPayload;
  }[];
  extraMockQuestions?: MockQuestion[];
}
