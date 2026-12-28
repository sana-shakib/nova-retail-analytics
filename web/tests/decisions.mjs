import test from "node:test";
import assert from "node:assert/strict";
import {
  ratio,
  drivers,
  localReport,
  detailed,
  match,
  priority,
} from "../src/decisions.ts";
test("margin and sales change contributions", () => {
  assert.equal(ratio(40, 160), 0.25);
  assert.equal(ratio(1, 0), null);
  const v = {
    previous: 300,
    net: 480,
    orders: 4,
    priorOrders: 3,
    comparable: true,
  };
  assert.deepEqual(drivers(v), [100, 80]);
  assert.equal(drivers({ ...v, comparable: false }), null);
});
test("CSV totals, multi-line orders, inactivity, product profit and no retained IDs", () => {
  const r = localReport(detailed);
  assert.equal(r.net, 25100000);
  assert.equal(r.profit, 6300000);
  assert.equal(r.orders, 3);
  assert.equal(r.items[0].name, "Serum");
  assert.equal(r.items[0].units, 3);
  assert.deepEqual(r.groups, [0, 1, 1, 1]);
  assert.ok(!JSON.stringify(r).includes("A1"));
  assert.throws(() => localReport(detailed.replace("A1,Cream", "A5,Cream")));
  assert.throws(() => localReport(detailed.replace("900000", "=1")));
  assert.throws(() =>
    localReport(detailed.replace("2026-05-10", "2026-02-31")),
  );
  assert.equal(
    localReport("date,net_toman,cost_toman\n2026-01-01,120,125").profit,
    -50,
  );
});
test("alerts use only complete comparisons and actionable inventory", () => {
  const v = {
    net: 80,
    previous: 100,
    comparable: true,
    products: [
      { buy: 0, expiry: 31, risk: 2 },
      { buy: 6, expiry: 7, risk: 1 },
    ],
  };
  assert.equal(priority(v).drop, true);
  assert.equal(priority({ ...v, comparable: false }).drop, false);
  assert.equal(priority(v).buy.length, 1);
  assert.equal(priority(v).exp.length, 1);
  assert.equal(match("چرا ریزش", "فروش/ریزش"), 1);
});
import { weekday } from "../src/decisions.ts";
test("same weekday detects drops without a holiday spike bias", () => {
  const y = Array(57).fill(100);
  y[0] = 10000;
  y[56] = 80;
  assert.equal(weekday(y).typical, 100);
  assert.equal(weekday(y).flag, true);
  y[56] = 81;
  assert.equal(weekday(y).flag, false);
  assert.equal(weekday([1]), null);
  assert.equal(weekday(Array(57).fill(0)), null);
});
test("local month totals and margin", () => {
  assert.deepEqual(localReport(detailed).months[0], {
    month: "2026-03",
    net: 13000000,
    profit: 3200000,
  });
});
import { ledger } from "../src/decisions.ts";
test("gross ledger reconciles deductions once and rejects invalid imports", () => {
  const result = localReport(ledger.replace("1000000", "۱۰۰۰۰۰۰"));
  assert.deepEqual(result.bridge, {
    gross: 18000000,
    discount: 1000000,
    refund: 4000000,
  });
  assert.equal(result.net, 13000000);
  assert.equal(result.profit, 3200000);
  assert.equal(localReport(detailed).bridge, undefined);
  for (const invalid of ["800001", "-1", "=12", "1e4", ""])
    assert.throws(
      () => localReport(ledger.replace("400000", invalid)),
      (e) => e === 3,
    );
});
