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
test("real locale switches direction, amounts and calendars", async () => {
  globalThis.document = { documentElement: {} };
  for (const lang of ["fa", "en"]) {
    globalThis.localStorage = { getItem: () => lang };
    const { date, exact, t } = await import("../src/i18n.ts?" + lang);
    const rtl = lang === "fa";
    assert.equal(document.documentElement.dir, rtl ? "rtl" : "ltr");
    assert.equal(document.documentElement.lang, lang);
    assert.match(date("2026-04-04"), rtl ? /۱۴۰۵/ : /2026/);
    assert.equal(exact(500), rtl ? "۵۰ تومان" : "50 Toman");
    assert.equal(
      new Set([t.sales, t.grossSales, t.profit, t.netProfit]).size,
      4,
    );
    assert.equal(t.focus.split("/").length, 8);
  }
});
