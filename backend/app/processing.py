from __future__ import annotations

from io import BytesIO
from typing import Any

import numpy as np
import pandas as pd


REQUIRED_COLUMNS = [
    "Project",
    "Resource",
    "Account",
    "Date",
    "Month",
    "Effort Hours",
    "Cost",
    "Billing Amount",
    "Status",
]

TEXT_COLUMNS = ["Project", "Resource", "Account", "Status"]
NUMERIC_COLUMNS = ["Effort Hours", "Cost", "Billing Amount"]


class ProcessingError(ValueError):
    def __init__(self, message: str, missing_columns: list[str] | None = None):
        super().__init__(message)
        self.missing_columns = missing_columns or []


def _sanitize(value: Any) -> Any:
    if isinstance(value, dict):
        return {key: _sanitize(item) for key, item in value.items()}
    if isinstance(value, list):
        return [_sanitize(item) for item in value]
    if isinstance(value, tuple):
        return [_sanitize(item) for item in value]
    if pd.isna(value):
        return None
    if isinstance(value, (np.integer,)):
        return int(value)
    if isinstance(value, (np.floating,)):
        return round(float(value), 2)
    if isinstance(value, (np.bool_,)):
        return bool(value)
    if isinstance(value, pd.Timestamp):
        return value.isoformat()
    return value


def _records(frame: pd.DataFrame) -> list[dict[str, Any]]:
    return _sanitize(frame.to_dict(orient="records"))


def _growth_from_series(values: pd.Series) -> float:
    if len(values) < 2:
        return 0.0
    previous = float(values.iloc[-2])
    current = float(values.iloc[-1])
    if previous == 0:
        return 100.0 if current > 0 else 0.0
    return round(((current - previous) / previous) * 100, 2)


def read_and_clean_excel(file_bytes: bytes) -> tuple[pd.DataFrame, dict[str, Any]]:
    try:
        raw = pd.read_excel(BytesIO(file_bytes), engine="openpyxl")
    except Exception as exc:
        raise ProcessingError("Unable to read the Excel file. Upload a valid .xlsx workbook.") from exc

    if raw.empty:
        raise ProcessingError("The Excel workbook is empty.")

    raw.columns = [str(column).strip() for column in raw.columns]
    missing = [column for column in REQUIRED_COLUMNS if column not in raw.columns]
    if missing:
        raise ProcessingError("The Excel workbook is missing required columns.", missing_columns=missing)

    df = raw[REQUIRED_COLUMNS].copy()
    original_rows = len(df)
    df = df.dropna(how="all")

    for column in TEXT_COLUMNS:
        df[column] = df[column].fillna("Unassigned").astype(str).str.strip()
        df.loc[df[column].eq(""), column] = "Unassigned"

    for column in NUMERIC_COLUMNS:
        df[column] = pd.to_numeric(df[column], errors="coerce").fillna(0.0)

    df["Date"] = pd.to_datetime(df["Date"], errors="coerce")
    invalid_date_rows = int(df["Date"].isna().sum())
    df = df.dropna(subset=["Date"])
    if df.empty:
        raise ProcessingError("No rows contain a valid Date value.")

    df["Year"] = df["Date"].dt.year.astype(int)
    df["Month"] = df["Date"].dt.strftime("%Y-%m")
    df["Month Name"] = df["Date"].dt.strftime("%b %Y")
    df["Quarter Number"] = df["Date"].dt.quarter.astype(int)
    df["Quarter"] = "Q" + df["Quarter Number"].astype(str) + " " + df["Year"].astype(str)
    df["Period Start"] = df["Date"].dt.to_period("M").dt.to_timestamp()
    df["Quarter Start"] = df["Date"].dt.to_period("Q").dt.start_time

    df = df.sort_values(["Date", "Project", "Resource"]).reset_index(drop=True)
    diagnostics = {
        "input_rows": original_rows,
        "processed_rows": len(df),
        "dropped_empty_rows": original_rows - len(raw.dropna(how="all")),
        "invalid_date_rows": invalid_date_rows,
    }
    return df, diagnostics


def dataframe_to_parquet(df: pd.DataFrame) -> BytesIO:
    buffer = BytesIO()
    df.to_parquet(buffer, index=False, engine="pyarrow")
    buffer.seek(0)
    return buffer


def load_parquet(parquet_bytes: bytes) -> pd.DataFrame:
    return pd.read_parquet(BytesIO(parquet_bytes), engine="pyarrow")


