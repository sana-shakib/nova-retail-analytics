import { useEffect, useState } from "react";
import {
  fields,
  moneyKeys,
  measures,
  valid,
  winner,
  database,
  type Campaign,
} from "./campaign";
import { label, type Props } from "./analytics";
import { t, n, pct, date, pages, save, read } from "./i18n";
import { download, Table } from "./ui";
import { parseAmount } from "./helpers";
const channels = t.channels.split("/"),
  styles = t.styles.split("/"),
  names = t.fields.split("/");
const monetary = (k: string) => moneyKeys.some((x) => x === k);
export function Center({ data, v }: Props) {
  const [mine, M] = useState<Campaign[]>([]),
    [edit, E] = useState<Partial<Campaign> | null>(null),
    [del, D] = useState(""),
    [msg, W] = useState(""),
    [min, S] = useState(Number(read("min")) || 30);
  async function sync(rows: Campaign[] = [], remove?: string) {
    try {
      M(await database(rows, remove));
      E(null);
      D("");
      W("");
    } catch {
      W(t.failed);
    }
  }
  useEffect(() => {
    sync();
  }, []);
  const demo = data.campaigns.map((c) => ({
    ...c,
    name: styles[c.style] + " · " + c.code,
    text: t.samples.split("/")[c.style],
    audience: t.audiences.split("/")[c.style],
  }));
  const list = [...mine, ...demo].filter(
    (c) =>
      c.store === v.store &&
      c.end <= data.end &&
      Date.parse(data.end) - Date.parse(c.end) < v.period * 86400000,
  );
  const metrics = (r: ReturnType<typeof measures>) => [
    r.cost,
    n(r.buyers),
    r.net,
    r.gross,
    pct(r.response),
    r.cpa ?? t.empty,
    pct(r.roi),
    r.effect === null ? t.linked : n(r.effect),
  ];
  const cols = [t.cost, names[15], t.linked, t.profit, ...t.metrics.split("/")];
  function compare(key: "channel" | "style", options: string[]) {
    const sums = options.map((_, i) =>
        measures(list.filter((c) => c[key] === i)),
      ),
      best = winner(sums, min);
    return (
      <div key={key} className="comparison">
        <section>
          <h2>
            {t.compare} · {t[key]}
          </h2>
          {options.map((s, i) => {
            const roi = sums[i].roi;
            return (
              <div key={s}>
                {s} · {pct(roi)}
                <svg className="barChart" viewBox="0 0 400 10">
                  <path stroke="var(--line)" d="M200 0v10" />
                  <rect
                    x={200 + (Math.min(0, roi ?? 0) * 190) / scale()}
                    width={(Math.abs(roi ?? 0) * 190) / scale()}
                    height="10"
                    rx="4"
                    fill={(roi ?? 0) < 0 ? "var(--warn)" : "var(--good)"}
                  />
                </svg>
              </div>
            );
          })}
          <b>
            {best < 0
              ? sums.some((x) => x.buyers < min)
                ? t.few
                : t.noWinner
              : t.best + " · " + options[best]}
          </b>
        </section>
        <Table
          title={t[key]}
          cols={[t[key], ...cols]}
          rows={options.map((s, i) => [s, ...metrics(sums[i])])}
        />
      </div>
    );
    function scale() {
      return Math.max(1, ...sums.map((x) => Math.abs(x.roi ?? 0)));
    }
  }
  return (
    <>
      <section>
        {t.campaignHelp}
        <header>
          <button
            onClick={() =>
              E({ store: v.store, start: data.end, end: data.end })
            }
          >
            {t.add}
          </button>
          <button onClick={() => download("nova.json", JSON.stringify(mine))}>
            {t.backup}
          </button>
          <label>
            {t.restore}
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  if (file.size > 2e6) throw Error();
                  const rows = JSON.parse(await file.text());
                  if (
                    !Array.isArray(rows) ||
                    !rows.every(valid) ||
                    new Set(rows.map((c) => c.id)).size !== rows.length
                  )
                    throw Error();
                  await sync(
                    rows.filter((c) => !mine.some((m) => m.id === c.id)),
                  );
                } catch {
                  W(t.invalid);
                }
              }}
            />
          </label>
        </header>
        {edit && (
          <form
            key={edit.id || "new"}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                c: any = { id: edit.id || crypto.randomUUID() };
              for (const [k, value] of f) {
                const s = String(value).trim();
                c[k] = fields.slice(0, 6).some((x) => x === k)
                  ? s
                  : (k === "gross" && s.startsWith("-")
                      ? -parseAmount(s.slice(1))
                      : parseAmount(s)) * (monetary(k) ? 10 : 1);
              }
              if (!valid(c)) W(t.invalid);
              else sync([c]);
            }}
          >
            <div className="formgrid">
              {(
                [
                  [
                    "store",
                    t.branch,
                    Object.values(data.views)
                      .filter((x) => x.period === 30)
                      .map((x) => label(data, x.branch)),
                  ],
                  ["channel", t.channel, channels],
                  ["style", t.style, styles],
                ] as const
              ).map(([k, s, options]) => (
                <label key={k}>
                  {s}
                  <select name={k} defaultValue={edit[k]}>
                    {options.map((o, i) => (
                      <option value={i} key={i}>
                        {o}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              {fields.map((k, i) => (
                <label key={k}>
                  {names[i]}
                  <input
                    name={k}
                    required
                    maxLength={500}
                    type={i === 4 || i === 5 ? "date" : "text"}
                    defaultValue={
                      i < 6
                        ? (edit[k] ?? "")
                        : Number(edit[k] ?? 0) / (monetary(k) ? 10 : 1)
                    }
                  />
                </label>
              ))}
            </div>
            <button>{t.save}</button>{" "}
            <button type="button" onClick={() => E(null)}>
              {t.cancel}
            </button>
          </form>
        )}
        {msg && <p role="alert">{msg}</p>}
        {mine.length > 0 && <h3>{t.mine}</h3>}
        {mine.map((c) => (
          <header key={c.id}>
            <span>
              {c.name} · {date(c.end)}
            </span>
            <button
              onClick={() => {
                E(c);
                scrollTo(0, 0);
              }}
            >
              {t.edit}
            </button>
            {del === c.id ? (
              <>
                <button onClick={() => sync([], c.id)}>{t.confirm}</button>
                <button onClick={() => D("")}>{t.cancel}</button>
              </>
            ) : (
              <button onClick={() => D(c.id)}>{t.delete}</button>
            )}
          </header>
        ))}
      </section>
      <Table
        title={pages[4]}
        cols={[
          names[0],
          t.channel,
          t.style,
          ...cols,
          ...names.slice(1, 15),
          ...names.slice(18),
        ]}
        rows={list.map((c) => [
          c.name,
          channels[c.channel],
          styles[c.style],
          ...metrics(measures([c])),
          c.text,
          c.audience,
          c.code,
          date(c.start),
          date(c.end),
          c.sendCost,
          c.design,
          c.influencer,
          c.gifts,
          c.other,
          n(c.sent),
          n(c.delivered),
          n(c.clicks),
          n(c.replies),
          n(c.control),
          n(c.converted),
        ])}
      />
      <section>
        {t.campaignMath}
        <label>
          {t.min}
          <input
            type="number"
            min="1"
            defaultValue={min}
            onChange={(e) => {
              const x = +e.target.value;
              if (Number.isSafeInteger(x) && x > 0) {
                S(x);
                save("min", String(x));
              }
            }}
          />
        </label>
      </section>
      {compare("channel", channels)}
      {compare("style", styles)}
    </>
  );
}
