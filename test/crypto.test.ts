import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createCrypto } from "../src/crypto.ts";

test("encrypts and decrypts values with authenticated encryption", async () => {
  const crypto = createCrypto(randomBytes(32).toString("base64"));
  const encrypted = crypto.encrypt("alice@example.com");
  assert.notEqual(encrypted, "alice@example.com");
  assert.equal(crypto.decrypt(encrypted), "alice@example.com");
  assert.throws(() => crypto.decrypt(`${encrypted.slice(0, -2)}aa`));
});

test("uses stable blind indexes without exposing the original value", () => {
  const crypto = createCrypto(randomBytes(32).toString("base64"));
  assert.equal(crypto.blindIndex("alice"), crypto.blindIndex("alice"));
  assert.notEqual(crypto.blindIndex("alice"), "alice");
});

test("hashes and verifies passwords", async () => {
  const crypto = createCrypto(randomBytes(32).toString("base64"));
  const hash = await crypto.hashPassword("a sufficiently long password");
  assert.equal(await crypto.verifyPassword("a sufficiently long password", hash), true);
  assert.equal(await crypto.verifyPassword("wrong password", hash), false);
});
