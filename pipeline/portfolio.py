"""Generate a self-contained Persian case study directly from the three databases."""

import base64
import sqlite3
from contextlib import closing
from html import escape
from pathlib import Path
from string import Template

DIGITS = str.maketrans("0123456789,.", "۰۱۲۳۴۵۶۷۸۹٬٫")


def num(n, precision=0):
    return f"{n:,.{precision}f}".translate(DIGITS)


def pct(value):
    return num(100 * value, 1) + "٪"


def table(headers, rows):
    head = "".join(f"<th>{escape(title)}</th>" for title in headers)
    body = "".join(
        "<tr>" + "".join(f"<td>{escape(str(value))}</td>" for value in row) + "</tr>"
        for row in rows
    )
    return f'<div class="scroll"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>'


def history_report(raw, clean):
    before, after = [
        db.execute("""SELECT count(*),sum(quantity),sum(total_amount),
        count(DISTINCT customer_id) FROM sales""").fetchone()
        for db in (raw, clean)
    ]
    accepted = clean.execute("SELECT count(*) FROM marketing_campaigns").fetchone()[0]
    all_campaigns = raw.execute("SELECT count(*) FROM marketing_campaigns").fetchone()[
        0
    ]
    metric_rows = []
    for label, old, new in zip(
        ("ردیف فروش", "تعداد کالا", "مبلغ فروش به ریال", "شناسه متمایز مشتری", "کمپین"),
        (*before, all_campaigns),
        (*after, accepted),
        strict=True,
    ):
        metric_rows.append([label, num(old), num(new), num(old - new)])
    example = clean.execute("""SELECT r.sale_id,b.display_name,r.sale_date,b.opening_date
        FROM sales_review r JOIN branches b USING(branch_id)
        WHERE r.reason='before_opening' ORDER BY r.sale_id LIMIT 1""").fetchone()
    lost = clean.execute(
        "SELECT count(*) FROM sales_review WHERE reason='before_opening'"
    ).fetchone()[0]
    reversed_dates = clean.execute(
        "SELECT count(*) FROM campaigns_review WHERE reason='reversed_dates'"
    ).fetchone()[0]
    totals = clean.execute("""SELECT category,sum(sales_rial) total FROM sales_by_brand
                            GROUP BY category ORDER BY total DESC""").fetchall()
    bars = "".join(
        f'<div class="bar"><b>{escape(label)}</b><progress value="{value}" max="{after[2]}"></progress><span>{pct(value / after[2])}</span></div>'
        for label, value in totals
    )
    details = clean.execute("""SELECT display_name,sale_rows,units,sales_rial,estimated_profit_rial
               FROM sales_by_branch ORDER BY sales_rial DESC""").fetchall()
    return dict(
        initial=num(before[0]),
        kept=num(after[0]),
        share=pct((before[0] - after[0]) / before[0]),
        late=num(lost),
        reversed=num(reversed_dates),
        difference=num(before[2] - after[2]),
        branch_count=num(len(details)),
        original_products=num(
            raw.execute("SELECT count(*) FROM products").fetchone()[0]
        ),
        campaigns=num(all_campaigns),
        audit=table(("شاخص", "خام", "پذیرفته‌شده", "اختلاف"), metric_rows),
        example=f"ردیف {num(example[0])} متعلق به {escape(example[1])} است. تاریخ فروش <bdi>{example[2]}</bdi> و تاریخ افتتاح <bdi>{example[3]}</bdi> ثبت شده است."
        if example
        else "",
        bars=bars,
        best_category=escape(totals[0][0]),
        category_pct=pct(totals[0][1] / after[2]),
        original_results=table(
            ("شعبه", "ردیف", "تعداد کالا", "فروش", "سود برآوردی"),
            [
                [
                    row[0],
                    num(row[1]),
                    num(row[2]),
                    num(row[3] / 1e7, 1),
                    num(row[4] / 1e7, 1),
                ]
                for row in details
            ],
        ),
        old_profit=num(sum(row[4] for row in details) / 1e7, 1),
        old_total=num(after[2] / 1e7, 1),
    )


