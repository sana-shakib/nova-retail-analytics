# 3.0.0 · Public release

- Reconciled gross and net sales, refunds, discounts and cost of goods. Count repeat purchases on distinct days and show the final forecast backtest.
- Added rule-based summaries, discount break-even volume and a validated local gross-sales import. Updated bilingual screenshots, tests and rights notice.
- This tag includes the work previously labelled 3.1.0 in development. Existing commits remain in history.

## Manager analytics

- Expanded the synthetic ledger, anonymous retention groups and survey scenarios. Added nine windows through 24 months, product margins, sales drivers, acquisition, reactivation and same-weekday alerts.
- Replaced expansion with local sales import and aggregate storage. The advisor uses local calculations and optional Qwen-ranked actions for the demo.
- [Decision guide and limitations](docs/decisions.md).

## Update 3 foundations

- Reworked the mobile and desktop dashboard in Persian and English with the thin NOVA star wordmark.
- Added campaign analytics, IndexedDB records and backup, independent Bale and Telegram alerts, health contributions, rolling targets, local CSV summaries, print and presentation modes.
- Expanded the synthetic customer pool from 120 to 1,600 per store with weighted sampling. The old small pool saturated after several hundred monthly orders. On the 2026-12-28 seed 42 snapshot the branch repeat range changed from 83.5–100% to 16.2–27.3%. These are simulation outcomes, not retail benchmarks.
- December holiday peaks, changing transaction volume, the designed Tehran decline and smoothing over older windows can separate forecast and recent sales. The most recent period now competes with the three-period average, year-ago baseline and random forest on identical rolling windows. Lowest aggregate absolute error relative to total actual sales wins. No scaling or floor tied to recent sales was added.
- Kept historic source CSV and query paths intact. Indexed both numbered folders in legacy/README.md and moved standalone historical writers to legacy/tools.

## Suggested GitHub About

Bilingual Persian and English retail dashboard with synthetic store data, replenishment decisions, campaign analytics and rolling forecasts.

## Suggested topics

retail-analytics, persian, rtl, react, typescript, python, pandas, inventory-management, forecasting, github-pages
