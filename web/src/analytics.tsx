import { Center } from "./Center";
import { useState } from "react";
import { t, n, pct, exact, english, date, pages } from "./i18n";
import { Table, Money } from "./ui";
import { search, breakEven, parseAmount, growth } from "./helpers";
import type { Data, View } from "./types";
export type Props = { data: Data; v: View };
export function label(data: Data, s: string): string {
  if (!english) return s.replace(/\d+/g, (x) => n(+x));
  if (s.includes(" ← "))
    return s
      .split(" ← ")
      .map((x) => label(data, x))
      .join(" → ");
  return data.en[s] ?? s.replace(/^مشتری /, t.clients.split("/")[0] + " ");
}
export function Figures({ v }: { v: View }) {
  return (
    <div className="grid">
      {[t.sales, t.profit, t.stock, t.repeat].map((s, i) => (
        <section key={s}>
          <small>{s}</small>
          <strong>
            {i === 3 ? (
              pct(v.repeat)
            ) : (
              <Money
                r={
                  [
                    v.net,
                    v.profit,
                    v.products.reduce((a, p) => a + p.capital, 0),
                  ][i]
                }
              />
            )}
          </strong>
          <small>{t.notes.split("/")[i]}</small>
        </section>
      ))}
    </div>
  );
}
export function Trend({ v, data }: Props) {
  const [profit, set] = useState(false),
    [at, A] = useState(v.period - 1);
  const rows = profit
    ? [v.profitTrend, v.previousProfitTrend]
    : [v.trend, v.previousTrend];
  const lo = Math.min(0, ...rows.flat()),
    hi = Math.max(1, ...rows.flat()),
    x = (i: number) =>
      10 + (580 * (english ? i : v.period - 1 - i)) / (v.period - 1),
    y = (z: number) => 155 - (140 * (z - lo)) / (hi - lo);
  return (
    <section>
      <header>
        <h2>{t.trend}</h2>
        {[t.sales, t.profit].map((s, i) => (
          <button
            key={i}
            aria-pressed={profit === !!i}
            onClick={() => set(!!i)}
          >
            {s}
          </button>
        ))}
      </header>
      <svg
        className="chart"
        viewBox="0 0 600 170"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect(),
            r = (e.clientX - box.left) / box.width;
          A(Math.round((english ? r : 1 - r) * (v.period - 1)));
        }}
      >
        {[15, 50, 85, 120, 155].map((h) => (
          <path key={h} d={"M10 " + h + "h580"} stroke="var(--line)" />
        ))}
        {rows.map((row, j) => (
          <polyline
            key={j}
            points={row.map((z, i) => x(i) + "," + y(z)).join(" ")}
            stroke={j ? "var(--muted)" : "var(--accent)"}
            strokeWidth={j ? 1.5 : 3}
            strokeDasharray={j ? "5 5" : ""}
            fill="none"
          />
        ))}
        <circle r="5" cx={x(at)} cy={y(rows[0][at])} fill="var(--accent)" />
      </svg>
      <header>
        {date(
          new Date(
            Date.parse(data.end) - (v.period - 1 - at) * 86400000,
          ).toISOString(),
        )}
        {t.current}
        <Money r={rows[0][at]} />
        {t.before}
        <Money r={rows[1][at]} />
      </header>
      <input
        className="range"
        type="range"
        aria-label={t.day}
        min={0}
        max={v.period - 1}
        value={at}
        onChange={(e) => A(+e.target.value)}
      />
    </section>
  );
}
export function Reports({ data, v, page }: Props & { page: number }) {
  const l = (s: string) => label(data, s),
    yn = (b: boolean) => (b ? t.yes : t.no),
    f = v.forecast;
  const [fixed, F] = useState(""),
    [variable, V] = useState(""),
    [q, Q] = useState("");
  const even = breakEven(
    v.net,
    v.profit,
    parseAmount(fixed),
    parseAmount(variable),
  );
  const network = Object.values(data.views).filter((x) => x.period === 30);
  const movement = [...v.products].sort(
    (a, b) => Math.abs(b.net - b.previous) - Math.abs(a.net - a.previous),
  )[0];
  const stores = Object.values(data.views)
    .filter((x) => x.period === v.period)
    .sort((a, b) => b.profit - a.profit);
  const branches = (
    <Table
      title={t.branch}
      cols={[t.branch, t.sales, t.profit, t.before + " · " + t.profit, "%"]}
      rows={stores.map((x) => [
        l(x.branch),
        x.net,
        x.profit,
        x.previousProfit,
        pct(growth(x.profit, x.previousProfit)),
      ])}
    />
  );
  const [category, C] = useState(""),
    [brand, B] = useState("");
  const options = v.products.filter(
    (p) => !category || p.category === category,
  );
  const filtered = options.filter((p) => !brand || p.brand === brand);
  const filters = (
    <header>
      {(
        [
          ["category", category, C, v.products],
          ["brand", brand, B, options],
        ] as const
      ).map(([k, value, set, items]) => (
        <label key={k}>
          {t[k]}
          <select
            value={value}
            onChange={(e) => {
              set(e.target.value);
              if (k === "category") B("");
            }}
          >
            <option value="">{t.every}</option>
            {[...new Set(items.map((p) => p[k]))].map((x) => (
              <option key={x} value={x}>
                {l(x)}
              </option>
            ))}
          </select>
        </label>
      ))}
    </header>
  );
  const products = filtered.map((p) => [l(p.name), l(p.category), p.brand]);
  const headers = [t.product, t.category, t.brand];
  switch (page) {
    case 1:
      return (
        <>
          <Figures v={v} />
          <Trend v={v} data={data} />
          {movement && (
            <section>
              {t.cause} · {l(movement.name)}{" "}
              <Money r={movement.net - movement.previous} />
            </section>
          )}
          {branches}
          {filters}
          <Table
            title={t.product}
            cols={[...headers, t.sales, t.before, t.profit]}
            rows={filtered.map((p, i) => [
              ...products[i],
              p.net,
              p.previous,
              p.profit,
            ])}
          />
        </>
      );
    case 2:
      return (
        <>
          {filters}
          <Table
            title={pages[2]}
            cols={[
              ...headers,
              ...t.inventory.split("/"),
              t.stock,
              t.risk,
              t.lost,
            ]}
            rows={filtered.map((p, i) => [
              ...products[i],
              ...[p.units, p.days, p.point, p.buy, p.pending, p.expiry].map(n),
              yn(p.idle),
              p.capital,
              p.risk,
              p.lost,
            ])}
          />
          <Table
            title={t.order}
            cols={[
              t.product,
              t.inventory.split("/")[3],
              ...t.supply.split("/"),
            ]}
            rows={filtered.map((p) => [
              l(p.name),
              n(p.buy),
              l(p.supplier),
              n(p.lead),
              n(p.delay),
              p.transfer ? l(p.from) : "–",
              n(p.transfer),
            ])}
          />
        </>
      );
    case 3:
      return (
        <>
          <section>{t.message}</section>
          <Table
            title={pages[3]}
            cols={[...t.clients.split("/"), t.sales]}
            rows={v.clients.map((c) => [
              l(c.name),
              l(c.segment),
              n(c.count),
              n(c.last),
              n(c.gap),
              yn(c.churn),
              yn(c.consent),
              c.amount,
            ])}
          />
          <Table
            title={t.pairs.split("/")[0]}
            cols={t.pairs.split("/")}
            rows={v.pairs.map((p) => [
              l(p.names),
              pct(p.stats[0]),
              pct(p.stats[1]),
              n(p.stats[2]),
            ])}
          />
        </>
      );
    case 4:
      return <Center data={data} v={v} />;
    case 5:
      return f ? (
        <>
          <section>
            <h2>
              {t.forecast} · {n(v.period)} {t.day}
            </h2>
            <strong>
              <Money r={f.value} />
            </strong>
            <Money r={f.low} /> – <Money r={f.high} />
            <p>
              {t.methods.split("/")[f.best]} · {pct(f.errors[f.best])}
            </p>
            <p>
              {t.accuracy} · {n(f.errors[f.best] * 100)}
            </p>
            {t.error} ({n(f.checks)})
          </section>
          <Table
            title={pages[5]}
            cols={[pages[5], "%"]}
            rows={f.errors.map((e, i) => [t.methods.split("/")[i], pct(e)])}
          />
        </>
      ) : (
        t.empty
      );
    case 6:
      return (
        <section>
          <input
            placeholder={t.search}
            aria-label={t.search}
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          {q && (
            <strong>
              {search(
                q,
                [
                  exact(v.products.reduce((a, p) => a + p.risk, 0)),
                  n(v.products.reduce((a, p) => a + p.buy, 0)),
                  exact(v.net),
                  exact(v.profit),
                  n(v.clients.filter((c) => c.churn).length),
                  f ? exact(f.value) : t.empty,
                ],
                t,
              )}
            </strong>
          )}
          {[
            t.risk,
            t.order,
            t.sales,
            t.profit,
            t.clients.split("/")[5],
            t.forecast,
          ].map((s, i) => (
            <button
              key={s}
              onClick={() => Q(t.faq.split("/")[i].split(" ")[0])}
            >
              {s}
            </button>
          ))}
        </section>
      );
    case 7:
      return (
        <section>
          {[
            ...t.notes
              .split("/")
              .map(
                (x, i) => [t.sales, t.profit, t.stock, t.repeat][i] + " · " + x,
              ),
            ...t.guide.split("/"),
          ].map((s) => (
            <p key={s}>{s}</p>
          ))}
        </section>
      );
    case 8:
      return (
        <>
          <section>
            {t.network} ·{" "}
            {pct(
              growth(
                network.reduce((s, x) => s + x.profit, 0),
                network.reduce((s, x) => s + x.previousProfit, 0),
              ),
            )}
          </section>
          {branches}
          <section>
            <h2>{t.even}</h2>
            <header>
              <label>
                {t.fixed}
                <input value={fixed} onChange={(e) => F(e.target.value)} />
              </label>
              <label>
                {t.variable}
                <input value={variable} onChange={(e) => V(e.target.value)} />
              </label>
            </header>
            <strong>{even ? exact(even * 10) : t.empty}</strong>
          </section>
        </>
      );
  }
}
