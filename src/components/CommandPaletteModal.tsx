import React, { useEffect, useState } from "react";
import { Search, Sparkles, X } from "lucide-react";
import { Topic } from "../types/dsa";

interface CommandPaletteModalProps {
  open: boolean;
  topics: Topic[];
  onClose: () => void;
  onSelectTopic: (topicId: string) => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  topics,
  onClose,
  onSelectTopic,
}) => {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matches = topics.filter((t) => {
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.subtitle.toLowerCase().includes(q) ||
      t.payload.concept.analogyTitle.toLowerCase().includes(q) ||
      t.payload.rapidRevision.examTrap.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-neutral-300 dark:border-charcoal-700 bg-white dark:bg-charcoal-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-neutral-200 dark:border-charcoal-700">
          <Search className="w-4 h-4 text-sky-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics, analogies, or exam traps..."
            className="flex-1 bg-transparent text-sm text-neutral-900 dark:text-white focus:outline-none"
          />
          <button onClick={onClose} className="text-neutral-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {matches.length === 0 ? (
            <p className="text-xs text-neutral-400 text-center py-8">
              No matching topics or traps found.
            </p>
          ) : (
            matches.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  onSelectTopic(t.id);
                  onClose();
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-sky-500/15 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                      {t.title}
                    </span>
                    {t.examImportant && <Sparkles className="w-3 h-3 text-amber-400" />}
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                    Trap: {t.payload.rapidRevision.examTrap}
                  </p>
                </div>
                <span className="text-[10px] font-mono shrink-0 text-neutral-400">
                  D{t.day}·S{t.sprintNumber}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
