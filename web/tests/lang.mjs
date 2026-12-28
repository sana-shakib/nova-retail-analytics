import test from "node:test";
import assert from "node:assert/strict";
import fa from "../src/fa.json" with { type: "json" };
import en from "../src/en.json" with { type: "json" };
test("language parity", () => {
  assert.deepEqual(Object.keys(fa).sort(), Object.keys(en).sort());
  for (const k in fa) {
    assert.ok(fa[k] && en[k]);
    assert.equal(fa[k].split("/").length, en[k].split("/").length, k);
  }
});
