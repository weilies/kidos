import { SKILLS, type Question, type Skill } from "./questions";

export interface SkillStat { n: number; ok: number }
export interface LastSeen { correct: boolean; at: number }

const HOUR = 3600_000;
const DAY = 24 * HOUR;

/**
 * Builds one practice session.
 * - No history: diagnostic, 2 questions per skill (levels 1 and 2).
 * - Otherwise: up to 3 "retry" questions (missed before, not seen in last 20h),
 *   then remaining slots sampled by weakness (weak skills drawn more often),
 *   at each skill's current level, preferring unseen / not-recently-correct questions.
 */
export function pickSession(
  bank: Question[],
  stats: Map<Skill, SkillStat>,
  levels: Map<Skill, number>,
  last: Map<string, LastSeen>,
  now: number,
  size = 10,
  rng: () => number = Math.random,
): Question[] {
  const picked: Question[] = [];
  const has = (x: Question) => picked.includes(x);
  const shuffle = <T>(a: T[]): T[] => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  if (last.size === 0) {
    for (const s of SKILLS)
      for (const lv of [1, 2]) {
        const c = shuffle(bank.filter((x) => x.skill === s && x.level === lv && !has(x)));
        if (c[0]) picked.push(c[0]);
      }
    return shuffle(picked).slice(0, size);
  }

  const due = shuffle(
    bank.filter((x) => {
      const l = last.get(x.id);
      return l && !l.correct && now - l.at >= 20 * HOUR;
    }),
  ).slice(0, 3);
  picked.push(...due);

  while (picked.length < size) {
    const w = SKILLS.map((s) => {
      const st = stats.get(s);
      const acc = st && st.n >= 3 ? st.ok / st.n : 0.5;
      return 1.2 - acc; // 0.2 (mastered) .. 1.2 (all wrong)
    });
    let r = rng() * w.reduce((a, b) => a + b, 0);
    let si = 0;
    while (si < w.length - 1 && r > w[si]) r -= w[si++];
    const skill = SKILLS[si];
    const target = levels.get(skill) ?? 1;

    let pool = bank.filter((x) => x.skill === skill && !has(x));
    const fresh = pool.filter((x) => {
      const l = last.get(x.id);
      return !(l && l.correct && now - l.at < 3 * DAY);
    });
    if (fresh.length) pool = fresh;
    if (!pool.length) pool = bank.filter((x) => !has(x));
    if (!pool.length) break;

    const scored = pool.map((x) => ({ x, k: Math.abs(x.level - target) * 10 + (last.has(x.id) ? 1 : 0) + rng() * 0.5 }));
    scored.sort((a, b) => a.k - b.k);
    picked.push(scored[0].x);
  }
  return shuffle(picked);
}

/** Level moves up at >=80% (min 2 answered), down at <=40%. */
export function nextLevel(cur: number, n: number, ok: number): number {
  if (n < 2) return cur;
  const r = ok / n;
  return r >= 0.8 ? Math.min(3, cur + 1) : r <= 0.4 ? Math.max(1, cur - 1) : cur;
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
  while (set.has(iso(cur))) {
    n++;
    cur -= DAY;
  }
  return n;
}
