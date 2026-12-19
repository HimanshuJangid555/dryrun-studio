import { useCallback, useEffect, useMemo, useState } from "react";
import { hashInput, runDryRunEngine } from "../engine";
import { saveDryRunSnapshot } from "../services/tauriBridge";
import { DryRunStep, EngineId } from "../types/dsa";

export function useDryRunStepper(
  topicId: string,
  engineId: EngineId,
  input: Record<string, unknown>,
  onVisualized?: () => void
) {
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);

  const steps: DryRunStep[] = useMemo(() => {
    return runDryRunEngine(engineId, input);
  }, [engineId, input]);

  const inputHash = useMemo(() => hashInput(input), [input]);

  // Reset cursor when topic or editable dataset changes
  useEffect(() => {
    setStepIndex(0);
    setIsPlaying(false);
  }, [topicId, inputHash]);

  // Persist generated dry-run trace to SQLite in the background
  useEffect(() => {
    if (steps.length > 0) {
      saveDryRunSnapshot(topicId, inputHash, steps).catch(() => {});
    }
  }, [topicId, inputHash, steps]);

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;
    if (stepIndex >= steps.length - 1) {
      setIsPlaying(false);
      onVisualized?.();
      return;
    }
    const intervalMs = Math.round(950 / speed);
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, steps.length, speed, onVisualized]);

  const next = useCallback(() => {
    setIsPlaying(false);
    setStepIndex((prev) => {
      const nextIdx = Math.min(steps.length - 1, prev + 1);
      if (nextIdx === steps.length - 1) onVisualized?.();
      return nextIdx;
    });
  }, [steps.length, onVisualized]);

  const prev = useCallback(() => {
    setIsPlaying(false);
    setStepIndex((prevIdx) => Math.max(0, prevIdx - 1));
  }, []);

  const reset = useCallback(() => {
    setIsPlaying(false);
    setStepIndex(0);
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((p) => {
      if (!p && stepIndex >= steps.length - 1) {
        setStepIndex(0);
      }
      return !p;
    });
  }, [stepIndex, steps.length]);

  const jumpTo = useCallback(
    (idx: number) => {
      setIsPlaying(false);
      setStepIndex(Math.max(0, Math.min(steps.length - 1, idx)));
    },
    [steps.length]
  );

  const currentStep = steps[stepIndex] ?? steps[0];

  return {
    steps,
    stepIndex,
    currentStep,
    isPlaying,
    speed,
    setSpeed,
    next,
    prev,
    reset,
    togglePlay,
    jumpTo,
  };
}
