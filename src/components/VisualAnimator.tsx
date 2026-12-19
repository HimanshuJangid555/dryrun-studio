import React from "react";
import {
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
} from "lucide-react";
import { DryRunStep, StepRole, TopicInputSchemaField, VisualState } from "../types/dsa";

interface VisualAnimatorProps {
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
  hinglish: boolean;
  inputSchema: TopicInputSchemaField[];
  editableInput: Record<string, unknown>;
  onUpdateInput: (key: string, value: unknown) => void;
  onResetInput: () => void;
}

const ROLE_BADGE: Record<StepRole, string> = {
  Init: "bg-sky-500/15 text-sky-400 border-sky-500/40",
  Guard: "bg-amber-500/15 text-amber-400 border-amber-500/40",
  "State Update": "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  Return: "bg-purple-500/15 text-purple-400 border-purple-500/40",
};

const PTR_COLOR: Record<string, string> = {
  sky: "bg-sky-500 text-white",
  amber: "bg-amber-500 text-neutral-950",
  emerald: "bg-emerald-500 text-white",
  purple: "bg-purple-500 text-white",
  rose: "bg-rose-500 text-white",
};

function renderVisual(visual: VisualState) {
  switch (visual.kind) {
    case "array":
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {visual.label}
            </span>
            {visual.callout && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                {visual.callout}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-end justify-center gap-2 py-4">
            {visual.items.map((item, idx) => {
              const ptrs = visual.pointers.filter((p) => p.index === idx);
              const inWindow =
                visual.windowRange &&
                idx >= visual.windowRange[0] &&
                idx <= visual.windowRange[1];
              const isSorted = visual.sortedIndices?.includes(idx);
              const isActive = visual.activeIndices?.includes(idx);
              const isCompared = visual.comparedIndices?.includes(idx);

              let boxClass =
                "bg-white dark:bg-charcoal-800 border-neutral-300 dark:border-charcoal-600 text-neutral-900 dark:text-neutral-100";
              if (isSorted) {
                boxClass =
                  "bg-emerald-500/20 border-emerald-500 text-emerald-300";
              } else if (isActive) {
                boxClass = "bg-sky-500/20 border-sky-400 text-sky-200 ring-2 ring-sky-500/30";
              } else if (isCompared) {
                boxClass = "bg-amber-500/20 border-amber-400 text-amber-200";
              } else if (inWindow) {
                boxClass =
                  "bg-sky-500/10 border-sky-500/50 text-neutral-900 dark:text-white";
              }

              return (
                <div key={idx} className="flex flex-col items-center gap-1.5">
                  <div className="min-h-[22px] flex gap-1 items-center">
                    {ptrs.map((p) => (
                      <span
                        key={p.name}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shadow-sm ${PTR_COLOR[p.color]}`}
                      >
                        {p.name}
                      </span>
                    ))}
                  </div>
                  <div
                    className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center font-mono text-sm font-bold transition-all duration-200 ${boxClass}`}
                  >
                    {String(item)}
                  </div>
                  <span className="text-[10px] font-mono text-neutral-400">
                    [{idx}]
                  </span>
                </div>
              );
            })}
          </div>

          {visual.auxItems && (
            <div className="pt-2 border-t border-neutral-200 dark:border-charcoal-700/70">
              <p className="text-[11px] font-mono text-neutral-400 mb-2">
                {visual.auxLabel}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {visual.auxItems.map((val, idx) => (
                  <div
                    key={idx}
                    className="w-11 h-10 rounded-lg border border-purple-500/40 bg-purple-500/10 flex items-center justify-center font-mono text-xs font-semibold text-purple-300"
                  >
                    {String(val)}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );

    case "linked_list":
      return (
        <div className="space-y-4">
          {visual.callout && (
            <div className="flex justify-end">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                {visual.callout}
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3 py-6">
            {visual.nodes.map((node, i) => {
              const ptrs = visual.pointers.filter((p) => p.nodeId === node.id);
              const isReversed = visual.reversedEdgeIds?.includes(node.id);
              return (
                <div key={node.id} className="flex items-center gap-2">
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="min-h-[22px] flex gap-1">
                      {ptrs.map((p) => (
                        <span
                          key={p.name}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${PTR_COLOR[p.color]}`}
                        >
                          {p.name}
                        </span>
                      ))}
                    </div>
                    <div
                      className={`px-3.5 py-2.5 rounded-xl border-2 font-mono text-sm font-bold flex items-center gap-2 ${
                        ptrs.length > 0
                          ? "border-sky-400 bg-sky-500/15 text-white"
                          : "border-neutral-300 dark:border-charcoal-600 bg-white dark:bg-charcoal-800 text-neutral-800 dark:text-neutral-100"
                      }`}
                    >
                      <span>{String(node.value)}</span>
                      <span className="text-[10px] text-neutral-400 border-l border-charcoal-600 pl-1.5">
                        → {node.nextId ? visual.nodes.find((x) => x.id === node.nextId)?.value : "∅"}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-neutral-400">
                      idx {i}
                    </span>
                  </div>
                  {i < visual.nodes.length - 1 && (
                    <span
                      className={`font-mono text-base font-bold ${
                        isReversed ? "text-emerald-400" : "text-neutral-500"
                      }`}
                    >
                      {isReversed ? "⇄" : "→"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          {visual.cycleTargetId && (
            <p className="text-center text-xs font-mono text-amber-400">
              ↺ Tail links back to node{" "}
              {visual.nodes.find((n) => n.id === visual.cycleTargetId)?.value} (cycle)
            </p>
          )}
        </div>
      );

    case "stack_queue":
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-center gap-1.5">
            {visual.inputTokens.map((tok, i) => (
              <span
                key={i}
                className={`w-8 h-8 rounded-lg border font-mono text-xs font-bold flex items-center justify-center ${
                  i === visual.activeTokenIndex
                    ? "border-amber-400 bg-amber-500/20 text-amber-300 ring-2 ring-amber-500/30"
                    : i < visual.activeTokenIndex
                      ? "border-neutral-300 dark:border-charcoal-700 text-neutral-400 opacity-60"
                      : "border-neutral-300 dark:border-charcoal-600 bg-white dark:bg-charcoal-800"
                }`}
              >
                {tok}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-3 rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-neutral-100/60 dark:bg-charcoal-900/60">
              <p className="text-[11px] font-mono text-neutral-400 mb-2">
                {visual.mode === "queue" ? "Queue (Front → Back)" : "Stack (Bottom → Top)"}
              </p>
              <div className="flex flex-wrap gap-1.5 min-h-[38px] items-center">
                {visual.structureItems.length === 0 ? (
                  <span className="text-xs font-mono text-neutral-500 italic">empty</span>
                ) : (
                  visual.structureItems.map((it, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-md bg-sky-500/20 border border-sky-500/40 font-mono text-xs font-bold text-sky-300"
                    >
                      {it}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="p-3 rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-neutral-100/60 dark:bg-charcoal-900/60">
              <p className="text-[11px] font-mono text-neutral-400 mb-2">
                {visual.mode === "infix" ? "Postfix Output" : "Status"}
              </p>
              <div className="font-mono text-sm font-bold text-emerald-400 min-h-[38px] flex items-center">
                {visual.outputTokens.length > 0
                  ? visual.outputTokens.join(" ")
                  : visual.callout ?? "Scanning tokens..."}
              </div>
            </div>
          </div>
        </div>
      );

    case "recursion":
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3 rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-neutral-100/50 dark:bg-charcoal-900/60">
            <p className="text-[11px] font-mono text-neutral-400 mb-2">
              Active Call Stack (Top at top)
            </p>
            <div className="flex flex-col-reverse gap-1.5 min-h-[120px]">
              {visual.frames.length === 0 ? (
                <span className="text-xs font-mono text-neutral-500 italic">
                  Call stack empty
                </span>
              ) : (
                visual.frames.map((f) => (
                  <div
                    key={f.id}
                    className={`px-3 py-1.5 rounded-lg border font-mono text-xs flex justify-between items-center ${
                      f.status === "returning"
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                        : "border-sky-500/50 bg-sky-500/15 text-sky-300"
                    }`}
                  >
                    <span>{f.label}</span>
                    {f.result && <span className="font-bold">⇒ {f.result}</span>}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-neutral-100/50 dark:bg-charcoal-900/60 space-y-2">
            <p className="text-[11px] font-mono text-neutral-400">
              {visual.outputList ? "Generated Subsets" : "Call Tree Nodes"}
            </p>
            {visual.outputList ? (
              <div className="flex flex-wrap gap-1.5">
                {visual.outputList.map((s, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/40 font-mono text-xs text-purple-300"
                  >
                    {s}
                  </span>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {visual.treeNodes.map((n) => (
                  <span
                    key={n.id}
                    className={`px-2 py-0.5 rounded border font-mono text-xs ${
                      n.status === "done"
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {n.label}
                  </span>
                ))}
              </div>
            )}
            {visual.callout && (
              <p className="text-xs font-mono text-emerald-400 pt-1">{visual.callout}</p>
            )}
          </div>
        </div>
      );

    case "binary_tree":
      return (
        <div className="space-y-3">
          <svg viewBox="0 0 100 95" className="w-full h-52 mx-auto overflow-visible">
            {visual.nodes.map((node) => {
              const left = visual.nodes.find((x) => x.id === node.leftId);
              const right = visual.nodes.find((x) => x.id === node.rightId);
              return (
                <g key={`e_${node.id}`}>
                  {left && (
                    <line
                      x1={node.x}
                      y1={node.y}
                      x2={left.x}
                      y2={left.y}
                      stroke="currentColor"
                      className="text-neutral-400 dark:text-charcoal-600"
                      strokeWidth="0.8"
                    />
                  )}
                  {right && (
                    <line
                      x1={node.x}
                      y1={node.y}
                      x2={right.x}
                      y2={right.y}
                      stroke="currentColor"
                      className="text-neutral-400 dark:text-charcoal-600"
                      strokeWidth="0.8"
                    />
                  )}
                </g>
              );
            })}
            {visual.nodes.map((node) => {
              const active = visual.activeNodeId === node.id;
              const visited = visual.visitedIds.includes(node.id);
              return (
                <g key={node.id}>
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r="5.5"
                    className={
                      active
                        ? "fill-amber-500 stroke-amber-300"
                        : visited
                          ? "fill-emerald-500/80 stroke-emerald-300"
                          : "fill-charcoal-800 stroke-charcoal-500"
                    }
                    strokeWidth="0.9"
                  />
                  <text
                    x={node.x}
                    y={node.y + 1.5}
                    textAnchor="middle"
                    className="fill-white font-mono text-[3.8px] font-bold"
                  >
                    {node.value}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="flex items-center justify-between text-xs font-mono px-2">
            <span className="text-neutral-400">
              Visited Order: [{visual.traversalOrder.join(", ")}]
            </span>
            {visual.callout && (
              <span className="text-emerald-400 font-semibold">{visual.callout}</span>
            )}
          </div>
        </div>
      );

    case "graph":
      return (
        <div className="space-y-3">
          <svg viewBox="0 0 100 96" className="w-full h-52 mx-auto overflow-visible">
            {visual.edges.map((e, i) => {
              const from = visual.nodes.find((n) => n.id === e.from);
              const to = visual.nodes.find((n) => n.id === e.to);
              if (!from || !to) return null;
              const mx = (from.x + to.x) / 2;
              const my = (from.y + to.y) / 2;
              return (
                <g key={i}>
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke="currentColor"
                    className="text-neutral-400 dark:text-charcoal-600"
                    strokeWidth="0.8"
                  />
                  {e.weight !== undefined && (
                    <text
                      x={mx}
                      y={my - 1.5}
                      textAnchor="middle"
                      className="fill-amber-400 font-mono text-[3.3px] font-bold"
                    >
                      {e.weight}
                    </text>
                  )}
                </g>
              );
            })}
            {visual.nodes.map((n) => {
              const active = visual.activeNodeId === n.id;
              const visited = visual.visitedIds.includes(n.id);
              const d = visual.distances?.[n.id];
              return (
                <g key={n.id}>
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r="6"
                    className={
                      active
                        ? "fill-amber-500 stroke-amber-300"
                        : visited
                          ? "fill-emerald-500/80 stroke-emerald-300"
                          : "fill-charcoal-800 stroke-charcoal-500"
                    }
                    strokeWidth="1"
                  />
                  <text
                    x={n.x}
                    y={n.y + 1.5}
                    textAnchor="middle"
                    className="fill-white font-mono text-[4px] font-bold"
                  >
                    {n.label}
                  </text>
                  {d !== undefined && (
                    <text
                      x={n.x}
                      y={n.y + 10.5}
                      textAnchor="middle"
                      className="fill-sky-400 font-mono text-[3.4px] font-semibold"
                    >
                      d={d}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono px-2">
            <span className="text-neutral-400">
              {visual.frontierLabel}: [{visual.frontier.join(", ")}]
            </span>
            <span className="text-emerald-400">
              Visited: {"{" + visual.visitedIds.join(", ") + "}"}
            </span>
          </div>
        </div>
      );

    case "hash_heap":
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-center gap-2 py-2">
            {visual.arrayItems.length === 0 ? (
              <span className="text-xs font-mono text-neutral-500 italic">empty</span>
            ) : (
              visual.arrayItems.map((it, idx) => (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <div
                    className={`w-11 h-11 rounded-xl border-2 font-mono text-sm font-bold flex items-center justify-center ${
                      visual.activeIndices?.includes(idx)
                        ? "border-amber-400 bg-amber-500/20 text-amber-300"
                        : "border-neutral-300 dark:border-charcoal-600 bg-white dark:bg-charcoal-800"
                    }`}
                  >
                    {String(it)}
                  </div>
                  <span className="text-[10px] font-mono text-neutral-400">[{idx}]</span>
                </div>
              ))
            )}
          </div>
          {visual.buckets && (
            <div className="p-3 rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-neutral-100/50 dark:bg-charcoal-900/60">
              <p className="text-[11px] font-mono text-neutral-400 mb-2">
                HashMap Buckets (key → index)
              </p>
              <div className="flex flex-wrap gap-2">
                {visual.buckets.length === 0 ? (
                  <span className="text-xs font-mono text-neutral-500 italic">empty map</span>
                ) : (
                  visual.buckets.map((b) => (
                    <span
                      key={b.key}
                      className={`px-2.5 py-1 rounded-md border font-mono text-xs ${
                        b.highlight
                          ? "border-emerald-400 bg-emerald-500/20 text-emerald-300 font-bold"
                          : "border-charcoal-600 bg-charcoal-800 text-neutral-300"
                      }`}
                    >
                      {b.key} → {b.value}
                    </span>
                  ))
                )}
              </div>
            </div>
          )}
          {visual.callout && (
            <p className="text-center text-xs font-mono text-emerald-400">{visual.callout}</p>
          )}
        </div>
      );

    case "dp_table":
      return (
        <div className="space-y-3 overflow-x-auto">
          <table className="mx-auto border-collapse font-mono text-xs">
            <thead>
              <tr>
                <th className="p-1.5 text-neutral-400 text-left" />
                {visual.colLabels.map((c, ci) => (
                  <th key={ci} className="px-2.5 py-1.5 text-neutral-400 font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visual.cells.map((row, ri) => (
                <tr key={ri}>
                  <td className="px-2 py-1 text-neutral-400 font-medium whitespace-nowrap">
                    {visual.rowLabels[ri]}
                  </td>
                  {row.map((cell, ci) => {
                    const isActive =
                      visual.activeCell?.[0] === ri && visual.activeCell?.[1] === ci;
                    const isDep = visual.dependencyCells?.some(
                      ([dr, dc]) => dr === ri && dc === ci
                    );
                    return (
                      <td
                        key={ci}
                        className={`w-10 h-9 text-center border border-neutral-300 dark:border-charcoal-700 font-bold transition-colors ${
                          isActive
                            ? "bg-emerald-500/25 text-emerald-300 ring-2 ring-inset ring-emerald-400"
                            : isDep
                              ? "bg-sky-500/20 text-sky-300"
                              : "bg-white/80 dark:bg-charcoal-800/80 text-neutral-800 dark:text-neutral-200"
                        }`}
                      >
                        {cell ?? ""}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {visual.callout && (
            <p className="text-center text-xs font-mono text-emerald-400 font-semibold">
              {visual.callout}
            </p>
          )}
        </div>
      );
  }
}

export const VisualAnimator: React.FC<VisualAnimatorProps> = ({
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
  hinglish,
  inputSchema,
  editableInput,
  onUpdateInput,
  onResetInput,
}) => {
  return (
    <div className="space-y-3">
      {/* Editable Live Dataset Bar */}
      <div className="p-2.5 rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-neutral-100/70 dark:bg-charcoal-900/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Live Dataset:
          </span>
          {inputSchema.map((field) => {
            const rawVal = editableInput[field.key];
            const displayVal = Array.isArray(rawVal)
              ? rawVal.join(", ")
              : String(rawVal ?? "");
            return (
              <label key={field.key} className="flex items-center gap-1.5 text-xs">
                <span className="text-neutral-500 dark:text-neutral-400">{field.label}:</span>
                <input
                  type={field.type === "number" ? "number" : "text"}
                  value={displayVal}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (field.type === "number") {
                      onUpdateInput(field.key, Number(v));
                    } else if (field.type === "number_array") {
                      onUpdateInput(field.key, v);
                    } else {
                      onUpdateInput(field.key, v);
                    }
                  }}
                  className="px-2 py-0.5 rounded-md font-mono text-xs bg-white dark:bg-charcoal-800 border border-neutral-300 dark:border-charcoal-600 text-neutral-900 dark:text-neutral-100 w-36 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </label>
            );
          })}
        </div>
        <button
          onClick={onResetInput}
          className="text-[11px] font-medium px-2 py-1 rounded-md border border-neutral-300 dark:border-charcoal-700 hover:bg-neutral-200 dark:hover:bg-charcoal-800 text-neutral-600 dark:text-neutral-300"
        >
          Reset Input
        </button>
      </div>

      {/* Main Visual Canvas */}
      <div className="p-4 rounded-2xl border border-neutral-200 dark:border-charcoal-700 bg-white/80 dark:bg-charcoal-850 min-h-[250px] flex flex-col justify-between gap-4">
        {currentStep ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                      ROLE_BADGE[currentStep.role]
                    }`}
                  >
                    {currentStep.role}
                  </span>
                  <span className="text-[11px] font-mono text-neutral-400">
                    Step {stepIndex + 1} / {steps.length}
                  </span>
                </div>
                <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
                  {hinglish && currentStep.hinglishExplanation
                    ? currentStep.hinglishExplanation
                    : currentStep.explanation}
                </p>
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center">
              <div className="w-full">{renderVisual(currentStep.visual)}</div>
            </div>
          </>
        ) : (
          <p className="text-sm text-neutral-400 text-center py-12">
            Adjust input values above to trace steps.
          </p>
        )}
      </div>

      {/* Playback Controls */}
      <div className="p-2.5 rounded-xl border border-neutral-200 dark:border-charcoal-700 bg-neutral-100/80 dark:bg-charcoal-900/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            onClick={onReset}
            className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-charcoal-800 text-neutral-600 dark:text-neutral-300"
            title="Reset to Step 1"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={onPrev}
            disabled={stepIndex <= 0}
            className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-charcoal-800 disabled:opacity-40 text-neutral-700 dark:text-neutral-200"
            title="Previous Step"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            onClick={onTogglePlay}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold shadow-sm"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? "Pause" : "Play"}</span>
          </button>
          <button
            onClick={onNext}
            disabled={stepIndex >= steps.length - 1}
            className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-charcoal-800 disabled:opacity-40 text-neutral-700 dark:text-neutral-200"
            title="Next Step"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <input
          type="range"
          min={0}
          max={Math.max(0, steps.length - 1)}
          value={stepIndex}
          onChange={(e) => onJumpTo(Number(e.target.value))}
          className="flex-1 min-w-[140px] accent-sky-500"
          aria-label="DryRun timeline scrubber"
        />

        <div className="flex items-center gap-1">
          {[0.5, 1, 1.5, 2].map((s) => (
            <button
              key={s}
              onClick={() => onSetSpeed(s)}
              className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                speed === s
                  ? "bg-sky-500/20 text-sky-400 border border-sky-500/40 font-semibold"
                  : "text-neutral-500 hover:text-neutral-200"
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
