from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query

from app.auth import get_current_user
from app.config import Settings, get_settings
from app.dependencies import get_s3_store
from app.processing import apply_filters, build_filtered_response, load_parquet
from app.s3_store import S3Store
from app.schemas import CurrentUser


router = APIRouter(prefix="/dashboard/{upload_id}", tags=["dashboard"])


SUMMARY_FILE_BY_ENDPOINT = {
    "kpis": "kpi_summary.json",
    "project-summary": "project_summary.json",
    "resource-summary": "resource_summary.json",
    "account-summary": "account_summary.json",
    "monthly-summary": "monthly_summary.json",
    "quarterly-summary": "quarterly_summary.json",
}


def _owned_upload(store: S3Store, user_id: str, upload_id: str) -> dict:
    upload = store.get_upload(user_id, upload_id)
    if not upload:
        raise HTTPException(status_code=404, detail="Upload not found.")
    if upload.get("status") != "completed":
        raise HTTPException(status_code=409, detail=f"Upload is not ready. Current status: {upload.get('status')}")
    return upload


def _load_summary(store: S3Store, upload: dict, file_name: str) -> dict:
    key = f"{upload['processed_prefix']}/{file_name}"
    try:
        return store.get_json(key)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=f"Report file is missing: {file_name}") from exc


def _load_cleaned_dataframe(store: S3Store, upload: dict):
    key = f"{upload['processed_prefix']}/cleaned_data.parquet"
    try:
        return load_parquet(store.get_bytes(key))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="Processed Parquet file is missing.") from exc


@router.get("/kpis")
def kpis(
    upload_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    store: Annotated[S3Store, Depends(get_s3_store)],
) -> dict:
    upload = _owned_upload(store, current_user.user_id, upload_id)
    return _load_summary(store, upload, SUMMARY_FILE_BY_ENDPOINT["kpis"])


@router.get("/project-summary")
def project_summary(
    upload_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    store: Annotated[S3Store, Depends(get_s3_store)],
) -> dict:
    upload = _owned_upload(store, current_user.user_id, upload_id)
    return _load_summary(store, upload, SUMMARY_FILE_BY_ENDPOINT["project-summary"])


@router.get("/resource-summary")
def resource_summary(
    upload_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    store: Annotated[S3Store, Depends(get_s3_store)],
) -> dict:
    upload = _owned_upload(store, current_user.user_id, upload_id)
    return _load_summary(store, upload, SUMMARY_FILE_BY_ENDPOINT["resource-summary"])


@router.get("/account-summary")
def account_summary(
    upload_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    store: Annotated[S3Store, Depends(get_s3_store)],
) -> dict:
    upload = _owned_upload(store, current_user.user_id, upload_id)
    return _load_summary(store, upload, SUMMARY_FILE_BY_ENDPOINT["account-summary"])


@router.get("/monthly-summary")
def monthly_summary(
    upload_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    store: Annotated[S3Store, Depends(get_s3_store)],
) -> dict:
    upload = _owned_upload(store, current_user.user_id, upload_id)
    return _load_summary(store, upload, SUMMARY_FILE_BY_ENDPOINT["monthly-summary"])


@router.get("/quarterly-summary")
def quarterly_summary(
    upload_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    store: Annotated[S3Store, Depends(get_s3_store)],
) -> dict:
    upload = _owned_upload(store, current_user.user_id, upload_id)
    return _load_summary(store, upload, SUMMARY_FILE_BY_ENDPOINT["quarterly-summary"])


@router.get("/filter-options")
def filter_options(
    upload_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    store: Annotated[S3Store, Depends(get_s3_store)],
) -> dict:
    upload = _owned_upload(store, current_user.user_id, upload_id)
    return _load_summary(store, upload, "filter_options.json")


@router.get("/filtered-data")
def filtered_data(
    upload_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    store: Annotated[S3Store, Depends(get_s3_store)],
    settings: Annotated[Settings, Depends(get_settings)],
    project: Annotated[str | None, Query()] = None,
    resource: Annotated[str | None, Query()] = None,
    account: Annotated[str | None, Query()] = None,
    month: Annotated[str | None, Query()] = None,
    quarter: Annotated[str | None, Query()] = None,
    year: Annotated[int | None, Query()] = None,
    status: Annotated[str | None, Query()] = None,
) -> dict:
    upload = _owned_upload(store, current_user.user_id, upload_id)
    df = _load_cleaned_dataframe(store, upload)
    filtered = apply_filters(df, project, resource, account, month, quarter, year, status)
    return build_filtered_response(filtered, settings.monthly_capacity_hours)
