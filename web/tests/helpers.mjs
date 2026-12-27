import { test } from "node:test";
import assert from "node:assert/strict";
import { csv, money, search } from "../src/helpers.ts";
test("rial conversion", () => assert.equal(money(120), "۱۲ تومان"));
test("safe csv", () =>
  assert.equal(csv([[" =1", 'a"b', "@x"]]), '\uFEFF"\' =1","a""b","\'@x"'));
test("questions", () =>
  assert.equal(search("سود چقدر است؟", ["", "", "", "پاسخ"]), "پاسخ"));
