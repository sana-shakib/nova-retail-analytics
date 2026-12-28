import argparse
import json
import math
from datetime import UTC, date, datetime
from itertools import permutations
from pathlib import Path

import pandas as pd

from .campaigns import campaigns
from .catalog import POLICY
from .data import generate
from .metrics import basket, customer, forecast, repeat, sale, segment, stock


def build(end, seed=42):
    data = generate(end, seed)
    refunds = {(x["order"], x["product"]): x["amount"] for x in data["returns"]}
    rows = []
    for l in data["order_lines"]:
        o = data["orders"][l["order"]]
        net, profit = sale(l, refunds.get((o["id"], l["product"]), 0))
        rows.append(
            [
                o["branch"],
                (end - o["date"]).days,
                o["id"],
                o["customer"],
                l["product"],
                l["qty"],
                net,
                profit,
            ]
        )
    frame = pd.DataFrame(
        rows,
        columns=[
            "branch",
            "age",
            "invoice",
            "customer",
            "product",
            "qty",
            "net",
            "profit",
        ],
    )
    result = {}
    for b in data["branches"]:
        j = b["id"]
        f = frame[frame.branch == j]
        daily = (
            f.groupby("age")
            .net.sum()
            .reindex(range((end - b["opened"]).days, -1, -1), fill_value=0)
            .tolist()
        )
        profit_daily = (
            f.groupby("age")
            .profit.sum()
            .reindex(range(179, -1, -1), fill_value=0)
            .tolist()
        )
        exposed = {
            x["customer"] for x in data["campaign_exposures"] if x["campaign"] == j
        }
        campaign = data["campaigns"][j]
        campaign["sales"] = int(
            f[
                (f.age < 7)
                & (f["product"] == campaign["product"])
                & f.customer.isin(exposed)
            ].net.sum()
        )
        for h in (7, 30, 90):
            cur = f[f.age < h]
            prev = f[(f.age >= h) & (f.age < 2 * h)]
            products = []
            for p in data["products"]:
                i = p["id"]
                sub = f[f["product"] == i]
                lots = [
                    ((l["expiry"] - end).days, l["stock"])
                    for l in data["inventory_lots"]
                    if l["branch"] == j and l["product"] == i and l["stock"]
                ]
                po = [
                    x
                    for x in data["purchase_orders"]
                    if x["branch"] == j and x["product"] == i
                ]
                lead = (po[0]["actual"] - po[0]["placed"]).days
                pending = sum(x["qty"] for x in po if not x["actual"])
                s = stock(
                    lots,
                    int(sub[sub.age < 30].qty.sum()),
                    int(sub[sub.age < 90].qty.sum()),
                    lead,
                    pending,
                    p["pack"],
                    p["cost"],
                    p["price"],
                )
                products.append(
                    dict(
                        **s,
                        name=p["name"],
                        category=p["category"],
                        brand=p["brand"],
                        code=p["code"],
                        profit=int(sub[sub.age < h].profit.sum()),
                        expiry=min(d for d, q in lots),
                        cost=p["cost"],
                        lead=lead,
                        pending=pending,
                        supplier=data["suppliers"][p["supplier"]]["name"],
                        delay=(po[0]["actual"] - po[0]["promised"]).days,
                        net=int(sub[sub.age < h].net.sum()),
                        previous=int(prev[prev["product"] == i].net.sum()),
                    )
                )
            clients = []
            for cid, g in cur.groupby("customer"):
                c = data["customers"][cid]
                clients.append(
                    dict(
                        name=c["name"],
                        consent=c["consent"],
                        **customer(
                            g.drop_duplicates("invoice").age.tolist(), int(g.net.sum())
                        ),
                    )
                )
            for key in ("last", "count", "amount"):
                scores = pd.Series([x[key] for x in clients]).rank(
                    pct=True, ascending=key != "last"
                )
                for x, score in zip(clients, scores):
                    x[key + "Score"] = math.ceil(score * 5)
            for x in clients:
                x["segment"] = segment(
                    x["lastScore"], x["countScore"], x["amountScore"]
                )
            sets = {i: set(g.invoice) for i, g in cur.groupby("product")}
            invoice_count = cur.invoice.nunique()
            pairs = [
                dict(
                    names=products[a]["name"] + " ← " + products[z]["name"],
                    stats=basket(
                        len(sets[a]),
                        len(sets[z]),
                        len(sets[a] & sets[z]),
                        invoice_count,
                    ),
                )
                for a, z in permutations(sets, 2)
                if sets[a] & sets[z]
            ]
            result[f"{j}-{h}"] = dict(
                branch=b["name"],
                store=j,
                period=h,
                net=int(cur.net.sum()),
                previous=int(prev.net.sum()),
                profit=int(cur.profit.sum()),
                previousProfit=sum(profit_daily[-2 * h : -h]),
                profitTrend=profit_daily[-h:],
                previousProfitTrend=profit_daily[-2 * h : -h],
                previousTrend=daily[-2 * h : -h],
                trend=daily[-h:],
                products=products,
                clients=clients,
                repeat=repeat(clients),
                pairs=sorted(pairs, key=lambda x: -x["stats"][2])[:5],
                campaign=campaign,
                forecast=forecast(daily, h),
            )
    for key, r in result.items():
        actions = []
        for i, p in enumerate(r["products"]):
            donors = [
                (t["products"][i]["units"] - t["products"][i]["point"], t["branch"])
                for t in result.values()
                if t["period"] == r["period"] and t["branch"] != r["branch"]
            ]
            spare, branch = max(donors)
            p["transfer"] = min(max(0, spare), p["buy"])
            p["from"] = branch
            if p["risk"]:
                actions.append(
                    dict(
                        kind="انقضا",
                        name=p["name"],
                        amount=p["risk"],
                        due=p["expiry"],
                        qty=p["units"],
                    )
                )
            if p["buy"]:
                actions.append(
                    dict(
                        kind="کمبود",
                        name=p["name"],
                        amount=p["lost"],
                        due=max(0, int(p["days"] or 0) - p["lead"]),
                        qty=p["buy"],
                    )
                )
        # Reserve a slot for each kind before filling by urgency.
        actions.sort(key=lambda x: (x["due"], -x["amount"]))
        chosen = actions[:7]
        if (
            chosen
            and any(x["kind"] != chosen[0]["kind"] for x in actions)
            and all(x["kind"] == chosen[0]["kind"] for x in chosen)
        ):
            chosen[-1] = next(x for x in actions if x["kind"] != chosen[0]["kind"])
        r["actions"] = chosen
    return dict(
        campaigns=campaigns(end, seed),
        en=json.loads(Path(__file__).with_name("en.json").read_text(encoding="utf-8")),
        end=end, generated=datetime.now(UTC).isoformat(), views=result, policy=POLICY
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--end", type=date.fromisoformat, default=date.today())
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    path = Path("web/public/data.json")
    path.parent.mkdir(exist_ok=True)
    path.write_text(
        json.dumps(
            build(args.end, args.seed), ensure_ascii=False, default=str, allow_nan=False
        )
    )
