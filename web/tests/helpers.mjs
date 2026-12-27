import { test } from "node:test";
import assert from "node:assert/strict";
import { csv, money, search } from "../src/helpers.ts";
test("rial conversion", () => assert.equal(money(120), "۱۲ تومان"));
test("safe csv", () =>
  assert.equal(csv([[" =1", 'a"b', "@x"]]), '\uFEFF"\' =1","a""b","\'@x"'));
test("questions", () =>
  assert.equal(search("سود چقدر است؟", ["", "", "", "پاسخ"]), "پاسخ"));
import { growth, breakEven, parseAmount } from "../src/helpers.ts";
test("change in gross profit", () => {
  assert.equal(growth(115, 100), 0.15);
  assert.equal(growth(80, 100), -0.2);
  assert.equal(growth(100, 0), null);
});
test("new store monthly break-even in tomans", () => {
  assert.equal(breakEven(1000, 300, 5000, 5), 20000);
  assert.equal(breakEven(1000, 300, 5000, 30), null);
  assert.equal(breakEven(0, 0, 5000, 0), null);
});
test("accept Persian and Arabic amounts", () => {
  assert.equal(parseAmount("۵۰٬۰۰۰٬۰۰۰"), 50000000);
  assert.equal(parseAmount("٢٫٥"), 2.5);
  assert.ok(isNaN(parseAmount("")));
  assert.ok(isNaN(parseAmount("۱۲,۳۴")));
});