def apply_filters(
    df: pd.DataFrame,
    project: str | None = None,
    resource: str | None = None,
    account: str | None = None,
    month: str | None = None,
    quarter: str | None = None,
    year: int | None = None,
    status: str | None = None,
) -> pd.DataFrame:
    filtered = df.copy()
    criteria = {
        "Project": project,
        "Resource": resource,
        "Account": account,
        "Month": month,
        "Quarter": quarter,
        "Status": status,
    }
    for column, value in criteria.items():
        if value:
            filtered = filtered[filtered[column].astype(str) == str(value)]
    if year:
        filtered = filtered[filtered["Year"].astype(int) == int(year)]
    return filtered.reset_index(drop=True)


def filter_options(df: pd.DataFrame) -> dict[str, list[Any]]:
    return {
        "projects": sorted(df["Project"].dropna().astype(str).unique().tolist()),
        "resources": sorted(df["Resource"].dropna().astype(str).unique().tolist()),
        "accounts": sorted(df["Account"].dropna().astype(str).unique().tolist()),
        "months": sorted(df["Month"].dropna().astype(str).unique().tolist()),
        "quarters": sorted(df["Quarter"].dropna().astype(str).unique().tolist()),
        "years": sorted([int(year) for year in df["Year"].dropna().unique().tolist()]),
        "statuses": sorted(df["Status"].dropna().astype(str).unique().tolist()),
    }


def build_kpis(df: pd.DataFrame, monthly_capacity_hours: float) -> dict[str, Any]:
    if df.empty:
        return {
            "total_projects": 0,
            "total_resources": 0,
            "total_accounts": 0,
            "total_effort_hours": 0,
            "total_cost": 0,
            "total_billing_amount": 0,
            "average_utilization": 0,
            "month_over_month_growth": 0,
            "quarter_over_quarter_growth": 0,
        }

    total_resources = int(df["Resource"].nunique())
    total_months = max(int(df["Month"].nunique()), 1)
    total_effort = float(df["Effort Hours"].sum())
    capacity = max(total_resources * total_months * monthly_capacity_hours, 1)

    monthly_billing = (
        df.groupby("Period Start")["Billing Amount"]
        .sum()
        .sort_index()
    )
    quarterly_billing = (
        df.groupby("Quarter Start")["Billing Amount"]
        .sum()
        .sort_index()
    )

    return _sanitize(
        {
            "total_projects": int(df["Project"].nunique()),
            "total_resources": total_resources,
            "total_accounts": int(df["Account"].nunique()),
            "total_effort_hours": total_effort,
            "total_cost": float(df["Cost"].sum()),
            "total_billing_amount": float(df["Billing Amount"].sum()),
            "average_utilization": round((total_effort / capacity) * 100, 2),
            "month_over_month_growth": _growth_from_series(monthly_billing),
            "quarter_over_quarter_growth": _growth_from_series(quarterly_billing),
        }
    )


def build_project_summary(df: pd.DataFrame) -> dict[str, Any]:
    summary = (
        df.groupby("Project")
        .agg(
            effort_hours=("Effort Hours", "sum"),
            cost=("Cost", "sum"),
            billing_amount=("Billing Amount", "sum"),
            resource_count=("Resource", "nunique"),
            account_count=("Account", "nunique"),
            row_count=("Project", "size"),
        )
        .reset_index()
        .sort_values("billing_amount", ascending=False)
    )
    monthly_trend = (
        df.groupby(["Project", "Year", "Month", "Month Name"])
        .agg(
            effort_hours=("Effort Hours", "sum"),
            cost=("Cost", "sum"),
            billing_amount=("Billing Amount", "sum"),
        )
        .reset_index()
        .sort_values(["Year", "Month", "Project"])
    )
    status_summary = (
        df.groupby(["Project", "Status"])
        .size()
        .reset_index(name="count")
        .sort_values(["Project", "Status"])
    )
    distribution = (
        df.groupby("Project")["Effort Hours"]
        .sum()
        .reset_index(name="value")
        .sort_values("value", ascending=False)
    )
    return {
        "summary": _records(summary),
        "monthly_trend": _records(monthly_trend),
        "status_summary": _records(status_summary),
        "distribution": _records(distribution),
    }


