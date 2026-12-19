import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";
import { MOCK_QUESTIONS } from "../data/revisionBank";
import {
  recordAttempt,
  runLocalTestSuite,
  saveMockSession,
} from "../services/tauriBridge";
import { LanguageKey, Topic } from "../types/dsa";

interface MockExamViewProps {
  language: LanguageKey;
  topics: Topic[];
  onJumpToTopic: (topicId: string) => void;
}

export const MockExamView: React.FC<MockExamViewProps> = ({
  language,
  topics,
  onJumpToTopic,
}) => {
  const execLang: "cpp" | "python" | "java" =
    language === "pseudocode" ? "python" : language;

  const [secondsLeft, setSecondsLeft] = useState(7200); // 2-hour timed mock
  const [running, setRunning] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, string>>({});
  const [codeAnswers, setCodeAnswers] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    MOCK_QUESTIONS.forEach((q) => {
      if (q.kind === "code" && q.starterCode) {
        init[q.id] = q.starterCode[execLang];
      }
    });
    return init;
  });
  const [codeResults, setCodeResults] = useState<
    Record<string, { passed: number; total: number; error?: string }>
  >({});
  const [grading, setGrading] = useState(false);
  const [startedAt] = useState(() => new Date().toISOString());

  useEffect(() => {
    setCodeAnswers((prev) => {
      const next = { ...prev };
      MOCK_QUESTIONS.forEach((q) => {
        if (q.kind === "code" && q.starterCode) {
          next[q.id] = q.starterCode[execLang];
        }
      });
      return next;
    });
  }, [execLang]);

  useEffect(() => {
    if (!running || submitted) return;
    const t = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running, submitted]);

  const fmtTime = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const runCodeQuestion = async (qId: string) => {
    const q = MOCK_QUESTIONS.find((x) => x.id === qId);
    if (!q || !q.testCases) return;
    const res = await runLocalTestSuite(
      execLang,
      codeAnswers[qId] ?? "",
      q.testCases,
      2500
    );
    setCodeResults((prev) => ({
      ...prev,
      [qId]: {
        passed: res.passed_count,
        total: res.total_count,
        error: res.compiled ? undefined : res.compile_error,
      },
    }));
  };

  const handleSubmitMock = async () => {
    setGrading(true);
    try {
      const freshCodeRes = { ...codeResults };
      for (const q of MOCK_QUESTIONS) {
        if (q.kind === "code" && q.testCases) {
          const res = await runLocalTestSuite(
            execLang,
            codeAnswers[q.id] ?? "",
            q.testCases,
            2500
          );
          freshCodeRes[q.id] = {
            passed: res.passed_count,
            total: res.total_count,
            error: res.compiled ? undefined : res.compile_error,
          };
        }
      }
      setCodeResults(freshCodeRes);

      let score = 0;
      let maxScore = 0;
      const weakTopicIds: string[] = [];

      for (const q of MOCK_QUESTIONS) {
        maxScore += q.marks;
        let earned = 0;
        if (q.kind === "mcq" && q.options) {
          const chosen = q.options.find((o) => o.id === mcqAnswers[q.id]);
          if (chosen?.isCorrect) earned = q.marks;
        } else if (q.kind === "code") {
          const r = freshCodeRes[q.id];
          if (r && r.total > 0) {
            earned = Math.round((r.passed / r.total) * q.marks);
          }
        }
        score += earned;
        if (earned < q.marks && !weakTopicIds.includes(q.topicId)) {
          weakTopicIds.push(q.topicId);
        }
        await recordAttempt({
          topicId: q.topicId,
          attemptType: "mock_exam",
          language: execLang,
          passed: earned === q.marks,
          score: earned,
          durationMs: (7200 - secondsLeft) * 1000,
        });
      }

      await saveMockSession({
        id: `mock_${Date.now()}`,
        startedAt,
        durationSeconds: 7200 - secondsLeft,
        totalScore: score,
        maxScore,
        weakTopics: weakTopicIds,
        answers: { mcqAnswers, codeResults: freshCodeRes },
      });

      setSubmitted(true);
      setRunning(false);
    } finally {
      setGrading(false);
    }
  };

  const handleReset = () => {
    setSecondsLeft(7200);
    setSubmitted(false);
    setRunning(false);
    setMcqAnswers({});
    setCodeResults({});
  };

  const totalEarned = MOCK_QUESTIONS.reduce((acc, q) => {
    if (q.kind === "mcq" && q.options) {
      const ok = q.options.find((o) => o.id === mcqAnswers[q.id])?.isCorrect;
      return acc + (ok ? q.marks : 0);
    }
    const r = codeResults[q.id];
    return acc + (r && r.total > 0 ? Math.round((r.passed / r.total) * q.marks) : 0);
  }, 0);
  const totalMax = MOCK_QUESTIONS.reduce((a, q) => a + q.marks, 0);

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-neutral-50 dark:bg-charcoal-950">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Mock Timer Header */}
        <div className="p-4 rounded-2xl border border-neutral-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-10 shadow-sm">
          <div>
            <h1 className="text-lg font-bold text-neutral-900 dark:text-white">
              Timed 2-Hour DSA Pass Mock Exam
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Mixed conceptual traps + locally compiled {execLang.toUpperCase()} problems ({totalMax} marks).
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3 py-1.5 rounded-xl bg-charcoal-900 border border-charcoal-700 font-mono text-sm font-bold text-sky-400 flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>{fmtTime(secondsLeft)}</span>
            </div>
            {!submitted && (
              <button
                onClick={() => setRunning((r) => !r)}
                className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold"
              >
                {running ? "Pause Timer" : "Start Timer"}
              </button>
            )}
            <button
              onClick={handleSubmitMock}
              disabled={grading || submitted}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold"
            >
              {grading ? "Grading..." : submitted ? "Submitted" : "Submit & Breakdown"}
            </button>
            <button
              onClick={handleReset}
              className="p-1.5 rounded-xl border border-neutral-300 dark:border-charcoal-700 text-neutral-400 hover:text-white"
              title="Reset Mock"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Post-Mock Weak-Area Breakdown */}
        {submitted && (
          <div className="p-5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-300">
                <Trophy className="w-5 h-5" />
                <h2 className="text-base font-bold">
                  Mock Score: {totalEarned} / {totalMax} ({Math.round((totalEarned / totalMax) * 100)}%)
                </h2>
              </div>
              <span className="text-xs font-mono text-neutral-300">
                Saved to SQLite mock_sessions
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-neutral-200">
                Post-Mock Weak-Area Breakdown:
              </p>
              <div className="flex flex-wrap gap-2">
                {MOCK_QUESTIONS.filter((q) => {
                  if (q.kind === "mcq" && q.options) {
                    return !q.options.find((o) => o.id === mcqAnswers[q.id])?.isCorrect;
                  }
                  const r = codeResults[q.id];
                  return !r || r.passed < r.total;
                }).map((q) => {
                  const t = topics.find((x) => x.id === q.topicId);
                  return (
                    <button
                      key={q.id}
                      onClick={() => onJumpToTopic(q.topicId)}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs hover:bg-rose-500/30"
                    >
                      Revise: {t?.title ?? q.title} →
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Question List */}
        <div className="space-y-4">
          {MOCK_QUESTIONS.map((q) => (
            <div
              key={q.id}
              className="p-4 rounded-2xl border border-neutral-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                  {q.title}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-sky-500/15 text-sky-400">
                  {q.marks} pts · {q.kind.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-neutral-700 dark:text-neutral-200">{q.prompt}</p>

              {q.kind === "mcq" && q.options && (
                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const picked = mcqAnswers[q.id] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        disabled={submitted}
                        onClick={() =>
                          setMcqAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                        }
                        className={`w-full text-left p-2.5 rounded-xl border text-xs transition-all ${
                          submitted
                            ? opt.isCorrect
                              ? "border-emerald-500 bg-emerald-500/15 text-emerald-200"
                              : picked
                                ? "border-rose-500 bg-rose-500/15 text-rose-200"
                                : "border-charcoal-700 text-neutral-400"
                            : picked
                              ? "border-sky-500 bg-sky-500/15 text-white"
                              : "border-neutral-200 dark:border-charcoal-700 hover:border-sky-500/40"
                        }`}
                      >
                        {opt.label}
                        {submitted && (picked || opt.isCorrect) && (
                          <p className="text-[11px] mt-1 opacity-90">{opt.explanation}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.kind === "code" && (
                <div className="space-y-2">
                  <textarea
                    value={codeAnswers[q.id] ?? ""}
                    onChange={(e) =>
                      setCodeAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    spellCheck={false}
                    className="w-full h-40 p-2.5 rounded-xl font-mono text-xs bg-charcoal-950 text-neutral-100 border border-charcoal-700"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => runCodeQuestion(q.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Test Locally ({execLang.toUpperCase()})</span>
                    </button>
                    {codeResults[q.id] && (
                      <span className="text-xs font-mono flex items-center gap-1">
                        {codeResults[q.id].error ? (
                          <span className="text-rose-400 flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5" />
                            {codeResults[q.id].error}
                          </span>
                        ) : codeResults[q.id].passed === codeResults[q.id].total ? (
                          <span className="text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Passed {codeResults[q.id].passed}/{codeResults[q.id].total}
                          </span>
                        ) : (
                          <span className="text-amber-400">
                            Passed {codeResults[q.id].passed}/{codeResults[q.id].total}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
