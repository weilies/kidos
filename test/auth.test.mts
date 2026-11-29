import assert from "node:assert/strict";
import { hashPin, isAllowedParent, lockRemaining, PIN_RE, sign, verify, LOCK_MS } from "../src/auth.ts";

const S = "test-secret-0123456789abcdef";
const t = async (name: string, fn: () => Promise<void> | void) => { await fn(); console.log("ok -", name); };

await t("cookie sign/verify roundtrip, kind and expiry enforced", async () => {
  const v = await sign({ t: "kid", kid: "k1", fam: "f1", exp: Date.now() + 1000 }, S);
  assert.equal((await verify(v, "kid", S))?.fam, "f1");
  assert.equal(await verify(v, "parent", S), null, "kid cookie is not a parent cookie");
  assert.equal(await verify(v, "kid", "other-secret-0123456789"), null);
  assert.equal(await verify(v, "kid", S, Date.now() + 5000), null, "expired");
});

await t("tampered payload rejected", async () => {
  const v = await sign({ t: "kid", kid: "k1", fam: "famA", exp: Date.now() + 1e6 }, S);
  const [, sig] = v.split(".");
  const forged = btoa(JSON.stringify({ t: "kid", kid: "k1", fam: "famB", exp: Date.now() + 1e6 })).replace(/=+$/, "") + "." + sig;
  assert.equal(await verify(forged, "kid", S), null);
  assert.equal(await verify("garbage", "kid", S), null);
  assert.equal(await verify("", "kid", S), null);
});

await t("short secret refused", async () => {
  await assert.rejects(() => sign({ t: "kid", kid: "k", fam: "f", exp: 1 }, "short"));
});

await t("PIN hashing: salted, verifiable", async () => {
  const { verifyPin } = await import("../src/auth.ts");
  const a = await hashPin("1234");
  const b = await hashPin("1234");
  assert.notEqual(a.salt, b.salt);
  assert.notEqual(a.hash, b.hash);
  assert.equal(await verifyPin("1234", a.salt, a.hash), true);
  assert.equal(await verifyPin("1235", a.salt, a.hash), false);
  assert.equal(await verifyPin("12a4", a.salt, a.hash), false);
});

await t("PIN format 4-6 digits", () => {
  for (const ok of ["1234", "12345", "123456"]) assert.ok(PIN_RE.test(ok));
  for (const bad of ["123", "1234567", "12a4", " 1234", ""]) assert.ok(!PIN_RE.test(bad));
});

await t("lockout: 5 tries in 15 min", () => {
  const now = 10_000_000;
  assert.equal(lockRemaining([now - 1000, now - 2000, now - 3000, now - 4000], now), 0);
  const five = [1, 2, 3, 4, 5].map((i) => now - i * 60_000);
  assert.equal(lockRemaining(five, now), LOCK_MS - 5 * 60_000);
  assert.equal(lockRemaining(five, now + LOCK_MS), 0, "unlocks after 15 min");
  assert.equal(lockRemaining([now - LOCK_MS - 1, ...five.slice(0, 4)], now), 0, "old failures don't count");
});

await t("lockout: 20 tries in 24 h", async () => {
  const { DAY_MS, normName } = await import("../src/auth.ts");
  const now = 1_000_000_000;
  const spread = Array.from({ length: 20 }, (_, i) => now - (i + 1) * 30 * 60_000); // one every 30 min
  assert.equal(lockRemaining(spread.slice(0, 19), now), 0);
  assert.equal(lockRemaining(spread, now), DAY_MS - 20 * 30 * 60_000);
  assert.equal(lockRemaining(spread, now + DAY_MS), 0);
  assert.equal(normName("  Ali   BIN abu "), "ali bin abu");
});

await t("allowed parent emails", () => {
  assert.ok(isAllowedParent("Mum@Gmail.com ", "dad@gmail.com, mum@gmail.com"));
  assert.ok(!isAllowedParent("kid@gmail.com", "dad@gmail.com"));
  assert.ok(!isAllowedParent("a@b.c", ""));
});
