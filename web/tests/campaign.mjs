import test from "node:test";
import assert from "node:assert/strict";
import { measures, valid, winner } from "../src/campaign.ts";
const c = {
  id: crypto.randomUUID(),
  name: "x",
  text: "a",
  audience: "b",
  code: "d",
  store: 1,
  channel: 0,
  style: 2,
  start: "2026-01-01",
  end: "2026-01-02",
  sent: 110,
  delivered: 100,
  clicks: 50,
  replies: 20,
  buyers: 40,
  net: 200,
  gross: 60,
  sendCost: 10,
  design: 10,
  influencer: 10,
  gifts: 5,
  other: 5,
  control: 50,
  converted: 10,
};
test("cost excludes discounts, response, CPA, ROI and lift", () =>
  assert.deepEqual(measures([c]), {
    cost: 40,
    buyers: 40,
    net: 200,
    gross: 60,
    response: 0.2,
    cpa: 1,
    roi: 0.5,
    effect: 20,
  }));
test("denominators and controls", () => {
  for (const k of ["response", "cpa", "roi", "effect"])
    assert.equal(measures([])[k], null);
  assert.equal(measures([{ ...c, control: 0 }]).effect, null);
});
test("sample rules and validation", () => {
  assert.ok(valid(c));
  for (const bad of [
    { buyers: 101 },
    { store: 9 },
    { end: "2025-02-29" },
    { gross: NaN },
    { other: -1 },
    { name: "" },
  ])
    assert.ok(!valid({ ...c, ...bad }));
  const a = measures([c]);
  assert.equal(winner([a, { ...a, roi: 0 }], 30), 0);
  assert.equal(winner([a], 41), -1);
});
