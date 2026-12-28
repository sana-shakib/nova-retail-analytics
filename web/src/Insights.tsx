import { useState, type ReactNode } from "react";
import { t, n, exact, pct, date, pages, read } from "./i18n";
import { Icon, Money, Table, download } from "./ui";
import {
  weekday,
  drivers,
  localReport,
  match,
  playbook,
  priority,
  ratio,
  detailed,
  ledger,
  type Local,
} from "./decisions";
import { sample } from "./management";
import { label, type Props } from "./analytics";
import type { View } from "./types";
const names = t.groups.split("/"),
  solutions = t.choices.split("/");
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const top = (a: number[]) => a.indexOf(Math.max(...a));
export function Metrics({
  labels,
  values,
}: {
  labels: string[];
  values: ReactNode[];
}) {
  return (
    <div className="grid">
      {labels.map((s, i) => (
        <section key={s}>
          <small>{s}</small>
          <strong>{values[i]}</strong>
        </section>
      ))}
    </div>
  );
}
export function Economics({ v }: { v: View }) {
  const parts = drivers(v);
  return (
    <>
      <Metrics
        labels={[t.orders, t.avg, t.discounts, t.returns]}
        values={[
          n(v.orders),
          v.orders ? <Money r={v.net / v.orders} /> : t.empty,
          <Money r={v.discounts} />,
          <Money r={v.refunds} />,
        ]}
      />
      {parts && (
        <section>
          <header>
            <h2>{t.change}</h2>
            <strong>
              <Money r={v.net - v.previous} />
            </strong>
          </header>
          {parts.map((x, i) => (
            <header key={i}>
              <span>{t.driver.split("/")[i]}</span>
              <b className={x < 0 ? "negative" : "positive"}>
                <Money r={x} />
              </b>
            </header>
          ))}
        </section>
      )}
      <Table
        title={t.conversion}
        cols={[t.channel, t.visits, t.orders, t.conversion, t.sales, t.avg]}
        rows={v.channels.map((c, i) => [
          t.channelNames.split("/")[i],
          n(c.visits),
          n(c.orders),
          pct(ratio(c.orders, c.visits)),
          c.sales,
          ratio(c.sales, c.orders) ?? t.empty,
        ])}
      />
      <small>
        {n(v.repeatBuyers)} · {t.repeatNote}
      </small>
      <small>{t.visitsHint}</small>
    </>
  );
}
export function Alerts({ data, v }: Props) {
  const period = data.views[v.store + "-30"],
    p = priority(period),
    g = data.audience[v.store].groups;
  const unusual = weekday(data.views[v.store + "-90"].trend);
  const alerts: [string, string, number, boolean][] = [];
  if (unusual?.flag) alerts.push([t.todayAlert, pct(unusual.change), 1, true]);
  if (p.drop)
    alerts.push([t.salesDrop, pct(period.net / period.previous - 1), 1, true]);
  if (p.buy.length)
    alerts.push([
      t.shortage,
      n(p.buy.length) +
        " " +
        t.product +
        " · " +
        t.lost +
        " " +
        exact(sum(p.buy.map((x) => x.lost))),
      2,
      true,
    ]);
  if (p.exp.length)
    alerts.push([t.risk, exact(sum(p.exp.map((x) => x.risk))), 2, true]);
  if (period.net > 0 && period.profit / period.net < 0.2)
    alerts.push([t.marginDrop, pct(period.profit / period.net), 1, true]);
  if (g[1].size)
    alerts.push([names[1], n(g[1].size) + " " + t.buyers, 3, false]);
  return (
    <section className="alarms">
      <header>
        <h2>
          <Icon i={9} /> {t.alerts}
        </h2>
        <small>
          {t.range.split("/")[2]} · {date(data.end)}
        </small>
      </header>
      {alerts.map(([s, x, page, danger]) => (
        <a key={s} href={"#" + page}>
          <b className={danger ? "hot" : "watch"}>
            {danger ? t.urgent : t.watch}
          </b>
          <span>{s}</span>
          <b>{x}</b>
          <small>{t.go} ‹</small>
        </a>
      ))}
    </section>
  );
}
function Survey({
  values,
  title,
  labels,
}: {
  values: number[];
  title: string;
  labels: string;
}) {
  const total = sum(values);
  return (
    <section>
      <h2>{title}</h2>
      <small>
        {n(total)} {t.responses}
      </small>
      {labels.split("/").map((s, i) => (
        <div key={s}>
          <header>
            {s}
            <b>
              {n(values[i])} · {pct(ratio(values[i], total))}
            </b>
          </header>
          <progress aria-label={s} max={total || 1} value={values[i]} />
        </div>
      ))}
    </section>
  );
}
export function Customers({ data, v }: Props) {
  const [group, G] = useState(-1);
  const panel = data.audience[v.store],
    g = panel.groups[group];
  return (
    <>
      <section>
        <h2>{t.peopleTitle}</h2>
        <small>{t.peopleNote}</small>
        <div className="grid segments">
          {panel.groups.map((c, i) => (
            <button
              key={i}
              aria-pressed={i === group}
              aria-expanded={i === group}
              onClick={() => G(group === i ? -1 : i)}
            >
              <span>{names[i]}</span>
              <strong>{n(c.size)}</strong>
              <small>{pct(ratio(c.size, v.retentionBase))}</small>
            </button>
          ))}
        </div>
        {g && (
          <div className="expanded">
            <h3>
              {names[group]} · {t.limits.split("/")[group]}
            </h3>
            <Metrics
              labels={[t.sales, t.orders, t.median, t.hadReturn]}
              values={[
                <Money r={g.revenue} />,
                n(g.orders),
                n(g.median),
                n(g.returned),
              ]}
            />
            <p>
              {t.backTest} <b>{pct(ratio(g.back, g.base))}</b> ({n(g.back)}{" "}
              {t.of} {n(g.base)})
            </p>
            <p>
              {group === 2
                ? t.testIssue.split("/")[top(panel.exit)]
                : solutions[[0, 2, 2, 5][group]]}
            </p>
          </div>
        )}
      </section>
      <h2>
        {t.window} · {t.range.split("/")[data.periods.indexOf(v.period)]}
      </h2>
      <Metrics
        labels={[t.buyers, t.acquired, t.revived, t.repeat]}
        values={[n(v.buyers), n(v.new), n(v.returned), pct(v.repeat)]}
      />
      <small>
        {n(v.repeatBuyers)} · {t.repeatNote}
      </small>
      <small>{t.visitsHint}</small>
      <div className="split">
        <Survey title={t.join} labels={t.joinLabels} values={v.entry} />
        <Survey title={t.leave} labels={t.leaveLabels} values={panel.exit} />
      </div>
      <small>
        {t.survey} {t.peopleNote}
      </small>
      <a className="jump" href="#6">
        {pages[6]} ‹
      </a>
    </>
  );
}
export function readLocal(): Local | null {
  try {
    return JSON.parse(read("report") || "null");
  } catch {
    return null;
  }
}
export type Personal = {
  file: Local | null;
  setFile: (r: Local | null) => void;
};
export function Import({ file, setFile }: Personal) {
  const [status, S] = useState("");
  function store(r: Local | null) {
    setFile(r);
    try {
      if (r) {
        localStorage.removeItem("nova3-report");
        localStorage.setItem("nova3-report", JSON.stringify(r));
      } else localStorage.removeItem("nova3-report");
      S(r ? t.savedFile : "");
    } catch {
      S(t.localError);
    }
  }
  return (
    <>
      <section>
        <h2>{t.fileSource}</h2>
        <p>{t.fileHelp}</p>
        <header>
          <button onClick={() => download("ledger.csv", ledger)}>
            {t.ledger}
          </button>
          <button onClick={() => download("orders.csv", detailed)}>
            {t.detailed}
          </button>
          <button onClick={() => download("sales.csv", sample)}>
            {t.template}
          </button>
        </header>
        <input
          type="file"
          accept=".csv"
          aria-label={t.csv}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            if (!/\.csv$/i.test(f.name)) return S(t.badHeader);
            if (f.size > 10000000) return S(t.size);
            try {
              store(localReport(await f.text()));
            } catch (x) {
              S(
                x === 1
                  ? t.badHeader
                  : typeof x === "number"
                    ? t.line + " " + n(x) + " · " + t.badLine
                    : t.invalid,
              );
            }
          }}
        />
        <div role="status">{status}</div>
      </section>
      {file && (
        <>
          <header>
            <b>
              {date(file.start)} – {date(file.end)}
            </b>
            <button onClick={() => store(null)}>{t.clear}</button>
          </header>
          <Metrics
            labels={[t.rows, t.sales, t.profit, t.margin]}
            values={[
              n(file.rows),
              <Money r={file.net} />,
              <Money r={file.profit} />,
              pct(ratio(file.profit, file.net)),
            ]}
          />
          {file.bridge && (
            <Metrics
              labels={[t.grossSales, t.discounts, t.returns, t.sales]}
              values={[
                file.bridge.gross,
                file.bridge.discount,
                file.bridge.refund,
                file.net,
              ].map((x) => (
                <Money r={x} />
              ))}
            />
          )}
          {file.groups.length > 0 && (
            <Metrics labels={names} values={file.groups.map(n)} />
          )}
          {file.months && (
            <Table
              title={t.monthRows}
              cols={[t.period, t.sales, t.profit, t.margin]}
              rows={file.months.map((x) => [
                x.month,
                x.net,
                x.profit,
                pct(ratio(x.profit, x.net)),
              ])}
            />
          )}
          <small>
            {t.coverage} {t.localHelp} {t.localOnly}
          </small>
          <a className="jump" href="#6">
            {pages[6]} ‹
          </a>
          {file.items.length > 0 && (
            <Table
              title={t.product}
              cols={[t.product, t.units, t.sales, t.profit, t.margin]}
              rows={file.items.map((p) => [
                p.name,
                n(p.units),
                p.net,
                p.profit,
                pct(ratio(p.profit, p.net)),
              ])}
            />
          )}
        </>
      )}
    </>
  );
}
function answer(
  { v, data }: Props,
  i: number,
  file: Local | null,
): [string, string] {
  if (i < 0) return [t.retry, ""];
  if (file) {
    const low = file.items.find((x) => x.net > 0);
    if (i === 0)
      return [
        t.profit +
          " · " +
          exact(file.profit) +
          " · " +
          t.margin +
          " " +
          pct(ratio(file.profit, file.net)),
        file.profit <= 0 ? solutions[3] : solutions[0],
      ];
    if (i === 1 && low)
      return [
        low.name + " · " + t.margin + " " + pct(ratio(low.profit, low.net)),
        solutions[3],
      ];
    if (i === 2 && file.groups.length)
      return [
        file.groups.map((x, j) => names[j] + " " + n(x)).join(" · "),
        file.groups[1] ? solutions[2] : t.localHelp,
      ];
    return [t.empty, t.localHelp];
  }
  const { low, buy } = priority(v),
    parts = drivers(v),
    panel = data.audience[v.store];
  if (i === 0 && !low) return [t.empty, t.profitDrivers];
  if (i === 0 && low)
    return [
      label(data, low.name) +
        " · " +
        t.margin +
        " " +
        pct(ratio(low.profit, low.net)) +
        " · " +
        t.profit +
        " " +
        exact(low.profit),
      solutions[3],
    ];
  if (i === 1)
    return parts
      ? [
          parts
            .map((x, k) => t.driver.split("/")[k] + " " + exact(x))
            .join(" · "),
          solutions[parts[0] < parts[1] ? 5 : 0],
        ]
      : [t.missing, ""];
  if (i === 2 || i === 3) {
    const a = i === 2 ? panel.exit : v.entry,
      j = top(a);
    if (!sum(a)) return [t.empty, t.survey];
    return [
      (i === 2 ? t.leave : t.join) +
        " " +
        (i === 2 ? t.leaveLabels : t.joinLabels).split("/")[j] +
        " · " +
        n(a[j]) +
        " " +
        t.of +
        " " +
        n(sum(a)) +
        " " +
        t.responses +
        ". " +
        t.survey,
      (i === 2 ? t.testIssue : t.testEntry).split("/")[j],
    ];
  }
  if (i === 4)
    return buy.length
      ? [
          label(data, buy[0].name) + " · " + t.order + " " + n(buy[0].buy),
          solutions[1],
        ]
      : [t.shortage + " · " + n(0), ""];
  return [t.returns + " · " + exact(v.refunds), t.testIssue.split("/")[2]];
}
export function Advisor({ data, v, file }: { file: Local | null } & Props) {
  const [local, L] = useState(!!file),
    [q, Q] = useState(""),
    [log, add] = useState<[string, number][]>([]);
  const active = local ? file : null,
    questions = (active ? t.fileQuestions : t.questions).split("/"),
    plans = data.advisor?.plans[v.store] || [];
  function post(s: string, i: number) {
    if (!s.trim()) return;
    add([[s, i], ...log].slice(0, 8) as [string, number][]);
    Q("");
  }
  return (
    <>
      <section>
        <header>
          <h2>{t.source}</h2>
          {file && (
            <button
              aria-pressed={local}
              onClick={() => {
                L(true);
                add([]);
              }}
            >
              {t.localData}
            </button>
          )}
          <button
            aria-pressed={!local}
            onClick={() => {
              L(false);
              add([]);
            }}
          >
            {t.demo}
          </button>
        </header>
        <small>
          {active
            ? t.localHelp
            : t.rules +
              " · " +
              label(data, v.branch) +
              " · " +
              t.range.split("/")[data.periods.indexOf(v.period)]}
        </small>
        <form
          className="ask"
          onSubmit={(e) => {
            e.preventDefault();
            post(q, match(q, active ? t.fileTerms : t.terms));
          }}
        >
          <input
            maxLength={240}
            value={q}
            placeholder={t.ask}
            aria-label={t.ask}
            onChange={(e) => Q(e.target.value)}
          />
          <button>{t.send}</button>
        </form>
        <header>
          {questions.map((s, i) => (
            <button key={s} onClick={() => post(s, i)}>
              {s}
            </button>
          ))}
        </header>
        <div aria-live="polite">
          {log.map(([s, i], j) => {
            const [fact, step] = answer({ data, v }, i, active);
            return (
              <div className="response" key={j}>
                <b>{s}</b>
                <p>{fact}</p>
                {step && (
                  <p>
                    <b>{t.nextMove} · </b>
                    {step}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
      {!active && plans.length > 0 && (
        <section className="model">
          <header>
            <h2>{t.model}</h2>
            <small>{data.advisor?.model}</small>
          </header>
          {plans.map((k) => {
            const i = playbook.indexOf(k);
            const m = data.views[v.store + "-30"],
              p = priority(m);
            const reason = [
              t.avg + " " + exact(m.net / m.orders),
              p.buy.length
                ? label(data, p.buy[0].name) +
                  " · " +
                  t.order +
                  " " +
                  n(p.buy[0].buy)
                : "",
              names[1] + " " + n(data.audience[v.store].groups[1].size),
              p.low
                ? label(data, p.low.name) +
                  " · " +
                  pct(ratio(p.low.profit, p.low.net))
                : "",
              p.exp.length
                ? label(data, p.exp[0].name) + " · " + exact(p.exp[0].risk)
                : "",
              t.channelNames.split("/")[1] +
                " · " +
                pct(ratio(m.channels[1].orders, m.channels[1].visits)),
            ][i];
            return (
              <p key={k}>
                <b>{t.experiments.split("/")[i]} · </b>
                {reason}
                <br />
                {solutions[i]}
              </p>
            );
          })}
          <small>{t.explainModel}</small>
        </section>
      )}
      {!file && (
        <a href="#8" className="jump">
          {t.csv} ‹
        </a>
      )}
    </>
  );
}
