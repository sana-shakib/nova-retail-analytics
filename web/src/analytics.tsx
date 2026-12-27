import { useState } from "react";
import { n, money as m, growth, breakEven, parseAmount } from "./helpers";
import { Icon, pct, empty, Table } from "./ui";
import type { Data, View, Product } from "./types";

const million = (rials: number) => n(rials / 1e7);
const round = (rials: number) => n(Math.round(rials / 10));
const byPeriod = (data: Data, h: number) =>
  Object.values(data.views).filter((x) => x.period === h);
function Delta({ current, prior }: { current: number; prior: number }) {
  const value = growth(current, prior);
  if (value === null) return <small>{empty}</small>;
  return (
    <b
      className={"delta " + (value < 0 ? "negative" : "positive")}
      aria-label={(value < 0 ? "کاهش " : "رشد ") + pct(Math.abs(value))}
    >
      <Icon i={value < 0 ? 21 : 20} />
      {pct(Math.abs(value))}
    </b>
  );
}
function Spark({ values }: { values: number[] }) {
  const low = Math.min(...values),
    range = Math.max(...values) - low || 1;
  const pts = values
    .map((y, i) =>
      [(100 * i) / (values.length - 1), 30 - (27 * (y - low)) / range].join(
        ",",
      ),
    )
    .join(" ");
  return (
    <svg
      className="spark"
      viewBox="0 0 100 34"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        points={pts}
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}
export function KeyFigures({ v }: { v: View }) {
  const capital = v.products.reduce((a, x) => a + x.capital, 0);
  const atRisk = v.products.filter((p) => p.expiry <= 30 && p.risk).length;
  return (
    <div className="metrics sales">
      {[
        {
          title: "سود ناخالص",
          value: v.profit,
          before: v.previousProfit,
          icon: 14,
          values: v.profitTrend,
        },
        {
          title: "فروش خالص",
          value: v.net,
          before: v.previous,
          icon: 15,
          values: v.trend,
        },
        {
          title: "ارزش موجودی انبار",
          value: capital,
          before: null,
          icon: 2,
          values: [],
        },
      ].map((c) => (
        <section key={c.title}>
          <div className="metric-name">
            <i>
              <Icon i={c.icon} />
            </i>
            {c.title}
          </div>
          <strong title={m(c.value)}>
            {round(c.value)} <em>تومان</em>
          </strong>
          {c.before !== null ? (
            <div className="detail">
              <Delta current={c.value} prior={c.before} /> نسبت به دوره قبل
              <Spark values={c.values} />
            </div>
          ) : (
            <div className="detail">
              <a href="#2" className="stock-status">
                <Icon i={9} />
                {n(atRisk)} کالا در خطر انقضای نزدیک <Icon i={17} />
              </a>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
function History({ v, end }: { v: View; end: string }) {
  const [profit, set] = useState(false),
    [hover, focus] = useState<number | null>(null);
  const current = profit ? v.profitTrend : v.trend,
    previous = profit ? v.previousProfitTrend : v.previousTrend;
  const low = Math.min(0, ...current, ...previous),
    high = Math.max(0, ...current, ...previous);
  const step = Math.ceil((high - low) / 4e7) * 1e7 || 1e7;
  const bottom = Math.floor(low / step) * step;
  const top = Math.max(bottom + 4 * step, Math.ceil(high / step) * step);
  const x = (i: number) => (600 * i) / (current.length - 1),
    y = (value: number) => 172 - (166 * (value - bottom)) / (top - bottom);
  const day = (i: number) =>
    new Date(
      Date.parse(end) - (current.length - i - 1) * 86400000,
    ).toLocaleDateString("fa-IR", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  const path = (values: number[]) =>
    values
      .map((v, i) =>
        i === 0
          ? "M0 " + y(v)
          : "C" +
            [
              (x(i - 1) + x(i)) / 2,
              y(values[i - 1]),
              (x(i - 1) + x(i)) / 2,
              y(v),
              x(i),
              y(v),
            ].join(" "),
      )
      .join(" ");
  const index =
    hover === null ? current.length - 1 : Math.min(current.length - 1, hover);
  return (
    <section className="history">
      <header>
        <h2>
          روند {profit ? "سود ناخالص" : "فروش"} <em>میلیون تومان</em>
        </h2>
        <div className="toggle">
          {["فروش", "سود"].map((t, i) => (
            <button
              key={t}
              aria-pressed={profit === !!i}
              onClick={() => set(!!i)}
            >
              {t}
            </button>
          ))}
        </div>
      </header>
      <div className="key">
        <span>دوره جاری</span>
        <span>دوره قبل</span>
      </div>
      <div className="plot" dir="ltr">
        <div className="levels">
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i}>{million(top - (i * (top - bottom)) / 4)}</span>
          ))}
        </div>
        <div className="area">
          <svg
            className="chart"
            viewBox="0 0 600 180"
            preserveAspectRatio="none"
            role="img"
            aria-label="مقایسه روند روزانه با دوره قبل از چپ به راست"
          >
            <defs>
              <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".24" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                d={"M0 " + (6 + i * 41.5) + "H600"}
                stroke="var(--line)"
                strokeDasharray="4 4"
              />
            ))}
            <path d={path(current) + " L600 172 H0Z"} fill="url(#wash)" />
            <path
              d={path(previous)}
              stroke="var(--compare)"
              strokeDasharray="5 6"
              strokeWidth="2"
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={path(current)}
              stroke="currentColor"
              strokeWidth="2.7"
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={"M" + x(index) + " 6V172"}
              stroke="currentColor"
              opacity=".5"
              strokeDasharray="4 4"
            />
            <circle
              cx={x(index)}
              cy={y(current[index])}
              r="5"
              stroke="var(--card)"
              strokeWidth="2"
              fill="currentColor"
            />
          </svg>
          <input
            className="cursor"
            type="range"
            min="0"
            max={current.length - 1}
            aria-label="جابه‌جایی بین روزها"
            aria-valuetext={day(index) + "، " + m(current[index])}
            value={index}
            onChange={(e) => focus(Number(e.target.value))}
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              focus(
                Math.max(
                  0,
                  Math.round(
                    ((current.length - 1) * (e.clientX - box.left)) / box.width,
                  ),
                ),
              );
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") focus(null);
            }}
            onFocus={() => focus(index)}
            onBlur={() => focus(null)}
          />
          {hover !== null && (
            <div className="tip" dir="rtl" aria-live="polite">
              <b>{day(index)}</b> · {m(current[index])}
              <br />
              دوره قبل · {m(previous[index])}
            </div>
          )}
          <div className="ticks">
            {Array.from({ length: 5 }, (_, j) => (
              <span key={j} dir="rtl">
                {day(Math.round((j * (current.length - 1)) / 4))}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
function Ranking({
  stores,
  v,
  select,
}: {
  stores: View[];
  v: View;
  select: (id: string) => void;
}) {
  const sorted = [...stores].sort((a, b) => b.profit - a.profit);
  return (
    <section className="ranking">
      <header>
        <h2>سود ناخالص شعب</h2>
        <a href="#8">
          توسعه شعب <Icon i={17} />
        </a>
      </header>
      <small>میلیون تومان در {n(v.period)} روز اخیر</small>
      <div className="ranks">
        {sorted.map((row) => (
          <button
            key={row.store}
            aria-pressed={row.store === v.store}
            onClick={() => select(String(row.store))}
            title={row.branch + " · " + m(row.profit)}
          >
            <span>{row.branch}</span>
            <b>{million(row.profit)}</b>
            <svg
              viewBox="0 0 300 7"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <rect width="300" height="7" rx="3.5" fill="var(--track)" />
              <rect
                width={
                  (Math.max(0, row.profit) * 300) /
                  Math.max(1, sorted[0].profit)
                }
                height="7"
                rx="3.5"
                fill="currentColor"
              />
            </svg>
          </button>
        ))}
      </div>
    </section>
  );
}
export function Charts({
  data,
  v,
  select,
}: {
  data: Data;
  v: View;
  select: (id: string) => void;
}) {
  return (
    <div className="charts">
      <History v={v} end={data.end} />
      <Ranking v={v} stores={byPeriod(data, v.period)} select={select} />
    </div>
  );
}
export function Catalog({
  products,
  inventory = false,
}: {
  products: Product[];
  inventory?: boolean;
}) {
  const [category, c] = useState(""),
    [brand, b] = useState("");
  const list = products.filter((p) => !category || p.category === category);
  const rows = list.filter((p) => !brand || p.brand === brand);
  const total = (key: "net" | "capital" | "profit") =>
    rows.reduce((a, p) => a + p[key], 0);
  return (
    <>
      <section className="catalog">
        <header>
          <h2>{inventory ? "جست‌وجو در انبار" : "عملکرد محصولات"}</h2>
          <div className="filters">
            <select
              aria-label="دسته کالا"
              value={category}
              onChange={(e) => {
                c(e.target.value);
                b("");
              }}
            >
              <option value="">همه دسته‌ها</option>
              {[...new Set(products.map((p) => p.category))].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <select
              aria-label="برند"
              value={brand}
              onChange={(e) => b(e.target.value)}
            >
              <option value="">همه برندها</option>
              {[...new Set(list.map((p) => p.brand))].sort().map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
        </header>
        <small>
          {n(rows.length)} کالا ·{" "}
          {inventory
            ? "ارزش موجودی " + m(total("capital"))
            : "فروش " + m(total("net")) + " · سود ناخالص " + m(total("profit"))}
        </small>
      </section>
      {inventory ? (
        <Table
          title="وضعیت کالا"
          cols={[
            "کالا",
            "دسته",
            "برند",
            "موجودی",
            "حد سفارش",
            "روز پوشش",
            "نزدیک‌ترین انقضا",
            "وضعیت",
          ]}
          rows={rows.map((p) => [
            p.name,
            p.category,
            p.brand,
            n(p.units),
            n(p.point),
            p.days === null ? empty : n(p.days),
            n(p.expiry) + " روز",
            p.idle ? "راکد" : p.buy ? "رو به اتمام" : "کافی",
          ])}
        />
      ) : (
        <Table
          title="فروش و سود کالا"
          cols={[
            "کالا",
            "دسته",
            "برند",
            "فروش خالص",
            "تغییر فروش",
            "سود ناخالص",
          ]}
          rows={[...rows]
            .sort((a, b) => b.profit - a.profit)
            .map((p) => [
              p.name,
              p.category,
              p.brand,
              m(p.net),
              m(p.net - p.previous),
              m(p.profit),
            ])}
        />
      )}
      {inventory && (
        <Table
          title="ارزش در خطر انقضا"
          cols={["کالا", "برند", "نزدیک‌ترین انقضا", "بهای در خطر"]}
          rows={rows
            .filter((p) => p.risk)
            .sort((a, b) => a.expiry - b.expiry)
            .map((p) => [p.name, p.brand, n(p.expiry) + " روز", m(p.risk)])}
        />
      )}
      {inventory && (
        <>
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
            rows={rows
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
            rows={rows.map((p) => [
              p.name,
              p.supplier,
              n(p.lead) + " روز",
              n(p.delay) + " روز",
              m(p.net),
            ])}
          />
        </>
      )}
    </>
  );
}
export function Expansion({ data, v }: { data: Data; v: View }) {
  const [fixed, setFixed] = useState(""),
    [variable, setVariable] = useState("");
  const group = byPeriod(data, 30);
  const profit = group.reduce((a, s) => a + s.profit, 0),
    before = group.reduce((a, s) => a + s.previousProfit, 0);
  const rising = group.filter((s) => s.profit > s.previousProfit);
  const change = growth(profit, before);
  const minimum = breakEven(
    v.net,
    v.profit,
    parseAmount(fixed),
    parseAmount(variable),
  );
  return (
    <>
      <section className="growth">
        <header>
          <h2>هدف ماهانه نوا · رشد سود ناخالص</h2>
          <Delta current={profit} prior={before} />
        </header>
        <strong>{m(profit)}</strong>
        <small>
          مجموع شبکه در ۳۰ روز اخیر در برابر {m(before)} در ۳۰ روز پیش از آن
        </small>
        <p>
          {change === null
            ? empty
            : change > 0
              ? "سود کل شبکه رشد کرده است."
              : "سود کل شبکه از دوره پیش بالاتر نرفته است."}{" "}
          از {n(group.length)} شعبه، {n(rising.length)} شعبه رشد سود داشته‌اند.
        </p>
      </section>
      <Table
        title={"مقایسه شعب در " + n(v.period) + " روز اخیر"}
        cols={[
          "شعبه",
          "فروش خالص",
          "سود ناخالص",
          "سود دوره قبل",
          "رشد سود",
          "سهم سود از فروش",
        ]}
        rows={byPeriod(data, v.period)
          .sort((a, b) => b.profit - a.profit)
          .map((x) => {
            const g = growth(x.profit, x.previousProfit);
            return [
              x.branch,
              m(x.net),
              m(x.profit),
              m(x.previousProfit),
              g === null ? empty : pct(g),
              x.net ? pct(x.profit / x.net) : empty,
            ];
          })}
      />
      <section className="scenario">
        <h2>برآورد فروش سربه‌سر شعبه جدید</h2>
        <p>
          اگر ترکیب کالا و قیمت‌ها مانند {v.branch} باشد، سهم سود ناخالص از فروش
          در این بازه {v.net ? pct(v.profit / v.net) : empty} است. هزینه‌ها را
          وارد کنید تا حداقل فروش ماهانه لازم برای پوشش آن‌ها برآورد شود.
        </p>
        <div className="fields">
          <label>
            هزینه ثابت ماهانه به تومان
            <input
              inputMode="numeric"
              value={fixed}
              onChange={(e) => setFixed(e.target.value)}
              placeholder="اجاره، حقوق و سایر هزینه‌های ثابت"
            />
          </label>
          <label>
            هزینه متغیر به درصد فروش
            <input
              inputMode="decimal"
              value={variable}
              onChange={(e) => setVariable(e.target.value)}
              placeholder="مثلاً کارمزد و ارسال، بدون بهای خرید"
            />
          </label>
        </div>
        <output aria-live="polite">
          {!fixed || !variable
            ? "هر دو هزینه را وارد کنید."
            : minimum !== null
              ? "فروش ماهانه لازم حدود " + n(minimum) + " تومان است."
              : parseAmount(fixed) > 0 && parseAmount(variable) >= 0
                ? "با این هزینه‌های متغیر، سود ناخالص کافی نیست."
                : "مبلغ مثبت و درصد معتبر وارد کنید."}
        </output>
        <small>
          هزینه راه‌اندازی و بازگشت سرمایه در این محاسبه نیست. این برآورد با
          داده نمایشی به‌تنهایی مبنای افتتاح شعبه نیست. اطلاعات واردشده ارسال
          نمی‌شود.
        </small>
      </section>
    </>
  );
}
