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
  library: libraryHtml({ subjects: [{ id: "bm", name: "BM" }], subject: "bm", year: 4, materials: [], topics: [] }),
};

for (const [name, html] of Object.entries(pages)) {
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => new Function(m[1]), `${name} page script`);
}
console.log("ok - every inline page script parses");

// The PDF page-range pattern must reach the browser with its backslashes intact.
assert.ok(pages.library.includes("/^\\s*(\\d+)\\s*(?:-\\s*(\\d+))?\\s*$/"));
console.log("ok - library page keeps regex escapes");
