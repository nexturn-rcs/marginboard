from __future__ import annotations

import json
from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        populate_by_name=True,
        extra="ignore",
    )

    aws_access_key_id: str | None = Field(default=None, alias="AWS_ACCESS_KEY_ID")
    aws_secret_access_key: str | None = Field(default=None, alias="AWS_SECRET_ACCESS_KEY")
    aws_session_token: str | None = Field(default=None, alias="AWS_SESSION_TOKEN")
    aws_region: str = Field(default="us-east-1", alias="AWS_REGION")
    s3_bucket_name: str = Field(default="project-analytics-dashboard", alias="S3_BUCKET_NAME")
    jwt_secret_key: str = Field(default="change-me-in-production", alias="JWT_SECRET_KEY")
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 12
    environment: str = Field(default="development", alias="ENVIRONMENT")
    cors_origins: str = Field(default="http://localhost:5173,http://127.0.0.1:5173", alias="CORS_ORIGINS")
    monthly_capacity_hours: float = Field(default=160.0, alias="MONTHLY_CAPACITY_HOURS")
    app_users_json: str = Field(
        default='{"admin@example.com":{"user_id":"admin","password":"admin123","name":"Admin User"}}',
        alias="APP_USERS_JSON",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def app_users(self) -> dict:
        try:
            users = json.loads(self.app_users_json)
        except json.JSONDecodeError as exc:
            raise ValueError("APP_USERS_JSON must be valid JSON") from exc
        if not isinstance(users, dict):
            raise ValueError("APP_USERS_JSON must be a JSON object keyed by email")
        return users


@lru_cache
def get_settings() -> Settings:
    return Settings()
