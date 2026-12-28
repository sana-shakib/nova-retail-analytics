import { Alerts, Advisor, Import, readLocal } from "./Insights";
import { Brief, Manager, Tour } from "./Manager";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/estedad";
import "@fontsource-variable/manrope";
import "./style.css";
import logo from "./nova.svg?raw";
import { pages, t, date, n, read, save, english, locale } from "./i18n";
import { Figures, Reports, Trend, label, type Props } from "./analytics";
import { Money, Icon } from "./ui";
import type { Data } from "./types";
function Actions({ v, data }: Props) {
  const [filter, filterBy] = useState("");
  const actions = v.actions.filter(
    (a) => !filter || label(data, a.kind) === filter,
  );
  const [all, show] = useState(false),
    [states, S] = useState<Record<string, number>>(() => {
      try {
        return JSON.parse(read("actions") || "{}") || {};
      } catch {
        return {};
      }
    });
  return (
    <>
      <header>
        <h2>{t.priorities}</h2>
        {v.actions.length > 3 && (
          <button
            onClick={() => {
              filterBy("");
              show(!all);
            }}
          >
            {all ? t.less : t.all + " (" + n(v.actions.length) + ")"}
          </button>
        )}
      </header>
      {all && (
        <header>
          {["", t.shortage, t.expiry].map((x) => (
            <button
              key={x}
              aria-pressed={x === filter}
              onClick={() => filterBy(x)}
            >
              {x || t.every}
            </button>
          ))}
        </header>
      )}
      <div className="cards">
        {actions.slice(0, all ? undefined : 3).map((a, i) => {
          const low = data.en[a.kind] === "Shortage",
            id = [data.end, v.store, a.name, a.kind].join("/"),
            state = states[id];
          function update(value: number) {
            const next = { ...states, [id]: value };
            if (save("actions", JSON.stringify(next))) S(next);
          }
          return (
            <section key={id}>
              <header>
                <b className="flag">
                  <Icon i={low ? 2 : 19} />
                  {label(data, a.kind)}
                </b>
                <small>
                  {t.until} · {n(a.due)}
                </small>
              </header>
              <h3>{label(data, a.name)}</h3>
              <small>{low ? t.low : t.exp}</small>
              <strong>
                <Money r={a.amount} />
              </strong>
              <small>{low ? t.lost : t.risk}</small>
              <p>{low ? t.order + " " + n(a.qty) : t.offer}</p>
              <div className="actions">
                {state >= 0 ? (
                  <>
                    {t.saved.split("/")[state]}{" "}
                    <button onClick={() => update(-1)}>{t.undo}</button>
                  </>
                ) : (
                  t.states.split("/").map((s, j) => (
                    <button key={s} onClick={() => update(j)}>
                      {s}
                    </button>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>
      <small>{t.local}</small>
    </>
  );
}
function route() {
  const p = Number(location.hash.slice(1));
  return pages[p] ? p : 0;
}
function initial(key: string, allowed: number[], fallback: number) {
  try {
    const x = Number(sessionStorage.getItem(key));
    return allowed.includes(x) ? x : fallback;
  } catch {
    return fallback;
  }
}
function App({ data }: { data: Data }) {
  const [file, setFile] = useState(readLocal);
  const [page, P] = useState(route),
    [store, B] = useState(initial("nova-store", [0, 1, 2, 3, 4], 0)),
    [period, H] = useState(initial("nova-period", data.periods, 30)),
    [dark, D] = useState(read("theme") === "dark"),
    [step, G] = useState(read("seen") ? -1 : 0);
  const v = data.views[store + "-" + period] ?? data.views[store + "-30"],
    props = { data, v };
  useEffect(() => {
    const change = () => {
      P(route());
      scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    document.title = "NOVA · " + pages[page];
  }, [page]);
  function close() {
    save("seen", "1");
    G(-1);
  }
  return (
    <div className={dark ? "app dark" : "app"}>
      <aside>
        <div
          className="logo"
          aria-label="NOVA"
          dangerouslySetInnerHTML={{ __html: logo }}
        />
        <nav>
          {pages.map((s, i) => (
            <a
              href={"#" + i}
              key={s}
              aria-current={page === i ? "page" : undefined}
            >
              <Icon i={i === 8 ? 18 : i === 9 ? 23 : i} />
              {s}
            </a>
          ))}
        </nav>
      </aside>
      <main>
        <header className="bar">
          <span className="badge">{page === 8 ? t.fileSource : t.demo}</span>
          <small>{date(data.end)}</small>
          <select
            aria-label={t.branch}
            value={store}
            onChange={(e) => B(+e.target.value)}
          >
            {Object.values(data.views)
              .filter((x) => x.period === 30)
              .map((x) => (
                <option key={x.store} value={x.store}>
                  {label(data, x.branch)}
                </option>
              ))}
          </select>
          <select
            aria-label={t.period}
            value={page === 9 ? 30 : v.period}
            disabled={page === 9 || page === 8}
            onChange={(e) => H(+e.target.value)}
          >
            {data.periods.map((x, i) => (
              <option key={x} value={x} disabled={!data.views[store + "-" + x]}>
                {t.range.split("/")[i]}
              </option>
            ))}
          </select>
          <button
            dir="ltr"
            onClick={() => {
              try {
                sessionStorage.setItem("nova-store", String(store));
                sessionStorage.setItem("nova-period", String(period));
              } catch {}
              if (save("language", english ? "fa" : "en")) location.reload();
            }}
          >
            {t.language}
          </button>
          <button
            aria-label={t.dark}
            onClick={() => {
              D(!dark);
              save("theme", dark ? "light" : "dark");
            }}
          >
            <Icon i={dark ? 24 : 8} />
          </button>
        </header>
        {step >= 0 && (
          <header className="intro">
            <b>
              {n(step + 1)} / {n(3)}
            </b>
            {t.steps.split("/")[step]}
            <button onClick={() => (step === 2 ? close() : G(step + 1))}>
              {step === 2 ? t.skip : t.next}
            </button>
            {step < 2 && <button onClick={close}>{t.skip}</button>}
          </header>
        )}
        <header>
          <h1>{pages[page]}</h1>
          <Tour />
        </header>
        <article key={[page, store, period].join("-")}>
          {!v.comparable && [0, 1, 6].includes(page) && (
            <small>{t.missing}</small>
          )}
          {page === 0 ? (
            <>
              <Figures v={v} />
              <Brief {...props} />
              <Alerts {...props} />
              <Actions {...props} />
              <Trend {...props} />
            </>
          ) : page === 8 ? (
            <Import file={file} setFile={setFile} />
          ) : page === 6 ? (
            <Advisor {...props} file={file} />
          ) : page === 9 ? (
            <Manager data={data} v={data.views[store + "-30"]} />
          ) : (
            <Reports {...props} page={page} />
          )}
        </article>
        <footer>
          {t.updated} · {new Date(data.generated).toLocaleString(locale)} · NOVA
          v3.0.0
        </footer>
      </main>
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
fetch("./data.json")
  .then((r) => r.json())
  .then((data) => {
    if (!data.views?.["0-30"] || !data.en || !data.periods || !data.audience)
      throw Error();
    root.render(<App data={data} />);
  })
  .catch(() => root.render(<p role="alert">{t.empty}</p>));
