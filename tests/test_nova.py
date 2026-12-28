from collections import Counter
from datetime import date

import pytest

from pipeline.data import generate
from pipeline.metrics import basket, customer, forecast, repeat, sale, stock


def test_ledger():
    end = date(2026, 3, 21)
    d = generate(end)
    assert d == generate(end)
    totals = Counter()
    for l in d["order_lines"]:
        o = d["orders"][l["order"]]
        lot = d["inventory_lots"][l["lot"]]
        assert lot["branch"] == o["branch"] and lot["product"] == l["product"]
        assert (
            d["branches"][o["branch"]]["opened"]
            <= lot["arrival"]
            <= o["date"]
            < lot["expiry"]
        )
        totals[o["id"]] += l["price"] * l["qty"] - l["discount"]
    assert all(x["stock"] >= 0 for x in d["inventory_lots"])
    for o, p in zip(d["orders"], d["payments"], strict=True):
        assert p["order"] == o["id"] and p["amount"] == o["amount"] == totals[o["id"]]


def test_money():
    assert sale(dict(qty=3, price=100, discount=10, cost=50), 90) == (200, 50)


def test_inventory():
    s = stock([(3, 5), (2, 5)], 60, 80, 6, 3, 6, 10, 15)
    assert s == dict(
        units=10, days=5, capital=100, point=18, buy=36, risk=40, idle=False, lost=10
    )
    assert stock([(200, 121)], 30, 90, 1, 0, 6, 1, 2)["idle"]
    assert stock([(1, 2)], 0, 0, 1, 0, 6, 1, 2)["idle"]


def test_clients():
    a = customer([11, 16, 21], 100)
    assert a["churn"] and a["gap"] == 5
    assert not customer([10, 15], 40)["churn"]
    assert repeat([a, customer([1], 20)]) == 0.5
    assert basket(4, 5, 3, 10) == pytest.approx([0.3, 0.75, 1.5])


def test_forecast():
    f = forecast([10] * 1000, 30)
    assert f["low"] == f["high"] == f["value"] == 300
    assert f["errors"] == [0, 0, 0, 0]


def test_rfm():
    from pipeline.metrics import segment

    assert segment(5, 4, 4) == "ویژه"
    assert segment(4, 3, 3) == "وفادار"
    assert segment(4, 1, 1) == "تازه‌وارد"
    assert segment(1, 1, 1) == "نیازمند پیگیری"


def test_catalogue_and_stores():
    from pipeline.catalog import catalogue, read_rows, stores

    rows = read_rows("branches.csv")
    assert len(stores()) == len(rows) == 5
    for b, r in zip(stores(), rows, strict=True):
        assert b["name"] == "نوا " + r["city"]
        assert b["opened"] == date.fromisoformat(r["opening_date"])
    active = [r for r in read_rows("products.csv") if r["status"] == "فعال"]
    assert {(p["category"], p["brand"], p["name"]) for p in catalogue()} == {
        (r["category"], r["brand"], r["product_name"]) for r in active
    }
    for p in catalogue():
        r = next(r for r in active if int(r["product_id"]) == p["code"])
        assert (r["brand"], int(r["price"]), int(r["cost"])) == (
            p["brand"],
            p["price"],
            p["cost"],
        )


def test_order_policy():
    # 2 units/day, one week to receive, 3 buffer days and 2 weeks between orders.
    s = stock([(50, 20)], 60, 180, 7, 6, 6, 30, 50)
    assert s["point"] == 20
    assert s["buy"] == 24
    assert stock([(50, 21)], 60, 180, 7, 0, 6, 30, 50)["buy"] == 0


def test_five_branch_reports(monkeypatch):
    from pipeline import build
    from pipeline.notify import report

    monkeypatch.setattr(build, "forecast", lambda daily, period: None)
    data = build.build(date(2026, 3, 21))
    assert len(data["views"]) == 5 * len(data["periods"])
    for v in data["views"].values():
        assert v["netProfit"] == sum(v["netProfitTrend"]) == v["profit"] - sum(v["expenses"].values())
        if v["comparable"]:
            assert v["previousNetProfit"] == sum(v["previousNetProfitTrend"])
        else:
            assert v["previousNetProfit"] is None
        assert v["grossSales"] == v["net"] + v["discounts"] + v["refunds"]
        assert v["grossSales"] == sum(p["grossSales"] for p in v["products"])
        assert all(p["net"] == p["grossSales"] - p["discounts"] - p["refunds"] for p in v["products"])
        assert sum(v["trend"]) == v["net"] == sum(p["net"] for p in v["products"])
        assert (
            sum(v["profitTrend"])
            == v["profit"]
            == sum(p["profit"] for p in v["products"])
        )
        assert sum(v["previousProfitTrend"]) == v["previousProfit"]
        assert sum(v["previousTrend"]) == v["previous"]
        assert len(v["trend"]) == v["period"]
        assert v["campaign"]["item"] == v["products"][v["campaign"]["product"]]["name"]
        assert len(v["actions"]) <= 7
    assert 2 <= len(report(data).splitlines()) <= 7
    assert report(data).startswith("داده نمایشی") and report(data).endswith("/#0")


def test_recent_baseline():
    series = [10] * 970 + [20] * 30
    f = forecast(series, 30)
    assert f["errors"][3] == pytest.approx(300 / 2100)
    assert f["errors"][f["best"]] == min(f["errors"])


def test_campaign_scenarios():
    from pipeline.campaigns import campaigns
    rows = campaigns(date(2026, 3, 21), 42)
    assert len(rows) >= 20
    assert len({(c["channel"], c["style"]) for c in rows}) == 20
    assert {c["gross"] > sum(c[k] for k in ("sendCost","design","influencer","gifts","other")) for c in rows} == {True, False}


def test_repeat_distinct_paid_days():
    import pandas as pd
    from pipeline.insights import branch_panel, summarize
    frame = pd.DataFrame(dict(invoice=range(5), age=[1,1,2,1,3],customer=[0,0,0,1,1],
                              net=[50,50,100,100,0],refund=[0,0,0,0,100],online=[True]*5))
    orders, _, visitors = branch_panel(frame, 730, 1)
    result = summarize(orders, visitors, 7)
    assert (result["buyers"], result["repeatBuyers"], result["repeat"]) == (2,1,.5)
    assert summarize(orders, visitors, 1)["repeat"] is None


def test_forecast_last_window_is_blind():
    result = forecast([10]*970 + [20]*30, 30)
    assert result["lastCheck"] == dict(predicted=300, actual=600, method=0)


def test_profit_after_expenses_and_daily_tax():
    from pipeline.finance import after_tax, daily_costs
    from datetime import timedelta
    end = date(2026, 1, 8)
    costs = dict(rent=10, payroll=20, operations=5, interest=3, marketing=2)
    assert after_tax(140, costs) == (80, 20)
    assert after_tax(30, costs) == (-10, 0)
    rows = list(daily_costs(dict(id=0, opened=end-timedelta(days=7)), end,
                            dict(start=end-timedelta(days=6), cost=200)))
    assert [r["marketing"] for r in rows] == [0, 200, 0, 0, 0, 0, 0, 0]
