// Pure validation for questions written by Claude (MCP) or seeded. Nothing reaches a kid unless it passes.
import { normalize, type QType } from "./engine";

export interface NewQuestion {
  type: QType; level: number; stem: string; passage?: string; hint?: string;
  options?: string[]; answer?: number; accepted?: string[]; explanation: string;
}
export interface CleanQuestion {
  type: QType; level: number; stem: string; passage: string | null; hint: string | null;
  options: string[]; answer: number | null; accepted: string[]; explanation: string;
}

const TYPES: readonly string[] = ["mcq", "cloze_typed", "order_words", "write_sentence"];
const text = (v: unknown, max: number) => (typeof v === "string" && v.trim().length <= max ? v.trim() : null);
const list = (v: unknown, max: number, len = 200): string[] | null => {
  if (!Array.isArray(v) || v.length > max) return null;
  const out = v.map((x) => text(x, len));
  return out.every((x) => x) ? (out as string[]) : null;
};
const words = (s: string[]) => s.flatMap((x) => normalize(x).split(" ")).filter(Boolean).sort().join(" ");

export function cleanQuestion(raw: unknown): { q: CleanQuestion } | { error: string } {
  const r = (raw ?? {}) as Record<string, unknown>;
  const type = String(r.type) as QType;
  if (!TYPES.includes(type)) return { error: `type must be one of ${TYPES.join(", ")}` };
  const level = Number(r.level);
  if (!Number.isInteger(level) || level < 1 || level > 4) return { error: "level must be an integer 1-4" };
  const stem = text(r.stem, 600);
  if (!stem) return { error: "stem is required (max 600 characters)" };
  const explanation = text(r.explanation, 600);
  if (!explanation) return { error: "explanation is required (max 600 characters)" };
  const passage = r.passage == null || r.passage === "" ? null : text(r.passage, 1500);
  const hint = r.hint == null || r.hint === "" ? null : text(r.hint, 300);
  if ((r.passage && !passage) || (r.hint && !hint)) return { error: "passage (max 1500) or hint (max 300) is invalid" };
  const q: CleanQuestion = { type, level, stem, passage, hint, options: [], answer: null, accepted: [], explanation };

  if (type === "mcq") {
    const options = list(r.options, 4);
    if (!options || options.length !== 4 || new Set(options.map(normalize)).size !== 4) return { error: "mcq needs exactly 4 different options" };
    const answer = Number(r.answer);
    if (r.answer == null || !Number.isInteger(answer) || answer < 0 || answer > 3) return { error: "mcq answer must be the option index 0-3" };
    return { q: { ...q, options, answer } };
  }
  if (type === "write_sentence") return { q };
  const accepted = list(r.accepted, 8);
  if (!accepted?.length) return { error: `${type} needs 1-8 accepted answers` };
  if (type === "cloze_typed") return stem.includes("___") ? { q: { ...q, accepted } } : { error: "cloze_typed stem must contain ___" };
  const options = list(r.options, 12, 60);
  if (!options || options.length < 3) return { error: "order_words needs 3-12 tiles in options" };
  if (accepted.some((a) => words([a]) !== words(options))) return { error: "every accepted sentence must use exactly the tiles, each once" };
  return { q: { ...q, options, accepted } };
}
