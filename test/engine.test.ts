import assert from "node:assert/strict";
import { cleanQuestion } from "../src/content";
import { MISSIONS } from "../scripts/missions";
import { groupTries, buildAssessment, grade, isMastered, isoWeek, nextRung, pickMission, pickSession, planTopics, sampleFor, shouldQuarantine, splitSentences, streakOf, type Q } from "../src/engine";

let seed = 42;
const rng = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const mk = (id: number, topic_id: number, level: number, type: Q["type"] = "mcq", skill = "S" + topic_id): Q =>
  ({ id, topic_id, skill, level, type, options: ["a", "b", "c", "d"], answer: 1, accepted: ["Saya makan nasi"] });
const t = (name: string, fn: () => void) => { fn(); console.log("ok -", name); };

t("planTopics: first non-mastered by sort is active, later locked", () => {
  const p = planTopics([{ id: 3, sort: 30 }, { id: 1, sort: 10 }, { id: 2, sort: 20 }], [{ topic_id: 1, status: "mastered", rung: 4 }]);
  assert.deepEqual(p.map((x) => [x.topic_id, x.status]), [[1, "mastered"], [2, "active"], [3, "locked"]]);
  assert.equal(p[1].rung, 2);
});

t("pickSession: ~70% active, ~30% review, no duplicates", () => {
  const bank = [...Array(20)].map((_, i) => mk(i + 1, 1, 3)).concat([...Array(20)].map((_, i) => mk(100 + i, 2, 2)), [...Array(20)].map((_, i) => mk(200 + i, 3, 2)));
  const plan = planTopics([{ id: 1, sort: 1 }, { id: 2, sort: 2 }, { id: 3, sort: 3 }], [{ topic_id: 1, status: "mastered", rung: 4 }]);
  const s = pickSession({ bank, plan, last: new Map(), now: 0, rng });
  assert.equal(s.length, 10);
  assert.equal(new Set(s.map((q) => q.id)).size, 10);
  assert.equal(s.filter((q) => q.topic_id === 2).length, 7);
  assert.equal(s.filter((q) => q.topic_id === 1).length, 3);
  assert.equal(s.filter((q) => q.topic_id === 3).length, 0, "locked topic not served");
});

t("pickSession: review skips mastered questions answered right recently", () => {
  const bank = [mk(1, 1, 3), mk(2, 1, 3), ...[...Array(15)].map((_, i) => mk(10 + i, 2, 2))];
  const plan = planTopics([{ id: 1, sort: 1 }, { id: 2, sort: 2 }], [{ topic_id: 1, status: "mastered", rung: 4 }]);
  const now = 100 * 864e5;
  const last = new Map([[1, { correct: true, at: now - 864e5 }], [2, { correct: false, at: now - 864e5 }]]);
  const s = pickSession({ bank, plan, last, now, rng });
  assert.ok(s.some((q) => q.id === 2) && !s.some((q) => q.id === 1));
});

t("pickSession: prefers active rung and >=30% output types from rung 2", () => {
  const bank = [...[1, 2, 3, 4].flatMap((lv) => [...Array(6)].map((_, i) => mk(lv * 100 + i, 1, lv))), ...[...Array(5)].map((_, i) => mk(900 + i, 1, 3, "cloze_typed"))];
  const plan = planTopics([{ id: 1, sort: 1 }], [{ topic_id: 1, status: "active", rung: 3 }]);
  const s = pickSession({ bank, plan, last: new Map(), now: 0, rng });
  assert.ok(s.filter((q) => q.type !== "mcq").length >= 3);
  assert.ok(s.every((q) => Math.abs(q.level - 3) <= 1));
});

t("pickSession: tops up when content is thin", () => {
  const s = pickSession({ bank: [mk(1, 1, 2), mk(2, 9, 4)], plan: planTopics([{ id: 1, sort: 1 }], []), last: new Map(), now: 0, rng });
  assert.equal(s.length, 2);
});

