"""Portable case study. Run from a checkout after building web/dist."""

import argparse
import base64
import csv
import hashlib
import json
import re
import shutil
import sqlite3
import subprocess
from contextlib import closing
from datetime import date
from pathlib import Path

import pandas as pd

from .catalog import SOURCE
from .data import generate
from .portfolio import render

ROOT = SOURCE.parent
FILES = ("branches", "products", "sales", "marketing_campaigns")
METHODS = ("میانگین سه دوره", "همین دوره پارسال", "جنگل تصادفی", "آخرین دوره")


def validate(connection):
    if connection.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
        raise ValueError("Invalid SQLite file")
    if connection.execute("PRAGMA foreign_key_check").fetchall():
        raise ValueError("Missing linked record")


def history(folder):
    before = folder / "01_raw.sqlite"
    with closing(sqlite3.connect(before)) as raw:
        for name in FILES:
            source = SOURCE / (name + ".csv")
            shutil.copy2(source, folder)
            pd.read_csv(source, encoding="utf-8-sig").to_sql(name, raw, index=False)
        validate(raw)
    with closing(sqlite3.connect(folder / "02_clean.sqlite")) as db:
        db.execute("PRAGMA foreign_keys=ON")
        db.execute("ATTACH DATABASE ? AS raw", (str(before),))
        db.executescript((ROOT / "pipeline/clean.sql").read_text(encoding="utf-8"))
        db.execute("""CREATE TABLE reconciliation AS
         SELECT 'sales' AS source, (SELECT count(*) FROM raw.sales) AS original,
         (SELECT count(*) FROM sales) AS accepted,
         (SELECT count(*) FROM sales_review) AS review
         UNION ALL SELECT 'marketing_campaigns', (SELECT count(*) FROM raw.marketing_campaigns),
         (SELECT count(*) FROM marketing_campaigns), (SELECT count(*) FROM campaigns_review)""")
        if db.execute(
            "SELECT * FROM reconciliation WHERE original<>accepted+review"
        ).fetchall():
            raise ValueError("Row count mismatch")
        if db.execute("""SELECT (SELECT sum(total_amount) FROM raw.sales)
                          - (SELECT coalesce(sum(total_amount),0) FROM sales)
                          - (SELECT coalesce(sum(total_amount),0) FROM sales_review)""").fetchone()[
            0
        ]:
            raise ValueError("Sales do not reconcile")
        db.commit()
        validate(db)


