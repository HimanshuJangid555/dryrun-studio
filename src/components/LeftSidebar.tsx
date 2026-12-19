import React, { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Flame,
  Pin,
  Sparkles,
  Target,
} from "lucide-react";
import { MasteryState, SprintMeta, Topic } from "../types/dsa";

export type SyllabusFilter = "all" | "important" | "weak";

interface LeftSidebarProps {
  sprints: SprintMeta[];
  topics: Topic[];
  selectedTopicId: string;
  onSelectTopic: (topicId: string) => void;
  filter: SyllabusFilter;
  onFilterChange: (f: SyllabusFilter) => void;
  panicMode: boolean;
}

const MASTERY_RING_STYLE: Record<
  MasteryState,
  { pct: number; stroke: string; badge: string }
> = {
  Unseen: {
    pct: 0,
    stroke: "stroke-neutral-500/40",
    badge: "text-neutral-400",
  },
  Visualized: {
    pct: 38,
    stroke: "stroke-sky-400",
    badge: "text-sky-400",
  },
  "Dry-Run Passed": {
    pct: 72,
    stroke: "stroke-amber-400",
    badge: "text-amber-400",
  },
  "Exam Ready": {
    pct: 100,
    stroke: "stroke-emerald-400",
    badge: "text-emerald-400",
  },
};

