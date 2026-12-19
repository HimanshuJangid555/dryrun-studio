import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CenterCanvas } from "./components/CenterCanvas";
import { CheatSheetModal } from "./components/CheatSheetModal";
import { CommandPaletteModal } from "./components/CommandPaletteModal";
import { FlashcardsAndMatrixView } from "./components/FlashcardsAndMatrixView";
import { LeftSidebar, SyllabusFilter } from "./components/LeftSidebar";
import { MockExamView } from "./components/MockExamView";
import { PackImportModal } from "./components/PackImportModal";
import { RightInspector } from "./components/RightInspector";
import { TopToolbar } from "./components/TopToolbar";
import { INITIAL_TOPICS, SPRINTS } from "./data/revisionBank";
import { useDryRunStepper } from "./hooks/useDryRunStepper";
import {
  detectLocalCompilers,
  getPreferences,
  loadAllUserDatasets,
  registerImportedPack,
  reviewFlashcard,
  saveUserDataset,
  setPreference,
  syncFlashcards,
  syncTopicsToStore,
  updateTopicProgress,
} from "./services/tauriBridge";
import {
  CompilerInfo,
  Flashcard,
  LanguageKey,
  MasteryState,
  Topic,
  WorkspaceMode,
} from "./types/dsa";

export function App() {
  const [topics, setTopics] = useState<Topic[]>(INITIAL_TOPICS);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(INITIAL_TOPICS[0].id);
  const [mode, setMode] = useState<WorkspaceMode>("learn");
  const [language, setLanguage] = useState<LanguageKey>("cpp");
  const [hinglish, setHinglish] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [panicMode, setPanicMode] = useState<boolean>(false);
  const [filter, setFilter] = useState<SyllabusFilter>("all");
  const [compilers, setCompilers] = useState<CompilerInfo[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [userDatasets, setUserDatasets] = useState<
    Record<string, Record<string, unknown>>
  >({});

  const [searchOpen, setSearchOpen] = useState(false);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [packImportOpen, setPackImportOpen] = useState(false);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Bootstrap SQLite state + local compilers
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [syncedTopics, datasets, comps, prefs] = await Promise.all([
        syncTopicsToStore(INITIAL_TOPICS),
        loadAllUserDatasets(),
        detectLocalCompilers(),
        getPreferences(),
      ]);
      if (!mounted) return;
      setTopics(syncedTopics);
      const dsMap: Record<string, Record<string, unknown>> = {};
      Object.entries(datasets).forEach(([tid, rec]) => {
        dsMap[tid] = rec.input;
      });
      setUserDatasets(dsMap);
      setCompilers(comps);

      if (prefs.language === "cpp" || prefs.language === "python" || prefs.language === "java" || prefs.language === "pseudocode") {
        setLanguage(prefs.language);
      }
      if (prefs.hinglish === "true") setHinglish(true);
      if (prefs.darkMode === "false") setDarkMode(false);

      const cards = await syncFlashcards(syncedTopics);
      if (mounted) setFlashcards(cards);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const selectedTopic = useMemo(
    () => topics.find((t) => t.id === selectedTopicId) ?? topics[0],
    [topics, selectedTopicId]
  );

  const editableInput = useMemo(() => {
    return userDatasets[selectedTopic.id] ?? selectedTopic.payload.defaultInput;
  }, [userDatasets, selectedTopic]);

  const handleUpdateMastery = useCallback(
    (state: MasteryState) => {
      setTopics((prev) =>
        prev.map((t) => (t.id === selectedTopic.id ? { ...t, masteryState: state } : t))
      );
      updateTopicProgress(selectedTopic.id, state, undefined).catch(() => {});
    },
    [selectedTopic.id]
  );

  const handleVisualized = useCallback(() => {
    if (selectedTopic.masteryState === "Unseen") {
      handleUpdateMastery("Visualized");
    }
  }, [selectedTopic.masteryState, handleUpdateMastery]);

  const stepper = useDryRunStepper(
    selectedTopic.id,
    selectedTopic.payload.engineId,
    editableInput,
    handleVisualized
  );

  const handleUpdateInput = (key: string, val: unknown) => {
    const next = { ...editableInput, [key]: val };
    setUserDatasets((prev) => ({ ...prev, [selectedTopic.id]: next }));
    saveUserDataset(selectedTopic.id, next, selectedTopic.payload.testCases).catch(() => {});
  };

  const handleResetInput = () => {
    const def = selectedTopic.payload.defaultInput;
    setUserDatasets((prev) => ({ ...prev, [selectedTopic.id]: def }));
    saveUserDataset(selectedTopic.id, def, selectedTopic.payload.testCases).catch(() => {});
  };

  const handleTogglePinCheatSheet = () => {
    const nextPinned = !selectedTopic.pinnedCheatsheet;
    setTopics((prev) =>
      prev.map((t) =>
        t.id === selectedTopic.id ? { ...t, pinnedCheatsheet: nextPinned } : t
      )
    );
    updateTopicProgress(selectedTopic.id, undefined, nextPinned).catch(() => {});
  };

  const handleLanguageChange = (l: LanguageKey) => {
    setLanguage(l);
    setPreference("language", l).catch(() => {});
  };

  const handleToggleHinglish = () => {
    setHinglish((h) => {
      setPreference("hinglish", String(!h)).catch(() => {});
      return !h;
    });
  };

  const handleToggleDarkMode = () => {
    setDarkMode((d) => {
      setPreference("darkMode", String(!d)).catch(() => {});
      return !d;
    });
  };

  const handleRateCard = async (card: Flashcard, rating: "Again" | "Hard" | "Easy") => {
    const updated = await reviewFlashcard(card, rating);
    setFlashcards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleImportPack = async (params: {
    packId: string;
    name: string;
    version: string;
    description: string;
    topics: Topic[];
  }) => {
    await registerImportedPack(params);
    setTopics((prev) => {
      const existingIds = new Set(params.topics.map((t) => t.id));
      const next = [...prev.filter((t) => !existingIds.has(t.id)), ...params.topics];
      syncFlashcards(next).then(setFlashcards).catch(() => {});
      return next;
    });
    if (params.topics[0]) {
      setSelectedTopicId(params.topics[0].id);
      setMode("learn");
    }
  };

  const handleJumpToTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    setMode("learn");
  };

  const pinnedCount = topics.filter((t) => t.pinnedCheatsheet).length;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-white dark:bg-charcoal-950 text-neutral-900 dark:text-neutral-100 font-sans">
      <TopToolbar
        mode={mode}
        onModeChange={setMode}
        language={language}
        onLanguageChange={handleLanguageChange}
        hinglish={hinglish}
        onToggleHinglish={handleToggleHinglish}
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
        panicMode={panicMode}
        onTogglePanicMode={() => setPanicMode((p) => !p)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenCheatSheet={() => setCheatSheetOpen(true)}
        onOpenPackImport={() => setPackImportOpen(true)}
        pinnedCount={pinnedCount}
      />

      <main className="flex-1 min-h-0 flex overflow-hidden">
        {(mode === "learn" || mode === "lab") && (
          <>
            <LeftSidebar
              sprints={SPRINTS}
              topics={topics}
              selectedTopicId={selectedTopic.id}
              onSelectTopic={setSelectedTopicId}
              filter={filter}
              onFilterChange={setFilter}
              panicMode={panicMode}
            />
            <CenterCanvas
              topic={selectedTopic}
              language={language}
              hinglish={hinglish}
              labOnlyMode={mode === "lab"}
              steps={stepper.steps}
              stepIndex={stepper.stepIndex}
              currentStep={stepper.currentStep}
              isPlaying={stepper.isPlaying}
              speed={stepper.speed}
              onSetSpeed={stepper.setSpeed}
              onNext={stepper.next}
              onPrev={stepper.prev}
              onReset={stepper.reset}
              onTogglePlay={stepper.togglePlay}
              onJumpTo={stepper.jumpTo}
              editableInput={editableInput}
              onUpdateInput={handleUpdateInput}
              onResetInput={handleResetInput}
              onUpdateMastery={handleUpdateMastery}
              onTogglePinCheatSheet={handleTogglePinCheatSheet}
            />
            <RightInspector
              topic={selectedTopic}
              language={language}
              currentStep={stepper.currentStep}
              compilers={compilers}
              onUpdateMastery={handleUpdateMastery}
            />
          </>
        )}

        {mode === "flashcards" && (
          <FlashcardsAndMatrixView
            cards={flashcards}
            topics={topics}
            panicMode={panicMode}
            onRateCard={handleRateCard}
            onJumpToTopic={handleJumpToTopic}
          />
        )}

        {mode === "mock" && (
          <MockExamView
            language={language}
            topics={topics}
            onJumpToTopic={handleJumpToTopic}
          />
        )}
      </main>

      <CommandPaletteModal
        open={searchOpen}
        topics={topics}
        onClose={() => setSearchOpen(false)}
        onSelectTopic={handleJumpToTopic}
      />

      <CheatSheetModal
        open={cheatSheetOpen}
        topics={topics}
        hinglish={hinglish}
        onClose={() => setCheatSheetOpen(false)}
      />

      <PackImportModal
        open={packImportOpen}
        onClose={() => setPackImportOpen(false)}
        onImportTopics={handleImportPack}
      />
    </div>
  );
}

export default App;
