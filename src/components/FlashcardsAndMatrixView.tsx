import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Columns3,
  Flame,
  Layers,
  RotateCw,
  ShieldAlert,
} from "lucide-react";
import { COMPARISON_MATRIX } from "../data/revisionBank";
import { Flashcard, Topic } from "../types/dsa";

interface FlashcardsAndMatrixViewProps {
  cards: Flashcard[];
  topics: Topic[];
  panicMode: boolean;
  onRateCard: (card: Flashcard, rating: "Again" | "Hard" | "Easy") => void;
  onJumpToTopic: (topicId: string) => void;
}

export const FlashcardsAndMatrixView: React.FC<FlashcardsAndMatrixViewProps> = ({
  cards,
  topics,
  panicMode,
  onRateCard,
  onJumpToTopic,
}) => {
  const [subTab, setSubTab] = useState<"deck" | "matrix" | "panic">(
    panicMode ? "panic" : "deck"
  );
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const visibleCards = panicMode
    ? cards.filter((c) => {
        const t = topics.find((x) => x.id === c.topicId);
        return t?.examImportant || (t?.weightage ?? 0) >= 8;
      })
    : cards;

  const activeCard = visibleCards[cardIdx % Math.max(1, visibleCards.length)];
  const activeTopic = topics.find((t) => t.id === activeCard?.topicId);

  const handleRate = (rating: "Again" | "Hard" | "Easy") => {
    if (!activeCard) return;
    onRateCard(activeCard, rating);
    setFlipped(false);
    setCardIdx((i) => (i + 1) % Math.max(1, visibleCards.length));
  };

  useEffect(() => {
    if (subTab !== "deck") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "1") {
        handleRate("Again");
      } else if (e.key === "2") {
        handleRate("Hard");
      } else if (e.key === "3") {
        handleRate("Easy");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const panicTopics = [...topics]
    .filter((t) => t.examImportant || t.weightage >= 8)
    .sort((a, b) => b.weightage - a.weightage);

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-neutral-50 dark:bg-charcoal-950">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-neutral-900 dark:text-white">
              Rapid Revision &amp; Exam Survival Engine
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              SM-2 spaced-repetition flashcards, side-by-side comparison matrices, and 90-minute panic prioritization.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-neutral-200/80 dark:bg-charcoal-850 border border-neutral-300 dark:border-charcoal-700">
            <button
              onClick={() => setSubTab("deck")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                subTab === "deck"
                  ? "bg-white dark:bg-charcoal-700 text-neutral-900 dark:text-white shadow-sm"
                  : "text-neutral-500 dark:text-neutral-400"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Flashcards ({visibleCards.length})</span>
            </button>
            <button
              onClick={() => setSubTab("matrix")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                subTab === "matrix"
                  ? "bg-white dark:bg-charcoal-700 text-neutral-900 dark:text-white shadow-sm"
                  : "text-neutral-500 dark:text-neutral-400"
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>Comparison Matrix</span>
            </button>
            <button
              onClick={() => setSubTab("panic")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                subTab === "panic"
                  ? "bg-rose-500 text-white shadow-sm"
                  : "text-rose-400 hover:bg-rose-500/10"
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Last-90-Min Panic Mode</span>
            </button>
          </div>
        </div>

        {/* FLASHCARD DECK */}
        {subTab === "deck" && activeCard && (
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-neutral-400">
              <span>
                Card {(cardIdx % visibleCards.length) + 1} / {visibleCards.length} ·{" "}
                {activeTopic?.title}
              </span>
              <span>
                Ease {activeCard.easeFactor.toFixed(2)} · Interval {activeCard.intervalDays}d
              </span>
            </div>

            <div
              onClick={() => setFlipped((f) => !f)}
              className="min-h-[290px] p-6 rounded-2xl border border-neutral-300 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 shadow-lg cursor-pointer flex flex-col justify-between transition-all hover:border-sky-500/50"
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
                <span>{flipped ? "ANSWER & TRAP" : "QUESTION PROMPT"}</span>
                <span className="flex items-center gap-1 text-sky-400">
                  <RotateCw className="w-3 h-3" /> Space / Click to flip
                </span>
              </div>

              {!flipped ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-lg font-semibold text-neutral-900 dark:text-white leading-relaxed">
                    {activeCard.frontPrompt}
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Recall the intuition and boundary trap before flipping.
                  </p>
                </div>
              ) : (
                <div className="py-4 space-y-3">
                  <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100 leading-relaxed">
                    {activeCard.backAnswer}
                  </p>
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                    <strong>Analogy:</strong> {activeCard.analogy}
                  </div>
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                    <span>
                      <strong>Boundary Trap:</strong> {activeCard.boundaryTrap}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-[11px] text-neutral-400">
                <span>Last rating: {activeCard.lastRating ?? "New"}</span>
                {activeTopic && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToTopic(activeTopic.id);
                    }}
                    className="text-sky-400 hover:underline font-medium"
                  >
                    Open Dry-Run →
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => handleRate("Again")}
                className="py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold"
              >
                [1] Again (5m)
              </button>
              <button
                onClick={() => handleRate("Hard")}
                className="py-2.5 rounded-xl border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-semibold"
              >
                [2] Hard (1d)
              </button>
              <button
                onClick={() => handleRate("Easy")}
                className="py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-semibold"
              >
                [3] Easy (3d+)
              </button>
            </div>
          </div>
        )}

        {/* COMPARISON MATRIX */}
        {subTab === "matrix" && (
          <div className="grid grid-cols-1 gap-5">
            {COMPARISON_MATRIX.map((cmp) => (
              <div
                key={cmp.id}
                className="rounded-2xl border border-neutral-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-charcoal-700 flex flex-wrap items-center justify-between gap-2 bg-neutral-100/70 dark:bg-charcoal-900">
                  <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                    {cmp.title}
                  </h2>
                  <span className="text-xs text-sky-400 font-medium">
                    Rule of Thumb: {cmp.examRuleOfThumb}
                  </span>
                </div>
                <table className="w-full text-xs">
                  <thead className="bg-neutral-50 dark:bg-charcoal-900/50 text-neutral-500 dark:text-neutral-400">
                    <tr>
                      <th className="text-left px-4 py-2 font-semibold">Dimension</th>
                      <th className="text-left px-4 py-2 font-semibold text-sky-400">
                        {cmp.leftTitle}
                      </th>
                      <th className="text-left px-4 py-2 font-semibold text-emerald-400">
                        {cmp.rightTitle}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-charcoal-700/70">
                    {cmp.rows.map((r) => (
                      <tr key={r.criterion}>
                        <td className="px-4 py-2 font-medium text-neutral-700 dark:text-neutral-300">
                          {r.criterion}
                        </td>
                        <td className="px-4 py-2 font-mono text-neutral-800 dark:text-neutral-200">
                          {r.left}
                        </td>
                        <td className="px-4 py-2 font-mono text-neutral-800 dark:text-neutral-200">
                          {r.right}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}

        {/* LAST-90-MINUTE PANIC MODE */}
        {subTab === "panic" && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-bold text-rose-300 text-sm">
                  Last-90-Minute Exam Survival Checklist
                </p>
                <p className="text-neutral-200">
                  Prioritized strictly by exam weightage and weak mastery state. Read each 1-line trap and launch the Dry-Run only for topics not yet Marked Exam Ready.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {panicTopics.map((t) => (
                <div
                  key={t.id}
                  className="p-3.5 rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono text-amber-400">
                        Weightage {t.weightage}/10 · {t.masteryState}
                      </span>
                      <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                        {t.title}
                      </h3>
                    </div>
                    <button
                      onClick={() => onJumpToTopic(t.id)}
                      className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500 text-sky-400 hover:text-white text-xs font-medium transition-colors"
                    >
                      Dry-Run
                    </button>
                  </div>
                  <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg p-2">
                    <strong>Trap:</strong> {t.payload.rapidRevision.examTrap}
                  </p>
                  <p className="text-[11px] font-mono text-emerald-400">
                    {t.payload.rapidRevision.timeAverage} · Space {t.payload.rapidRevision.space}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
