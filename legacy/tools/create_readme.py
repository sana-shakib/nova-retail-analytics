readme_content = """
# Nova Retail Group
## Data Analytics & Machine Learning Project


## معرفی پروژه

Nova Retail Group یک شرکت خرده‌فروشی در حوزه محصولات آرایشی،
عطر و مراقبت پوست است.

هدف این پروژه تحلیل داده‌های فروش، مشتریان، محصولات،
موجودی و کمپین‌های بازاریابی با استفاده از تکنیک‌های
Data Analytics و Machine Learning است.


## اهداف پروژه

- تحلیل عملکرد فروش
- شناسایی مشتریان ارزشمند
- بخش‌بندی مشتریان
- پیش‌بینی ریزش مشتریان
- پیش‌بینی فروش آینده
- بهبود مدیریت موجودی


## اطلاعات کسب‌وکار

Industry:
Retail & E-commerce

Business Model:
B2C

Sales Channels:
Online + Physical Stores

Analysis Period:
2022 - 2025


## گردش کار پروژه

1. Business Understanding
2. Database Design
3. Data Generation
4. SQL Analysis
5. Data Cleaning
6. Exploratory Data Analysis
7. Feature Engineering
8. Machine Learning
9. Dashboard
10. Executive Report


## تکنولوژی‌ها

Programming:
- Python
- SQL

Database:
- PostgreSQL

Data Analysis:
- Pandas
- NumPy
- Matplotlib
- Plotly

Machine Learning:
- Scikit-learn
- XGBoost
- LightGBM

Visualization:
- Power BI
- Tableau


## ساختار دیتابیس

Tables:

- Customers
- Products
- Sales
- Orders
- Order Details
- Payments
- Inventory
- Branches
- Marketing Campaigns
- Customer Feedback


## خروجی‌های نهایی

- Sales Analysis Dashboard
- Customer Segmentation
- Sales Forecasting Model
- Customer Churn Prediction
- Business Insights Report

"""


with open("legacy-overview.md", "w", encoding="utf-8") as file:
    file.write(readme_content)


import os

print("legacy-overview.md ساخته شد")
print(os.path.abspath("legacy-overview.md"))