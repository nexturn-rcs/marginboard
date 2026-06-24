from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class UserOut(BaseModel):
    user_id: str
    email: EmailStr
    name: str | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class CurrentUser(BaseModel):
    user_id: str
    email: str
    name: str | None = None


class UploadMetadata(BaseModel):
    upload_id: str
    file_name: str
    upload_date: datetime
    uploaded_by: str
    user_id: str
    status: str
    raw_key: str
    processed_prefix: str
    error: str | None = None
    report_keys: dict[str, str] = Field(default_factory=dict)


class UploadResponse(BaseModel):
    upload_id: str
    status: str
    message: str
    metadata: UploadMetadata


class ErrorResponse(BaseModel):
    detail: str
    missing_columns: list[str] | None = None
    errors: list[str] | None = None


class SummaryResponse(BaseModel):
    data: Any