# Explicit relations keep model IDs separate from the historical ID space.
DDL = """
CREATE TABLE branches(id INTEGER PRIMARY KEY, code INTEGER UNIQUE, name TEXT, city TEXT, opened TEXT);
CREATE TABLE suppliers(id INTEGER PRIMARY KEY,name TEXT);
CREATE TABLE products(id INTEGER PRIMARY KEY,code INTEGER UNIQUE,name TEXT,category TEXT,
 brand TEXT,price INTEGER,cost INTEGER,supplier INTEGER REFERENCES suppliers,pack INTEGER);
CREATE TABLE customers(id INTEGER PRIMARY KEY,name TEXT,city TEXT,consent INTEGER);
CREATE TABLE inventory_lots(id INTEGER PRIMARY KEY,branch INTEGER REFERENCES branches,
 product INTEGER REFERENCES products,arrival TEXT,expiry TEXT,stock INTEGER CHECK(stock>=0));
CREATE TABLE orders(id INTEGER PRIMARY KEY,branch INTEGER REFERENCES branches,
 customer INTEGER REFERENCES customers,date TEXT,channel TEXT,amount INTEGER);
CREATE TABLE order_lines("order" INTEGER REFERENCES orders,product INTEGER REFERENCES products,
 lot INTEGER REFERENCES inventory_lots,qty INTEGER CHECK(qty>0),price INTEGER,cost INTEGER,
 discount INTEGER,PRIMARY KEY("order",product));
CREATE TABLE payments("order" INTEGER PRIMARY KEY REFERENCES orders,amount INTEGER,method TEXT);
CREATE TABLE returns("order" INTEGER, product INTEGER,amount INTEGER,reason TEXT,method TEXT,
 PRIMARY KEY("order",product),FOREIGN KEY("order",product) REFERENCES order_lines);
CREATE TABLE feedback("order" INTEGER PRIMARY KEY REFERENCES orders,rating INTEGER,comment TEXT);
CREATE TABLE purchase_orders(branch INTEGER REFERENCES branches,product INTEGER REFERENCES products,
 supplier INTEGER REFERENCES suppliers, placed TEXT,promised TEXT,actual TEXT,qty INTEGER,
 PRIMARY KEY(branch,product,placed));
CREATE TABLE campaigns(branch INTEGER PRIMARY KEY REFERENCES branches,product INTEGER REFERENCES products,
 item TEXT,start TEXT,cost INTEGER,name TEXT);
CREATE TABLE campaign_exposures(campaign INTEGER REFERENCES campaigns,customer INTEGER REFERENCES customers,
 date TEXT,PRIMARY KEY(campaign,customer));
CREATE VIEW line_results AS
 SELECT o.id AS invoice_id,o.date,o.branch,o.customer,l.product,l.qty,
 l.price*l.qty-l.discount AS billed,coalesce(r.amount,0) AS refund,
 l.price*l.qty-l.discount-coalesce(r.amount,0) AS net_rial,
 (l.price-l.cost)*l.qty-l.discount-coalesce(r.amount,0) AS profit_rial
 FROM orders o JOIN order_lines l ON o.id=l."order"
 LEFT JOIN returns r ON r."order"=l."order" AND r.product=l.product;
CREATE TABLE expenses(branch INTEGER REFERENCES branches, date TEXT,
 rent INTEGER NOT NULL, payroll INTEGER NOT NULL, operations INTEGER NOT NULL,
 interest INTEGER NOT NULL, marketing INTEGER NOT NULL, PRIMARY KEY(branch,date));
CREATE VIEW daily_income AS
 WITH gross AS (
   SELECT branch,date,sum(net_rial) sales,sum(profit_rial) profit
   FROM line_results GROUP BY branch,date
 ), statement AS (
   SELECT e.*,coalesce(g.sales,0) net,coalesce(g.profit,0) profit,
          coalesce(g.profit,0)-rent-payroll-operations-interest-marketing pretax
   FROM expenses e LEFT JOIN gross g USING(branch,date)
 )
 SELECT *,max(0,pretax)/5 tax,pretax-max(0,pretax)/5 net_profit FROM statement;
CREATE INDEX orders_time ON orders(branch,date);
"""


def results(db, snapshot):
    summaries, predictions, actions, items, pairs = [], [], [], [], []
    for v in snapshot["views"].values():
        tag = {
            "store": v["store"],
            "branch": v["branch"],
            "days_in_period": v["period"],
        }
        summaries.append(
            {
                **tag,
                **{
                    k: v[k]
                    for k in ("net", "previous", "profit", "previousProfit", "netProfit", "previousNetProfit", "repeat")
                },
            }
        )
        for target, name in [
            (actions, "actions"),
            (items, "products"),

        ]:
            target.extend({**tag, **row} for row in v[name])
        for pair in v["pairs"]:
            pairs.append(
                {
                    **tag,
                    "pair": pair["names"],
                    **dict(
                        zip(
                            ("support", "confidence", "lift"),
                            pair["stats"],
                            strict=True,
                        )
                    ),
                }
            )
        f = v["forecast"]
        if f:
            predictions.append(
                {
                    **tag,
                    "winner": METHODS[f["best"]],
                    **{k: f[k] for k in ("checks", "value", "low", "high")},
                    **dict(
                        zip(
                            ("wape_mean", "wape_year", "wape_forest", "wape_recent"),
                            f["errors"],
                            strict=True,
                        )
                    ),
                }
            )
    for name, rows in [
        ("branch_kpis", summaries),
        ("forecasts", predictions),
        ("priorities", actions),
        ("product_kpis", items),
        ("customer_groups", [dict(store=k,group_index=i,**group) for k,panel in snapshot["audience"].items() for i,group in enumerate(panel["groups"])]),
        ("basket", pairs),
    ]:
        if rows:
            pd.DataFrame(rows).to_sql(name, db, index=False)
    # Recalculate every branch/period from the line ledger, independently of pandas.
    db.execute("CREATE TEMP TABLE daily AS SELECT * FROM daily_income")
    for item in summaries:
        totals = db.execute(
            """SELECT sum(net),sum(profit),sum(net_profit),count(*) FROM daily
            WHERE branch=? AND date>date(?,?) AND date<=?""",
            (
                item["store"],
                snapshot["end"],
                f"-{item['days_in_period']} days",
                snapshot["end"],
            ),
        ).fetchone()
        if totals != (item["net"], item["profit"], item["netProfit"], item["days_in_period"]):
            raise ValueError(
                f"Inconsistent snapshot for {item['branch']}, check date and seed"
            )


