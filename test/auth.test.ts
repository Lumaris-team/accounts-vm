import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createAuthService } from "../src/auth.ts";

const service = (masterKey = randomBytes(32).toString("base64")) =>
  createAuthService({ query: async () => ({ rows: [] }) }, { masterKey });

test("an unknown address always receives the same decoy", async () => {
  const auth = service();
  const first = await auth.signIn({ email: "nobody@example.com" });
  assert.match(first.username, /^[a-z]+-[a-z]+-\d{3}$/);
  assert.deepEqual(await auth.signIn({ email: "nobody@example.com" }), first);
  assert.deepEqual(await auth.signIn({ email: " NOBODY@example.com " }), first);
});

test("different addresses do not all share one decoy", async () => {
  const auth = service();
  const names = new Set();
  for (let i = 0; i < 20; i++) names.add((await auth.signIn({ email: `user${i}@example.com` })).username);
  assert.ok(names.size > 1);
});
