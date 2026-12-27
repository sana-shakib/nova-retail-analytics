"""Public demo catalogue and inventory policy. Source amounts stay in rials."""

import csv
from collections import defaultdict
from datetime import date
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[1] / "03_Data_Generation"
POLICY = {
    "leadDays": 7,
    "safetyDays": 3,
    "reviewDays": 14,
    "delayDays": 5,
    "pack": 6,
}


def read_rows(filename):
    with (SOURCE / filename).open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def stores():
    return [
        dict(
            id=i,
            code=int(row["branch_id"]),
            name="نوا " + row["city"],
            city=row["city"],
            opened=date.fromisoformat(row["opening_date"]),
        )
        for i, row in enumerate(read_rows("branches.csv"))
    ]


def catalogue():
    # Repeated listings have no size or variant field. Choose an actual row
    # at the lower median active price, keeping its cost and price together.
    groups = defaultdict(list)
    for row in read_rows("products.csv"):
        if row["status"] == "فعال":
            groups[(row["product_name"], row["category"], row["brand"])].append(row)
    products = []
    for i, ((name, category, brand), rows) in enumerate(groups.items()):
        rows.sort(key=lambda row: (int(row["price"]), int(row["product_id"])))
        item = rows[(len(rows) - 1) // 2]
        products.append(
            dict(
                id=i,
                code=int(item["product_id"]),
                name=name,
                category=category,
                brand=brand,
                price=int(item["price"]),
                cost=int(item["cost"]),
                supplier=i % 2,
                pack=POLICY["pack"],
            )
        )
    return products
