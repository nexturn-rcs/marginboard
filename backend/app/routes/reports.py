from __future__ import annotations

from typing import Annotated
from io import BytesIO

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse

from app.auth import get_current_user
from app.config import Settings, get_settings
from app.dependencies import get_s3_store
from app.processing import apply_filters
from app.reporting import make_excel_report, make_pdf_report
from app.routes.dashboard import _load_cleaned_dataframe, _owned_upload
from app.s3_store import S3Store
from app.schemas import CurrentUser


router = APIRouter(prefix="/reports/{upload_id}", tags=["reports"])


def _filtered_frame(
    upload_id: str,
    current_user: CurrentUser,
    store: S3Store,
    project: str | None,
    resource: str | None,
    account: str | None,
    month: str | None,
    quarter: str | None,
    year: int | None,
    status: str | None,
):
    upload = _owned_upload(store, current_user.user_id, upload_id)
    df = _load_cleaned_dataframe(store, upload)
    return apply_filters(df, project, resource, account, month, quarter, year, status)


@router.get("/export-excel")
def export_excel(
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
) -> StreamingResponse:
    df = _filtered_frame(upload_id, current_user, store, project, resource, account, month, quarter, year, status)
    report = make_excel_report(df, settings.monthly_capacity_hours)
    return StreamingResponse(
        report,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="project-analytics-{upload_id}.xlsx"'},
    )


@router.get("/export-pdf")
def export_pdf(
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
) -> StreamingResponse:
    df = _filtered_frame(upload_id, current_user, store, project, resource, account, month, quarter, year, status)
    report = make_pdf_report(df, settings.monthly_capacity_hours)
    return StreamingResponse(
        report,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="project-analytics-{upload_id}.pdf"'},
    )


@router.get("/export-csv")
def export_csv(
    upload_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    store: Annotated[S3Store, Depends(get_s3_store)],
    project: Annotated[str | None, Query()] = None,
    resource: Annotated[str | None, Query()] = None,
    account: Annotated[str | None, Query()] = None,
    month: Annotated[str | None, Query()] = None,
    quarter: Annotated[str | None, Query()] = None,
    year: Annotated[int | None, Query()] = None,
    status: Annotated[str | None, Query()] = None,
) -> StreamingResponse:
    df = _filtered_frame(upload_id, current_user, store, project, resource, account, month, quarter, year, status)
    body = df.drop(columns=["Period Start", "Quarter Start"], errors="ignore").to_csv(index=False).encode("utf-8")
    return StreamingResponse(
        BytesIO(body),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="project-analytics-{upload_id}.csv"'},
    )