def demo(folder, snapshot, seed):
    data = generate(date.fromisoformat(snapshot["end"]), seed)
    with closing(sqlite3.connect(folder / "03_demo.sqlite")) as db:
        db.execute("PRAGMA foreign_keys=ON")
        db.executescript(DDL)
        for name in (
            "branches",
            "suppliers",
            "products",
            "customers",
            "inventory_lots",
            "orders",
            "order_lines",
            "payments",
            "returns",
            "feedback",
            "purchase_orders",
            "campaigns",
            "campaign_exposures",
            "expenses",
        ):
            rows = data[name]
            if not rows:
                continue
            keys = list(rows[0])
            columns = ",".join(f'"{key}"' for key in keys)
            placeholders = ",".join("?" for _ in keys)

            def normalize(value):
                return value.isoformat() if isinstance(value, date) else value

            db.executemany(
                f'INSERT INTO "{name}"({columns}) VALUES ({placeholders})',
                (tuple(normalize(row[key]) for key in keys) for row in rows),
            )
        db.execute(
            "CREATE TABLE run_info(report_end TEXT, seed INTEGER, generated_utc TEXT, policy TEXT)"
        )
        db.execute(
            "INSERT INTO run_info VALUES(?,?,?,?)",
            (
                snapshot["end"],
                seed,
                snapshot["generated"],
                json.dumps(snapshot["policy"]),
            ),
        )
        db.commit()
        results(db, snapshot)
        db.commit()
        validate(db)


def export_tables(path, folder):
    folder.mkdir()
    with closing(sqlite3.connect(path)) as db:
        names = db.execute("""SELECT name FROM sqlite_master WHERE type IN ('table','view')
                         AND name NOT LIKE 'sqlite_%' ORDER BY name""").fetchall()
        dictionary = []
        for (name,) in names:
            result = db.execute(f'SELECT * FROM "{name}"')
            with (folder / f"{name}.csv").open(
                "w", encoding="utf-8-sig", newline=""
            ) as stream:
                writer = csv.writer(stream)
                writer.writerow([c[0] for c in result.description])
                for row in result:
                    writer.writerow(
                        [
                            "'" + v
                            if isinstance(v, str)
                            and v.lstrip().startswith(("=", "+", "-", "@"))
                            else v
                            for v in row
                        ]
                    )
            links = {
                r[3]: r[2] + "." + (r[4] or "(PK)")
                for r in db.execute(f'PRAGMA foreign_key_list("{name}")')
            }
            count = db.execute(f'SELECT count(*) FROM "{name}"').fetchone()[0]
            for _, field, kind, _, _, pk in db.execute(f'PRAGMA table_info("{name}")'):
                dictionary.append(
                    (path.name, name, count, field, kind, pk, links.get(field, ""))
                )
        return dictionary


def encoded(blob):
    return base64.b64encode(blob).decode("ascii")


