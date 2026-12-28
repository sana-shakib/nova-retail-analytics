import math
from statistics import median

import numpy as np
from sklearn.ensemble import RandomForestRegressor

from .catalog import POLICY


def sale(line, refund):
    net = line["qty"] * line["price"] - line["discount"] - refund
    # Damaged returns are written off, not put back into inventory.
    return net, net - line["cost"] * line["qty"]


def stock(lots, sold30, sold90, lead, pending, pack, cost, price):
    rate = sold30 / 30
    units = sum(q for d, q in lots)
    days = units / rate if rate else None
    used = risk = 0
    for d, q in sorted(lots):
        consumed = min(q, max(0, rate * d - used))
        used += consumed
        risk += q - consumed
    protection = lead + POLICY["safetyDays"]
    point = math.ceil(rate * protection)
    target = rate * (protection + POLICY["reviewDays"])
    missing = max(0, target - units - pending)
    buy = math.ceil(missing / pack) * pack if units <= point else 0
    return dict(
        units=units,
        days=round(days, 1) if days is not None else None,
        capital=units * cost,
        point=point,
        buy=buy,
        risk=round(risk * cost),
        idle=bool(units and (not sold90 or days and days > 120)),
        lost=round(max(0, lead * rate - units) * (price - cost)),
    )


def customer(ages, amount):
    ages = sorted(ages)
    gap = median(np.diff(ages).tolist()) if len(ages) > 1 else None
    return dict(
        last=ages[0],
        count=len(ages),
        amount=amount,
        gap=gap,
        churn=gap is not None and ages[0] > 2 * gap,
    )


def basket(a, b, both, total):
    return [both / total, both / a, both * total / (a * b)]


def repeat(rows):
    return sum(x["count"] > 1 for x in rows) / len(rows) if rows else None


def forecast(values, h):
    # Non-overlapping windows with the last six held out in turn.
    y = np.array(values, dtype=float)
    sums = np.cumsum(np.r_[0, y])

    def features(i):
        return [
            i,
            math.sin(i * 2 * math.pi / 365),
            math.cos(i * 2 * math.pi / 365),
            *[sums[i - l + h] - sums[i - l] for l in (h, 2 * h, 3 * h, 365)],
            *[(sums[i] - sums[i - l * h]) / l for l in (3, 6)],
        ]

    def predict(i):
        start = max(365, 6 * h)
        indices = range(start, i - h + 1, 7)
        model = RandomForestRegressor(
            n_estimators=60,
            max_depth=6,
            min_samples_leaf=2,
            max_features="sqrt",
            random_state=42,
        )
        model.fit(
            [features(t) for t in indices], [sums[t + h] - sums[t] for t in indices]
        )
        return np.array(
            [
                y[i - 3 * h : i].sum() / 3,
                y[i - 365 : i - 365 + h].sum(),
                model.predict([features(i)])[0],
                y[i - h : i].sum(),
            ]
        )

    if len(y) < max(365, 6 * h) + 2 * h:
        return None
    last_check = None
    errors = []
    total = 0
    for i in range(len(y) - min(6, (len(y) - max(365, 6 * h) - h) // h) * h, len(y), h):
        actual = y[i : i + h].sum()
        estimates = predict(i)
        if i == len(y) - h and total > 0:
            # Choose without looking at the last window.
            method = int(np.sum(errors, axis=0).argmin())
            last_check = dict(method=method, predicted=round(estimates[method]), actual=round(actual))
        total += actual
        errors.append(abs(estimates - actual))
    if not total:
        return None
    wape = np.sum(errors, axis=0) / total
    best = int(wape.argmin())
    value = round(predict(len(y))[best])
    delta = round(np.quantile(np.array(errors)[:, best], 0.9))
    return dict(
        value=value,
        low=max(0, value - delta),
        high=value + delta,
        lastCheck=last_check,
        errors=wape.tolist(),
        best=best,
        checks=len(errors),
    )


def segment(recency, frequency, monetary):
    score = recency + frequency + monetary
    if score >= 13:
        return "ویژه"
    if score >= 10:
        return "وفادار"
    return "تازه‌وارد" if recency >= 4 else "نیازمند پیگیری"
