"""Illustrative daily branch expenses in rials. No rates apply to private imports."""
from datetime import timedelta

FIELDS = ("rent", "payroll", "operations", "interest", "marketing", "tax")


def daily_costs(branch, end, campaign):
    # Synthetic 30-day budgets in millions of Toman, indexed like product prices.
    rent = [145, 245, 160, 170, 140][branch["id"]]
    for age in range((end - branch["opened"]).days, -1, -1):
        day = end - timedelta(days=age)
        unit = 10_000_000 * 0.84 ** (age / 365) / 30
        yield dict(branch=branch["id"], date=day, rent=round(rent * unit),
                   payroll=round(300 * unit), operations=round(90 * unit),
                   interest=round(25 * unit),
                   marketing=campaign["cost"] if day == campaign["start"] else 0)


def after_tax(gross, row):
    before = gross - sum(row[k] for k in FIELDS[:-1])
    tax = max(0, before) // 5
    return before - tax, tax
