import type { View } from "./types";
const sample = "date,net_toman,cost_toman";
export const ratio = (num: number, den: number) => (den > 0 ? num / den : null);
export function drivers(
  v: Pick<View, "orders" | "priorOrders" | "net" | "previous" | "comparable">,
) {
  if (!v.comparable || !v.priorOrders || !v.orders) return null;
  const volume = Math.round(
    ((v.orders - v.priorOrders) * v.previous) / v.priorOrders,
  );
  return [volume, v.net - v.previous - volume];
}
export const playbook = [
  "basket",
  "stock",
  "retention",
  "margin",
  "expiry",
  "conversion",
];
export function priority(v: View) {
  const items = v.products
    .filter((p) => p.net > 0)
    .sort((a, b) => a.profit / a.net - b.profit / b.net);
  const buy = v.products
    .filter((p) => p.buy > 0)
    .sort((a, b) => b.lost - a.lost);
  const exp = v.products
    .filter((p) => p.risk > 0 && p.expiry <= 30)
    .sort((a, b) => b.risk - a.risk);
  return {
    low: items[0],
    buy,
    exp,
    drop: v.comparable && v.previous > 0 && v.net <= 0.8 * v.previous,
  };
}
export const ledger =
  "date,invoice_id,buyer_id,product,units,gross_toman,discount_toman,refund_toman,cost_toman\n2026-03-01,101,A1,Serum,2,1000000,100000,0,700000\n2026-03-15,102,A1,Cream,2,800000,0,400000,280000";
export const detailed =
  "date,invoice_id,buyer_id,product,units,net_toman,cost_toman\n2026-03-01,101,A1,Serum,2,900000,700000\n2026-03-01,101,A1,Cream,1,400000,280000\n2026-05-10,102,A2,Cream,2,760000,550000\n2026-08-20,103,A3,Serum,1,450000,350000";
