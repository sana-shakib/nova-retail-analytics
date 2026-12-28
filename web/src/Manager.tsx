import { useState, useEffect } from "react";
import { health, progress, simulate, sample, parseSales } from "./management";
import { label, type Props } from "./analytics";
import { date, n, t, read, save, pct } from "./i18n";
import { growth, parseAmount } from "./helpers";
import { Money, download } from "./ui";
export function Brief({ v }: Props) {
  const h = health(v);
  return (
    <section className="brief">
      <header>
        <b>{t.summary}</b>
        <span>
          {t.change} <bdi>{pct(growth(v.net, v.previous))}</bdi>
        </span>
        <span>
          {n(v.products.filter((p) => p.buy).length)} {t.count}
        </span>
      </header>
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
    [volume, V] = useState("15"),
    [file, F] = useState<string | ReturnType<typeof parseSales>>("");
  const target = parseAmount(goal) * 10,
    ratio = progress(v.net, target),
    delta = simulate(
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
            {t.sales} <Money r={v.net} />
          </span>
          <span>
            {t.profit} <Money r={v.profit} />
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
        <strong>{delta === null ? t.invalid : <Money r={delta} />}</strong>
      </section>
      <section>
        <h2>{t.csv}</h2>
        {t.csvHelp}
        <header>
          <button onClick={() => download("sales.csv", sample)}>
            {t.template}
          </button>
          <input
            aria-label={t.csv}
            type="file"
            accept=".csv"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 1e6) return F(t.size);
              try {
                F(parseSales(await f.text()));
              } catch (x) {
                F(typeof x === "number" ? t.line + " " + n(x) : t.invalid);
              }
            }}
          />
        </header>
        <div role="status">
          {typeof file === "string" ? (
            file
          ) : (
            <>
              {t.sales} <Money r={file.net} /> · {t.profit}{" "}
              <Money r={file.profit} />
            </>
          )}
        </div>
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
