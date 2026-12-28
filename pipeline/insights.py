"""Anonymous, branch-level customer cohorts and synthetic survey panels."""
from calendar import monthrange
from datetime import date
import numpy as np
import pandas as pd


def periods(end):
    def days(months):
        year, month = divmod(end.year * 12 + end.month - 1 - months, 12)
        return (end - date(year, month+1, min(end.day, monthrange(year, month+1)[1]))).days
    return [7, 14, 30, 60, 90, days(6), days(12), days(18), days(24)]


def cohort(orders, offset, horizon):
    recent = orders[(orders.age >= offset) & (orders.age < offset + horizon)]
    buyers = recent.groupby('customer').agg(last=('age','min'), count=('invoice','size'),
                                             amount=('net','sum'), refunds=('returned','sum'))
    buyers['last'] -= offset
    buyers['group'] = np.select(
        [buyers['last'] >= 120, buyers['last'] >= 60, buyers['count'] >= 3],
        [2, 1, 0], default=3)
    return buyers


def audience(orders, horizon, rng):
    # Evaluate a historical snapshot with the last month withheld from features.
    current = cohort(orders, 0, horizon)
    prior = cohort(orders, 30, horizon)
    bought = set(orders[orders.age < 30].customer)
    groups = []
    for i in range(4):
        g = current[current.group == i]
        old = prior[prior.group == i]
        groups.append(dict(size=len(g), revenue=int(g.amount.sum()),
                           orders=int(g['count'].sum()), returned=int((g.refunds>0).sum()),
                           median=int(g['last'].median()) if len(g) else None,
                           base=len(old), back=int(old.index.isin(bought).sum())))
    # Simulated responses from a subset of inactive shoppers, not causal inference.
    lost = current[current.group == 2]
    answers = lost[rng.random(len(lost)) < .12]
    weights = np.array([.38, .25, .16, .21])
    issues = int((answers.refunds > 0).sum())
    reasons = rng.multinomial(len(answers)-issues, weights) + rng.multinomial(issues,[.2,.15,.5,.15])
    return dict(groups=groups, exit=reasons.tolist())


def branch_panel(f, hmax, seed):
    rng = np.random.default_rng(seed)
    orders = f.groupby('invoice',as_index=False).agg(
        age=('age','first'),customer=('customer','first'),net=('net','sum'),
        returned=('refund','max'), online=('online','first'))
    orders['returned'] = orders.returned > 0
    orders = orders[orders.net > 0].copy()
    orders['first'] = ~orders.customer.duplicated()
    orders['gap'] = -orders.groupby('customer').age.diff()
    people = audience(orders,hmax,rng)
    orders['reason'] = -1
    answered = orders['first'] & (rng.random(len(orders)) < .24)
    orders.loc[answered,'reason'] = rng.choice(4, size=int(answered.sum()), p=[.34,.27,.23,.16])
    # Each successful checkout represents one converting visit.
    traffic = orders.groupby(['age','online']).size().unstack(fill_value=0).reindex(
        index=range(hmax), columns=[False,True],fill_value=0)
    visitors = traffic + rng.poisson(traffic.to_numpy()*[2.4,16])
    return orders,people,visitors


def summarize(orders, visitors, h):
    cur = orders[orders.age < h]
    prev = orders[(orders.age >= h) & (orders.age < 2*h)]
    counts = cur.groupby("customer").age.nunique()
    channels = [dict(visits=int(visitors.iloc[:h,i].sum()), sales=int(cur[cur.online==bool(i)].net.sum()),
                     orders=int((cur.online==bool(i)).sum())) for i in (0,1)]
    return dict(repeatBuyers=int((counts > 1).sum()), buyers=len(counts),orders=len(cur),priorOrders=len(prev),new=int(cur['first'].sum()),
                returned=int(cur[cur.gap>=120].customer.nunique()),
                repeat=float((counts>1).mean()) if len(counts) else None,
                entry=[int((cur.reason==i).sum()) for i in range(4)],channels=channels)
