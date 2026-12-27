export const n = (v: number) =>
  v.toLocaleString("fa-IR", { maximumFractionDigits: 1 });
export const money = (v: number) => n(v / 10) + " تومان";
export function csv(rows: string[][]) {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map(
            (v) =>
              '"' +
              (/^\s*[=@+\-]|^[\t\r\n]/.test(v) ? "'" : "") +
              v.replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n")
  );
}
export const pages = [
  "امروز",
  "فروش و سود",
  "انبار",
  "مشتریان",
  "کمپین‌ها",
  "پیش‌بینی",
  "دستیار",
  "راهنما",
];
export function search(q: string, answers: string[]) {
  const terms = [
    "انقضا تاریخ فاسد",
    "کمبود سفارش اتمام تمام",
    "فروش درآمد",
    "سود",
    "مشتری ریزش",
    "پیش بینی آینده",
  ];
  const i = terms.findIndex((t) => t.split(" ").some((w) => q.includes(w)));
  return answers[i] ?? "پرسش را با واژه‌هایی مثل فروش، سود یا انقضا بنویسید.";
}