export type Total = { net: number; profit: number };
export type Local = Total & {
  bridge?: { gross: number; discount: number; refund: number };
  rows: number;
  start: string;
  end: string;
  items: (Total & { name: string; units: number })[];
  months: (Total & { month: string })[];
  groups: number[];
  orders: number | null;
};
export function localReport(raw: string): Local {
  if (raw.includes("�") || raw.includes("\0") || raw.length > 10000000) throw 1;
  const lines = raw
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/);
  const simple = lines[0] === sample.split("\n")[0];
  const bridge =
    lines[0] === ledger.split("\n")[0]
      ? { gross: 0, discount: 0, refund: 0 }
      : undefined;
  if (!simple && !bridge && lines[0] !== detailed.split("\n")[0]) throw 1;
  if (lines.length < 2) throw 2;
  const months = new Map<string, Local["months"][number]>();
  const docs = new Map<string, { buyer: string; day: string; net: number }>();
  const items = new Map<string, Local["items"][number]>();
  let start = "9999-12-31",
    end = "0000-01-01",
    net = 0,
    profit = 0;
  for (let i = 1; i < lines.length; i++) {
    const fields = lines[i].split(",").map((s) => s.trim());
    for (const k of simple
      ? [0, 1, 2]
      : bridge
        ? [0, 4, 5, 6, 7, 8]
        : [0, 4, 5, 6]) {
      if (fields[k])
        fields[k] = fields[k].replace(/[۰-۹٠-٩]/g, (d) =>
          String(d.charCodeAt(0) % 16),
        );
    }
    const [day, id, buyer, product, units] = fields;
    const a = bridge ? fields[5] : fields.at(-2)!,
      b = fields.at(-1)!;
    if (
      fields.length !== (simple ? 3 : bridge ? 9 : 7) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !Number.isFinite(Date.parse(day)) ||
      new Date(day).toISOString().slice(0, 10) !== day ||
      !(bridge ? [a, fields[6], fields[7], b] : [a, b]).every((x) =>
        /^\d{1,12}$/.test(x),
      )
    )
      throw i + 1;
    let sale = Number(a) * 10;
    if (bridge) {
      const discount = Number(fields[6]) * 10,
        refund = Number(fields[7]) * 10;
      bridge.gross += sale;
      bridge.discount += discount;
      bridge.refund += refund;
      sale -= discount + refund;
      if (sale < 0 || !Number.isSafeInteger(bridge.gross)) throw i + 1;
    }
    const gross = sale - Number(b) * 10;
    net += sale;
    profit += gross;
    if (!Number.isSafeInteger(net) || !Number.isSafeInteger(net - profit))
      throw i + 1;
    if (day < start) start = day;
    if (day > end) end = day;
    const month = day.slice(0, 7);
    const bucket = months.get(month) ?? { month, net: 0, profit: 0 };
    bucket.net += sale;
    bucket.profit += gross;
    months.set(month, bucket);
    if (simple) continue;
    if (
      ![id, buyer].every((x) => /^[\w-]{1,60}$/.test(x)) ||
      !product ||
      product.length > 100 ||
      !/^[1-9]\d{0,6}$/.test(units)
    )
      throw i + 1;
    const invoice = docs.get(id) ?? { buyer, day, net: 0 };
    if (invoice.buyer !== buyer || invoice.day !== day) throw i + 1;
    invoice.net += sale;
    docs.set(id, invoice);
    const item = items.get(product) ?? {
      name: product,
      units: 0,
      net: 0,
      profit: 0,
    };
    item.units += Number(units);
    item.net += sale;
    item.profit += gross;
    items.set(product, item);
  }
  const buyers = new Map<string, { count: number; age: number }>();
  let orders = 0;
  const cutoff = new Date(end);
  const month = cutoff.getUTCMonth();
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 2);
  if (cutoff.getUTCMonth() !== month) cutoff.setUTCDate(0);
  for (const invoice of docs.values()) {
    if (!invoice.net) continue;
    orders++;
    if (Date.parse(invoice.day) <= cutoff.getTime()) continue;
    const age = (Date.parse(end) - Date.parse(invoice.day)) / 86400000;
    const c = buyers.get(invoice.buyer) ?? { age, count: 0 };
    c.count++;
    c.age = Math.min(c.age, age);
    buyers.set(invoice.buyer, c);
  }
  const groups = simple ? [] : [0, 0, 0, 0];
  for (const { age, count } of buyers.values())
    groups[age >= 120 ? 2 : age >= 60 ? 1 : count >= 3 ? 0 : 3]++;
  return {
    bridge,
    start,
    end,
    months: [...months.values()].sort((a, b) => a.month.localeCompare(b.month)),
    rows: lines.length - 1,
    net,
    profit,
    items: [...items.values()].sort(
      (a, b) =>
        (a.net ? a.profit / a.net : Infinity) -
        (b.net ? b.profit / b.net : Infinity),
    ),
    groups,
    orders: simple ? null : orders,
  };
}
export function match(q: string, terms: string) {
  const query = q.toLowerCase().replace(/ي/g, "ی").replace(/ك/g, "ک");
  return terms
    .split("/")
    .findIndex((row) => row.split(" ").some((x) => query.includes(x)));
}

// Compare like weekdays; robust scale limits the impact of holiday spikes.
export function weekday(values: number[]) {
  if (values.length < 57) return null;
  const history = Array.from(
    { length: 8 },
    (_, i) => values[values.length - 1 - 7 * (i + 1)],
  );
  function median(a: number[]) {
    const sorted = [...a].sort((a, b) => a - b);
    return (sorted[3] + sorted[4]) / 2;
  }
  const typical = median(history),
    today = values[values.length - 1];
  const spread = 1.4826 * median(history.map((x) => Math.abs(x - typical)));
  if (typical <= 0) return null;
  return {
    typical,
    today,
    change: today / typical - 1,
    flag: today <= typical * 0.8 && typical - today > 3 * spread,
  };
}
