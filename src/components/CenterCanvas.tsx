import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Bug,
  CheckCircle2,
  Eye,
  HelpCircle,
  Lightbulb,
  PenTool,
  Pin,
  PinOff,
  PlayCircle,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { recordAttempt } from "../services/tauriBridge";
import { DryRunStep, LanguageKey, MasteryState, Topic } from "../types/dsa";
import { ScratchpadCanvas } from "./ScratchpadCanvas";
import { VisualAnimator } from "./VisualAnimator";

interface CenterCanvasProps {
  topic: Topic;
  language: LanguageKey;
  hinglish: boolean;
  labOnlyMode: boolean;
  steps: DryRunStep[];
  stepIndex: number;
  currentStep: DryRunStep | undefined;
  isPlaying: boolean;
  speed: number;
  onSetSpeed: (s: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onReset: () => void;
  onTogglePlay: () => void;
  onJumpTo: (idx: number) => void;
  editableInput: Record<string, unknown>;
  onUpdateInput: (key: string, val: unknown) => void;
  onResetInput: () => void;
  onUpdateMastery: (state: MasteryState) => void;
  onTogglePinCheatSheet: () => void;
}

const PEDAGOGY_STEPS = [
  { step: 1, label: "1. Concept & Analogy" },
  { step: 2, label: "2. Visual Dry-Run" },
  { step: 3, label: "3. Code-to-Visual Bridge" },
  { step: 4, label: "4. Active Micro-Check" },
  { step: 5, label: "5. Rapid Revision" },
];

export const CenterCanvas: React.FC<CenterCanvasProps> = ({
  topic,
  language,
  hinglish,
  labOnlyMode,
  steps,
  stepIndex,
  currentStep,
  isPlaying,
  speed,
  onSetSpeed,
  onNext,
  onPrev,
  onReset,
  onTogglePlay,
  onJumpTo,
  editableInput,
  onUpdateInput,
  onResetInput,
  onUpdateMastery,
  onTogglePinCheatSheet,
}) => {
  const [activeStage, setActiveStage] = useState<number>(labOnlyMode ? 2 : 1);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [unlockedStep, setUnlockedStep] = useState<number>(1);
  const [hintTier, setHintTier] = useState<number>(0);
  const [clickedBugLine, setClickedBugLine] = useState<number | null>(null);
  const [selectedFixId, setSelectedFixId] = useState<string | null>(null);
  const [bugSolved, setBugSolved] = useState(false);

  useEffect(() => {
    setActiveStage(labOnlyMode ? 2 : 1);
    setShowScratchpad(false);
    setUnlockedStep(topic.masteryState === "Unseen" ? 1 : 5);
    setHintTier(0);
    setClickedBugLine(null);
    setSelectedFixId(null);
    setBugSolved(topic.masteryState === "Dry-Run Passed" || topic.masteryState === "Exam Ready");
  }, [topic.id, labOnlyMode]);

  const advanceToStage = (stage: number) => {
    setShowScratchpad(false);
    setUnlockedStep((prev) => Math.max(prev, stage));
    setActiveStage(stage);
    if (stage >= 2 && topic.masteryState === "Unseen") {
      onUpdateMastery("Visualized");
    }
  };

  const handleSelectFix = (optId: string) => {
    setSelectedFixId(optId);
    const opt = topic.payload.spotTheBug.options.find((o) => o.id === optId);
    if (!opt) return;

    const lineOk = clickedBugLine === topic.payload.spotTheBug.bugLineNumber;
    const passed = opt.isCorrect && (lineOk || clickedBugLine === null);

    recordAttempt({
      topicId: topic.id,
      attemptType: "spot_bug",
      language,
      passed,
      score: passed ? 100 : 0,
      durationMs: 0,
      details: { clickedBugLine, selectedFixId: optId },
    }).catch(() => {});

    if (opt.isCorrect) {
      setBugSolved(true);
      setUnlockedStep(5);
      if (topic.masteryState === "Unseen" || topic.masteryState === "Visualized") {
        onUpdateMastery("Dry-Run Passed");
      }
    }
  };

  const c = topic.payload.concept;
  const rr = topic.payload.rapidRevision;
  const bug = topic.payload.spotTheBug;
  const chosenOpt = bug.options.find((o) => o.id === selectedFixId);

  return (
    <section className="flex-1 min-w-0 flex flex-col h-full bg-neutral-50 dark:bg-charcoal-950 overflow-hidden">
      {/* Topic Header + 5-Step Pedagogy Bar */}
      <div className="px-5 pt-4 pb-3 border-b border-neutral-200 dark:border-charcoal-700/80 bg-white/60 dark:bg-charcoal-900/60 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-sky-500/15 text-sky-400 border border-sky-500/30">
                Day {topic.day} · Sprint {topic.sprintNumber}
              </span>
              <span className="text-[11px] font-mono text-neutral-400">
                Weightage {topic.weightage}/10 · ~{topic.estimatedMinutes}m
              </span>
              {topic.customPackId && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30">
                  Pack: {topic.customPackId}
                </span>
              )}
            </div>
            <h1 className="text-lg font-bold tracking-tight text-neutral-900 dark:text-white mt-1">
              {topic.title}
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {topic.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowScratchpad((s) => !s)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                showScratchpad
                  ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
                  : "bg-white dark:bg-charcoal-800 border-neutral-300 dark:border-charcoal-700 text-neutral-700 dark:text-neutral-300"
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>{showScratchpad ? "Back to Lesson" : "Scratchpad"}</span>
            </button>

            <button
              onClick={onTogglePinCheatSheet}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                topic.pinnedCheatsheet
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                  : "bg-white dark:bg-charcoal-800 border-neutral-300 dark:border-charcoal-700 text-neutral-600 dark:text-neutral-300"
              }`}
            >
              {topic.pinnedCheatsheet ? (
                <>
                  <Pin className="w-3.5 h-3.5" />
                  <span>Pinned to PDF</span>
                </>
              ) : (
                <>
                  <PinOff className="w-3.5 h-3.5" />
                  <span>Pin Cheat Sheet</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Strict 5-Step Pedagogy Sequence */}
        {!labOnlyMode && (
          <div className="flex flex-wrap items-center gap-1.5">
            {PEDAGOGY_STEPS.map((ps) => {
              const isCurrent = !showScratchpad && activeStage === ps.step;
              const locked = ps.step > unlockedStep && topic.masteryState === "Unseen";
              return (
                <button
                  key={ps.step}
                  onClick={() => {
                    if (!locked) advanceToStage(ps.step);
                  }}
                  disabled={locked}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                    isCurrent
                      ? "bg-sky-500 text-white border-sky-400 shadow-sm"
                      : locked
                        ? "opacity-45 cursor-not-allowed bg-neutral-100 dark:bg-charcoal-900 border-neutral-200 dark:border-charcoal-800 text-neutral-500"
                        : "bg-white dark:bg-charcoal-800 border-neutral-200 dark:border-charcoal-700 text-neutral-700 dark:text-neutral-300 hover:border-sky-500/40"
                  }`}
                >
                  {ps.step < unlockedStep && (
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  )}
                  <span>{ps.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Scrollable Stage */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {showScratchpad ? (
          <ScratchpadCanvas topicId={topic.id} />
        ) : (
          <>
            {/* STEP 1: CONCEPT & ANALOGY FIRST */}
            {activeStage === 1 && (
              <div className="space-y-4 max-w-3xl">
                <div className="p-4 rounded-2xl border border-sky-500/30 bg-sky-500/5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
                    <Sparkles className="w-4 h-4" />
                    <span>Zero-Ratta Intuition ({hinglish ? "Hinglish" : "English"})</span>
                  </div>
                  <p className="text-sm leading-relaxed text-neutral-800 dark:text-neutral-100">
                    {hinglish ? c.hinglish : c.en}
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
                    <Lightbulb className="w-4 h-4" />
                    <span>Everyday Analogy: {c.analogyTitle}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-neutral-800 dark:text-neutral-100">
                    {hinglish ? c.analogyHinglish : c.analogyEn}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-mono uppercase text-neutral-400">
                      One-Line Exam Objective
                    </p>
                    <p className="text-sm font-semibold text-neutral-900 dark:text-white mt-0.5">
                      {c.examObjective}
                    </p>
                  </div>
                  <button
                    onClick={() => advanceToStage(2)}
                    className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold shadow-sm"
                  >
                    <PlayCircle className="w-4 h-4" />
                    <span>Step 2: Visual Dry-Run</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2 & 3: VISUAL DRY-RUN + CODE-TO-VISUAL BRIDGE */}
            {(activeStage === 2 || activeStage === 3 || labOnlyMode) && (
              <div className="space-y-4">
                {activeStage === 3 && (
                  <div className="p-3 rounded-xl border border-purple-500/30 bg-purple-500/10 text-xs text-purple-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong>Code-to-Visual Bridge:</strong> Look at the Right Inspector — each animation frame highlights the exact{" "}
                      <span className="text-sky-300 font-mono">Init</span>,{" "}
                      <span className="text-amber-300 font-mono">Guard</span>,{" "}
                      <span className="text-emerald-300 font-mono">State Update</span>, or{" "}
                      <span className="text-purple-300 font-mono">Return</span> line and shows which variables changed.
                    </div>
                  </div>
                )}

                <VisualAnimator
                  steps={steps}
                  stepIndex={stepIndex}
                  currentStep={currentStep}
                  isPlaying={isPlaying}
                  speed={speed}
                  onSetSpeed={onSetSpeed}
                  onNext={onNext}
                  onPrev={onPrev}
                  onReset={onReset}
                  onTogglePlay={onTogglePlay}
                  onJumpTo={onJumpTo}
                  hinglish={hinglish}
                  inputSchema={topic.payload.inputSchema}
                  editableInput={editableInput}
                  onUpdateInput={onUpdateInput}
                  onResetInput={onResetInput}
                />

                {!labOnlyMode && (
                  <div className="flex justify-end gap-2 pt-1">
                    {activeStage === 2 && (
                      <button
                        onClick={() => advanceToStage(3)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Step 3: Inspect Code-to-Visual Bridge</span>
                      </button>
                    )}
                    {activeStage === 3 && (
                      <button
                        onClick={() => advanceToStage(4)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-semibold"
                      >
                        <Bug className="w-3.5 h-3.5" />
                        <span>Step 4: Active Micro-Check</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: ACTIVE MICRO-CHECK (HINT LADDER + SPOT-THE-BUG) */}
            {activeStage === 4 && (
              <div className="space-y-5 max-w-3xl">
                {/* Progressive No-Spoiler Hint Ladder */}
                <div className="p-4 rounded-2xl border border-neutral-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-sky-400" />
                      <h2 className="text-sm font-bold">
                        Progressive Hint Ladder (No Spoilers)
                      </h2>
                    </div>
                    <button
                      onClick={() => setHintTier((t) => Math.min(3, t + 1))}
                      disabled={hintTier >= 3}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-sky-500/15 text-sky-400 border border-sky-500/30 disabled:opacity-40"
                    >
                      {hintTier === 0
                        ? "Reveal Hint 1: Intuition"
                        : hintTier === 1
                          ? "Reveal Hint 2: Data Structure"
                          : hintTier === 2
                            ? "Reveal Hint 3: Pseudocode"
                            : "All Hints Unlocked"}
                    </button>
                  </div>

                  <div className="space-y-2 text-xs">
                    {hintTier >= 1 && (
                      <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/30">
                        <strong className="text-sky-400">1. Intuition:</strong>{" "}
                        {topic.payload.hints.intuition}
                      </div>
                    )}
                    {hintTier >= 2 && (
                      <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30">
                        <strong className="text-amber-400">2. Data Structure:</strong>{" "}
                        {topic.payload.hints.dataStructure}
                      </div>
                    )}
                    {hintTier >= 3 && (
                      <div className="p-2.5 rounded-lg bg-purple-500/10 border border-purple-500/30 font-mono">
                        <strong className="text-purple-400 font-sans">3. Pseudocode:</strong>{" "}
                        {topic.payload.hints.pseudocode}
                      </div>
                    )}
                    {hintTier === 0 && (
                      <p className="text-neutral-500 dark:text-neutral-400">
                        Try solving Spot-the-Bug below first; reveal hints one layer at a time only if stuck.
                      </p>
                    )}
                  </div>
                </div>

                {/* Spot-the-Bug Challenge */}
                <div className="p-4 rounded-2xl border border-rose-500/30 bg-white dark:bg-charcoal-850 space-y-3">
                  <div className="flex items-center gap-2 text-rose-400">
                    <Bug className="w-4 h-4" />
                    <h2 className="text-sm font-bold">
                      Spot-the-Bug Challenge ({bug.language.toUpperCase()})
                    </h2>
                  </div>
                  <p className="text-xs text-neutral-700 dark:text-neutral-200">
                    {hinglish ? bug.promptHi : bug.promptEn}
                  </p>

                  <div className="rounded-xl overflow-hidden border border-neutral-200 dark:border-charcoal-700 bg-charcoal-950 font-mono text-xs">
                    {bug.codeLines.map((line, i) => {
                      const ln = i + 1;
                      const isSelected = clickedBugLine === ln;
                      const isBugLine = ln === bug.bugLineNumber;
                      return (
                        <button
                          key={ln}
                          onClick={() => setClickedBugLine(ln)}
                          className={`w-full text-left px-3 py-1.5 flex items-center gap-3 transition-colors ${
                            isSelected
                              ? isBugLine
                                ? "bg-emerald-500/20 text-emerald-200"
                                : "bg-rose-500/20 text-rose-200"
                              : "hover:bg-charcoal-800 text-neutral-200"
                          }`}
                        >
                          <span className="w-5 text-right text-neutral-500 select-none">
                            {ln}
                          </span>
                          <span className="whitespace-pre">{line}</span>
                        </button>
                      );
                    })}
                  </div>

                  {clickedBugLine !== null && (
                    <p
                      className={`text-xs font-medium ${
                        clickedBugLine === bug.bugLineNumber
                          ? "text-emerald-400"
                          : "text-amber-400"
                      }`}
                    >
                      {clickedBugLine === bug.bugLineNumber
                        ? `Line ${clickedBugLine} selected — right on the suspect fragment \`${bug.buggyFragment}\`! Now choose the fix:`
                        : `Line ${clickedBugLine} looks fine — try clicking the line with the boundary/operator trap.`}
                    </p>
                  )}

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-neutral-400">
                      Select the correct fix:
                    </p>
                    {bug.options.map((opt) => {
                      const picked = selectedFixId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => handleSelectFix(opt.id)}
                          className={`w-full text-left p-2.5 rounded-xl border text-xs transition-all ${
                            picked
                              ? opt.isCorrect
                                ? "bg-emerald-500/15 border-emerald-500 text-emerald-200"
                                : "bg-rose-500/15 border-rose-500 text-rose-200"
                              : "border-neutral-200 dark:border-charcoal-700 hover:border-sky-500/50 text-neutral-700 dark:text-neutral-200"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {chosenOpt && (
                    <div
                      className={`p-3 rounded-xl text-xs border ${
                        chosenOpt.isCorrect
                          ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                          : "bg-rose-500/10 border-rose-500/40 text-rose-300"
                      }`}
                    >
                      {hinglish ? chosenOpt.feedbackHi : chosenOpt.feedbackEn}
                    </div>
                  )}

                  <div className="flex justify-end pt-1">
                    <button
                      onClick={() => advanceToStage(5)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                    >
                      <span>{bugSolved ? "Step 5: Rapid Revision Card" : "Continue to Step 5"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: RAPID REVISION CARD */}
            {activeStage === 5 && (
              <div className="space-y-4 max-w-3xl">
                <div className="p-5 rounded-2xl border border-emerald-500/30 bg-white dark:bg-charcoal-850 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                      Rapid Revision Card
                    </h2>
                    <button
                      onClick={() => onUpdateMastery("Exam Ready")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        topic.masteryState === "Exam Ready"
                          ? "bg-emerald-500 text-white"
                          : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500 hover:text-white"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {topic.masteryState === "Exam Ready"
                          ? "Exam Ready ✓"
                          : "Mark Exam Ready"}
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
                    <div className="p-2.5 rounded-xl bg-neutral-100 dark:bg-charcoal-900 border border-neutral-200 dark:border-charcoal-700">
                      <p className="text-[10px] text-neutral-400">Best Time</p>
                      <p className="font-bold text-emerald-400 mt-0.5">{rr.timeBest}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-neutral-100 dark:bg-charcoal-900 border border-neutral-200 dark:border-charcoal-700">
                      <p className="text-[10px] text-neutral-400">Average Time</p>
                      <p className="font-bold text-sky-400 mt-0.5">{rr.timeAverage}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-neutral-100 dark:bg-charcoal-900 border border-neutral-200 dark:border-charcoal-700">
                      <p className="text-[10px] text-neutral-400">Worst Time</p>
                      <p className="font-bold text-amber-400 mt-0.5">{rr.timeWorst}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-neutral-100 dark:bg-charcoal-900 border border-neutral-200 dark:border-charcoal-700">
                      <p className="text-[10px] text-neutral-400">Extra Space</p>
                      <p className="font-bold text-purple-400 mt-0.5">{rr.space}</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs">
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-rose-400">One-Line Exam Trap</p>
                      <p className="text-neutral-700 dark:text-neutral-200 mt-0.5">
                        {rr.examTrap}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs">
                    <span className="font-semibold text-sky-400">Key Takeaway: </span>
                    <span className="text-neutral-700 dark:text-neutral-200">
                      {rr.keyTakeaway}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
