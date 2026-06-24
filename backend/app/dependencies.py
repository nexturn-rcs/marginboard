from __future__ import annotations

from functools import lru_cache
from typing import Annotated

from fastapi import Depends

from app.config import Settings, get_settings
from app.s3_store import S3Store


@lru_cache
def _store_for_bucket(
    bucket_name: str,
    region: str,
    access_key: str | None,
    secret_key: str | None,
    session_token: str | None,
) -> S3Store:
    settings = get_settings()
    return S3Store(settings)


def get_s3_store(settings: Annotated[Settings, Depends(get_settings)]) -> S3Store:
    return _store_for_bucket(
        settings.s3_bucket_name,
        settings.aws_region,
        settings.aws_access_key_id,
        settings.aws_secret_access_key,
        settings.aws_session_token,
    )
