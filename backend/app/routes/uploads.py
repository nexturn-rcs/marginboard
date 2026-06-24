from __future__ import annotations

from datetime import datetime, timezone
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.auth import get_current_user
from app.config import Settings, get_settings
from app.dependencies import get_s3_store
from app.processing import ProcessingError, build_all_summaries, dataframe_to_parquet, read_and_clean_excel
from app.s3_store import S3Store
from app.schemas import CurrentUser, UploadMetadata, UploadResponse


router = APIRouter(tags=["uploads"])


SUMMARY_FILES = {
    "kpi_summary": "kpi_summary.json",
    "project_summary": "project_summary.json",
    "resource_summary": "resource_summary.json",
    "account_summary": "account_summary.json",
    "monthly_summary": "monthly_summary.json",
    "quarterly_summary": "quarterly_summary.json",
    "filter_options": "filter_options.json",
    "diagnostics": "diagnostics.json",
}


@router.post("/upload", response_model=UploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_excel(
    file: Annotated[UploadFile, File()],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    store: Annotated[S3Store, Depends(get_s3_store)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> UploadResponse:
    if not file.filename or not file.filename.lower().endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Only .xlsx Excel files are supported.")

    upload_id = str(uuid4())
    raw_key = store.raw_upload_key(current_user.user_id, upload_id)
    processed_prefix = store.processed_prefix(current_user.user_id, upload_id)
    metadata = UploadMetadata(
        upload_id=upload_id,
        file_name=file.filename,
        upload_date=datetime.now(timezone.utc),
        uploaded_by=current_user.email,
        user_id=current_user.user_id,
        status="processing",
        raw_key=raw_key,
        processed_prefix=processed_prefix,
    )

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    try:
        store.put_bytes(
            raw_key,
            file_bytes,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        store.save_upload(metadata)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"S3 upload failed: {exc}") from exc

    try:
        df, diagnostics = read_and_clean_excel(file_bytes)
        summaries = build_all_summaries(df, settings.monthly_capacity_hours)
        summaries["diagnostics"] = diagnostics

        parquet_key = f"{processed_prefix}/cleaned_data.parquet"
        store.put_parquet(parquet_key, dataframe_to_parquet(df))

        report_keys = {"cleaned_data": parquet_key}
        for summary_name, file_name in SUMMARY_FILES.items():
            key = f"{processed_prefix}/{file_name}"
            store.put_json(key, summaries[summary_name])
            report_keys[summary_name] = key

        metadata = store.mark_upload_status(
            current_user.user_id,
            upload_id,
            status="completed",
            report_keys=report_keys,
        )
    except ProcessingError as exc:
        metadata = store.mark_upload_status(
            current_user.user_id,
            upload_id,
            status="failed",
            error=str(exc),
        )
        raise HTTPException(
            status_code=400,
            detail={"message": str(exc), "missing_columns": exc.missing_columns, "upload_id": upload_id},
        ) from exc
    except Exception as exc:
        metadata = store.mark_upload_status(
            current_user.user_id,
            upload_id,
            status="failed",
            error=str(exc),
        )
        raise HTTPException(status_code=500, detail=f"Processing failed: {exc}") from exc

    return UploadResponse(
        upload_id=upload_id,
        status=metadata.status,
        message="Excel file uploaded, processed, and summarized successfully.",
        metadata=metadata,
    )


@router.get("/uploads")
def list_uploads(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    store: Annotated[S3Store, Depends(get_s3_store)],
) -> dict:
    return {"uploads": store.list_uploads(current_user.user_id)}
