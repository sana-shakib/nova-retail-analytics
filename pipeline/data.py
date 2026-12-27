"""Synthetic ledger. All money is in rials."""

import math
import random
from datetime import date
from datetime import timedelta as D


def generate(end: date, seed=42):
    r = random.Random(seed)
    branches = [
        dict(id=i, name=n, city=c, opened=end - D(1100 - i * 45))
        for i, (n, c) in enumerate(
            [("ونک", "تهران"), ("چهارباغ", "اصفهان"), ("معالی‌آباد", "شیراز")]
        )
    ]
    products = [
        dict(
            id=i,
            name=n,
            category=["پوست", "آرایش", "مو"][i % 3],
            brand=["ماه", "آوا"][i % 2],
            price=p * 10000,
            cost=p * 6000,
            supplier=i % 2,
            pack=6,
        )
        for i, (n, p) in enumerate(
            zip(
                [
                    "ضدآفتاب سبک",
                    "رژ لب مخملی",
                    "شامپو آبرسان",
                    "سرم ویتامین",
                    "ریمل حجم‌دهنده",
                    "ماسک مو",
                    "کرم شب",
                    "رژگونه هلویی",
                    "روغن مو",
                ],
                [420, 260, 180, 580, 360, 240, 490, 320, 350],
            )
        )
    ]
    customers = [
        dict(
            id=i,
            name=f"مشتری {i + 1}",
            city=branches[i % 3]["city"],
            consent=i % 4 != 0,
        )
        for i in range(360)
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
            for k, (arrival, expiry, stock) in enumerate(
                [
                    (-1100, -90, 0),
                    (
                        -90,
                        8 if i in (0, 3) else 150,
                        [85, 1, 42, 70, 2, 54, 300, 65, 90][i],
                    ),
                    (-5, 300, 60 if i in (0, 3) or (j == 2 and i in (1, 4)) else 0),
                ]
            ):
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
            lead = 6 + i % 2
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
                        actual=None if pending else placed + D(lead + 5 * (i % 2)),
                        qty=12,
                    )
                )
        campaigns.append(
            dict(
                branch=j,
                product=0,
                start=end - D(6),
                cost=12000000,
                name="هفته مراقبت پوست",
            )
        )
        campaign_exposures.extend(
            dict(campaign=j, customer=c, date=end - D(6))
            for c in range(j, 360, 6)
            if customers[c]["consent"]
        )
        for age in range((end - b["opened"]).days, -1, -1):
            day = end - D(age)
            holiday = (day.month == 3 and 10 <= day.day <= 21) or (
                day.month == 12 and 15 <= day.day <= 21
            )
            rate = (14 - age / 180) * (
                1
                + 0.16 * math.cos(day.month * math.pi / 6)
                + 0.45 * holiday
                + 0.15 * (day.weekday() == 3)
            )
            if j == 1 and age < 30:
                rate *= 0.55
            for _ in range(round(rate * r.uniform(0.65, 1.35))):
                oid = len(orders)
                customer = j + 3 * int(120 * r.random() ** 1.5)
                total = 0
                for i in r.sample(range(8 if age < 100 else 9), r.choice([1, 2, 2, 3])):
                    p = products[i]
                    qty = r.choice([1, 1, 2])
                    price = p["price"]
                    discount = price * qty // 10 if r.random() < 0.2 else 0
                    amount = price * qty - discount
                    total += amount
                    line = dict(
                        order=oid,
                        product=i,
                        lot=(j * 9 + i) * 3 + int(age <= 90),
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