def demo_report(db, snapshot):
    def scalar(sql):
        return db.execute(sql).fetchone()[0]

    counts = {
        key: num(scalar(f'SELECT count(*) FROM "{key}"'))
        for key in ("orders", "order_lines", "customers", "returns", "products")
    }
    kpis = db.execute("""SELECT branch,net,profit,previousProfit FROM branch_kpis
                        WHERE days_in_period=30 ORDER BY profit DESC""").fetchall()
    forecasts = db.execute("""SELECT branch,winner,checks,value,low,high,wape_mean,wape_year,wape_forest,wape_recent
                             FROM forecasts WHERE days_in_period=30 ORDER BY store""").fetchall()
    winners = db.execute(
        "SELECT winner,count(*) FROM forecasts GROUP BY winner ORDER BY count(*) DESC"
    ).fetchall()
    pair = db.execute("""SELECT branch,pair,support,confidence,lift FROM basket
        WHERE days_in_period=30 ORDER BY support DESC, confidence DESC LIMIT 1""").fetchone()
    item = db.execute("""SELECT branch,name,amount,due FROM priorities WHERE kind='انقضا'
                       AND days_in_period=30 ORDER BY amount DESC LIMIT 1""").fetchone()
    total = sum(x[1] for x in kpis)
    profit = sum(x[2] for x in kpis)
    previous = sum(x[3] for x in kpis)
    return dict(
        **counts,
        day=snapshot["end"],
        brands=num(scalar("SELECT count(DISTINCT brand) FROM products")),
        total=num(total / 1e7, 1),
        profit=num(profit / 1e7, 1),
        prior=num(previous / 1e7, 1),
        change=pct(abs(profit / previous - 1)),
        direction="رشد"
        if profit > previous
        else "افت"
        if profit < previous
        else "تغییر",
        higher=num(sum(x[2] > x[3] for x in kpis)),
        kpis=table(
            ("شعبه", "فروش خالص", "سود ناخالص", "سود دوره قبل", "رشد سود"),
            [
                [s, num(v / 1e7, 1), num(p / 1e7, 1), num(q / 1e7, 1), pct(p / q - 1)]
                for s, v, p, q in kpis
            ],
        ),
        risk=f"در {escape(item[0])}، حدود {num(item[2] / 1e7, 1)} میلیون تومان از بهای خرید «{escape(item[1])}» تا {num(item[3])} روز دیگر در خطر است. موجودی سری نزدیک به انقضا را پیش از تخفیف یا انتقال بررسی کنید."
        if item
        else "در اولویت‌های فعلی موردی گزارش نشده است.",
        pair=f"در {escape(pair[0])}، «{escape(pair[1])}» در {pct(pair[2])} فاکتورها دیده شد. از خریداران کالای اول، {pct(pair[3])} کالای دوم را هم خریدند. احتمال همراهی {num(pair[4], 2)} برابر احتمال معمول بود. این الگوی ساختگی فقط نمونه‌ای برای آزمودن چیدمان است."
        if pair
        else "نمونه‌ای در دسترس نیست.",
        models="، ".join(
            f"{escape(name)} در {num(count)} مورد" for name, count in winners
        ),
        forecast=table(
            (
                "شعبه",
                "میانگین",
                "پارسال",
                "جنگل تصادفی",
                "آخرین دوره",
                "روش منتخب",
                "پیش‌بینی",
                "بازه برآوردی",
            ),
            [
                [
                    s,
                    pct(a),
                    pct(b),
                    pct(c),
                    pct(recent),
                    w,
                    num(v / 1e7, 1),
                    num(lo / 1e7, 1) + " تا " + num(hi / 1e7, 1),
                ]
                for s, w, checks, v, lo, hi, a, b, c, recent in forecasts
            ],
        ),
        forecast_count=num(len(forecasts)),
        runs=num(sum(k for _, k in winners)),
        min_checks=num(min((r[2] for r in forecasts), default=0)),
    )


def render(base, snapshot):
    root = Path(__file__).resolve().parents[1]
    font = next((root / "web/dist/assets").glob("estedad-arabic*.woff2"))
    template = Template((root / "pipeline/report.html").read_text(encoding="utf-8"))
    with (
        closing(sqlite3.connect(base / "01_original/01_raw.sqlite")) as raw,
        closing(sqlite3.connect(base / "02_clean/02_clean.sqlite")) as clean,
        closing(sqlite3.connect(base / "03_dashboard/03_demo.sqlite")) as model,
    ):
        html = template.substitute(
            font=base64.b64encode(font.read_bytes()).decode(),
            logo=(base / "NOVA.svg").read_text(encoding="utf-8"),
            **history_report(raw, clean),
            **demo_report(model, snapshot),
        )
    (base / "START.html").write_text(html, encoding="utf-8")