t("nextRung", () => {
  assert.equal(nextRung(2, [true, true, true, true]), 2, "needs 5");
  assert.equal(nextRung(2, [true, true, true, true, false]), 3);
  assert.equal(nextRung(2, [false, false, false, true, true]), 1);
  assert.equal(nextRung(4, Array(10).fill(true)), 4);
  assert.equal(nextRung(1, Array(10).fill(false)), 1);
  assert.equal(nextRung(3, [true, false, true, false, true, true]), 3);
});

t("isMastered: 8/10 on rung 3-4", () => {
  assert.equal(isMastered(Array(9).fill(true)), false);
  assert.equal(isMastered([...Array(8).fill(true), false, false]), true);
  assert.equal(isMastered([...Array(7).fill(true), false, false, false]), false);
});

t("shouldQuarantine: >=4 answers and <25%", () => {
  assert.equal(shouldQuarantine(3, 0), false);
  assert.equal(shouldQuarantine(4, 0), true);
  assert.equal(shouldQuarantine(4, 1), false);
  assert.equal(shouldQuarantine(8, 1), true);
});

t("grade: mcq, typed, order, free text", () => {
  const q = mk(1, 1, 2);
  assert.equal(grade(q, { choice: 1 }), true);
  assert.equal(grade(q, { choice: 0 }), false);
  assert.equal(grade(q, {}), false);
  assert.equal(grade({ ...q, type: "cloze_typed" }, { text: "  saya MAKAN nasi. " }), true);
  assert.equal(grade({ ...q, type: "cloze_typed" }, { text: "" }), false);
  assert.equal(grade({ ...q, type: "order_words" }, { text: "nasi makan saya" }), false);
  assert.equal(grade({ ...q, type: "write_sentence" }, { text: "apa-apa" }), null);
});

t("buildAssessment: stratified per skill, unique", () => {
  const bank = ["A", "B", "C", "D", "E"].flatMap((s, si) => [2, 2, 3, 3, 3, 4, 4].map((lv, i) => mk(si * 10 + i, si, lv, "mcq", s)));
  const ids = buildAssessment(bank, 20, rng);
  assert.equal(ids.length, 20);
  assert.equal(new Set(ids).size, 20);
  const per = new Map<string, number>();
  ids.forEach((id) => { const s = bank.find((q) => q.id === id)!.skill; per.set(s, (per.get(s) || 0) + 1); });
  assert.deepEqual([...per.values()], [4, 4, 4, 4, 4]);
});

t("sampleFor: stable per key, varies by key", () => {
  const xs = [...Array(50)].map((_, i) => i);
  assert.deepEqual(sampleFor(xs, "fam2026-W48"), sampleFor(xs, "fam2026-W48"));
  assert.notDeepEqual(sampleFor(xs, "fam2026-W48"), sampleFor(xs, "fam2026-W49"));
  assert.equal(sampleFor(xs, "k").length, 5);
});

t("isoWeek", () => {
  assert.equal(isoWeek(Date.parse("2026-11-29T00:00:00Z")), "2026-W48");
  assert.equal(isoWeek(Date.parse("2026-01-01T00:00:00Z")), "2026-W01");
  assert.equal(isoWeek(Date.parse("2027-01-01T00:00:00Z")), "2026-W53");
});

t("streakOf", () => {
  assert.equal(streakOf(["2026-11-29", "2026-11-28", "2026-11-26"], "2026-11-29"), 2);
  assert.equal(streakOf(["2026-11-28", "2026-11-27"], "2026-11-29"), 2);
  assert.equal(streakOf(["2026-11-26"], "2026-11-29"), 0);
});

t("pickMission: unseen then wrong first, easy to hard, writing last", () => {
  const bank = [mk(1, 1, 3), mk(2, 1, 1), mk(3, 1, 3, "write_sentence"), ...[...Array(12)].map((_, i) => mk(10 + i, 1, 2))];
  const last = new Map([[2, { correct: true, at: 0 }]]);
  const s = pickMission(bank, last, 10, rng);
  assert.equal(s.length, 10);
  assert.ok(!s.some((q) => q.id === 2), "already right comes after unseen");
  const all = pickMission(bank.slice(0, 3), new Map(), 10, rng);
  assert.deepEqual(all.map((q) => q.id), [2, 1, 3]);
});

