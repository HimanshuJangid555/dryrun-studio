import { CodeLine, LanguageKey, StepRole } from "../types/dsa";

export function makeCodeLines(
  lines: [string, StepRole?][]
): CodeLine[] {
  return lines.map(([text, role], idx) => ({
    lineNumber: idx + 1,
    text,
    role,
  }));
}

export function buildCodeMap(spec: Record<LanguageKey, [string, StepRole?][]>): Record<LanguageKey, CodeLine[]> {
  return {
    cpp: makeCodeLines(spec.cpp),
    python: makeCodeLines(spec.python),
    java: makeCodeLines(spec.java),
    pseudocode: makeCodeLines(spec.pseudocode),
  };
}
