// Pure adaptive-engine functions (no DB, no network). See SPEC §5 and §9.

export type QType = "mcq" | "cloze_typed" | "order_words" | "write_sentence";
export const OUTPUT_TYPES: readonly QType[] = ["cloze_typed", "order_words", "write_sentence"];

export interface Q {
  id: number;
  topic_id: number;
  skill: string;
  level: number; // rung 1-4
  type: QType;
  options: string[];
  answer: number | null;
  accepted: string[];
}
export interface TopicRow { id: number; sort: number }
export interface Progress { topic_id: number; status: "locked" | "active" | "mastered"; rung: number }
export interface LastSeen { correct: boolean | null; at: number }

const HOUR = 3600_000;
const DAY = 24 * HOUR;
export const MIN_RUNG = 1;
export const MAX_RUNG = 4;
export const DEFAULT_RUNG = 2;

/** Statuses per topic: mastered stay mastered; first non-mastered topic (by sort) is active; rest locked. */
export function planTopics(topics: TopicRow[], progress: Progress[]): Progress[] {
  const by = new Map(progress.map((p) => [p.topic_id, p]));
  let activeSet = false;
  return [...topics]
    .sort((a, b) => a.sort - b.sort || a.id - b.id)
    .map((t) => {
      const p = by.get(t.id);
      const rung = p?.rung ?? DEFAULT_RUNG;
      if (p?.status === "mastered") return { topic_id: t.id, status: "mastered", rung };
      if (!activeSet) {
        activeSet = true;
        return { topic_id: t.id, status: "active", rung };
      }
      return { topic_id: t.id, status: "locked", rung };
    });
}

export interface PickOpts {
  bank: Q[];
  plan: Progress[];
  last: Map<number, LastSeen>;
  now: number;
  size?: number;
  rng?: () => number;
}

/**
 * Hybrid session: ~70% from the active topic at its rung, ~30% review from mastered topics
 * (missed, or not seen for >7 days). From rung 2 up, at least 30% output types when available.
 * Falls back to any served question so a session is never short when content is thin.
 */
export function pickSession({ bank, plan, last, now, size = 10, rng = Math.random }: PickOpts): Q[] {
  const shuffle = <T>(a: T[]): T[] => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const picked: Q[] = [];
  const taken = new Set<number>();
  const take = (q: Q) => { if (!taken.has(q.id) && picked.length < size) { picked.push(q); taken.add(q.id); } };
  const recentlyRight = (q: Q) => { const l = last.get(q.id); return !!l && l.correct === true && now - l.at < 3 * DAY; };
  // order by rung distance, then unseen first, then random
  const rank = (pool: Q[], rung: number) =>
    pool.map((q) => ({ q, k: Math.abs(q.level - rung) * 10 + (recentlyRight(q) ? 5 : 0) + (last.has(q.id) ? 1 : 0) + rng() * 0.5 }))
      .sort((a, b) => a.k - b.k).map((x) => x.q);

  const active = plan.find((p) => p.status === "active");
  const mastered = new Set(plan.filter((p) => p.status === "mastered").map((p) => p.topic_id));
  const rungOf = new Map(plan.map((p) => [p.topic_id, p.rung]));

  const reviewN = mastered.size ? Math.round(size * 0.3) : 0;
  const activeN = size - reviewN;

  if (active) {
    const pool = rank(bank.filter((q) => q.topic_id === active.topic_id), active.rung);
    const wantOut = active.rung >= 2 ? Math.ceil(activeN * 0.3) : 0;
    pool.filter((q) => OUTPUT_TYPES.includes(q.type)).slice(0, wantOut).forEach(take);
    for (const q of pool) { if (picked.length >= activeN) break; take(q); }
  }
  const review = shuffle(bank.filter((q) => {
    if (!mastered.has(q.topic_id) || taken.has(q.id)) return false;
    const l = last.get(q.id);
    return !l || l.correct === false || now - l.at > 7 * DAY;
  }));
  for (const q of review) { if (picked.length >= activeN + reviewN) break; take(q); }
  // top-up: anything else (prefer closest rung of its topic)
  if (picked.length < size) {
    const rest = bank.filter((q) => !taken.has(q.id))
      .map((q) => ({ q, k: Math.abs(q.level - (rungOf.get(q.topic_id) ?? DEFAULT_RUNG)) + (recentlyRight(q) ? 3 : 0) + rng() }))
      .sort((a, b) => a.k - b.k);
    for (const { q } of rest) take(q);
  }
  return shuffle(picked);
}

/** One mission (topic): unseen and previously wrong questions first, then easiest first, with the written ones last. */
export function pickMission<T extends Q>(bank: T[], last: Map<number, LastSeen>, size = 10, rng: () => number = Math.random): T[] {
  const need = (q: T) => { const l = last.get(q.id); return !l ? 0 : l.correct === false ? 1 : 2; };
  return bank.map((q) => ({ q, k: need(q) + rng() * 0.5 })).sort((a, b) => a.k - b.k).slice(0, size).map((x) => x.q)
    .sort((a, b) => Number(a.type === "write_sentence") - Number(b.type === "write_sentence") || a.level - b.level);
}

