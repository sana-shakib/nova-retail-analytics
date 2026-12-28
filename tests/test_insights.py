from datetime import date
import pandas as pd
import numpy as np
from pipeline.insights import periods, cohort, audience, summarize


def test_calendar_windows():
    assert periods(date(2024,2,29))[-1] == 731
    assert periods(date(2026,3,31))[-4] == 182


def test_inactive_customers_do_not_disappear():
    orders = pd.DataFrame(dict(invoice=range(8),age=[0,5,50,60,119,120,59,731], customer=[1,1,1,2,3,4,5,6],
                               net=[10]*8, returned=[False]*8))
    groups = cohort(orders,0,730)
    assert groups.group.to_dict() == {1:0,2:1,3:1,4:2,5:3}
    panel=audience(orders,730,np.random.default_rng(42))
    assert sum(g['size'] for g in panel['groups'])==5
    assert panel['groups'][3]['back']==1
    assert panel['groups'][0]['revenue']==30


def test_checkout_measures():
    orders=pd.DataFrame(dict(age=[130,2,1,0],customer=[1,1,2,2],gap=[None,128,None,1],
        first=[True,False,True,False],reason=[1,-1,0,-1],online=[True,False,True,False],net=[5,6,7,8]))
    x=summarize(orders,pd.DataFrame([[3,4]]*7),7)
    assert (x['orders'],x['new'],x['returned'],x['buyers'],x['repeat'])==(3,1,1,2,.5)
    assert x['channels'][0]==dict(orders=2,visits=21,sales=14)
    assert x['entry']==[1,0,0,0]
