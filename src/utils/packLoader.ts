import { ImportantQuestionsPack, Topic } from "../types/dsa";

export function validateImportantPack(raw: unknown): {
  valid: boolean;
  error?: string;
  pack?: ImportantQuestionsPack;
} {
  if (!raw || typeof raw !== "object") {
    return { valid: false, error: "JSON root must be an object." };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.packId !== "string" || !obj.packId.trim()) {
    return { valid: false, error: "Missing required string field `packId`." };
  }
  if (typeof obj.name !== "string" || !obj.name.trim()) {
    return { valid: false, error: "Missing required string field `name`." };
  }
  if (!Array.isArray(obj.topics) || obj.topics.length === 0) {
    return { valid: false, error: "`topics` must be a non-empty array." };
  }

  for (let i = 0; i < obj.topics.length; i++) {
    const t = obj.topics[i] as Record<string, unknown>;
    if (!t || typeof t.id !== "string" || typeof t.title !== "string") {
      return { valid: false, error: `Topic at index ${i} must have string \`id\` and \`title\`.` };
    }
    if (t.day !== 1 && t.day !== 2) {
      return { valid: false, error: `Topic '${t.id}' must have \`day\` equal to 1 or 2.` };
    }
    if (t.sprintNumber !== 1 && t.sprintNumber !== 2 && t.sprintNumber !== 3) {
      return { valid: false, error: `Topic '${t.id}' must have \`sprintNumber\` equal to 1, 2, or 3.` };
    }
    const payload = t.payload as Record<string, unknown> | undefined;
    if (!payload || typeof payload.engineId !== "string" || !payload.concept || !payload.code) {
      return {
        valid: false,
        error: `Topic '${t.id}' payload must include \`engineId\`, \`concept\`, and \`code\`.`,
      };
    }
  }

  return { valid: true, pack: raw as ImportantQuestionsPack };
}

export function packToTopics(pack: ImportantQuestionsPack): Topic[] {
  return pack.topics.map((t) => ({
    id: t.id,
    sprintId: t.sprintId || `d${t.day}-s${t.sprintNumber}`,
    day: t.day,
    sprintNumber: t.sprintNumber,
    title: t.title,
    subtitle: t.subtitle ?? "",
    weightage: t.weightage ?? 8,
    estimatedMinutes: t.estimatedMinutes ?? 25,
    examImportant: t.examImportant ?? true,
    masteryState: "Unseen",
    pinnedCheatsheet: true,
    customPackId: pack.packId,
    payload: t.payload,
  }));
}
