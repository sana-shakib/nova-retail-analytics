import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import { n, money as m, csv, pages, search } from "./helpers";
type Product = {
  name: string;
  net: number;
  previous: number;
  capital: number;
  risk: number;
  lost: number;
  point: number;
  buy: number;
  days: number | null;
  idle: boolean;
  units: number;
  expiry: number;
  transfer: number;
  from: string;
  supplier: string;
  delay: number;
  pending: number;
  lead: number;
  cost: number;
};
type Client = {
  name: string;
  consent: boolean;
  segment: string;
  gap: number | null;
  last: number;
  count: number;
  amount: number;
  churn: boolean;
};
type View = {
  branch: string;
  period: number;
  net: number;
  previous: number;
  profit: number;
  trend: number[];
  products: Product[];
  clients: Client[];
  repeat: number | null;
  pairs: { names: string; stats: number[] }[];
  campaign: { name: string; cost: number; sales: number };
  forecast: {
    value: number;
    low: number;
    high: number;
    best: number;
    errors: number[];
    checks: number;
  } | null;
  actions: {
    name: string;
    kind: string;
    amount: number;
    qty: number;
    due: number;
  }[];
};
type Data = { end: string; generated: string; views: Record<string, View> };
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
];
function Icon({ i }: { i: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[i]} />
    </svg>
  );
}
const empty = "داده در دسترس نیست";
const pct = (x: number) => n(x * 100) + "٪";
const date = (x: string) =>
  new Date(x).toLocaleDateString("fa-IR", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
function Table({
  title,
  cols,
  rows,
}: {
  title: string;
  cols: string[];
  rows: string[][];
}) {
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([csv([cols, ...rows])], { type: "text/csv;charset=utf-8" }),
    );
    a.download = title + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <section>
      <header>
        <h2>{title}</h2>
        <button onClick={download}>دریافت جدول</button>
      </header>
      {!rows.length ? (
        empty
      ) : (
        <table>
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, j) => (
              <tr key={j}>
                {row.map((v, i) => (
                  <td key={i} data-label={cols[i]}>
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
function Trend({ values }: { values: number[] }) {
  const max = Math.max(...values),
    min = Math.min(...values);
  const points = values
    .map((v, i) =>
      [
        (i * 600) / (values.length - 1),
        106 - (95 * (v - min)) / (max - min || 1),
      ].join(","),
    )
    .join(" ");
  return (
    <svg
      className="trend"
      viewBox="0 0 600 115"
      role="img"
      aria-label="روند فروش روزانه از چپ به راست"
    >
      <defs>
        <linearGradient id="wash" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".25" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={"0,115 " + points + " 600,115"} fill="url(#wash)" />
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        points={points}
      />
    </svg>
  );
}
function Actions({ v, end }: { v: View; end: string }) {
  const [states, set] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem("nova") || "{}");
    } catch {
      return {};
    }
  });
  const [warn, w] = useState(false);
  return (
    <>
      <header>
        <h2>اولویت‌های شعبه</h2>
        <small>وضعیت فقط در این مرورگر ذخیره می‌شود</small>
      </header>
      {warn && <p role="alert">ذخیره‌سازی مرورگر در دسترس نیست.</p>}
      {v.actions.map((a) => {
        const id = [end, v.branch, a.kind, a.name].join("/"),
          risk = a.kind === "انقضا";
        return (
          <article key={id}>
            <div className={risk ? "badge amber" : "badge"}>
              <Icon i={risk ? 9 : 2} />
            </div>
            <div>
              <h3>
                {risk ? "فروش ویژه" : "بررسی سفارش"} {a.name}
              </h3>
              <span>
                {risk
                  ? "با فروش فعلی بخشی از موجودی تا انقضا باقی می‌ماند."
                  : "موجودی به نقطه سفارش رسیده است. پیشنهاد خرید " +
                    n(a.qty) +
                    " عدد."}
              </span>
              <div className="deadline">
                {a.due ? "تا " + n(a.due) + " روز دیگر" : "امروز"} ·{" "}
                {states[id] || "در انتظار تصمیم"}
              </div>
            </div>
            <div>
              <strong>{m(a.amount)}</strong>
              <small>
                {risk ? "ارزش در خطر انقضا" : "سود در خطر تا تحویل"}
              </small>
            </div>
            <div className="choices">
              {["تأیید", "رد", "انجام شد"].map((s) => (
                <button
                  key={s}
                  aria-pressed={states[id] === s}
                  onClick={() => {
                    const next = { ...states, [id]: states[id] === s ? "" : s };
                    set(next);
                    try {
                      localStorage.setItem("nova", JSON.stringify(next));
                    } catch {
                      w(true);
                    }
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </article>
        );
      })}
    </>
  );
}
function Report({ v, page, data }: { v: View; page: number; data: Data }) {
  const [q, set] = useState("");
  const ps = v.products,
    cs = v.clients,
    f = v.forecast,
    c = v.campaign;
  const sum = (k: "capital" | "risk" | "lost") =>
    ps.reduce((a, p) => a + p[k], 0);
  const change = v.net - v.previous;
  const driver = [...ps].sort(
    (a, b) => Math.abs(b.net - b.previous) - Math.abs(a.net - a.previous),
  )[0];
  const stockNote = (
    <p>موجودی در پایان گزارش است. سرعت فروش از سی روز اخیر محاسبه می‌شود.</p>
  );
  const metrics = (items: string[][]) => (
    <div className="metrics">
      {items.map(([a, b, d]) => (
        <section key={a}>
          <span>{a}</span>
          <strong>{b}</strong>
          <small>{d}</small>
        </section>
      ))}
    </div>
  );
  const sales = metrics([
    [
      "فروش خالص",
      m(v.net),
      v.previous ? pct(change / v.previous) + " نسبت به دوره قبل" : empty,
    ],
    ["سود ناخالص", m(v.profit), "پس از کسر بهای خرید"],
    ["سرمایه انبار", m(sum("capital")), "به قیمت خرید امروز"],
  ]);
  const inventory = metrics([
    ["خطر انقضا", m(sum("risk")), "ارزش فروش‌نرفته تا انقضا"],
    ["سود در خطر", m(sum("lost")), "برآورد کمبود تا تحویل"],
    [
      "نیاز به خرید",
      n(ps.filter((p) => p.buy).length) + " کالا",
      "در نقطه سفارش یا پایین‌تر",
    ],
  ]);
  switch (page) {
    case 0:
      return (
        <>
          {sales}
          <Actions v={v} end={data.end} />
          {stockNote}
        </>
      );
    case 1:
      return (
        <>
          {sales}
          <section>
            <h2>روند فروش روزانه</h2>
            <Trend values={v.trend} />
            <small>
              از چپ به راست · کمینه {m(Math.min(...v.trend))} · بیشینه{" "}
              {m(Math.max(...v.trend))}
            </small>
            <p>
              بیشترین تغییر مبلغ مربوط به {driver.name} با{" "}
              {m(driver.net - driver.previous)} اختلاف است.
            </p>
          </section>
          {[
            [...Object.values(data.views).filter((x) => x.period === v.period)],
            ps,
          ].map((rows, i) => (
            <Table
              key={i}
              title={i ? "فروش کالا" : "مقایسه شعب"}
              cols={[
                i ? "کالا" : "شعبه",
                "دوره انتخابی",
                "دوره پیشین",
                "تغییر",
              ]}
              rows={rows.map((x) => [
                "name" in x ? x.name : x.branch,
                m(x.net),
                m(x.previous),
                m(x.net - x.previous),
              ])}
            />
          ))}
        </>
      );
    case 2:
      return (
        <>
          {inventory}
          {stockNote}
          <Table
            title="وضعیت کالا"
            cols={[
              "کالا",
              "تعداد",
              "روز پوشش",
              "نزدیک‌ترین انقضا",
              "ارزش در خطر",
              "وضعیت",
            ]}
            rows={ps.map((p) => [
              p.name,
              n(p.units),
              p.days === null ? empty : n(p.days),
              n(p.expiry) + " روز",
              m(p.risk),
              p.idle ? "راکد" : p.buy ? "رو به اتمام" : "کافی",
            ])}
          />
          <Table
            title="پیش‌نویس خرید · بدون ارسال"
            cols={[
              "کالا",
              "نقطه سفارش",
              "در راه",
              "خرید پیشنهادی",
              "بهای خرید",
              "جایگزین انتقال",
            ]}
            rows={ps
              .filter((p) => p.buy)
              .map((p) => [
                p.name,
                n(p.point),
                n(p.pending),
                n(p.buy),
                m(p.buy * p.cost),
                p.transfer ? n(p.transfer) + " از " + p.from : "ندارد",
              ])}
          />
          <Table
            title="زمان تأمین"
            cols={["کالا", "تأمین‌کننده", "تحویل واقعی", "تأخیر", "فروش دوره"]}
            rows={ps.map((p) => [
              p.name,
              p.supplier,
              n(p.lead) + " روز",
              n(p.delay) + " روز",
              m(p.net),
            ])}
          />
        </>
      );
    case 3:
      return (
        <>
          <p>
            سهم خرید مجدد در بازه انتخابی{" "}
            {v.repeat === null ? empty : pct(v.repeat)} است. برای سابقه کامل‌تر
            بازه بلندتر را انتخاب کنید.
          </p>
          <Table
            title="خرید همراه"
            cols={["ترکیب", "سهم فاکتورها", "احتمال همراهی", "ضریب همراهی"]}
            rows={v.pairs.map((x) => [
              x.names,
              pct(x.stats[0]),
              pct(x.stats[1]),
              n(x.stats[2]),
            ])}
          />
          <Table
            title="پیگیری مشتریان"
            cols={[
              "شناسه",
              "گروه",
              "خرید",
              "ارزش",
              "تا خرید بعدی",
              "پیش‌نویس پیام",
            ]}
            rows={[...cs]
              .sort((a, b) => Number(b.churn) - Number(a.churn))
              .map((x) => [
                x.name,
                x.churn ? "در خطر ریزش" : x.segment,
                n(x.count),
                m(x.amount),
                x.gap === null
                  ? empty
                  : x.gap <= x.last
                    ? "موعد رسیده"
                    : n(x.gap - x.last) + " روز",
                !x.consent
                  ? "بدون رضایت"
                  : x.churn
                    ? "مدتی است از شما خبری نداریم. چطور می‌توانیم کمک کنیم؟"
                    : "برای تمدید محصولاتتان راهنمایی می‌خواهید؟",
              ])}
          />
        </>
      );
    case 4:
      return (
        <>
          <section>
            <h2>{c.name}</h2>
            <p>
              از هفت روز اخیر تا پایان گزارش · فروش ضدآفتاب به دریافت‌کنندگان
              پیام در بازه انتخابی. بدون گروه مقایسه نمی‌توان اثر تبلیغ را تعیین
              کرد.
            </p>
          </section>
          {metrics([
            ["هزینه", m(c.cost), "کل دوره کمپین"],
            ["فروش مرتبط", m(c.sales), "پس از دریافت پیام"],
            ["فروش کل شعبه", m(v.net), "در بازه انتخابی"],
          ])}
        </>
      );
    case 5: {
      const methods = ["میانگین سه دوره", "همین دوره پارسال", "جنگل تصادفی"];
      return f ? (
        <>
          <section>
            <h2>فروش {n(v.period)} روز آینده</h2>
            <strong>{m(f.value)}</strong>
            <p>
              بازه برآوردی از {m(f.low)} تا {m(f.high)} است. این بازه از خطاهای
              گذشته به دست آمده و تضمین نیست.
            </p>
            <p>
              روش منتخب «{methods[f.best]}» در {n(f.checks)} آزمون گذشته کمترین
              خطای نسبی را داشته است.
            </p>
          </section>
          <Table
            title="مقایسه پیش‌بینی‌ها"
            cols={["روش", "مجموع خطای مطلق نسبت به فروش واقعی"]}
            rows={methods.map((s, i) => [s, pct(f.errors[i])])}
          />
        </>
      ) : (
        empty
      );
    }
    case 6: {
      const answers = [
        ps
          .filter((p) => p.risk)
          .map((p) => p.name + " " + m(p.risk))
          .join("، ") || "موردی نیست",
        ps
          .filter((p) => p.buy)
          .map((p) => p.name + " " + n(p.buy) + " عدد")
          .join("، ") || "موردی نیست",
        m(v.net),
        m(v.profit),
        n(cs.filter((x) => x.churn).length) + " مشتری",
        f ? m(f.value) : empty,
      ];
      return (
        <section>
          <h2>دستیار پرسش</h2>
          <input
            aria-label="پرسش"
            placeholder="درباره شعبه بپرسید…"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
          <div className="choices">
            {[
              "خطر انقضا",
              "مقدار سفارش",
              "فروش خالص",
              "سود ناخالص",
              "ریزش مشتری",
              "پیش‌بینی",
            ].map((s) => (
              <button key={s} onClick={() => set(s)}>
                {s}
              </button>
            ))}
          </div>
          <p aria-live="polite">{q && search(q, answers)}</p>
        </section>
      );
    }
    default:
      return (
        <section>
          <h2>خواندن گزارش {v.branch}</h2>
          <p>
            مبالغ به تومان‌اند. تاریخ گزارش {date(data.end)} است. بازه انتخابی{" "}
            {n(v.period)} روز است.
          </p>
          {[
            ["فروش خالص", "فروش پس از تخفیف و مرجوعی", m(v.net)],
            [
              "سود ناخالص",
              "فروش خالص منهای بهای کالای فروخته‌شده",
              m(v.profit),
            ],
            ["سرمایه انبار", "موجودی ضربدر قیمت خرید", m(sum("capital"))],
            [
              "پوشش",
              "موجودی تقسیم بر میانگین فروش روزانه ماه اخیر",
              ps[0].days === null ? empty : n(ps[0].days) + " روز",
            ],
            [
              "نقطه سفارش",
              "مصرف تا تحویل به اضافه سه روز ذخیره",
              n(ps[0].point),
            ],
            [
              "خرید",
              "هدف تا دو هفته پس از تحویل با ذخیره، منهای موجودی و سفارش در راه، گرد به بسته",
              n(ps[0].buy),
            ],
            [
              "خطر انقضا",
              "بهای مانده با اولویت فروش سری زودمنقضی",
              m(sum("risk")),
            ],
            [
              "راکد",
              "بدون فروش در نود روز یا پوشش بیش از صد و بیست روز",
              n(ps.filter((x) => x.idle).length) + " کالا",
            ],
            [
              "سود در خطر",
              "تقاضای بی‌پاسخ تا تحویل ضربدر سود واحد",
              m(sum("lost")),
            ],
            [
              "ریزش",
              "فاصله از خرید اخیر بیش از دو برابر میانه فاصله خریدها",
              n(cs.filter((x) => x.churn).length),
            ],
            [
              "بازگشت",
              "سهم مشتریان با حداقل دو فاکتور",
              v.repeat === null ? empty : pct(v.repeat),
            ],
            [
              "وفاداری",
              "امتیاز بالاتر در تازگی، تعداد و ارزش خرید",
              n(cs.filter((x) => x.segment === "وفادار").length),
            ],
            [
              "خرید همراه",
              "سهم مشترک، احتمال خرید دوم با اول و نسبت این احتمال به حالت عادی",
              v.pairs[0]?.names ?? empty,
            ],
          ].map(([k, t, e]) => (
            <p key={k}>
              <b>{k}</b> · {t} · نمونه {e}
            </p>
          ))}
        </section>
      );
  }
}
function route() {
  const i = Number(location.hash.slice(1));
  return pages[i] ? i : 0;
}
function App({ data }: { data: Data }) {
  const [page, go] = useState(route),
    [branch, b] = useState("0"),
    [period, h] = useState("30"),
    [dark, d] = useState(false);
  useEffect(() => {
    const update = () => {
      go(route());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const v = data.views[branch + "-" + period];
  return (
    <div className={dark ? "app dark" : "app"}>
      <aside>
        <div className="brand">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path
              fill="currentColor"
              d="M20 38Q-8 22 4 5Q24 12 20 38M22 30Q17 4 37 2Q42 22 22 30"
            />
          </svg>
          نوا
        </div>
        <nav>
          {pages.map((p, i) => (
            <a
              key={p}
              href={"#" + i}
              aria-current={page === i ? "page" : undefined}
            >
              <Icon i={i} />
              {p}
            </a>
          ))}
        </nav>
      </aside>
      <main>
        <header>
          <div>
            <h1>{pages[page]}</h1>
            <small>
              به‌روزرسانی {new Date(data.generated).toLocaleString("fa-IR")}
            </small>
          </div>
          <div className="filters">
            <select
              aria-label="شعبه"
              value={branch}
              onChange={(e) => b(e.target.value)}
            >
              {Object.entries(data.views)
                .filter(([k]) => k.endsWith("-30"))
                .map(([k, x]) => (
                  <option key={k} value={k.split("-")[0]}>
                    {x.branch}
                  </option>
                ))}
            </select>
            <select
              aria-label="بازه"
              value={period}
              onChange={(e) => h(e.target.value)}
            >
              {[7, 30, 90].map((t) => (
                <option key={t} value={t}>
                  {n(t)} روز
                </option>
              ))}
            </select>
            <button
              aria-label="حالت تیره"
              aria-pressed={dark}
              onClick={() => d(!dark)}
            >
              <Icon i={8} />
            </button>
          </div>
        </header>
        <div className="note">
          <b>داده نمایشی</b> · افت فروش، کمبود، انقضا و تأخیر تأمین‌کننده برای
          نمایش طراحی شده‌اند.
        </div>
        {v ? <Report v={v} page={page} data={data} /> : empty}
      </main>
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
fetch("./data.json")
  .then((r) => r.json())
  .then((data) => {
    if (!data?.views?.["0-30"]) throw Error();
    root.render(<App data={data} />);
  })
  .catch(() =>
    root.render(
      <p role="alert">{empty} · گزارش را دوباره بسازید و صفحه را تازه کنید.</p>,
    ),
  );
