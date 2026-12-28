"""Synthetic ledger. All money is in rials."""

import math
import random
from datetime import date
from datetime import timedelta as D

from .catalog import POLICY, catalogue, stores


def generate(end: date, seed=42):
    r = random.Random(seed)
    branches = stores()
    products = catalogue()
    if any((end - b["opened"]).days < 180 for b in branches):
        raise ValueError(
            "برای مقایسه دوره‌ها باید از افتتاح همه شعب حداقل ۱۸۰ روز گذشته باشد."
        )
    count = len(branches)
    pool = 1600  # occasional shoppers and a smaller group of frequent buyers
    customer_count = pool * count
    featured = next(p["id"] for p in products if p["category"] == "مراقبت پوست")
    customers = [
        dict(
            id=i,
            name=f"مشتری {i + 1}",
            city=branches[i % count]["city"],
            consent=i % 4 != 0,
        )
        for i in range(customer_count)
    ]
    suppliers = [dict(id=0, name="سپید"), dict(id=1, name="بهار")]
    orders = []
    order_lines = []
    payments = []
    returns = []
    feedback = []
    inventory_lots = []
    purchase_orders = []
    campaigns = []
    campaign_exposures = []
    for b in branches:
        j = b["id"]
        for p in products:
            i = p["id"]
            # Designed scenarios use stock snapshots, independent of the historical ledger.
            close_to_expiry = i in (0, 3)
            low = i in (1, 5, 8, 13)
            stock_now = 68 if close_to_expiry else 1 if low else r.randint(28, 66)
            for arrival, expiry, stock in [
                (-(end - b["opened"]).days, -90, 0),
                (
                    -90,
                    8 if close_to_expiry else 160,
                    stock_now,
                ),
                (-5, 300, 42 if close_to_expiry or (j == 2 and low) else 0),
            ]:
                inventory_lots.append(
                    dict(
                        id=len(inventory_lots),
                        branch=j,
                        product=i,
                        arrival=max(b["opened"], end + D(arrival)),
                        expiry=end + D(expiry),
                        stock=stock,
                    )
                )
            lead = POLICY["leadDays"]
            for pending in (False, True):
                if pending and i != 2:
                    continue
                placed = end - D(2 if pending else 35)
                purchase_orders.append(
                    dict(
                        branch=j,
                        product=i,
                        supplier=p["supplier"],
                        placed=placed,
                        promised=placed + D(lead),
                        actual=None
                        if pending
                        else placed + D(lead + POLICY["delayDays"] * p["supplier"]),
                        qty=12,
                    )
                )
        campaigns.append(
            dict(
                branch=j,
                product=featured,
                item=products[featured]["name"],
                start=end - D(6),
                cost=12000000,
                name="هفته مراقبت پوست",
            )
        )
        campaign_exposures.extend(
            dict(campaign=j, customer=c, date=end - D(6))
            for c in range(j, customer_count, 2 * count)
            if customers[c]["consent"]
        )
        for age in range((end - b["opened"]).days, -1, -1):
            day = end - D(age)
            holiday = (day.month == 3 and 10 <= day.day <= 21) or (
                day.month == 12 and 15 <= day.day <= 21
            )
            rate = (
                max(6, 21 - age / 150)
                * (1 + 0.06 * (j - 2))
                * (
                    1
                    + 0.16 * math.cos(day.month * math.pi / 6)
                    + 0.45 * holiday
                    + 0.15 * (day.weekday() == 3)
                )
            )
            if j == 1 and age < 30:
                rate *= 0.55
            for _ in range(round(rate * r.uniform(0.65, 1.35))):
                oid = len(orders)
                customer = j + count * int(pool * r.random() ** 2)
                total = 0
                for i in r.sample(
                    range(len(products) - int(age < 100)), r.choice([1, 2, 2, 3])
                ):
                    p = products[i]
                    qty = r.choice([1, 1, 2])
                    price = p["price"]
                    discount = price * qty // 10 if r.random() < 0.2 else 0
                    amount = price * qty - discount
                    total += amount
                    line = dict(
                        order=oid,
                        product=i,
                        lot=(j * len(products) + i) * 3 + int(age <= 90),
                        qty=qty,
                        price=price,
                        cost=p["cost"],
                        discount=discount,
                    )
                    order_lines.append(line)
                    if r.random() < 0.018:
                        returns.append(
                            dict(
                                order=oid,
                                product=i,
                                amount=amount,
                                reason="آسیب بسته‌بندی",
                                method="کارت",
                            )
                        )
                orders.append(
                    dict(
                        id=oid,
                        branch=j,
                        customer=customer,
                        date=day,
                        channel=r.choice(["حضوری", "برخط"]),
                        amount=total,
                    )
                )
                payments.append(dict(order=oid, amount=total, method="کارت"))
                if r.random() < 0.08:
                    feedback.append(
                        dict(order=oid, rating=r.randint(3, 5), comment="خرید آسان")
                    )
    return {k: v for k, v in locals().items() if isinstance(v, list)}
