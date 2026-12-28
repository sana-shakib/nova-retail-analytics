import type { View } from "./types";
export function health(v: View) {
  const total = v.products.reduce((s, p) => s + p.capital, 0);
  const risk = v.products.reduce((s, p) => s + p.risk, 0);
  if (!total || !v.retentionBase || !v.comparable || v.previous <= 0)
    return null;
  const parts = [
    40 * Math.max(0, Math.min(1, v.net / v.previous)),
    (30 * v.products.filter((p) => !p.buy).length) / v.products.length,
    20 * (1 - risk / total),
    (10 * v.engaged) / v.retentionBase,
  ];
  return { parts, score: Math.round(parts.reduce((a, b) => a + b, 0)) };
}
export function simulate(
  net: number,
  profit: number,
  discount: number,
  volume: number,
) {
  if (!(discount >= 0 && discount <= 100 && volume >= -100 && volume <= 1000))
    return null;
  return (profit - (net * discount) / 100) * (1 + volume / 100) - profit;
}
export const progress = (sales: number, target: number) =>
  target > 0 ? sales / target : null;
export const sample =
  "date,net_toman,cost_toman\n2026-03-01,550000,350000\n2026-03-02,420000,220000";
export function parseSales(text: string) {
  const rows = text
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/);
  if (rows.shift() !== sample.split("\n")[0]) throw 1;
  if (!rows.length) throw 2;
  let net = 0,
    cost = 0;
  rows.forEach((s, i) => {
    const [date, a, b] = s.split(",");
    if (
      !/^\d{4}-\d\d-\d\d,\d+,\d+$/.test(s) ||
      !Number.isFinite(Date.parse(date)) ||
      !new Date(date).toISOString().startsWith(date) ||
      !Number.isSafeInteger((net + Number(a)) * 10) ||
      !Number.isSafeInteger((cost + Number(b)) * 10)
    )
      throw i + 2;
    net += Number(a);
    cost += Number(b);
  });
  return { net: net * 10, profit: (net - cost) * 10 };
}

export function focus(v: View) {
  if (v.net <= 0) return 0;
  if (v.profit <= 0) return 1;
  if (v.comparable && v.previous > v.net && v.priorOrders > 0) {
    const volumeLoss =
      ((v.priorOrders - v.orders) * v.previous) / v.priorOrders;
    return volumeLoss * 2 >= v.previous - v.net ? 2 : 3;
  }
  if (v.comparable && v.profit < v.previousProfit) return 4;
  if (v.products.some((p) => p.expiry <= 30 && p.risk > 0)) return 5;
  return v.products.some((p) => p.buy > 0) ? 6 : 7;
}

export function scenario(
  net: number,
  profit: number,
  discount: number,
  volume: number,
) {
  const delta = simulate(net, profit, discount, volume);
  if (delta === null) return null;
  const unitBase = profit - (net * discount) / 100;
  return {
    delta,
    sales: net * (1 - discount / 100) * (1 + volume / 100),
    profit: profit + delta,
    uplift: unitBase > 0 ? profit / unitBase - 1 : null,
  };
}
