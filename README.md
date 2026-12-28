# NOVA Retail Analytics · 3.0.0

[فارسی](README.fa.md) · [Published demo](https://sana-shakib.github.io/nova-retail-analytics/#0) · [Security notes](SECURITY.md)

[Complete download](https://github.com/sana-shakib/nova-retail-analytics/releases/download/v3.0.0/NOVA-v3.0.0-full.zip) · [Source package](https://github.com/sana-shakib/nova-retail-analytics/releases/download/v3.0.0/NOVA-v3.0.0-code.zip) · [All rights reserved, written permission required](LICENSE)

A cosmetics retailer has to decide what to reorder, which stock to move and where sales are slipping. NOVA ranks actions by urgency, shows money at risk and lets managers record follow-up locally. The public demo follows main after deployment. All transactions and campaign outcomes are synthetic.

![NOVA in English](docs/images/en-desktop.png)

[Mobile screenshot](docs/images/en-mobile.png) · [Persian desktop](docs/images/fa-desktop.png) · [Persian mobile](docs/images/fa-mobile.png)

## Features

Nine reporting windows from 7 days to 24 calendar months. Inspect product margins and sales drivers, compare same-weekday sales, and explore anonymous customer segments. [Manager notes](docs/decisions.md) · [Advisor](https://sana-shakib.github.io/nova-retail-analytics/#6) · [Private import](https://sana-shakib.github.io/nova-retail-analytics/#8)

GitHub Actions runs Qwen2.5 1.5B Instruct on the runner to rank a constrained list of interventions for synthetic 30-day summaries. For the optional local model step run `bash advisor/build.sh` after generating data and before building the web app. This downloads a checksum-pinned model (1.12 GB). If unavailable the site retains deterministic analysis. Interactive questions use local rules. CSV summaries and product names remain in browser storage until cleared. No raw buyer or invoice IDs are stored.

- Five branches, Persian and English, light and dark themes, searchable tables and CSV export.
- Daily priorities, inventory transfers, buyer segments, basket pairs and four competing forecasts.
- Campaign comparisons, opt-in local backups, optional Telegram and Bale summaries.
- Health breakdown, editable 30-day goals, discount scenarios, print report and two-minute tour.

## Reading the numbers

The live dashboard compares gross and net profit. Net profit deducts simulated rent, payroll, operating expenses, interest, booked marketing and a daily illustrative tax of 20% on positive pretax earnings. See the expenses table and daily_income view in 03_demo.sqlite. The original v3.0.0 downloads predate this change.

Gross sales less discounts and refunds give net sales. Subtract cost of goods sold to get gross profit. Expand the row under the cards to see exact amounts.

- The rule-based brief follows branch and period. Manager tools show how much volume must grow to preserve gross profit under an additional discount.
- Repeat rate counts buyers with positive purchases on at least two separate days divided by all paying buyers in that branch and period. Longer windows allow more repeat visits.
- For 7, 30 and 90 days the final backtest selects its method before observing the last window. Past error does not guarantee future performance.
- Import one of three CSV formats locally. Use ISO dates, integer Toman, pseudonymous IDs and no embedded commas. The 10 MB limit applies to each file. Private results stay separate from the demo.

## Architecture

```mermaid
flowchart LR
  CSV[Catalog CSV] --> P[Python synthetic ledger]
  P --> J[data.json]
  J --> W[React and TypeScript]
  F[Private CSV] --> L
  J --> Q[Optional demo ranking] --> W
  W --> G[GitHub Pages]
  W --> L[Local browser storage]
  J --> B[Optional alerts]
  P --> H[SQLite and offline HTML]
```

## Run with Python 3.12 and Node 24

From the checkout or extracted 04_source directory, in a POSIX shell:

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r pipeline/requirements.txt
python -m pytest -q
python -m pipeline.build
python -m pipeline.notify
cd web
npm ci
npm test
npm run build
cd ..
python -m pipeline.handover
python -m http.server 4173 --directory web/dist
```

Visit http://localhost:4173/#0 or open delivery/NOVA.html offline. Use a fresh output directory for subsequent exports with `python -m pipeline.handover --out delivery-next`.

## Boundaries

The static site has no authentication or shared persistence. Do not publish customer information. Local campaigns are separate from synthetic scenarios and scheduled alerts. CSV imports produce a standalone summary. Stock snapshots, expiry, Tehran’s decline and supplier delay are designed scenarios. Model selection uses historical errors and cannot guarantee future performance. Targets use rolling 30-day windows. No checkout, purchasing, SMS or chat service is included.

[Manager guide](docs/manager.md) · [Data handover](docs/handover.md) · [Bot setup](docs/bot.md) · [Historical files](legacy/README.md) · [Changes](CHANGELOG.md)
