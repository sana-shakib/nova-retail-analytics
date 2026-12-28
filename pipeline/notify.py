"""Outbound demo alerts. Never print HTTP objects or exceptions."""
import argparse
import json
import os
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

CHANNELS = {"TELEGRAM": "api.telegram.org", "BALE": "tapi.bale.ai"}
DASHBOARD = "https://sana-shakib.github.io/nova-retail-analytics/#0"


def report(data):
    candidates = {}

    def add(kind, urgency, amount, description, step):
        item = (urgency, -amount, description, step)
        if kind not in candidates or item < candidates[kind]:
            candidates[kind] = item

    churn = 0
    for v in data["views"].values():
        if v["period"] != 30:
            continue
        name = v["branch"]
        panel = data["audience"][str(v["store"])]
        churn += panel["groups"][1]["size"]
        for a in v["actions"]:
            low = a["kind"] == "کمبود"
            add(a["kind"], a["due"], a["amount"],
                f"{name} · {a['kind']} {a['name']} · "
                + ("سود در خطر" if low else "بهای در خطر"),
                f"سفارش {a['qty']} عدد را بررسی کنید" if low else "سری نزدیک به انقضا را جلو بچینید")
        for key, prev, title in (("profit", "previousProfit", "سود"), ("net", "previous", "فروش")):
            if v[prev] > 0 and v[key] <= 0.8 * v[prev]:
                change = v[prev] - v[key]
                add("drop", 1, change, f"{name} · افت {title} {100*change/v[prev]:.0f}٪",
                    "فروش کالاها را با دوره قبل مقایسه کنید")
    for c in data.get("campaigns", []):
        if c["end"] != data["end"]:
            continue
        loss = sum(c[k] for k in ("sendCost", "design", "influencer", "gifts", "other")) - c["gross"]
        if loss > 0:
            branch = data["views"][f"{c['store']}-30"]["branch"]
            add("campaign", 1, loss, f"{branch} · زیان کمپین {c['code']}",
                "قبل از تکرار، هزینه‌ها را بازبینی کنید")
    if churn:
        add("churn", 2, 0, f"{churn} مشتری در خطر ریزش", "فقط مشتریان رضایت‌داده را پیگیری کنید")
    lines = ["داده نمایشی · نوا"]
    for _, amount, title, step in sorted(candidates.values())[:5]:
        value = f" · {-amount/10:,.0f} تومان" if amount else ""
        lines.append(f"{title}{value} ← {step}")
    return "\n".join(lines).translate(str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")) + "\n" + DASHBOARD


def send(text):
    for key, domain in CHANNELS.items():
        token = os.getenv(key + "_BOT_TOKEN")
        chat = os.getenv(key + "_CHAT_ID")
        if not token or not chat:
            print(key, "غیرفعال")
            continue
        try:
            with urlopen(f"https://{domain}/bot{token}/sendMessage",
                         data=urlencode(dict(chat_id=chat, text=text)).encode(),
                         timeout=10) as response:
                if json.load(response)["ok"] is not True:
                    raise ValueError
            print(key, "ارسال شد")
        except Exception:
            print(key, "ارسال ناموفق")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--send", action="store_true")
    args = parser.parse_args()
    text = report(json.loads(Path("web/public/data.json").read_text(encoding="utf-8")))
    if args.send and os.getenv("GITHUB_REF", "refs/heads/main") == "refs/heads/main":
        send(text)
    else:
        print(text)


if __name__ == "__main__":
    main()
