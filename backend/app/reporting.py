from __future__ import annotations

from io import BytesIO
from typing import Any

import pandas as pd
from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.processing import build_all_summaries


def make_excel_report(df: pd.DataFrame, monthly_capacity_hours: float) -> BytesIO:
    buffer = BytesIO()
    summaries = build_all_summaries(df, monthly_capacity_hours)
    with pd.ExcelWriter(buffer, engine="xlsxwriter") as writer:
        export_df = df.drop(columns=["Period Start", "Quarter Start"], errors="ignore")
        export_df.to_excel(writer, sheet_name="Filtered Data", index=False)
        pd.DataFrame([summaries["kpi_summary"]]).to_excel(writer, sheet_name="KPIs", index=False)
        pd.DataFrame(summaries["project_summary"]["summary"]).to_excel(writer, sheet_name="Projects", index=False)
        pd.DataFrame(summaries["resource_summary"]["summary"]).to_excel(writer, sheet_name="Resources", index=False)
        pd.DataFrame(summaries["account_summary"]["summary"]).to_excel(writer, sheet_name="Accounts", index=False)
        pd.DataFrame(summaries["monthly_summary"]["summary"]).to_excel(writer, sheet_name="Monthly", index=False)
        pd.DataFrame(summaries["quarterly_summary"]["summary"]).to_excel(writer, sheet_name="Quarterly", index=False)
        for worksheet in writer.sheets.values():
            worksheet.freeze_panes(1, 0)
            worksheet.set_column(0, 20, 18)
    buffer.seek(0)
    return buffer


def _metric_rows(kpis: dict[str, Any]) -> list[list[Any]]:
    labels = {
        "total_projects": "Total Projects",
        "total_resources": "Total Resources",
        "total_accounts": "Total Accounts",
        "total_effort_hours": "Total Effort Hours",
        "total_cost": "Total Cost",
        "total_billing_amount": "Total Billing Amount",
        "average_utilization": "Average Utilization %",
        "month_over_month_growth": "Month-over-Month Growth %",
        "quarter_over_quarter_growth": "Quarter-over-Quarter Growth %",
    }
    return [["Metric", "Value"]] + [[labels.get(key, key), value] for key, value in kpis.items()]


def _summary_table(title: str, rows: list[dict[str, Any]], max_rows: int = 12) -> list[Any]:
    story: list[Any] = []
    styles = getSampleStyleSheet()
    story.append(Paragraph(title, styles["Heading2"]))
    if not rows:
        story.append(Paragraph("No data available.", styles["BodyText"]))
        story.append(Spacer(1, 12))
        return story
    columns = list(rows[0].keys())
    table_data = [columns]
    for row in rows[:max_rows]:
        table_data.append([row.get(column, "") for column in columns])
    table = Table(table_data, repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1f2937")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#d1d5db")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f9fafb")]),
            ]
        )
    )
    story.append(table)
    story.append(Spacer(1, 14))
    return story


def make_pdf_report(df: pd.DataFrame, monthly_capacity_hours: float) -> BytesIO:
    buffer = BytesIO()
    summaries = build_all_summaries(df, monthly_capacity_hours)
    doc = SimpleDocTemplate(buffer, pagesize=landscape(letter), leftMargin=24, rightMargin=24, topMargin=24, bottomMargin=24)
    styles = getSampleStyleSheet()
    story: list[Any] = [
        Paragraph("Project Analytics Dashboard Report", styles["Title"]),
        Paragraph(f"Filtered rows: {len(df)}", styles["BodyText"]),
        Spacer(1, 12),
    ]

    kpi_table = Table(_metric_rows(summaries["kpi_summary"]))
    kpi_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f766e")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#d1d5db")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ]
        )
    )
    story.append(kpi_table)
    story.append(Spacer(1, 16))
    story.extend(_summary_table("Project Summary", summaries["project_summary"]["summary"]))
    story.extend(_summary_table("Resource Summary", summaries["resource_summary"]["summary"]))
    story.extend(_summary_table("Account Summary", summaries["account_summary"]["summary"]))
    doc.build(story)
    buffer.seek(0)
    return buffer
