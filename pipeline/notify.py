import argparse
import json
import os
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen


def report(data):
    views = [v for v in data["views"].values() if v["period"] == 30]
    events = []
    actions = []
    # Include all branches in the candidate pool and report up to three
    # priorities across stores, reserving one spot for a near expiry.
    options = [(v, a) for v in views for a in v["actions"]]
    selected = []
    for kind in ("کمبود", "انقضا", "کمبود"):
        pool = [
            (v, a)
            for v, a in options
            if a["kind"] == kind and v["branch"] not in selected
        ]
        if not pool:
            continue
        v, a = min(pool, key=lambda pair: (pair[1]["due"], -pair[1]["amount"]))
        selected.append(v["branch"])
        events.append(
            f"{v['branch']} · {a['kind']} {a['name']} · {a['amount'] / 10:,.0f} تومان "
            + ("بهای در خطر" if a["kind"] == "انقضا" else "سود در خطر")
        )
        actions.append(
            v["branch"]
            + " · "
            + (
                "بررسی فروش ویژه "
                if a["kind"] == "انقضا"
                else f"بررسی سفارش {a['qty']} عدد "
            )
            + a["name"]
        )
    return "\n".join(
        ["نوا | داده نمایشی", "رویدادها", *events, "اقدام‌های پیشنهادی", *actions]
    ).translate(str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹"))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--send", action="store_true")
    args = parser.parse_args()
    text = report(json.loads(Path("web/public/data.json").read_text()))
    if not args.send:
        print(text)
        return
    token = os.getenv("TELEGRAM_BOT_TOKEN")
    chat = os.getenv("TELEGRAM_CHAT_ID")
    if not token or not chat:
        print("گزارش غیرفعال است")
        return
    try:
        with urlopen(
            f"https://api.telegram.org/bot{token}/sendMessage",
            data=urlencode(dict(chat_id=chat, text=text)).encode(),
            timeout=10,
        ) as response:
            if not json.load(response)["ok"]:
                raise ValueError
    except Exception:
        raise SystemExit("ارسال ناموفق بود، تنظیمات ربات را بررسی کنید") from None


if __name__ == "__main__":
    main()
