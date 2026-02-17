import pandas as pd
from sqlalchemy import create_engine
import sys
import os

# ---------- DATABASE CONNECTION ----------
DB_USER = "postgres"
DB_PASS = "your_password"
DB_HOST = "localhost"
DB_PORT = "5432"
DB_NAME = "billing-software"

engine = create_engine(
    f"postgresql://{DB_USER}:{DB_PASS}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
)

# ---------- EXTRACT ----------
orders = pd.read_sql("SELECT * FROM tbl_orders", engine)
order_items = pd.read_sql("SELECT * FROM tbl_order_items", engine)
items = pd.read_sql("SELECT id, name, category_id FROM tbl_items", engine)
categories = pd.read_sql("SELECT id, name FROM tbl_category", engine)

# ---------- TRANSFORM ----------

# Merge orders + order_items
merged = order_items.merge(
    orders,
    left_on="order_id",
    right_on="id",
    suffixes=("_item", "_order")
)

# Revenue summary
total_revenue = orders["grand_total"].sum()
total_orders = len(orders)
avg_order_value = orders["grand_total"].mean()

# Payment distribution
payment_summary = orders["payment_method"].value_counts()

# Top selling items
top_items = (
    merged.groupby("name_item")["quantity"]
    .sum()
    .sort_values(ascending=False)
    .head(5)
)

# ---------- LOAD (Generate Excel Report) ----------
output_file = "sales_report.xlsx"

with pd.ExcelWriter(output_file, engine="openpyxl") as writer:
    orders.to_excel(writer, sheet_name="Orders", index=False)
    merged.to_excel(writer, sheet_name="Order_Items", index=False)

    summary_df = pd.DataFrame({
        "Metric": ["Total Revenue", "Total Orders", "Average Order Value"],
        "Value": [total_revenue, total_orders, avg_order_value]
    })
    summary_df.to_excel(writer, sheet_name="Summary", index=False)

    payment_summary.to_frame("Count").to_excel(writer, sheet_name="Payments")
    top_items.to_frame("Quantity Sold").to_excel(writer, sheet_name="Top Items")

print(output_file)
