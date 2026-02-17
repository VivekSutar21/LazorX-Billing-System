import os
import pandas as pd
from sqlalchemy import create_engine
from dotenv import load_dotenv
from urllib.parse import quote_plus

# ---------------- LOAD ENV ----------------
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

DB_USER = os.getenv("DB_USER")
DB_PASS = os.getenv("DB_PASS")
DB_HOST = os.getenv("DB_HOST")
DB_PORT = os.getenv("DB_PORT")
DB_NAME = os.getenv("DB_NAME")

engine = create_engine(
    f"postgresql://{DB_USER}:{quote_plus(DB_PASS)}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
)

# ---------------- FETCH DATA ----------------
orders = pd.read_sql("SELECT * FROM tbl_orders", engine)
order_items = pd.read_sql("SELECT * FROM tbl_order_items", engine)
items = pd.read_sql("SELECT * FROM tbl_items", engine)
categories = pd.read_sql("SELECT * FROM tbl_category", engine)

orders["created_at"] = pd.to_datetime(orders["created_at"])
orders["year"] = orders["created_at"].dt.year
orders["month"] = orders["created_at"].dt.to_period("M")
orders["date"] = orders["created_at"].dt.date

# Merge all tables
# ---------------- CLEAN MERGE ----------------

# Merge order_items + orders
merged = order_items.merge(
    orders[["id", "created_at", "year"]],
    left_on="order_id",
    right_on="id",
    how="left"
)

# Merge items to get category_id
merged = merged.merge(
    items[["id", "name", "category_id"]],
    left_on="name",
    right_on="name",
    how="left",
    suffixes=("", "_item")
)

# Merge category
merged = merged.merge(
    categories[["id", "name"]],
    left_on="category_id",
    right_on="id",
    how="left",
    suffixes=("", "_category")
)

# Rename clearly
merged.rename(columns={
    "name": "item_name",
    "name_category": "category_name"
}, inplace=True)

merged["item_revenue"] = merged["price"] * merged["quantity"]

# ---------------- CATEGORY ANALYSIS ----------------

category_analysis = merged.groupby("category_name").agg(
    total_quantity=("quantity", "sum"),
    total_revenue=("item_revenue", "sum")
).sort_values(by="total_revenue", ascending=False)

# ---------------- ITEM ANALYSIS ----------------

item_analysis = merged.groupby("item_name").agg(
    total_quantity=("quantity", "sum"),
    total_revenue=("item_revenue", "sum")
).sort_values(by="total_revenue", ascending=False)

item_analysis["popularity_score"] = (
    item_analysis["total_quantity"] * 0.6 +
    item_analysis["total_revenue"] * 0.4
)


# ---------------- YEARLY SALES ----------------
yearly_sales = orders.groupby("year").agg(
    total_revenue=("grand_total", "sum"),
    total_orders=("id", "count")
)

yearly_sales["growth_%"] = yearly_sales["total_revenue"].pct_change() * 100
total_revenue = orders["grand_total"].sum()
total_orders = len(orders)
avg_order_value = orders["grand_total"].mean()


# ---------------- LAST 1 / 3 / 6 YEAR ANALYSIS ----------------
current_year = orders["year"].max()

def top_items_last_n_years(n):
    filtered = merged[merged["year"] >= current_year - n + 1]
    return filtered.groupby("item_name")["quantity"] \
        .sum().sort_values(ascending=False).head(10)

top_1_year = top_items_last_n_years(1)
top_3_year = top_items_last_n_years(3)
top_6_year = top_items_last_n_years(6)

# ---------------- EXPORT ----------------
# ---------------- EXPORT SINGLE DASHBOARD ----------------
output_file = r"D:/Billing-Software/billingsoftware-analytics/sales_report.xlsx"

with pd.ExcelWriter(output_file, engine="openpyxl") as writer:

    sheet_name = "Business Dashboard"
    start_row = 0

    # ---------- KPI SUMMARY ----------
    summary_df = pd.DataFrame({
        "Metric": ["Total Revenue", "Total Orders", "Average Order Value"],
        "Value": [total_revenue, total_orders, avg_order_value]
    })

    summary_df.to_excel(writer, sheet_name=sheet_name, startrow=start_row, index=False)
    start_row += len(summary_df) + 3

    # ---------- YEARLY SALES ----------
    yearly_sales.to_excel(writer, sheet_name=sheet_name, startrow=start_row)
    start_row += len(yearly_sales) + 3

    # ---------- CATEGORY ANALYSIS ----------
    category_analysis.to_excel(writer, sheet_name=sheet_name, startrow=start_row)
    start_row += len(category_analysis) + 3

    # ---------- ITEM ANALYSIS ----------
    item_analysis.to_excel(writer, sheet_name=sheet_name, startrow=start_row)
    start_row += len(item_analysis) + 3

    # ---------- TOP 1 YEAR ----------
    top_1_year.to_frame("Quantity Sold").to_excel(
        writer, sheet_name=sheet_name, startrow=start_row
    )
    start_row += len(top_1_year) + 3

    # ---------- TOP 3 YEAR ----------
    top_3_year.to_frame("Quantity Sold").to_excel(
        writer, sheet_name=sheet_name, startrow=start_row
    )
    start_row += len(top_3_year) + 3

    # ---------- TOP 6 YEAR ----------
    top_6_year.to_frame("Quantity Sold").to_excel(
        writer, sheet_name=sheet_name, startrow=start_row
    )

print("ONE SHEET BUSINESS DASHBOARD GENERATED:", output_file)

