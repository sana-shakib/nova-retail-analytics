-- Reproducible SQLite transformation of the four original, synthetic CSVs.
-- Run on an empty database with the original snapshot attached as "raw".
-- Monetary columns are in rials. Never repair guessed dates or reprice sales.
CREATE TABLE branches (
    branch_id INTEGER PRIMARY KEY,
    branch_name TEXT NOT NULL, city TEXT NOT NULL, opening_date TEXT NOT NULL,
    display_name TEXT NOT NULL
) STRICT;
INSERT INTO branches
SELECT branch_id, trim(branch_name), trim(city), opening_date, 'نوا ' || trim(city)
FROM raw.branches;

CREATE TABLE products (
    product_id INTEGER PRIMARY KEY,
    product_name TEXT NOT NULL, category TEXT NOT NULL, brand TEXT NOT NULL,
    price INTEGER NOT NULL CHECK(price>0), cost INTEGER NOT NULL CHECK(cost>=0),
    status TEXT NOT NULL
) STRICT;
INSERT INTO products
SELECT product_id, trim(product_name), trim(category), trim(brand), price, cost, trim(status)
FROM raw.products;

-- customer_id remains a source key. The historical customer master was not supplied.
-- No synthetic identities are joined to these records.
CREATE TEMP VIEW sale_check AS
SELECT s.*, CASE
    WHEN s.sale_id IS NULL OR count(*) OVER (PARTITION BY s.sale_id)>1 THEN 'invalid_or_duplicate_id'
    WHEN b.branch_id IS NULL THEN 'unknown_branch'
    WHEN p.product_id IS NULL THEN 'unknown_product'
    WHEN s.customer_id IS NULL THEN 'missing_customer'
    WHEN date(s.sale_date, '+0 days') IS NOT s.sale_date OR s.sale_date IS NULL THEN 'invalid_date'
    WHEN s.sale_date<b.opening_date THEN 'before_opening'
    WHEN s.quantity IS NULL OR s.quantity<=0 THEN 'invalid_quantity'
    WHEN s.total_amount IS NOT (p.price*s.quantity) THEN 'amount_mismatch'
END AS reason
FROM raw.sales s LEFT JOIN branches b USING (branch_id)
LEFT JOIN products p USING (product_id);

CREATE TABLE sales (
    sale_id INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL REFERENCES products,
    branch_id INTEGER NOT NULL REFERENCES branches,
    sale_date TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK(quantity>0),
    total_amount INTEGER NOT NULL CHECK(total_amount>0)
) STRICT;
INSERT INTO sales
SELECT sale_id,customer_id,product_id,branch_id,sale_date,quantity,total_amount
FROM sale_check WHERE reason IS NULL;
CREATE TABLE sales_review AS
SELECT * FROM sale_check WHERE reason IS NOT NULL;
CREATE INDEX sales_branch_date ON sales(branch_id,sale_date);
CREATE INDEX sales_product ON sales(product_id);

CREATE TEMP VIEW campaign_check AS
SELECT c.*, CASE
    WHEN c.campaign_id IS NULL OR count(*) OVER (PARTITION BY c.campaign_id)>1 THEN 'invalid_or_duplicate_id'
    WHEN c.start_date IS NULL OR c.end_date IS NULL
      OR date(c.start_date,'+0 days') IS NOT c.start_date
      OR date(c.end_date,'+0 days') IS NOT c.end_date THEN 'invalid_date'
    WHEN end_date<start_date THEN 'reversed_dates'
    WHEN budget IS NULL OR budget<0 THEN 'invalid_budget'
END AS reason FROM raw.marketing_campaigns c;
CREATE TABLE marketing_campaigns (
    campaign_id INTEGER PRIMARY KEY,
    campaign_name TEXT NOT NULL, channel TEXT NOT NULL, budget INTEGER NOT NULL,
    start_date TEXT NOT NULL, end_date TEXT NOT NULL CHECK(end_date>=start_date)
) STRICT;
INSERT INTO marketing_campaigns
SELECT campaign_id,trim(campaign_name),trim(channel),budget,start_date,end_date
FROM campaign_check WHERE reason IS NULL;
CREATE TABLE campaigns_review AS
SELECT * FROM campaign_check WHERE reason IS NOT NULL;

CREATE VIEW sales_detail AS
SELECT s.*,b.display_name,b.city,p.product_name,p.category,p.brand,
       p.cost*s.quantity AS estimated_cost,
       s.total_amount-p.cost*s.quantity AS estimated_gross_profit
FROM sales s JOIN branches b USING (branch_id) JOIN products p USING (product_id);

CREATE VIEW sales_by_branch AS
SELECT branch_id,display_name, min(sale_date) first_sale, max(sale_date) last_sale,
       count(*) AS sale_rows, count(DISTINCT customer_id) AS customer_ids,
       sum(quantity) AS units, sum(total_amount) AS sales_rial,
       sum(estimated_gross_profit) AS estimated_profit_rial
FROM sales_detail GROUP BY branch_id,display_name;

CREATE VIEW sales_by_month AS
SELECT substr(sale_date,1,7) AS month,branch_id,display_name,count(*) AS sale_rows,
       sum(quantity) AS units,sum(total_amount) AS sales_rial,
       sum(estimated_gross_profit) AS estimated_profit_rial
FROM sales_detail GROUP BY month,branch_id,display_name;

CREATE VIEW sales_by_brand AS
SELECT category,brand,count(*) AS sale_rows,sum(quantity) AS units,
       sum(total_amount) AS sales_rial,sum(estimated_gross_profit) AS estimated_profit_rial
FROM sales_detail GROUP BY category,brand;
