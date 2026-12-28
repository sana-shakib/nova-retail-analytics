import fa from "./fa.json" with { type: "json" };
export const n = (v: number) =>
  v.toLocaleString("fa-IR", { maximumFractionDigits: 1 });
export const money = (v: number) => n(v / 10) + " " + fa.currency;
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
export function search(q: string, answers: string[], lang = fa) {
  const terms = lang.faq.split("/");
  const i = terms.findIndex((t) =>
    t.split(" ").some((w) => q.toLowerCase().includes(w)),
  );
  return answers[i] ?? lang.retry;
}

export function growth(value: number, before: number) {
  return before > 0 ? (value - before) / before : null;
}
export function breakEven(
  net: number,
  profit: number,
  fixed: number,
  variablePct: number,
) {
  const contribution = profit / net - variablePct / 100;
  return net > 0 && fixed > 0 && variablePct >= 0 && contribution > 0
    ? Math.ceil(fixed / contribution)
    : null;
}
export function parseAmount(raw: string) {
  const normal = raw
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632))
    .replace(/٫/g, ".")
    .trim();
  if (!/^(?:\d+|\d{1,3}(?:[٬,]\d{3})+)(?:\.\d+)?$/.test(normal)) return NaN;
  const value = Number(normal.replace(/[٬,]/g, ""));
  return value <= Number.MAX_SAFE_INTEGER ? value : NaN;
}
