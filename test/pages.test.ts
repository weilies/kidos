// Inline page scripts live inside TypeScript template literals, where a missed backslash breaks the whole page
// without failing tsc. Every <script> of every page must at least parse.
import assert from "node:assert/strict";
import { libraryHtml } from "../src/library";
import { kidAppHtml, parentDashboardHtml, parentLoginHtml, privacyHtml } from "../src/pages";

const pages: Record<string, string> = {
  kid: kidAppHtml(),
  login: parentLoginHtml("client-id"),
  privacy: privacyHtml(),
  dashboard: parentDashboardHtml({ family: "f", email: "e", kids: [], parents: [], sample: [], week: "w", flagged: [], avatars: ["a"],
    connector: null, tutor: { hasKey: true, on: true, limit: 1, chats: [] } }),
  library: libraryHtml({ subjects: [{ id: "bm", name: "BM" }], subject: "bm", year: 4, kids: [], materials: [], topics: [] }),
};

for (const [name, html] of Object.entries(pages)) {
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => new Function(m[1]), `${name} page script`);
}
console.log("ok - every inline page script parses");

// The PDF page-range pattern must reach the browser with its backslashes intact.
assert.ok(pages.library.includes("/^\\s*(\\d+)\\s*(?:-\\s*(\\d+))?\\s*$/"));
console.log("ok - library page keeps regex escapes");

// Library: every material and mission is tagged, own missions can be retagged, other-Tahun missions can be assigned, input is escaped.
const lib = libraryHtml({
  subjects: [{ id: "bm", name: "Bahasa Malaysia" }, { id: "math", name: "Matematik" }], subject: "bm", year: 4,
  kids: [{ id: "k1", name: "Aisha", year: 4 }, { id: "k2", name: "Bao <b>", year: 3 }],
  materials: [{ id: 7, title: "Unit <i>5</i>", status: "pending", summary: null, body: "", photos: 2 }],
  topics: [{ id: 9, title: "Misi X", mission: true, yours: true, assigned: ["k2"],
    tries: [{ kid: "Aisha", tries: [{ at: 1, score: 5, total: 8, written: 1 }, { at: 2, score: 7, total: 8, written: 1 }] }],
    questions: [{ id: 1, type: "mcq", level: 1, status: "approved", stem: "s", yours: true, key: "k" }] }],
});
assert.ok(lib.includes("Bahasa Malaysia · Tahun 4"), "material and mission carry a subject · Tahun tag");
assert.ok(lib.includes('data-tag="/api/parent/materials/7/tag"') && lib.includes('data-tag="/api/parent/topics/9/tag"'));
assert.ok(lib.includes('data-assign="/api/parent/missions/9/assign" data-kid="k2" checked'), "only kids of another Tahun get a checkbox, ticked when assigned");
assert.ok(!lib.includes('data-kid="k1"'));
assert.ok(lib.includes("#1: <b>5/8</b>") && lib.includes("#2: <b>7/8</b>") && lib.includes("2 attempts"), "every attempt is listed");
assert.ok(!lib.includes("<i>5</i>") && !lib.includes("Bao <b>"), "titles and names are escaped");
console.log("ok - library tags, retag, assign and attempt history");

import { kidReportHtml } from "../src/pages";
const rep = kidReportHtml({ kid: { id: "k", name: "A", year: 4, avatar: "x" }, subject: "bm", attempts: [], skills: [], levels: {}, weak: [], streak: 0, topics: [], subjects: [], written: [],
  missions: [{ title: "Misi <u>", year: 4, tries: [{ at: "2026-11-30T01:00:00Z", score: 3, total: 8, written: 0 }, { at: "2026-12-01T01:00:00Z", score: 8, total: 8, written: 0 }] }] });
assert.ok(rep.includes("#1: <b>3/8</b>") && rep.includes("#2: <b>8/8</b>") && rep.includes("Best 8/8 · 2 attempts") && !rep.includes("<u>"));
console.log("ok - parent report lists every mission attempt");