def offline(dist, target):
    """Inline the pinned Vite build, with hashes for the offline policy."""
    html = (dist / "index.html").read_text(encoding="utf-8")
    assets = dist / "assets"
    css = next(assets.glob("*.css")).read_text(encoding="utf-8")
    for font in assets.glob("*.woff2"):
        css = css.replace(
            "./" + font.name, "data:font/woff2;base64," + encoded(font.read_bytes())
        )
    icon = next(assets.glob("icon*.svg"))
    html = html.replace(
        "./assets/" + icon.name,
        "data:image/svg+xml;base64," + encoded(icon.read_bytes()),
    )
    js = next(assets.glob("*.js")).read_text(encoding="utf-8")
    payload = (dist / "data.json").read_text(encoding="utf-8").replace("<", r"\u003c")
    js, count = re.subn(
        r'fetch\([`"\x27]\./data\.json[`"\x27]\)',
        lambda _: "Promise.resolve({json:()=>(" + payload + ")})",
        js,
    )
    if count != 1:
        raise ValueError("Review Vite data loading before bundling offline")

    def digest(s):
        return encoded(hashlib.sha256(s.encode()).digest())

    html = re.sub(
        "<script .*?</script>",
        lambda _: '<script type="module">' + js + "</script>",
        html,
    )
    html = re.sub(
        '<link rel="stylesheet".*?>', lambda _: "<style>" + css + "</style>", html
    )
    html = html.replace(
        "default-src 'self'",
        f"default-src 'none'; script-src 'sha256-{digest(js)}'; style-src 'sha256-{digest(css)}'",
    )
    target.write_bytes(html.encode())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=ROOT / "delivery")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    base = args.out.resolve()
    dist = ROOT / "web/dist"
    snapshot = json.loads((dist / "data.json").read_text(encoding="utf-8"))
    if base.exists() and any(base.iterdir()):
        raise SystemExit("Use --out with a new folder to keep previous exports.")
    base.mkdir(exist_ok=True, parents=True)
    raw, clean, model, code = [
        base / name for name in ("01_original", "02_clean", "03_dashboard", "04_source")
    ]
    for item in (raw, clean, model, code):
        item.mkdir()
    history(raw)
    (raw / "02_clean.sqlite").rename(clean / "02_clean.sqlite")
    demo(model, snapshot, args.seed)
    shutil.copyfile(dist / "data.json", model / "data.json")
    shutil.copyfile(ROOT / "web/src/nova.svg", base / "NOVA.svg")
    offline(dist, base / "NOVA.html")
    dictionary = []
    for path in [
        raw / "01_raw.sqlite",
        clean / "02_clean.sqlite",
        model / "03_demo.sqlite",
    ]:
        dictionary.extend(export_tables(path, path.parent / "csv"))
    with (base / "dictionary.csv").open("w", encoding="utf-8-sig", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(
            ["database", "table", "rows", "column", "type", "pk_order", "references"]
        )
        writer.writerows(dictionary)
    # Package tracked project files only, also when rebuilding from an extracted source ZIP.
    if (ROOT / ".git").exists():
        paths = (
            subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT)
            .decode()
            .split("\0")
        )
        paths = [Path(p) for p in paths if p]
    else:
        paths = [
            Path(p)
            for p in (ROOT / "SOURCE_FILES.txt")
            .read_text(encoding="utf-8")
            .splitlines()
        ]
    for path in paths:
        if path.is_absolute() or ".." in path.parts or (ROOT / path).is_symlink():
            raise ValueError("Unsafe source path")
        (code / path).parent.mkdir(exist_ok=True, parents=True)
        shutil.copyfile(ROOT / path, code / path)
    (code / "SOURCE_FILES.txt").write_text(
        "\n".join(p.as_posix() for p in paths), encoding="utf-8"
    )
    shutil.copyfile(ROOT / "docs/handover.md", base / "GUIDE-fa.md")
    render(base, snapshot)
    with (base / "SHA256SUMS.txt").open("w", encoding="utf-8") as out:
        for path in sorted(base.rglob("*")):
            if path.is_file() and path.name != "SHA256SUMS.txt":
                out.write(
                    hashlib.sha256(path.read_bytes()).hexdigest()
                    + "  "
                    + path.relative_to(base).as_posix()
                    + "\n"
                )
    print(
        "Validated all databases and matched",
        len(snapshot["views"]),
        "branch-period results.",
    )


if __name__ == "__main__":
    main()
