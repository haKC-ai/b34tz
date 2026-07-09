import test from "node:test";
import assert from "node:assert/strict";
import { parseJson } from "../src/anthropic.js";

test("parses bare json", () => {
  assert.deepEqual(parseJson('{"a":1}'), { a: 1 });
});

test("strips markdown fences", () => {
  assert.deepEqual(parseJson('```json\n{"a":1}\n```'), { a: 1 });
});

test("slices preamble and trailing prose", () => {
  assert.deepEqual(parseJson('Here you go: {"a":{"b":2}} enjoy'), {
    a: { b: 2 },
  });
});

test("keeps nested braces intact", () => {
  const text = '{"groups":[{"group":"A"},{"group":"B"}]}';
  assert.deepEqual(parseJson(text), { groups: [{ group: "A" }, { group: "B" }] });
});

test("throws when no json object present", () => {
  assert.throws(() => parseJson("no json here"));
});

test("throws on truncated json", () => {
  assert.throws(() => parseJson('{"a": '));
});
