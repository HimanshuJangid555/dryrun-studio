import { DryRunStep, EngineId } from "../types/dsa";
import { runArrayEngine } from "./arrayEngines";
import { runLinearEngine } from "./linearEngines";
import { runTreeGraphDpEngine } from "./treeGraphDpEngines";

export function runDryRunEngine(
  engineId: EngineId,
  input: Record<string, unknown>
): DryRunStep[] {
  const arrSteps = runArrayEngine(engineId, input);
  if (arrSteps.length > 0) return arrSteps;

  const linSteps = runLinearEngine(engineId, input);
  if (linSteps.length > 0) return linSteps;

  const tgdSteps = runTreeGraphDpEngine(engineId, input);
  if (tgdSteps.length > 0) return tgdSteps;

  return [];
}

export function hashInput(input: Record<string, unknown>): string {
  const normalized = JSON.stringify(
    Object.keys(input)
      .sort()
      .reduce<Record<string, unknown>>((acc, k) => {
        acc[k] = input[k];
        return acc;
      }, {})
  );
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `h_${(hash >>> 0).toString(16)}`;
}
