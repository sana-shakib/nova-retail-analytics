import fa from "./fa.json" with { type: "json" };
import en from "./en.json" with { type: "json" };
export function read(k: string) {
  try {
    return localStorage.getItem("nova3-" + k);
  } catch {
    return null;
  }
}
export const english = read("language") === "en";
export const t: typeof fa = english ? en : fa;
export function save(k: string, value: string) {
  try {
    localStorage.setItem("nova3-" + k, value);
    return true;
  } catch {
    alert(t.failed);
    return false;
  }
}
export const locale = english ? "en-US" : "fa-IR";
export const n = (x: number | null) =>
  x == null || !Number.isFinite(x)
    ? t.empty
    : x.toLocaleString(locale, { maximumFractionDigits: 1 });
export const pct = (x: number | null) =>
  x == null ? t.empty : n(x * 100) + (english ? "%" : "٪");
export const date = (s: string) =>
  new Date(s).toLocaleDateString(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  });
export const exact = (r: number) => n(r / 10) + " " + t.currency;
export function short(r: number) {
  const i = Math.min(3, Math.floor(Math.log10(Math.abs(r) / 10) / 3));
  return i >= 1
    ? n(r / 10 / 1000 ** i) + " " + t.scale.split("/")[i - 1] + " " + t.currency
    : exact(r);
}
document.documentElement.dir = english ? "ltr" : "rtl";
document.documentElement.lang = english ? "en" : "fa";
export const pages = t.pages.split("/");
