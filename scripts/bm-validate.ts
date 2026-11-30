// Validate BM missions, then emit a blind copy (no keys) for independent solving and the SQL to insert them.
// usage: npx tsx scripts/bm-validate.ts check | blind <out.json> | sql <family_id> <out.sql>
import { writeFileSync } from "node:fs";
import { cleanQuestion } from "../src/content";
import { normalize } from "../src/engine";
import { BM_MISSIONS } from "./bm-curriculum";

const errors: string[] = []; const seen = new Set<string>();
// Reviewed by hand: the "answer in stem" rule is a heuristic; these are legitimate by design.
const EXEMPT: Record<string, string> = {
  "T4 imbuhan-awalan-akhiran-apitan Q1": "root word is part of the derived word (kata dasar question)",
  "T5 pemeri-penguat-bantu Q3": "asks to identify a word inside the quoted sentence",
  "T5 ayat-aktif-pasif-songsang Q6": "transformation item: subject is given, the skill is where it goes",
};
const err = (m: string, msg: string) => { if (!(m in EXEMPT)) errors.push(`${m}: ${msg}`); };
for (const m of BM_MISSIONS) {
  const tag = `T${m.year} ${m.slug}`;
  if (m.questions.length < 8) err(tag, "fewer than 8 questions");
  const nonMcq = m.questions.filter((q) => q.type !== "mcq").length;
  if (nonMcq / m.questions.length < 0.3) err(tag, `only ${nonMcq} non-mcq (need >=30%)`);
  if (!m.questions.some((q) => q.type === "write_sentence")) err(tag, "no write_sentence");
  const pos = m.questions.filter((q) => q.type === "mcq").map((q) => q.answer);
  if (new Set(pos).size < 3) err(tag, `correct option position not varied: ${pos}`);
  m.questions.forEach((raw, i) => {
    const q = `${tag} Q${i + 1}`;
    const c = cleanQuestion(raw);
    if ("error" in c) return err(q, c.error);
    const x = c.q;
    const k = normalize(x.stem) + JSON.stringify(x.options);
    if (seen.has(k)) err(q, "duplicate question");
    seen.add(k);
    if (x.type === "mcq") {
      const right = x.options[x.answer!];
      const stemN = normalize(x.stem);
      // the answer must not already be given away in the stem
      if (normalize(right).length > 3 && stemN.includes(normalize(right))) err(q, `answer "${right}" appears in the stem`);
    }
    if (x.type === "cloze_typed") {
      for (const a of x.accepted) if (normalize(x.stem).includes(normalize(a)) && normalize(a).length > 3 && !x.stem.includes("Pilih")) err(q, `accepted "${a}" appears in the stem`);
    }
    if (x.type === "order_words") {
      const tiles = x.options.map(normalize);
      if (new Set(tiles).size !== tiles.length) err(q, "duplicate tiles");
      if (new Set(x.accepted.map(normalize)).size !== x.accepted.length) err(q, "duplicate accepted sentences");
    }
    if (!/[a-z]/i.test(x.explanation)) err(q, "explanation empty");
  });
}
const cmd = process.argv[2];
if (cmd === "check" || errors.length) {
  const total = BM_MISSIONS.reduce((n, m) => n + m.questions.length, 0);
  console.log(errors.length ? errors.join("\n") : `OK: ${BM_MISSIONS.length} missions, ${total} questions pass structural checks`);
  if (errors.length) process.exit(1);
}
if (cmd === "blind") {
  const out = BM_MISSIONS.flatMap((m) => m.questions.map((q, i) => ({
    id: `T${m.year}-${m.slug}-${i + 1}`, type: q.type, stem: q.stem, hint: q.hint ?? null,
    options: q.type === "mcq" ? q.options : q.type === "order_words" ? q.options : undefined })));
  writeFileSync(process.argv[3], JSON.stringify(out, null, 1)); console.log(`wrote ${out.length} blind questions`);
}
if (cmd === "keys") {
  const out: Record<string, string[]> = {};
  for (const m of BM_MISSIONS) m.questions.forEach((q, i) => { out[`T${m.year}-${m.slug}-${i + 1}`] = q.type === "mcq" ? [q.options![q.answer!]] : q.accepted ?? []; });
  writeFileSync(process.argv[3], JSON.stringify(out, null, 1)); console.log("wrote keys");
}
if (cmd === "sql") {
  const fam = process.argv[3];
  if (!/^[0-9a-f-]{36}$/.test(fam)) throw new Error("family id");
  const e = (s: string | null | undefined) => (s == null ? "NULL" : `'${s.replace(/'/g, "''")}'`);
  const j = (v: unknown) => `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  let sql = "";
  for (const m of BM_MISSIONS) {
    const code = `fam-bm-t${m.year}-${m.slug}`;
    sql += `WITH t AS (INSERT INTO topics (subject_id, year, code, title, skill, sort, source, family_id)
  VALUES ('bm', ${m.year}, ${e(code)}, ${e(m.title)}, ${e(m.skill)}, 1000, 'mission', '${fam}')
  ON CONFLICT (subject_id, year, code) DO NOTHING RETURNING id),
l AS (INSERT INTO lessons (topic_id, body_md, worked) SELECT id, ${e(m.lesson)}, ${j(m.worked)} FROM t RETURNING topic_id)
INSERT INTO questions (subject_id, topic_id, skill, year, level, type, stem, passage, hint, options, answer, accepted, explanation, status, source, family_id, approved_at)
SELECT 'bm', t.id, ${e(m.skill)}, ${m.year}, v.level, v.type, v.stem, NULL, v.hint, v.options, v.answer, v.accepted, v.expl, 'approved', 'claude', '${fam}', now()
FROM t, (VALUES\n${m.questions.map((q) => { const c = (cleanQuestion(q) as any).q;
  return `  (${c.level}, ${e(c.type)}, ${e(c.stem)}, ${e(c.hint)}, ${j(c.options)}, ${c.answer ?? "NULL::int"}, ${j(c.accepted)}, ${e(c.explanation)})`; }).join(",\n")}
) AS v(level, type, stem, hint, options, answer, accepted, expl);\n`;
  }
  writeFileSync(process.argv[4], sql); console.log(`wrote ${sql.length} bytes of SQL`);
}
