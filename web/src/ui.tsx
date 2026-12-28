import { csv } from "./helpers";
const paths = [
  "M3 11 12 3l9 8v10h-6v-7H9v7H3Z",
  "M3 20h18M5 16v-5m6 5V4m6 12V8",
  "M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10",
  "M15 21v-2a6 6 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-3q7 4 0 8m1 3q4 1 3 6",
  "M3 9h5l12-6v16L8 14H3Zm4 5 2 7h3l-2-6",
  "M3 19l7-9 4 4 7-10m-7 0h7v7",
  "M3 4h18v13H9l-6 4ZM7 9h10m-10 4h5",
  "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 17v-6m0-4v.5",
  "M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z",
  "M12 3 2 21h20ZM12 10v4m0 3v.2",
  "M3 21V5l10-2v18M1 21h22m-10-12h8v12M7 8h2m-2 4h2m-2 4h2m8-3v1m0 3v1",
  "M3 10V5h18v5M3 10v11h18V10M7 3v4m10-4v4M3 10h18M8 15h.1m4 0h.1m4 0h.1",
  "M4 20v-9h16v9H4ZM2 9l2-6h16l2 6q-2.5 4-5 0-2.5 4-5 0-2.5 4-5 0-2.5 4-5 0M9 20v-5h6v5",
  "M5 10l7 7 7-7",
  "M20 6H5a2 2 0 0 1 0-4h13v4M3 4v15q0 2 2 2h15V6m1 5h-6v5h6z",
  "M3 7l4-4h10l4 4v14H3ZM3 7h18M8 11a4 4 0 0 0 8 0",
  "M4 6h16M4 12h16M4 18h16",
  "M5 12h14M5 12l6-6m-6 6 6 6",
  "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2",
  "M4 17l6-6 4 4 6-9m-6 0h6v6",
  "M4 7l6 6 4-4 6 9m-6 0h6v-6",
  "M5 12h.1M12 12h.1M19 12h.1",
  "M8 4h8v3H8ZM6 5H4v16h16V5h-2M8 13l3 3 5-6",
  "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0",
];
export function Icon({ i }: { i: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[i]} />
    </svg>
  );
}
import { useState } from "react";
import { t, n, exact, short } from "./i18n";
export function Money({ r }: { r: number }) {
  const [full, toggle] = useState(false);
  return (
    <button className="money" title={exact(r)} onClick={() => toggle(!full)}>
      {full ? exact(r) : short(r)}
    </button>
  );
}
export function download(name: string, content: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function Table({
  title,
  cols,
  rows,
}: {
  title: string;
  cols: string[];
  rows: (string | number)[][];
}) {
  const [q, Q] = useState(""),
    [page, P] = useState(0);
  const list = rows.filter((row) =>
    row
      .map((v) => (typeof v === "number" ? exact(v) : v))
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  const last = Math.max(0, Math.ceil(list.length / 8) - 1),
    p = Math.min(page, last);
  return (
    <section>
      <header>
        <h2>{title}</h2>
        <input
          placeholder={t.search}
          aria-label={t.search}
          value={q}
          onChange={(e) => {
            Q(e.target.value);
            P(0);
          }}
        />
        <button
          onClick={() =>
            download(
              title + ".csv",
              csv([
                cols,
                ...list.map((row) =>
                  row.map((x) => (typeof x === "number" ? exact(x) : x)),
                ),
              ]),
            )
          }
        >
          <Icon i={18} /> CSV
        </button>
      </header>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {cols.map((c, i) => (
                <th key={i}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.slice(p * 8, p * 8 + 8).map((row, i) => (
              <tr key={i}>
                {row.map((v, j) => (
                  <td key={j}>
                    {typeof v === "number" ? <Money key={v} r={v} /> : v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!list.length
        ? t.empty
        : last > 0 && (
            <header>
              <button disabled={!p} onClick={() => P(p - 1)}>
                {t.back}
              </button>
              {n(p + 1)} / {n(last + 1)}
              <button disabled={p === last} onClick={() => P(p + 1)}>
                {t.next}
              </button>
            </header>
          )}
    </section>
  );
}
