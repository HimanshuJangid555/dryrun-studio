import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Play,
  RotateCcw,
  Terminal,
  XCircle,
} from "lucide-react";
import {
  executeLocalCode,
  recordAttempt,
  runLocalTestSuite,
} from "../services/tauriBridge";
import {
  CompilerInfo,
  DryRunStep,
  ExecutionResult,
  LanguageKey,
  MasteryState,
  StepRole,
  TestSuiteResult,
  Topic,
} from "../types/dsa";

interface RightInspectorProps {
  topic: Topic;
  language: LanguageKey;
  currentStep: DryRunStep | undefined;
  compilers: CompilerInfo[];
  onUpdateMastery: (state: MasteryState) => void;
}

const ROLE_LINE_COLOR: Record<StepRole, string> = {
  Init: "border-l-sky-400 bg-sky-500/15",
  Guard: "border-l-amber-400 bg-amber-500/15",
  "State Update": "border-l-emerald-400 bg-emerald-500/15",
  Return: "border-l-purple-400 bg-purple-500/15",
};

const ROLE_TAG_DOT: Record<StepRole, string> = {
  Init: "text-sky-400",
  Guard: "text-amber-400",
  "State Update": "text-emerald-400",
  Return: "text-purple-400",
};

export const RightInspector: React.FC<RightInspectorProps> = ({
  topic,
  language,
  currentStep,
  compilers,
  onUpdateMastery,
}) => {
  const execLang: "cpp" | "python" | "java" =
    language === "pseudocode" ? "python" : language;

  const [sourceCode, setSourceCode] = useState(topic.payload.starterCode[execLang]);
  const [customStdin, setCustomStdin] = useState(
    topic.payload.testCases[0]?.stdinInput ?? ""
  );
  const [isRunning, setIsRunning] = useState(false);
  const [runResult, setRunResult] = useState<ExecutionResult | null>(null);
  const [suiteResult, setSuiteResult] = useState<TestSuiteResult | null>(null);
  const [tab, setTab] = useState<"bridge" | "sandbox">("bridge");

  useEffect(() => {
    setSourceCode(topic.payload.starterCode[execLang]);
    setCustomStdin(topic.payload.testCases[0]?.stdinInput ?? "");
    setRunResult(null);
    setSuiteResult(null);
  }, [topic.id, execLang]);

  const codeLines = topic.payload.code[language];
  const activeLine = currentStep?.lineMap[language] ?? -1;
  const compilerInfo = compilers.find((c) => c.language === execLang);

  const handleRunCustom = async () => {
    setIsRunning(true);
    setSuiteResult(null);
    try {
      const res = await executeLocalCode({
        language: execLang,
        source_code: sourceCode,
        stdin_input: customStdin,
        timeout_ms: 2500,
      });
      setRunResult(res);
    } finally {
      setIsRunning(false);
    }
  };

  const handleRunTests = async () => {
    setIsRunning(true);
    setRunResult(null);
    try {
      const res = await runLocalTestSuite(
        execLang,
        sourceCode,
        topic.payload.testCases,
        2500
      );
      setSuiteResult(res);
      const allPassed = res.compiled && res.passed_count === res.total_count && res.total_count > 0;
      await recordAttempt({
        topicId: topic.id,
        attemptType: "code_run",
        language: execLang,
        passed: allPassed,
        score: res.total_count > 0 ? (res.passed_count / res.total_count) * 100 : 0,
        durationMs: res.results.reduce((acc, r) => acc + r.run_time_ms, 0),
      });
      if (allPassed && topic.masteryState !== "Exam Ready") {
        onUpdateMastery("Dry-Run Passed");
      }
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <aside className="no-print w-[410px] xl:w-[440px] shrink-0 border-l border-neutral-200 dark:border-charcoal-700/80 bg-neutral-50/95 dark:bg-charcoal-900 flex flex-col h-full overflow-hidden">
      {/* Inspector Tab Switcher */}
      <div className="p-2 border-b border-neutral-200 dark:border-charcoal-700/80 flex items-center justify-between gap-2">
        <div className="inline-flex p-0.5 rounded-lg bg-neutral-200/80 dark:bg-charcoal-800 border border-neutral-300/70 dark:border-charcoal-700">
          <button
            onClick={() => setTab("bridge")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium ${
              tab === "bridge"
                ? "bg-white dark:bg-charcoal-700 text-neutral-900 dark:text-white shadow-sm"
                : "text-neutral-500 dark:text-neutral-400"
            }`}
          >
            Synced Code &amp; Watch
          </button>
          <button
            onClick={() => setTab("sandbox")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium ${
              tab === "sandbox"
                ? "bg-white dark:bg-charcoal-700 text-neutral-900 dark:text-white shadow-sm"
                : "text-neutral-500 dark:text-neutral-400"
            }`}
          >
            Local Compiler Sandbox
          </button>
        </div>

        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono border ${
            compilerInfo?.available
              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
              : "bg-neutral-500/10 text-neutral-400 border-neutral-500/30"
          }`}
          title={compilerInfo?.version ?? "Compiler status"}
        >
          <Cpu className="w-3 h-3" />
          {execLang === "cpp" ? "clang++" : execLang === "python" ? "python3" : "javac"}
        </span>
      </div>

      {tab === "bridge" ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {/* Color-Coded Synced Code */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-neutral-600 dark:text-neutral-300">
                Code-to-Visual Bridge ({language.toUpperCase()})
              </span>
              <div className="flex items-center gap-2 font-mono text-[10px]">
                <span className="text-sky-400">● Init</span>
                <span className="text-amber-400">● Guard</span>
                <span className="text-emerald-400">● Update</span>
                <span className="text-purple-400">● Return</span>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-charcoal-950 overflow-hidden font-mono text-[11.5px] leading-relaxed">
              {codeLines.map((cl) => {
                const isActive = cl.lineNumber === activeLine;
                const roleClass =
                  isActive && currentStep
                    ? ROLE_LINE_COLOR[currentStep.role]
                    : isActive
                      ? "border-l-sky-400 bg-sky-500/15"
                      : "border-l-transparent";

                return (
                  <div
                    key={cl.lineNumber}
                    className={`px-2.5 py-1 border-l-[3px] flex items-start gap-2 transition-colors ${roleClass}`}
                  >
                    <span className="w-5 shrink-0 text-right text-neutral-500 select-none">
                      {cl.lineNumber}
                    </span>
                    <span className="flex-1 whitespace-pre-wrap break-words text-neutral-100">
                      {cl.text}
                    </span>
                    {cl.role && (
                      <span className={`text-[9px] shrink-0 mt-0.5 ${ROLE_TAG_DOT[cl.role]}`}>
                        {cl.role === "State Update" ? "UPD" : cl.role.toUpperCase()}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Auto-Updating Variable Watch Table */}
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
              Live Variable Watch Table
            </p>
            <div className="rounded-xl border border-neutral-200 dark:border-charcoal-700 overflow-hidden bg-white dark:bg-charcoal-850">
              <table className="w-full text-xs font-mono">
                <thead className="bg-neutral-100 dark:bg-charcoal-800 text-[10px] uppercase text-neutral-500 dark:text-neutral-400">
                  <tr>
                    <th className="text-left px-3 py-1.5">Variable</th>
                    <th className="text-left px-3 py-1.5">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-charcoal-700/70">
                  {currentStep?.watch.map((w) => (
                    <tr
                      key={w.name}
                      className={
                        w.changed ? "bg-emerald-500/10 text-emerald-300" : "text-neutral-300"
                      }
                    >
                      <td className="px-3 py-1.5 font-semibold text-neutral-700 dark:text-neutral-200">
                        {w.name}
                      </td>
                      <td className="px-3 py-1.5 flex items-center justify-between">
                        <span className="text-neutral-800 dark:text-neutral-100">{w.value}</span>
                        {w.changed && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400">
                            changed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* OFFLINE LOCAL COMPILER SANDBOX */
        <div className="flex-1 overflow-y-auto p-3 space-y-3 flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5" />
              Executable {execLang.toUpperCase()} Buffer
            </span>
            <button
              onClick={() => setSourceCode(topic.payload.starterCode[execLang])}
              className="flex items-center gap-1 text-[11px] text-neutral-400 hover:text-neutral-200"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Starter
            </button>
          </div>

          <textarea
            value={sourceCode}
            onChange={(e) => setSourceCode(e.target.value)}
            spellCheck={false}
            className="w-full h-48 p-2.5 rounded-xl font-mono text-[11.5px] bg-charcoal-950 text-neutral-100 border border-neutral-300 dark:border-charcoal-700 focus:outline-none focus:ring-1 focus:ring-sky-500 resize-y"
          />

          <div className="space-y-1">
            <label className="text-[11px] font-mono text-neutral-400">
              Custom STDIN Input
            </label>
            <textarea
              value={customStdin}
              onChange={(e) => setCustomStdin(e.target.value)}
              spellCheck={false}
              className="w-full h-16 p-2 rounded-lg font-mono text-xs bg-white dark:bg-charcoal-950 text-neutral-900 dark:text-neutral-100 border border-neutral-300 dark:border-charcoal-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRunCustom}
              disabled={isRunning}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-white text-xs font-semibold"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isRunning ? "Running..." : "Run Custom Input"}</span>
            </button>
            <button
              onClick={handleRunTests}
              disabled={isRunning}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Run Test Suite ({topic.payload.testCases.length})</span>
            </button>
          </div>

          {runResult && (
            <div className="p-2.5 rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-charcoal-950 font-mono text-xs space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className={runResult.success ? "text-emerald-400" : "text-rose-400"}>
                  {runResult.success
                    ? `Exited 0 (${runResult.run_time_ms}ms)`
                    : runResult.compiled
                      ? "Runtime / Timeout Error"
                      : "Compilation / Runtime Notice"}
                </span>
                {runResult.compile_time_ms > 0 && (
                  <span className="text-neutral-500">
                    compile {runResult.compile_time_ms}ms
                  </span>
                )}
              </div>
              {runResult.stdout && (
                <pre className="text-emerald-300 whitespace-pre-wrap">{runResult.stdout}</pre>
              )}
              {(runResult.stderr || runResult.compile_error) && (
                <pre className="text-rose-300 whitespace-pre-wrap">
                  {runResult.compile_error || runResult.stderr}
                </pre>
              )}
            </div>
          )}

          {suiteResult && (
            <div className="p-2.5 rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-charcoal-950 font-mono text-xs space-y-2">
              {!suiteResult.compiled ? (
                <pre className="text-rose-300 whitespace-pre-wrap">
                  {suiteResult.compile_error}
                </pre>
              ) : (
                <>
                  <p className="font-semibold text-neutral-200">
                    Passed {suiteResult.passed_count} / {suiteResult.total_count} test cases
                  </p>
                  {suiteResult.results.map((r) => (
                    <div
                      key={r.id}
                      className={`p-2 rounded-lg border ${
                        r.passed
                          ? "border-emerald-500/40 bg-emerald-500/10"
                          : "border-rose-500/40 bg-rose-500/10"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 font-semibold">
                          {r.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-400" />
                          )}
                          {r.label}
                        </span>
                        <span className="text-[10px] text-neutral-400">{r.run_time_ms}ms</span>
                      </div>
                      {!r.passed && (
                        <div className="text-[11px] mt-1 text-neutral-300">
                          Expected: <code>{r.expected_output}</code> | Got:{" "}
                          <code>{r.actual_output || r.stderr}</code>
                        </div>
                      )}
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
