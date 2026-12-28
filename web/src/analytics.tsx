import { Economics, Customers } from "./Insights";
import { weekday, ratio } from "./decisions";
import { Center } from "./Center";
import { useState } from "react";
import { t, n, pct, exact, english, date, pages } from "./i18n";
import { Table, Money, Icon } from "./ui";
import { growth } from "./helpers";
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
  const metrics = [t.sales, t.netProfit, t.profit, t.grossSales];
  const values = [v.net, v.netProfit, v.profit, v.grossSales];
  const before = [
    v.previous,
    v.previousNetProfit,
    v.previousProfit,
    v.previousGrossSales,
  ];
  return (
    <>
      <div className="grid figures">
        {metrics.map((s, i) => {
          const x = values[i],
            b = before[i],
            delta =
              v.comparable && x !== null && b !== null ? growth(x, b) : null;
          return (
            <section key={s}>
              <header>
                <b>{s}</b>
                <Icon i={[14, 20, 1, 15][i]} />
              </header>
              <strong>{x === null ? t.empty : <Money r={x} />}</strong>
              <small>
                {delta !== null ? (
                  <>
                    <bdi className={delta < 0 ? "negative" : "positive"}>
                      {delta >= 0 ? "↗ " : "↘ "}
                      {pct(delta)}
                    </bdi>{" "}
                    · {t.before}
                  </>
                ) : (
                  t.empty
                )}
              </small>
            </section>
          );
        })}
      </div>
      <details className="bridge">
        <summary>{t.bridge}</summary>
        <dl>
          {[
            t.grossSales,
            t.discounts,
            t.returns,
            t.sales,
            t.cogs,
            t.profit,
            ...t.expenseTypes.split("/"),
            t.netProfit,
          ].map((key, i) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>
                {exact(
                  [
                    v.grossSales,
                    v.discounts,
                    v.refunds,
                    v.net,
                    v.net - v.profit,
                    v.profit,
                    v.expenses.rent,
                    v.expenses.payroll,
                    v.expenses.operations,
                    v.expenses.interest,
                    v.expenses.marketing,
                    v.expenses.tax,
                    v.netProfit,
                  ][i],
                )}
              </dd>
            </div>
          ))}
        </dl>
        <p>
          {t.margin} {pct(ratio(v.profit, v.net))} · {t.netMargin}{" "}
          {pct(ratio(v.netProfit, v.net))}
        </p>
        <small>{t.profitNote}</small>
      </details>
    </>
  );
}
export function Trend({ v, data }: Props) {
  const width = v.period > 365 ? 30 : v.period > 90 ? 7 : 1;
  const bins = Math.ceil(v.period / width);
  const [metric, set] = useState(3),
    [at, A] = useState(bins - 1);
  function bucket(values: number[]) {
    return Array.from({ length: bins }, (_, i) =>
      values
        .slice(
          Math.floor((i * v.period) / bins),
          Math.floor(((i + 1) * v.period) / bins),
        )
        .reduce((a, b) => a + b, 0),
    );
  }
  const labels = [t.sales, t.profit, t.netProfit, t.compareProfits];
  const compare = metric === 3;
  const rows = [
    [v.trend, v.previousTrend],
    [v.profitTrend, v.previousProfitTrend],
    [v.netProfitTrend, v.previousNetProfitTrend],
    [v.profitTrend, v.netProfitTrend],
  ][metric]
    .slice(0, compare || v.comparable ? 2 : 1)
    .map(bucket);
  const day = (i: number) =>
    date(
      new Date(
        Date.parse(data.end) - (v.period - 1 - i) * 86400000,
      ).toISOString(),
    );
  const lo = Math.min(0, ...rows.flat()),
    hi = Math.max(1, ...rows.flat()),
    x = (i: number) => 10 + (580 * (english ? i : bins - 1 - i)) / (bins - 1),
    y = (z: number) => 155 - (140 * (z - lo)) / (hi - lo);
  return (
    <section>
      <header>
        <h2>{width === 1 ? t.trend : t.bucket + " · " + n(bins)}</h2>
        {labels.map((s, i) => (
          <button key={i} aria-pressed={metric === i} onClick={() => set(i)}>
            {s}
          </button>
        ))}
      </header>
      <svg
        className="chart"
        role="img"
        aria-label={labels[metric]}
        viewBox="0 0 600 170"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect(),
            r = (e.clientX - box.left) / box.width;
          A(
            Math.max(
              0,
              Math.min(
                bins - 1,
                Math.round((english ? r : 1 - r) * (bins - 1)),
              ),
            ),
          );
        }}
      >
        {[15, 50, 85, 120, 155].map((h) => (
          <path key={h} d={"M10 " + h + "h580"} stroke="var(--line)" />
        ))}
        {lo < 0 && (
          <path
            d={"M10 " + y(0) + "h580"}
            stroke="var(--warn)"
            strokeDasharray="2 3"
          />
        )}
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
        {day(Math.floor((at * v.period) / bins))}
        {width > 1 && " – " + day(Math.floor(((at + 1) * v.period) / bins) - 1)}
        <span className="series">{compare ? t.profit : t.current}</span>
        <Money r={rows[0][at]} />
        {(compare || v.comparable) && (
          <>
            <span className="series prior">
              {compare ? t.netProfit : t.before}
            </span>
            <Money r={rows[1][at]} />
          </>
        )}
      </header>
      {!compare && v.comparable && <small>{t.compareNote}</small>}
      <input
        className="range"
        type="range"
        aria-label={t.day}
        min={0}
        max={bins - 1}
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
  const movement = [...v.products].sort(
    (a, b) => Math.abs(b.net - b.previous) - Math.abs(a.net - a.previous),
  )[0];
  const stores = Object.values(data.views)
    .filter((x) => x.period === v.period)
    .sort((a, b) => b.profit - a.profit);
  const sameDay = weekday(data.views[v.store + "-90"].trend);
  const networkNet = stores.reduce((s, x) => s + x.net, 0),
    networkProfit = stores.reduce((s, x) => s + x.profit, 0);
  const branches = (
    <Table
      title={t.branch}
      cols={[
        t.branch,
        t.sales,
        t.profit,
        t.netProfit,
        t.margin,
        t.orders,
        t.before + " · " + t.profit,
        "%",
      ]}
      rows={stores.map((x) => [
        l(x.branch),
        x.net,
        x.profit,
        x.netProfit,
        pct(ratio(x.profit, x.net)),
        n(x.orders),
        x.comparable ? x.previousProfit : t.empty,
        x.comparable ? pct(growth(x.profit, x.previousProfit)) : t.empty,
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
  if (page === 1)
    filtered.sort(
      (a, b) =>
        (ratio(a.profit, a.net) ?? Infinity) -
        (ratio(b.profit, b.net) ?? Infinity),
    );
  const products = filtered.map((p) => [l(p.name), l(p.category), p.brand]);
  const headers = [t.product, t.category, t.brand];
  switch (page) {
    case 1:
      return (
        <>
          <Figures v={v} />
          <Trend v={v} data={data} />
          {movement && v.comparable && (
            <section>
              {t.cause} · {l(movement.name)}{" "}
              <Money r={movement.net - movement.previous} />
            </section>
          )}
          <Economics v={v} />
          {sameDay && (
            <section>
              <h2>{t.weekday}</h2>
              <header>
                <Money r={sameDay.today} />
                <Money r={sameDay.typical} />
                <bdi>{pct(sameDay.change)}</bdi>
              </header>
              <small>{t.threshold}</small>
            </section>
          )}
          <section>
            <header>
              <h2>
                {t.networkAll} · {n(stores.length)}
              </h2>
              <span>
                {t.sales} <Money r={networkNet} />
              </span>
              <span>
                {t.profit} <Money r={networkProfit} />
              </span>
              <b>
                {t.netProfit}{" "}
                <Money r={stores.reduce((s, x) => s + x.netProfit, 0)} />
              </b>
              <b>
                {t.margin} {pct(ratio(networkProfit, networkNet))}
              </b>
            </header>
          </section>
          {branches}
          <small>{t.marginHelp}</small>
          {filters}
          <Table
            title={t.product}
            cols={[
              t.product,
              t.margin,
              t.sales,
              t.profit,
              t.units,
              t.grossSales,
              t.discounts,
              t.returns,
              t.before,
              t.category,
              t.brand,
            ]}
            rows={filtered.map((p, i) => [
              l(p.name),
              pct(ratio(p.profit, p.net)),
              p.net,
              p.profit,
              n(p.volume),
              p.grossSales,
              p.discounts,
              p.refunds,
              v.comparable ? p.previous : t.empty,
              l(p.category),
              p.brand,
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
          <Customers data={data} v={v} />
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
            {f.lastCheck && (
              <>
                <h3>
                  {t.check} · {t.methods.split("/")[f.lastCheck.method]}
                </h3>
                <div className="outlook">
                  {[
                    f.lastCheck.predicted,
                    f.lastCheck.actual,
                    Math.abs(f.lastCheck.predicted - f.lastCheck.actual),
                  ].map((x, i) => (
                    <div key={i}>
                      <small>{t.checkLabels.split("/")[i]}</small>
                      <Money r={x} />
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
          <Table
            title={pages[5]}
            cols={[pages[5], "%"]}
            rows={f.errors.map((e, i) => [t.methods.split("/")[i], pct(e)])}
          />
        </>
      ) : (
        <section>{t.forecastHelp}</section>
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
  }
}
