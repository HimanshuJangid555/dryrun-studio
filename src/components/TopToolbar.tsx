import React from "react";
import {
  AlertTriangle,
  BookOpen,
  Code2,
  Command,
  FileDown,
  FlaskConical,
  Languages,
  Layers,
  Moon,
  Sun,
  Timer,
  Upload,
} from "lucide-react";
import { LanguageKey, WorkspaceMode } from "../types/dsa";

interface TopToolbarProps {
  mode: WorkspaceMode;
  onModeChange: (m: WorkspaceMode) => void;
  language: LanguageKey;
  onLanguageChange: (l: LanguageKey) => void;
  hinglish: boolean;
  onToggleHinglish: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  panicMode: boolean;
  onTogglePanicMode: () => void;
  onOpenSearch: () => void;
  onOpenCheatSheet: () => void;
  onOpenPackImport: () => void;
  pinnedCount: number;
}

const MODES: { id: WorkspaceMode; label: string; icon: React.ReactNode }[] = [
  { id: "learn", label: "Learn", icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: "lab", label: "DryRun Lab", icon: <FlaskConical className="w-3.5 h-3.5" /> },
  { id: "flashcards", label: "Rapid Flashcards", icon: <Layers className="w-3.5 h-3.5" /> },
  { id: "mock", label: "2-Day Mock", icon: <Timer className="w-3.5 h-3.5" /> },
];

const LANGS: { id: LanguageKey; label: string }[] = [
  { id: "cpp", label: "C++" },
  { id: "python", label: "Python" },
  { id: "java", label: "Java" },
  { id: "pseudocode", label: "Pseudo" },
];

export const TopToolbar: React.FC<TopToolbarProps> = ({
  mode,
  onModeChange,
  language,
  onLanguageChange,
  hinglish,
  onToggleHinglish,
  darkMode,
  onToggleDarkMode,
  panicMode,
  onTogglePanicMode,
  onOpenSearch,
  onOpenCheatSheet,
  onOpenPackImport,
  pinnedCount,
}) => {
  return (
    <header className="no-print macos-drag-region h-12 shrink-0 border-b border-neutral-200 dark:border-charcoal-700/80 bg-neutral-100/90 dark:bg-charcoal-900/95 backdrop-blur-md flex items-center justify-between px-3 pl-20 gap-2 select-none">
      {/* Brand + Mode Switcher */}
      <div className="flex items-center gap-3 macos-no-drag">
        <div className="hidden xl:flex items-center gap-1.5 pr-2 border-r border-neutral-300 dark:border-charcoal-700">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-sky-500 to-emerald-500 flex items-center justify-center text-white shadow-sm">
            <Code2 className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            DryRun Studio
          </span>
        </div>

        <nav
          aria-label="Workspace modes"
          className="inline-flex items-center p-0.5 rounded-lg bg-neutral-200/80 dark:bg-charcoal-800 border border-neutral-300/70 dark:border-charcoal-700"
        >
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => onModeChange(m.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                  active
                    ? "bg-white dark:bg-charcoal-700 text-neutral-900 dark:text-white shadow-sm"
                    : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Center Search + Language Toggle */}
      <div className="flex items-center gap-2 macos-no-drag">
        <button
          onClick={onOpenSearch}
          className="flex items-center gap-2 px-2.5 py-1 rounded-md text-xs bg-white/80 dark:bg-charcoal-800 border border-neutral-300 dark:border-charcoal-700 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
          title="Search topics, analogies, or traps (Cmd+K)"
        >
          <Command className="w-3 h-3" />
          <span className="hidden sm:inline">Search DSA...</span>
          <kbd className="px-1 py-0.2 text-[10px] font-mono rounded bg-neutral-200/80 dark:bg-charcoal-700 text-neutral-600 dark:text-neutral-300">
            ⌘K
          </kbd>
        </button>

        <div className="inline-flex items-center p-0.5 rounded-lg bg-neutral-200/80 dark:bg-charcoal-800 border border-neutral-300/70 dark:border-charcoal-700">
          {LANGS.map((l) => (
            <button
              key={l.id}
              onClick={() => onLanguageChange(l.id)}
              className={`px-2 py-1 rounded-md text-[11px] font-mono font-medium transition-all ${
                language === l.id
                  ? "bg-sky-500 text-white shadow-sm"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Right Utility Controls */}
      <div className="flex items-center gap-1.5 macos-no-drag">
        <button
          onClick={onToggleHinglish}
          className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
            hinglish
              ? "bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-300"
              : "bg-white/70 dark:bg-charcoal-800 border-neutral-300 dark:border-charcoal-700 text-neutral-600 dark:text-neutral-300"
          }`}
          title="Toggle Plain English / Hinglish explanations"
        >
          <Languages className="w-3.5 h-3.5" />
          <span>{hinglish ? "Hinglish" : "English"}</span>
        </button>

        <button
          onClick={onTogglePanicMode}
          className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
            panicMode
              ? "bg-rose-500/20 border-rose-500/50 text-rose-600 dark:text-rose-300"
              : "bg-white/70 dark:bg-charcoal-800 border-neutral-300 dark:border-charcoal-700 text-neutral-600 dark:text-neutral-300 hover:border-rose-500/40"
          }`}
          title="Last-90-Minute Panic Mode: surface high-weightage pass topics & top pitfalls"
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span className="hidden md:inline">90m Panic</span>
        </button>

        <button
          onClick={onOpenPackImport}
          className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-white/70 dark:bg-charcoal-800 border border-neutral-300 dark:border-charcoal-700 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
          title="Import Custom Important-Questions JSON Pack"
        >
          <Upload className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Pack</span>
        </button>

        <button
          onClick={onOpenCheatSheet}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-colors"
          title="1-Click Cheat Sheet PDF Export"
        >
          <FileDown className="w-3.5 h-3.5" />
          <span>Cheat Sheet ({pinnedCount})</span>
        </button>

        <button
          onClick={onToggleDarkMode}
          className="p-1.5 rounded-md bg-white/70 dark:bg-charcoal-800 border border-neutral-300 dark:border-charcoal-700 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
          title={darkMode ? "Switch to Exam-Day Light Mode" : "Switch to Charcoal Dark Mode"}
        >
          {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>
      </div>
    </header>
  );
};
