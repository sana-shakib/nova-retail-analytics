import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import { n, money as m, pages, search } from "./helpers";
import type { Data, View } from "./types";
import { Icon, empty, pct, date, Table } from "./ui";
import { KeyFigures, Charts, Expansion, Catalog } from "./analytics";
import logo from "./nova.svg";
function Actions({ v, end }: { v: View; end: string }) {
  const [states, set] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem("nova") || "{}");
    } catch {
      return {};
    }
  });
  const [warn, w] = useState(false);
  const [filter, show] = useState("همه");
  const rows = v.actions.filter((a) => filter === "همه" || filter === a.kind);
  return (
    <section className="tasks">
      <header>
        <h2>
          اقدام‌های امروز <b className="count">{n(rows.length)}</b>
        </h2>
        <div className="toggle">
          {["همه", "کمبود", "انقضا"].map((t) => (
            <button key={t} aria-pressed={t === filter} onClick={() => show(t)}>
              {t}
            </button>
          ))}
        </div>
      </header>
      {!rows.length && <p>موردی برای این فیلتر وجود ندارد.</p>}
      {warn && <p role="alert">ذخیره‌سازی مرورگر در دسترس نیست.</p>}
      {rows.map((a) => {
        const id = [end, v.branch, a.kind, a.name].join("/"),
          risk = a.kind === "انقضا";
        return (
          <article key={id}>
            <div className={risk ? "badge amber" : "badge"}>
              <Icon i={risk ? 9 : 2} />
            </div>
            <div>
              <h3>
                {risk ? "فروش ویژه" : "سفارش"} {a.name}
              </h3>
              <span>
                {risk
                  ? "با فروش فعلی بخشی از موجودی تا انقضا باقی می‌ماند."
                  : "کمبود موجودی · پیشنهاد خرید " + n(a.qty) + " عدد."}
              </span>
            </div>
            <div className="amount">
              <strong>{m(a.amount)}</strong>
              <small>
                {risk ? "بهای در خطر انقضا" : "سود در خطر تا تحویل"}
              </small>
            </div>
            <div className="deadline">
              <b>
                <Icon i={19} />
                {a.due ? "تا " + n(a.due) + " روز دیگر" : "امروز"}
              </b>
              <small>{states[id] || "در انتظار تصمیم"}</small>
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
      <small className="local">
        تصمیم‌ها فقط در این مرورگر ذخیره می‌شوند. هیچ سفارشی ارسال نمی‌شود.
      </small>
    </section>
  );
}
function Report({
  v,
  page,
  data,
  select,
}: {
  v: View;
  page: number;
  data: Data;
  select: (id: string) => void;
}) {
  const [q, set] = useState("");
  const ps = v.products,
    cs = v.clients,
    f = v.forecast,
    c = v.campaign;
  const sum = (k: "capital" | "risk" | "lost") =>
    ps.reduce((a, p) => a + p[k], 0);
  const policy = data.policy;
  const driver = [...ps].sort(
    (a, b) => Math.abs(b.net - b.previous) - Math.abs(a.net - a.previous),
  )[0];
  const stockNote = (
    <section className="policy">
      <h2>سیاست پیشنهادی تأمین</h2>
      <p>
        تأمین عادی {n(policy.leadDays)} روز و ذخیره اطمینان{" "}
        {n(policy.safetyDays)} روز است. حد سفارش هر کالا بر اساس فروش روزانه در
        سی روز اخیر و زمان تحویل همان تأمین‌کننده محاسبه می‌شود. در سناریوی
        تأخیر، تحویل {n(policy.delayDays)} روز بیشتر طول می‌کشد.
      </p>
      <small>
        موجودی در پایان گزارش است. مقدار سفارش پس از کسر موجودی و سفارش در راه،
        برای {n(policy.reviewDays)} روز دیگر در بسته‌های {n(policy.pack)} عددی
        محاسبه می‌شود.
      </small>
    </section>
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
  const sales = (
    <>
      <KeyFigures v={v} />
      <Charts data={data} v={v} select={select} />
    </>
  );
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
        </>
      );
    case 1:
      return (
        <>
          {sales}
          <p>
            بیشترین تغییر فروش نسبت به دوره قبل مربوط به {driver.name} با{" "}
            {m(driver.net - driver.previous)} اختلاف است.
          </p>
          <Table
            title="فروش شعب"
            cols={["شعبه", "دوره انتخابی", "دوره پیشین", "تغییر"]}
            rows={Object.values(data.views)
              .filter((x) => x.period === v.period)
              .map((x) => [
                x.branch,
                m(x.net),
                m(x.previous),
                m(x.net - x.previous),
              ])}
          />
          <Catalog products={ps} />
        </>
      );
    case 2:
      return (
        <>
          {inventory}
          {stockNote}
          <Catalog products={ps} inventory />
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
              فروش {c.item} در هفت روز اخیر به دریافت‌کنندگان پیام در بازه
              انتخابی. بدون گروه مقایسه نمی‌توان اثر تبلیغ را تعیین کرد.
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
    case 8:
      return <Expansion data={data} v={v} />;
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
              "مصرف تا تحویل به اضافه " + n(policy.safetyDays) + " روز ذخیره",
              n(ps[0].point),
            ],
            [
              "خرید",
              "مصرف تا " +
                n(policy.reviewDays) +
                " روز پس از تحویل با ذخیره، منهای موجودی و سفارش در راه، گرد به بسته",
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
  const [more, setMore] = useState(false);
  const v = data.views[branch + "-" + period];
  const link = (i: number) => (
    <a
      key={i}
      href={"#" + i}
      aria-current={page === i ? "page" : undefined}
      onClick={() => setMore(false)}
    >
      <Icon i={i === 8 ? 10 : i} />
      {pages[i]}
    </a>
  );
  const brand = <img className="wordmark" src={logo} alt="NOVA نوا" />;
  const theme = (
    <button
      className="theme"
      aria-label="حالت تیره"
      aria-pressed={dark}
      onClick={() => d(!dark)}
    >
      <Icon i={dark ? 24 : 8} />
    </button>
  );
  const demo = <b className="demo">داده نمایشی</b>;
  return (
    <div
      className={dark ? "app dark" : "app"}
      onKeyDown={(e) => {
        if (e.key === "Escape") setMore(false);
      }}
    >
      <aside>
        <div className="brand">{brand}</div>
        <nav aria-label="گزارش‌ها">
          <small>مدیریت فروشگاه</small>
          {[0, 1, 2, 3, 4].map(link)}
          <small>برنامه‌ریزی</small>
          {[5, 8, 6].map(link)}
        </nav>
        <div className="aside-end">
          {link(7)}
          <small>
            <Icon i={19} /> آخرین به‌روزرسانی
          </small>
          <time>
            {new Date(data.generated).toLocaleString("fa-IR", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </time>
        </div>
      </aside>
      <main>
        <div className="mobile-top">
          {brand}
          {demo}
          {theme}
        </div>
        <header className="page-title">
          <div className="heading">
            <h1>{page === 0 ? "داشبورد مدیریت" : pages[page]}</h1>
            {demo}
            <small>
              {new Date(data.end).toLocaleDateString("fa-IR", {
                weekday: "long",
                timeZone: "UTC",
              })}
              ، {date(data.end)}
            </small>
          </div>
          <div className="filters">
            <label>
              <Icon i={12} />
              <select
                aria-label="شعبه"
                value={branch}
                onChange={(e) => b(e.target.value)}
              >
                {Object.values(data.views)
                  .filter((x) => x.period === 30)
                  .map((x) => (
                    <option key={x.store} value={x.store}>
                      {x.branch}
                    </option>
                  ))}
              </select>
              <Icon i={13} />
            </label>
            <label>
              <Icon i={11} />
              <select
                aria-label="بازه"
                value={period}
                onChange={(e) => h(e.target.value)}
              >
                {[7, 30, 90].map((t) => (
                  <option key={t} value={t}>
                    {n(t)} روز اخیر
                  </option>
                ))}
              </select>
              <Icon i={13} />
            </label>
            {theme}
          </div>
        </header>
        {v ? <Report v={v} page={page} data={data} select={b} /> : empty}
        <footer>
          داده نمایشی · افت فروش، کمبود کالا، انقضا و تأخیر تأمین‌کننده برای
          نمایش طراحی شده‌اند.
          <time>
            {new Date(data.generated).toLocaleString("fa-IR", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </time>
        </footer>
      </main>
      {more && (
        <button
          aria-label="بستن فهرست"
          className="shade"
          onClick={() => setMore(false)}
        />
      )}
      <nav className="bottom" aria-label="صفحات موبایل">
        {more && <div className="extra">{[3, 4, 5, 6, 7].map(link)}</div>}
        {[0, 1, 2, 8].map(link)}
        <button aria-expanded={more} onClick={() => setMore(!more)}>
          <Icon i={16} />
          بیشتر
        </button>
      </nav>
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
fetch("./data.json")
  .then((r) => r.json())
  .then((data) => {
    if (!data?.policy || !data?.views?.["0-30"]?.previousTrend) throw Error();
    root.render(<App data={data} />);
  })
  .catch(() =>
    root.render(
      <p role="alert">{empty} · لطفاً صفحه را تازه کنید و دوباره تلاش کنید.</p>,
    ),
  );
