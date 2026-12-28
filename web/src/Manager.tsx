import { useState, useEffect } from "react";
import { health, progress, focus, scenario } from "./management";
import { label, type Props } from "./analytics";
import { date, n, t, read, save, pct } from "./i18n";
import { growth, parseAmount } from "./helpers";
import { Money } from "./ui";
export function Brief({ v }: Props) {
  const h = health(v);
  return (
    <section className="brief">
      <header>
        <b>{t.summary}</b>
        <span>
          {t.change}{" "}
          <bdi>{v.comparable ? pct(growth(v.net, v.previous)) : t.empty}</bdi>
        </span>
        <span>
          {n(v.products.filter((p) => p.buy).length)} {t.count}
        </span>
      </header>
      <p>{t.focus.split("/")[focus(v)]}</p>
      <details>
        <summary>
          {t.health} · {h ? n(h.score) + " / " + n(100) : t.empty}
        </summary>
        {t.healthHelp}
        <p>
          {h?.parts
            .map((x, i) => t.factors.split("/")[i] + " " + n(x))
            .join(" · ")}
        </p>
      </details>
    </section>
  );
}
export function Manager({ data, v }: Props) {
  const key = "goal-" + v.store;
  const [goal, G] = useState(read(key) || String(v.previous / 10)),
    [discount, D] = useState("10"),
    [volume, V] = useState("15");
  const target = parseAmount(goal) * 10,
    ratio = progress(v.net, target),
    result = scenario(
      v.net,
      v.profit,
      Number(discount || NaN),
      Number(volume || NaN),
    );
  return (
    <>
      <section className="monthly">
        <header>
          <h2>
            {t.monthly} · {label(data, v.branch)} · {date(data.end)}
          </h2>
          <button onClick={() => print()}>{t.print}</button>
        </header>
        <header>
          <span>
            {t.grossSales} <Money r={v.grossSales} /> · {t.sales}{" "}
            <Money r={v.net} />
          </span>
          <span>
            {t.profit} <Money r={v.profit} />
          </span>
          <span>
            {t.netProfit} <Money r={v.netProfit} />
          </span>
          <span>
            {t.repeat} {pct(v.repeat)}
          </span>
        </header>
        <Brief data={data} v={v} />
        <label>
          {t.goal}
          <input
            inputMode="decimal"
            value={goal}
            onChange={(e) => {
              const s = e.target.value;
              G(s);
              if (parseAmount(s) > 0) save(key, s);
            }}
          />
        </label>
        <small>{t.goalHint}</small>
        <header>
          {t.progress} · {pct(ratio)}
          {ratio !== null && (
            <>
              <Money r={target} />
              <progress max="1" value={Math.min(1, ratio)} />
            </>
          )}
        </header>
        {v.actions.slice(0, 3).map((a) => (
          <p key={a.name + a.kind}>
            {label(data, a.kind)} · {label(data, a.name)} · {n(a.qty)} ·{" "}
            <Money r={a.amount} />
          </p>
        ))}
      </section>
      <section>
        <h2>{t.simulate}</h2>
        <small>{t.assume}</small>
        <header>
          <label>
            {t.discount}
            <input
              type="number"
              min="0"
              max="100"
              value={discount}
              onChange={(e) => D(e.target.value)}
            />
          </label>
          <label>
            {t.volume}
            <input
              type="number"
              min="-100"
              max="1000"
              value={volume}
              onChange={(e) => V(e.target.value)}
            />
          </label>
        </header>
        {t.impact}
        <strong>{!result ? t.invalid : <Money r={result.delta} />}</strong>
        {result && (
          <div className="outlook">
            {[v.profit, result.sales, result.profit, result.uplift].map(
              (x, i) => (
                <div key={i}>
                  <small>{t.scenario.split("/")[i]}</small>
                  {x === null ? (
                    t.impossible
                  ) : i === 3 ? (
                    pct(x)
                  ) : (
                    <Money r={x} />
                  )}
                </div>
              ),
            )}
          </div>
        )}
      </section>
    </>
  );
}
const stops = [0, 1, 2, 4, 5, 9];
export function Tour() {
  const [i, I] = useState(-1);
  useEffect(() => {
    if (i < 0) return;
    location.hash = String(stops[i]);
    const timer = setTimeout(
      () => I(i === stops.length - 1 ? -1 : i + 1),
      20000,
    );
    return () => clearTimeout(timer);
  }, [i]);
  return i < 0 ? (
    <button onClick={() => I(0)}>{t.tour}</button>
  ) : (
    <header className="intro" role="status">
      {n(i + 1)} · {t.tourSteps.split("/")[i]}
      <button onClick={() => I(-1)}>{t.stop}</button>
    </header>
  );
}
