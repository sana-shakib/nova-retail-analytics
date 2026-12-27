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
    assert f["errors"] == [0, 0, 0]


def test_rfm():
    from pipeline.metrics import segment

    assert segment(5, 4, 4) == "ویژه"
    assert segment(4, 3, 3) == "وفادار"
    assert segment(4, 1, 1) == "تازه‌وارد"
    assert segment(1, 1, 1) == "نیازمند پیگیری"
