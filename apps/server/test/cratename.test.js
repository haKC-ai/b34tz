import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  CRATE_FILE_RE,
  crateFileName,
  resolveCrateFile,
  slugify,
} from "../src/cratename.js";

const DIR = path.join(process.cwd(), "crate");

test("valid crate filename resolves inside crate dir", () => {
  const abs = resolveCrateFile(DIR, "20260709-midnight-wobble.json");
  assert.ok(abs);
  assert.ok(abs.startsWith(DIR + path.sep));
});

test("path traversal is rejected", () => {
  assert.equal(resolveCrateFile(DIR, "../evil.json"), null);
  assert.equal(resolveCrateFile(DIR, "..%2fevil.json"), null);
  assert.equal(resolveCrateFile(DIR, "a/b.json"), null);
  assert.equal(resolveCrateFile(DIR, "..\\evil.json"), null);
});

test("filename charset and extension are enforced", () => {
  assert.equal(resolveCrateFile(DIR, "Evil.json"), null);
  assert.equal(resolveCrateFile(DIR, "evil.txt"), null);
  assert.equal(resolveCrateFile(DIR, "evil.json.bak"), null);
  assert.equal(resolveCrateFile(DIR, "ev il.json"), null);
  assert.equal(resolveCrateFile(DIR, ".json"), null);
  assert.equal(resolveCrateFile(DIR, ""), null);
  assert.equal(resolveCrateFile(DIR, undefined), null);
});

test("generated crate filenames match the allowed pattern", () => {
  const name = crateFileName(new Date(2026, 6, 9), "Midnight Wobble!!");
  assert.equal(name, "20260709-midnight-wobble.json");
  assert.ok(CRATE_FILE_RE.test(name));
});

test("slugify falls back and trims", () => {
  assert.equal(slugify("!!!"), "untitled");
  assert.equal(slugify("  Trap House  "), "trap-house");
  assert.ok(slugify("x".repeat(200)).length <= 60);
});
