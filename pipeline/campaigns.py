"""Standalone synthetic campaign scenarios. Currency in rials."""
from datetime import timedelta
from random import Random


def campaigns(end, seed):
    rng = Random(seed)
    rows = []
    for store in range(5):
        for i in range(20):
            delivered = rng.randint(310, 1700)
            buyers = rng.randint(12, delivered // 6)
            revenue = buyers * rng.randint(3, 10) * 1_000_000
            channel = i % 5
            costs = [delivered * 1800 if channel == 0 else 0,
                     rng.randint(1, 5) * 1_000_000,
                     rng.randint(8, 40) * 1_000_000 if channel == 2 else 0,
                     buyers * 250000 if i % 4 == 1 else 0,
                     rng.randint(1, 9) * 1_000_000]
            finish = end - timedelta(days=i * 4)
            rows.append(dict(
                id=f"demo-{store}-{i}", store=store, channel=channel, style=i % 4,
                start=str(finish - timedelta(days=3)), end=str(finish),
                code=f"NOVA{store}{i:02}", sent=delivered + rng.randint(10, 70),
                delivered=delivered, clicks=rng.randint(buyers, delivered//3),
                replies=rng.randint(1, delivered//6), buyers=buyers, net=revenue,
                gross=int(revenue * (0.03 if i % 6 == 0 else 0.32)),
                sendCost=costs[0], design=costs[1], influencer=costs[2],
                gifts=costs[3], other=costs[4], control=200 if i % 3 else 0,
                converted=rng.randint(4, 20) if i % 3 else 0,
            ))
    return rows
