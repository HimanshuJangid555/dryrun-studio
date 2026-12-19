import React from "react";
import { Printer, X } from "lucide-react";
import { COMPARISON_MATRIX } from "../data/revisionBank";
import { Topic } from "../types/dsa";

interface CheatSheetModalProps {
  open: boolean;
  topics: Topic[];
  hinglish: boolean;
  onClose: () => void;
}

export const CheatSheetModal: React.FC<CheatSheetModalProps> = ({
  open,
  topics,
  hinglish,
  onClose,
}) => {
  if (!open) return null;

  const pinned = topics.filter(
    (t) => t.pinnedCheatsheet || t.masteryState === "Unseen" || t.masteryState === "Visualized"
  );
  const sheetTopics = pinned.length > 0 ? pinned : topics.slice(0, 8);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 print:static print:bg-white print:p-0">
      <div className="w-full max-w-4xl max-h-[90vh] bg-white text-neutral-900 rounded-2xl shadow-2xl flex flex-col overflow-hidden print:max-h-none print:shadow-none print:rounded-none">
        {/* Modal Header (Hidden in PDF Print) */}
        <div className="no-print px-5 py-3.5 border-b border-neutral-200 flex items-center justify-between bg-neutral-50">
          <div>
            <h2 className="text-sm font-bold text-neutral-900">
              2-Day DSA Pass Cheat Sheet ({sheetTopics.length} Topics)
            </h2>
            <p className="text-xs text-neutral-500">
              Includes pinned &amp; weak topics + Comparison Matrix. Click Export PDF to use native macOS Print → Save as PDF.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Export / Print PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-neutral-200 text-neutral-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Multi-Page Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 print:overflow-visible print:p-4">
          <div className="border-b-2 border-neutral-900 pb-3 flex items-end justify-between">
            <div>
              <h1 className="text-xl font-black tracking-tight">
                DryRun Studio — 2-Day DSA Rapid Cheat Sheet
              </h1>
              <p className="text-xs text-neutral-600">
                Zero-Ratta Analogies · Complexities · Boundary Traps
              </p>
            </div>
            <span className="text-xs font-mono text-neutral-500">
              {sheetTopics.length} High-Yield Topics
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sheetTopics.map((t) => (
              <div
                key={t.id}
                className="cheat-card p-3.5 rounded-xl border border-neutral-300 space-y-1.5 bg-neutral-50/70"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-semibold text-sky-700">
                    Day {t.day} · Sprint {t.sprintNumber} · W{t.weightage}
                  </span>
                  <span className="text-[10px] font-mono text-neutral-600">
                    {t.payload.rapidRevision.timeAverage} | {t.payload.rapidRevision.space}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-neutral-900">{t.title}</h3>
                <p className="text-[11px] text-neutral-700">
                  <strong>Analogy:</strong>{" "}
                  {hinglish
                    ? t.payload.concept.analogyHinglish
                    : t.payload.concept.analogyEn}
                </p>
                <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded px-2 py-1">
                  <strong>Trap:</strong> {t.payload.rapidRevision.examTrap}
                </p>
                <p className="text-[11px] font-medium text-emerald-800">
                  <strong>Takeaway:</strong> {t.payload.rapidRevision.keyTakeaway}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-2">
            <h2 className="text-base font-bold border-b border-neutral-300 pb-1">
              Exam Comparison Quick-Diffs
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {COMPARISON_MATRIX.map((c) => (
                <div
                  key={c.id}
                  className="cheat-card p-3 rounded-xl border border-neutral-300 text-[11px]"
                >
                  <p className="font-bold text-neutral-900 mb-1">{c.title}</p>
                  <p className="text-sky-800 mb-1.5">{c.examRuleOfThumb}</p>
                  <ul className="space-y-0.5 text-neutral-700">
                    {c.rows.map((r) => (
                      <li key={r.criterion}>
                        <strong>{r.criterion}:</strong> {r.left} vs {r.right}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