t("cleanQuestion: accepts good questions, rejects bad keys", () => {
  const base = { level: 2, explanation: "x" };
  assert.ok("q" in cleanQuestion({ ...base, type: "mcq", stem: "a?", options: ["a", "b", "c", "d"], answer: 3 }));
  assert.ok("error" in cleanQuestion({ ...base, type: "mcq", stem: "a?", options: ["a", "b", "c", "d"], answer: 4 }));
  assert.ok("error" in cleanQuestion({ ...base, type: "mcq", stem: "a?", options: ["a", "a", "c", "d"], answer: 0 }));
  assert.ok("error" in cleanQuestion({ ...base, type: "mcq", stem: "a?", options: ["a", "b", "c", "d"] }));
  assert.ok("error" in cleanQuestion({ ...base, type: "cloze_typed", stem: "no blank", accepted: ["x"] }));
  assert.ok("error" in cleanQuestion({ ...base, type: "order_words", stem: "s", options: ["Saya", "makan", "nasi"], accepted: ["Saya makan roti"] }));
  assert.ok("q" in cleanQuestion({ ...base, type: "order_words", stem: "s", options: ["Saya", "makan", "nasi"], accepted: ["Saya makan nasi."] }));
  assert.ok("error" in cleanQuestion({ ...base, type: "write_sentence", stem: "s", level: 5 }));
  assert.ok("error" in cleanQuestion(null));
});

t("starter missions all pass validation and their first answer grades correct", () => {
  for (const m of MISSIONS) for (const raw of m.questions) {
    const c = cleanQuestion(raw);
    assert.ok("q" in c, m.key + " " + raw.stem);
    if (c.q.type === "mcq") assert.equal(grade(c.q, { choice: c.q.answer! }), true);
    else if (c.q.type !== "write_sentence") assert.equal(grade(c.q, { text: c.q.accepted[0] }), true);
  }
});

t("splitSentences: one line per sentence, not at numbers, decimals or titles", () => {
  assert.deepEqual(splitSentences("Kirby gembira. Dia menang! Betulkah?\n\nYa."), ["Kirby gembira.", "Dia menang!", "Betulkah?", "Ya."]);
  assert.deepEqual(splitSentences("1. Baca petikan.\n2. Cari ayat."), ["1. Baca petikan.", "2. Cari ayat."]);
  assert.deepEqual(splitSentences("En. Ali berlari 3.5 km. Dia penat."), ["En. Ali berlari 3.5 km.", "Dia penat."]);
  assert.deepEqual(splitSentences("他很高兴。我们走吧！"), ["他很高兴。", "我们走吧！"]);
  assert.deepEqual(splitSentences("Dia berkata, “Mari!” Kami ikut."), ["Dia berkata, “Mari!”", "Kami ikut."]);
  assert.deepEqual(splitSentences("tiada noktah"), ["tiada noktah"]);
  assert.deepEqual(splitSentences(""), []);
});

// Mission history: one entry per attempt, oldest first, grouped per topic, capped to the latest `keep`.
{
  const g = groupTries([
    { topic_id: 1, at: 300, total: 8, score: 8, written: 0 }, { topic_id: 1, at: 100, total: 8, score: 4, written: 1 },
    { topic_id: 2, at: 200, total: 5, score: 5, written: 0 }, { topic_id: 1, at: 200, total: 8, score: 6, written: 1 }]);
  assert.deepEqual(g.get(1)!.map((t) => t.score), [4, 6, 8]);
  assert.equal(g.get(2)!.length, 1);
  assert.deepEqual(groupTries([1, 2, 3, 4].map((n) => ({ topic_id: 1, at: n, total: 8, score: n, written: 0 })), 2).get(1)!.map((t) => t.score), [3, 4]);
  console.log("ok - groupTries keeps every attempt per mission");
}
