import React, { useState } from "react";
import { CheckCircle2, FileJson, Upload, X } from "lucide-react";
import { packToTopics, validateImportantPack } from "../utils/packLoader";
import { Topic } from "../types/dsa";

interface PackImportModalProps {
  open: boolean;
  onClose: () => void;
  onImportTopics: (params: {
    packId: string;
    name: string;
    version: string;
    description: string;
    topics: Topic[];
  }) => Promise<void>;
}

export const PackImportModal: React.FC<PackImportModalProps> = ({
  open,
  onClose,
  onImportTopics,
}) => {
  const [rawJson, setRawJson] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawJson(text);
    setError(null);
    setSuccessMsg(null);
  };

  const handleImport = async () => {
    setError(null);
    setSuccessMsg(null);
    try {
      const parsed = JSON.parse(rawJson);
      const check = validateImportantPack(parsed);
      if (!check.valid || !check.pack) {
        setError(check.error ?? "Invalid pack schema.");
        return;
      }
      const topics = packToTopics(check.pack);
      await onImportTopics({
        packId: check.pack.packId,
        name: check.pack.name,
        version: check.pack.version || "1.0.0",
        description: check.pack.description || "",
        topics,
      });
      setSuccessMsg(
        `Imported "${check.pack.name}" (${topics.length} topic${topics.length === 1 ? "" : "s"}) into SQLite!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid JSON syntax.");
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-neutral-300 dark:border-charcoal-700 bg-white dark:bg-charcoal-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-charcoal-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileJson className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
              Import Custom Important-Questions JSON Pack
            </h2>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span>
              Upload <code>packs/sample-important-pack.json</code> or paste a custom pack matching <code>ImportantQuestionsPack</code>.
            </span>
            <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/15 text-sky-400 border border-sky-500/30 cursor-pointer hover:bg-sky-500/25 font-medium">
              <Upload className="w-3.5 h-3.5" />
              <span>Choose .json File</span>
              <input type="file" accept=".json,application/json" onChange={handleFile} className="hidden" />
            </label>
          </div>

          <textarea
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            placeholder='{ "packId": "my-exam-pack", "name": "...", "topics": [ ... ] }'
            spellCheck={false}
            className="w-full h-56 p-3 rounded-xl font-mono text-xs bg-charcoal-950 text-neutral-100 border border-charcoal-700 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />

          {error && (
            <p className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/40 text-xs text-rose-400">
              {error}
            </p>
          )}
          {successMsg && (
            <p className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {successMsg}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-xs border border-neutral-300 dark:border-charcoal-700 text-neutral-600 dark:text-neutral-300"
            >
              Close
            </button>
            <button
              onClick={handleImport}
              disabled={!rawJson.trim()}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-white"
            >
              Validate &amp; Import Pack
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