def build_resource_summary(df: pd.DataFrame, monthly_capacity_hours: float) -> dict[str, Any]:
    months = max(int(df["Month"].nunique()), 1)
    resource = (
        df.groupby("Resource")
        .agg(
            effort_hours=("Effort Hours", "sum"),
            cost=("Cost", "sum"),
            billing_amount=("Billing Amount", "sum"),
            project_count=("Project", "nunique"),
            account_count=("Account", "nunique"),
        )
        .reset_index()
    )
    resource["utilization"] = (resource["effort_hours"] / max(months * monthly_capacity_hours, 1)) * 100
    resource = resource.sort_values("utilization", ascending=False)

    allocation = (
        df.groupby(["Resource", "Project"])
        .agg(effort_hours=("Effort Hours", "sum"), cost=("Cost", "sum"))
        .reset_index()
        .sort_values(["Resource", "effort_hours"], ascending=[True, False])
    )
    monthly_effort = (
        df.groupby(["Resource", "Year", "Month", "Month Name"])
        .agg(effort_hours=("Effort Hours", "sum"))
        .reset_index()
        .sort_values(["Year", "Month", "Resource"])
    )

    return {
        "summary": _records(resource),
        "allocation": _records(allocation),
        "monthly_effort": _records(monthly_effort),
        "underutilized": _records(resource[resource["utilization"] < 50]),
        "overallocated": _records(resource[resource["utilization"] > 100]),
    }


def build_account_summary(df: pd.DataFrame) -> dict[str, Any]:
    summary = (
        df.groupby("Account")
        .agg(
            project_count=("Project", "nunique"),
            effort_hours=("Effort Hours", "sum"),
            cost=("Cost", "sum"),
            billing_amount=("Billing Amount", "sum"),
            resource_count=("Resource", "nunique"),
        )
        .reset_index()
        .sort_values("billing_amount", ascending=False)
    )
    monthly_trend = (
        df.groupby(["Account", "Year", "Month", "Month Name"])
        .agg(effort_hours=("Effort Hours", "sum"), cost=("Cost", "sum"), billing_amount=("Billing Amount", "sum"))
        .reset_index()
        .sort_values(["Year", "Month", "Account"])
    )
    quarterly_trend = (
        df.groupby(["Account", "Year", "Quarter", "Quarter Number"])
        .agg(effort_hours=("Effort Hours", "sum"), cost=("Cost", "sum"), billing_amount=("Billing Amount", "sum"))
        .reset_index()
        .sort_values(["Year", "Quarter Number", "Account"])
    )
    return {
        "summary": _records(summary),
        "monthly_trend": _records(monthly_trend),
        "quarterly_trend": _records(quarterly_trend),
    }


def build_monthly_summary(df: pd.DataFrame) -> dict[str, Any]:
    summary = (
        df.groupby(["Year", "Month", "Month Name"])
        .agg(
            effort_hours=("Effort Hours", "sum"),
            cost=("Cost", "sum"),
            billing_amount=("Billing Amount", "sum"),
            project_count=("Project", "nunique"),
            resource_count=("Resource", "nunique"),
            account_count=("Account", "nunique"),
        )
        .reset_index()
        .sort_values(["Year", "Month"])
    )
    return {"summary": _records(summary)}


def build_quarterly_summary(df: pd.DataFrame) -> dict[str, Any]:
    summary = (
        df.groupby(["Year", "Quarter", "Quarter Number"])
        .agg(
            effort_hours=("Effort Hours", "sum"),
            cost=("Cost", "sum"),
            billing_amount=("Billing Amount", "sum"),
            project_count=("Project", "nunique"),
            account_count=("Account", "nunique"),
            resource_count=("Resource", "nunique"),
        )
        .reset_index()
        .sort_values(["Year", "Quarter Number"])
    )
    return {"summary": _records(summary)}


def build_all_summaries(df: pd.DataFrame, monthly_capacity_hours: float) -> dict[str, Any]:
    return {
        "kpi_summary": build_kpis(df, monthly_capacity_hours),
        "project_summary": build_project_summary(df),
        "resource_summary": build_resource_summary(df, monthly_capacity_hours),
        "account_summary": build_account_summary(df),
        "monthly_summary": build_monthly_summary(df),
        "quarterly_summary": build_quarterly_summary(df),
        "filter_options": filter_options(df),
    }


def build_filtered_response(df: pd.DataFrame, monthly_capacity_hours: float) -> dict[str, Any]:
    summaries = build_all_summaries(df, monthly_capacity_hours)
    return {
        "row_count": len(df),
        "kpis": summaries["kpi_summary"],
        "project_summary": summaries["project_summary"],
        "resource_summary": summaries["resource_summary"],
        "account_summary": summaries["account_summary"],
        "monthly_summary": summaries["monthly_summary"],
        "quarterly_summary": summaries["quarterly_summary"],
        "filter_options": summaries["filter_options"],
        "rows": _records(df.drop(columns=["Period Start", "Quarter Start"], errors="ignore").head(1000)),
    }
