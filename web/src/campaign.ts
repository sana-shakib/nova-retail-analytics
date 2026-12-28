export const costs = [
  "sendCost",
  "design",
  "influencer",
  "gifts",
  "other",
] as const;
export const counts = [
  "sent",
  "delivered",
  "clicks",
  "replies",
  "buyers",
  "control",
  "converted",
] as const;
export const moneyKeys = [...costs, "net", "gross"] as const;
export const fields = [
  "name",
  "text",
  "audience",
  "code",
  "start",
  "end",
  ...costs,
  ...counts.slice(0, 5),
  "net",
  "gross",
  "control",
  "converted",
] as const;
export type Campaign = Record<
  | (typeof moneyKeys)[number]
  | (typeof counts)[number]
  | "store"
  | "channel"
  | "style",
  number
> &
  Record<
    "id" | "name" | "text" | "audience" | "code" | "start" | "end",
    string
  >;
export function valid(c: Campaign) {
  const day = (s: string) =>
    typeof s === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s);
  return (
    !!c &&
    typeof c.id === "string" &&
    /^[a-f0-9-]{36}$/.test(c.id) &&
    Object.keys(c).length === fields.length + 4 &&
    [c.name, c.text, c.code, c.audience].every(
      (x) => typeof x === "string" && x.trim() && x.length <= 500,
    ) &&
    day(c.start) &&
    day(c.end) &&
    c.start <= c.end &&
    [...moneyKeys, ...counts, "store", "channel", "style"].every((k) => {
      const x = c[k as keyof Campaign];
      return (
        typeof x === "number" &&
        Number.isSafeInteger(x) &&
        Math.abs(x) <= 1e14 &&
        (k === "gross" || x >= 0)
      );
    }) &&
    c.store < 5 &&
    c.channel < 5 &&
    c.style < 4 &&
    c.gross <= c.net &&
    c.delivered <= c.sent &&
    Math.max(c.clicks, c.replies, c.buyers) <= c.delivered &&
    c.converted <= c.control
  );
}
export function measures(rows: Campaign[]) {
  const sum = (k: (typeof counts)[number] | (typeof moneyKeys)[number]) =>
    rows.reduce((s, c) => s + c[k], 0);
  const cost = costs.reduce((s, k) => s + sum(k), 0),
    buyers = sum("buyers"),
    d = sum("delivered");
  return {
    cost,
    buyers,
    net: sum("net"),
    gross: sum("gross"),
    response: d ? sum("replies") / d : null,
    cpa: buyers ? cost / buyers : null,
    roi: cost ? (sum("gross") - cost) / cost : null,
    effect:
      rows.length && rows.every((c) => c.control && c.delivered)
        ? rows.reduce(
            (s, c) => s + c.buyers - (c.converted / c.control) * c.delivered,
            0,
          )
        : null,
  };
}
export function winner(items: ReturnType<typeof measures>[], min: number) {
  if (!items.length || items.some((x) => x.buyers < min || x.roi == null))
    return -1;
  const best = Math.max(...items.map((x) => x.roi!));
  return items.filter((x) => x.roi === best).length === 1
    ? items.findIndex((x) => x.roi === best)
    : -1;
}
export function database(
  rows: Campaign[] = [],
  remove?: string,
): Promise<Campaign[]> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("nova-v3", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("campaigns", { keyPath: "id" });
    req.onerror = () => reject();
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction("campaigns", "readwrite"),
        store = tx.objectStore("campaigns");
      if (remove) store.delete(remove);
      for (const c of rows) store.put(c);
      const all = store.getAll();
      tx.oncomplete = () => {
        db.close();
        resolve(all.result);
      };
      tx.onabort = () => {
        db.close();
        reject();
      };
    };
  });
}