const NOT_AN_END = /(?:^|\s)(?:\d+|Dr|En|Pn|Cik|Sdr|Tn|Prof|Hj|No|Bil|Mr|Mrs|Ms|e\.g|i\.e)\.$/;
/** Text as a list of sentences, for reading and translating one line at a time. */
export function splitSentences(text: string, max = 60): string[] {
  const out: string[] = [];
  for (const line of String(text || "").split(/\n+/)) {
    let held = "";
    const pieces = line.match(/[^.!?。！？]*[.!?。！？]+["”’')\]」』]*|[^.!?。！？]+$/g) || [];
    pieces.forEach((piece, i) => {
      held += piece;
      const next = pieces[i + 1];
      // "3.5", "1. Baca" and "En. Ali" are not sentence ends.
      if (next !== undefined && held.endsWith(".") && (!/^\s/.test(next) || NOT_AN_END.test(held.trim()))) return;
      if (held.trim()) out.push(held.trim());
      held = "";
    });
  }
  return out.slice(0, max);
}

/** answers: most recent first, on this rung. Up at >=80% of last 10, down at <=40% (needs >=5 answers). */
export function nextRung(cur: number, recent: boolean[]): number {
  const w = recent.slice(0, 10);
  if (w.length < 5) return cur;
  const r = w.filter(Boolean).length / w.length;
  return r >= 0.8 ? Math.min(MAX_RUNG, cur + 1) : r <= 0.4 ? Math.max(MIN_RUNG, cur - 1) : cur;
}

/** Topic mastered at >=80% over the last 10 graded answers on rung 3-4. */
export function isMastered(recentHighRung: boolean[]): boolean {
  const w = recentHighRung.slice(0, 10);
  return w.length >= 10 && w.filter(Boolean).length / w.length >= 0.8;
}

/** Auto-quarantine: >=4 graded answers and <25% correct. */
export const shouldQuarantine = (n: number, ok: number) => n >= 4 && ok / n < 0.25;

export const normalize = (s: string) =>
  s.normalize("NFKC").toLowerCase().replace(/[“”"'.!?,;:]+/g, "").replace(/\s+/g, " ").trim();

export interface Response { choice?: number; text?: string }
/** true/false for auto-graded types, null for write_sentence (graded by Claude later). */
export function grade(q: Pick<Q, "type" | "answer" | "accepted" | "options">, r: Response): boolean | null {
  switch (q.type) {
    case "mcq":
      return Number.isInteger(r.choice) && r.choice === q.answer;
    case "cloze_typed":
    case "order_words": {
      const t = normalize(String(r.text ?? ""));
      return t.length > 0 && q.accepted.some((a) => normalize(a) === t);
    }
    default:
      return null;
  }
}

/** The answer shown after checking (string, never an index guess). */
export function keyText(q: Pick<Q, "type" | "answer" | "accepted" | "options">): string {
  if (q.type === "mcq") return q.answer != null ? q.options[q.answer] ?? "" : "";
  return q.accepted[0] ?? "";
}

/** Fixed assessment: up to `size` questions, equal per skill, rung mix ~1:2:1 (2|3|4), deterministic given rng. */
export function buildAssessment(bank: Q[], size = 20, rng: () => number = Math.random): number[] {
  const skills = [...new Set(bank.map((q) => q.skill))].sort();
  if (!skills.length) return [];
  const per = Math.max(1, Math.floor(size / skills.length));
  const pattern = [3, 2, 3, 4]; // repeating -> roughly 1:2:1
  const out: number[] = [];
  for (const s of skills) {
    const pool = bank.filter((q) => q.skill === s && q.type !== "write_sentence");
    const used = new Set<number>();
    for (let i = 0; i < per && used.size < pool.length; i++) {
      const target = pattern[i % pattern.length];
      const c = pool.filter((q) => !used.has(q.id))
        .map((q) => ({ q, k: Math.abs(q.level - target) + rng() * 0.5 })).sort((a, b) => a.k - b.k)[0];
      if (c) { used.add(c.q.id); out.push(c.q.id); }
    }
  }
  return out.slice(0, size);
}

/** Deterministic pick of n ids for a given key (e.g. ISO week), so the weekly sample is stable all week. */
export function sampleFor<T>(items: T[], key: string, n = 5): T[] {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const rng = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0), (h ^= h >>> 13), (h >>> 0) / 4294967296);
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

/** ISO week key like 2026-W48. */
export function isoWeek(ms: number): string {
  const d = new Date(ms);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const y = d.getUTCFullYear();
  const wk = 1 + Math.floor((d.getTime() - Date.UTC(y, 0, 1)) / (7 * DAY));
  return `${y}-W${String(wk).padStart(2, "0")}`;
}

/** days = distinct YYYY-MM-DD with activity; today = YYYY-MM-DD (same timezone). */
export function streakOf(days: string[], today: string): number {
  const set = new Set(days);
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  let cur = Date.parse(today + "T00:00:00Z");
  if (!set.has(today)) {
    cur -= DAY;
    if (!set.has(iso(cur))) return 0;
  }
  let n = 0;
  while (set.has(iso(cur))) { n++; cur -= DAY; }
  return n;
}

export interface Try { at: number; score: number; total: number; written: number }
/** One entry per attempt at each mission (topic), oldest first. Written answers are counted apart: they have no score. */
export function groupTries(rows: { topic_id: number; at: number | string; total: number; score: number; written: number }[], keep = 10): Map<number, Try[]> {
  const out = new Map<number, Try[]>();
  for (const r of rows) {
    const list = out.get(r.topic_id) ?? [];
    list.push({ at: Number(r.at), score: Number(r.score), total: Number(r.total), written: Number(r.written) });
    out.set(r.topic_id, list);
  }
  for (const [k, v] of out) out.set(k, v.sort((a, b) => a.at - b.at).slice(-keep));
  return out;
}
