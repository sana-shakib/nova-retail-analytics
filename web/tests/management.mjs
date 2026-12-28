import test from "node:test";
import assert from "node:assert/strict";
import {
  health,
  simulate,
  progress,
  parseSales,
  sample,
} from "../src/management.ts";
test("health weights and caps", () => {
  const v = {
    net: 200,
    previous: 100,
    products: [
      { capital: 100, risk: 50, buy: 3 },
      { capital: 100, risk: 0, buy: 0 },
    ],
    retentionBase: 2,
    engaged: 1,
    comparable: true,
  };
  assert.deepEqual(health(v), { parts: [40, 15, 15, 5], score: 75 });
  assert.equal(health({ ...v, previous: 0 }), null);
});
test("target and discount", () => {
  assert.equal(progress(5, 10), 0.5);
  assert.equal(progress(5, 0), null);
  assert.equal(simulate(100, 30, 10, 50), 0);
  assert.equal(simulate(100, 30, 101, 0), null);
});
test("local sales import validates rows and units", () => {
  assert.deepEqual(parseSales(sample), { net: 9700000, profit: 4000000 });
  for (const x of [
    "=1",
    "2026-02-30,1,2",
    "2026-01-01,=1,2",
    "2026-01-01,1,2,3",
  ])
    assert.throws(() => parseSales(sample + "\n" + x));
});