const MasteryRing: React.FC<{ state: MasteryState }> = ({ state }) => {
  const cfg = MASTERY_RING_STYLE[state];
  const r = 7;
  const circ = 2 * Math.PI * r;
  const offset = circ - (cfg.pct / 100) * circ;
  return (
    <svg
      className="w-5 h-5 shrink-0 -rotate-90"
      viewBox="0 0 20 20"
      aria-label={state}
    >
      <circle
        cx="10"
        cy="10"
        r={r}
        fill="none"
        strokeWidth="2.4"
        className="stroke-neutral-300 dark:stroke-charcoal-700"
      />
      <circle
        cx="10"
        cy="10"
        r={r}
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        className={`${cfg.stroke} transition-all duration-300`}
      />
    </svg>
  );
};

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  sprints,
  topics,
  selectedTopicId,
  onSelectTopic,
  filter,
  onFilterChange,
  panicMode,
}) => {
  const [collapsedDays, setCollapsedDays] = useState<Record<number, boolean>>({});
  const [collapsedSprints, setCollapsedSprints] = useState<Record<string, boolean>>({});

  const examReadyCount = topics.filter((t) => t.masteryState === "Exam Ready").length;
  const totalCount = topics.length;
  const readinessPct = totalCount > 0 ? Math.round((examReadyCount / totalCount) * 100) : 0;

  const filteredTopics = topics.filter((t) => {
    if (panicMode && t.weightage < 8 && !t.examImportant) return false;
    if (filter === "important") return t.examImportant;
    if (filter === "weak") {
      return t.masteryState === "Unseen" || t.masteryState === "Visualized";
    }
    return true;
  });

  const toggleDay = (day: number) =>
    setCollapsedDays((p) => ({ ...p, [day]: !p[day] }));
  const toggleSprint = (sid: string) =>
    setCollapsedSprints((p) => ({ ...p, [sid]: !p[sid] }));

  return (
    <aside className="no-print w-72 shrink-0 border-r border-neutral-200 dark:border-charcoal-700/80 bg-neutral-50/90 dark:bg-charcoal-900 flex flex-col h-full select-none">
      {/* Syllabus Progress Header */}
      <div className="p-3 border-b border-neutral-200 dark:border-charcoal-700/80 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              2-Day Syllabus Map
            </p>
            <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
              {examReadyCount}/{totalCount} Exam Ready ({readinessPct}%)
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/30">
            <Target className="w-3 h-3" />
            Pass-First
          </span>
        </div>

        <div className="h-1.5 rounded-full bg-neutral-200 dark:bg-charcoal-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-300"
            style={{ width: `${readinessPct}%` }}
          />
        </div>

        {/* Filters */}
        <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-neutral-200/70 dark:bg-charcoal-800 border border-neutral-300/60 dark:border-charcoal-700">
          {(
            [
              { id: "all", label: "All" },
              { id: "important", label: "Exam Imp." },
              { id: "weak", label: "Weak" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => onFilterChange(f.id)}
              className={`py-1 rounded-md text-[11px] font-medium transition-colors ${
                filter === f.id
                  ? "bg-white dark:bg-charcoal-700 text-neutral-900 dark:text-white shadow-sm"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {panicMode && (
          <div className="flex items-start gap-2 p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-600 dark:text-rose-300">
            <Flame className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              <strong>90-Min Panic Mode:</strong> Showing only high-weightage pass topics.
            </span>
          </div>
        )}
      </div>

      {/* Scrollable Sprints List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {([1, 2] as const).map((day) => {
          const daySprints = sprints.filter((s) => s.day === day);
          const dayTopics = filteredTopics.filter((t) => t.day === day);
          const dayCollapsed = Boolean(collapsedDays[day]);

          return (
            <div key={day} className="space-y-1.5">
              <button
                onClick={() => toggleDay(day)}
                className="w-full flex items-center justify-between px-2 py-1 rounded-md hover:bg-neutral-200/70 dark:hover:bg-charcoal-800 text-left"
              >
                <span className="flex items-center gap-1.5 text-xs font-bold tracking-tight text-neutral-800 dark:text-neutral-100">
                  {dayCollapsed ? (
                    <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
                  )}
                  Day {day} · {day === 1 ? "Foundations & Linear" : "Trees, Graphs & DP"}
                </span>
                <span className="text-[10px] font-mono text-neutral-500 dark:text-neutral-400">
                  {dayTopics.length} topics
                </span>
              </button>

              {!dayCollapsed &&
                daySprints.map((sprint) => {
                  const sprintTopics = dayTopics.filter(
                    (t) => t.sprintNumber === sprint.sprintNumber
                  );
                  const sprintCollapsed = Boolean(collapsedSprints[sprint.id]);

                  return (
                    <div key={sprint.id} className="pl-2 space-y-1">
                      <button
                        onClick={() => toggleSprint(sprint.id)}
                        className="w-full flex items-center justify-between px-2 py-1 rounded-md text-left hover:bg-neutral-200/50 dark:hover:bg-charcoal-800/70"
                      >
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
                          {sprintCollapsed ? (
                            <ChevronRight className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                          Sprint {sprint.sprintNumber}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-neutral-200/80 dark:bg-charcoal-800 text-neutral-500 dark:text-neutral-400">
                          {sprint.durationLabel}
                        </span>
                      </button>

                      {!sprintCollapsed && (
                        <div className="space-y-0.5 pl-1">
                          {sprintTopics.length === 0 ? (
                            <p className="px-2 py-1 text-[11px] text-neutral-400 italic">
                              No topics match current filter
                            </p>
                          ) : (
                            sprintTopics.map((topic) => {
                              const active = topic.id === selectedTopicId;
                              return (
                                <button
                                  key={topic.id}
                                  onClick={() => onSelectTopic(topic.id)}
                                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-all ${
                                    active
                                      ? "bg-sky-500/15 border border-sky-500/40 text-sky-900 dark:text-white shadow-sm"
                                      : "border border-transparent hover:bg-neutral-200/60 dark:hover:bg-charcoal-800/80 text-neutral-700 dark:text-neutral-300"
                                  }`}
                                >
                                  <MasteryRing state={topic.masteryState} />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1">
                                      <span className="text-xs font-medium truncate">
                                        {topic.title}
                                      </span>
                                      {topic.examImportant && (
                                        <Sparkles className="w-3 h-3 shrink-0 text-amber-400" />
                                      )}
                                      {topic.pinnedCheatsheet && (
                                        <Pin className="w-2.5 h-2.5 shrink-0 text-emerald-400" />
                                      )}
                                    </div>
                                    <div className="flex items-center justify-between text-[10px] text-neutral-500 dark:text-neutral-400">
                                      <span>{topic.masteryState}</span>
                                      <span className="font-mono">
                                        {topic.estimatedMinutes}m · W{topic.weightage}
                                      </span>
                                    </div>
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          );
        })}
      </div>

      {/* Legend Footer */}
      <div className="p-2.5 border-t border-neutral-200 dark:border-charcoal-700/80 text-[10px] text-neutral-500 dark:text-neutral-400 flex items-center justify-between">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-sky-400" /> Visualized
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-400" /> Passed
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400" /> Ready
        </span>
      </div>
    </aside>
  );
};
