from __future__ import annotations

from datetime import datetime, timezone
from io import BytesIO
import json
from typing import Any

import boto3
from botocore.exceptions import ClientError

from app.config import Settings
from app.schemas import UploadMetadata


class S3Store:
    def __init__(self, settings: Settings):
        client_kwargs: dict[str, Any] = {"region_name": settings.aws_region}
        if settings.aws_access_key_id and settings.aws_secret_access_key:
            client_kwargs["aws_access_key_id"] = settings.aws_access_key_id
            client_kwargs["aws_secret_access_key"] = settings.aws_secret_access_key
            if settings.aws_session_token:
                client_kwargs["aws_session_token"] = settings.aws_session_token
        self.client = boto3.client("s3", **client_kwargs)
        self.bucket = settings.s3_bucket_name

    @staticmethod
    def raw_upload_key(user_id: str, upload_id: str) -> str:
        return f"raw/uploads/{user_id}/{upload_id}/input.xlsx"

    @staticmethod
    def processed_prefix(user_id: str, upload_id: str) -> str:
        return f"processed/{user_id}/{upload_id}"

    @staticmethod
    def metadata_key(user_id: str) -> str:
        return f"metadata/{user_id}/uploads.json"

    def put_bytes(self, key: str, body: bytes, content_type: str) -> None:
        self.client.put_object(
            Bucket=self.bucket,
            Key=key,
            Body=body,
            ContentType=content_type,
        )

    def get_bytes(self, key: str) -> bytes:
        try:
            response = self.client.get_object(Bucket=self.bucket, Key=key)
            return response["Body"].read()
        except ClientError as exc:
            if exc.response.get("Error", {}).get("Code") in {"NoSuchKey", "404"}:
                raise FileNotFoundError(key) from exc
            raise

    def put_json(self, key: str, payload: Any) -> None:
        body = json.dumps(payload, indent=2, default=str).encode("utf-8")
        self.put_bytes(key, body, "application/json")

    def get_json(self, key: str, default: Any | None = None) -> Any:
        try:
            return json.loads(self.get_bytes(key).decode("utf-8"))
        except FileNotFoundError:
            if default is not None:
                return default
            raise

    def put_parquet(self, key: str, body: BytesIO) -> None:
        body.seek(0)
        self.put_bytes(key, body.read(), "application/vnd.apache.parquet")

    def list_uploads(self, user_id: str) -> list[dict[str, Any]]:
        payload = self.get_json(self.metadata_key(user_id), default={"uploads": []})
        uploads = payload.get("uploads", [])
        return sorted(uploads, key=lambda item: item.get("upload_date", ""), reverse=True)

    def get_upload(self, user_id: str, upload_id: str) -> dict[str, Any] | None:
        return next(
            (upload for upload in self.list_uploads(user_id) if upload.get("upload_id") == upload_id),
            None,
        )

    def save_upload(self, metadata: UploadMetadata) -> None:
        key = self.metadata_key(metadata.user_id)
        payload = self.get_json(key, default={"uploads": []})
        uploads = [item for item in payload.get("uploads", []) if item.get("upload_id") != metadata.upload_id]
        uploads.append(metadata.model_dump(mode="json"))
        self.put_json(key, {"uploads": uploads})

    def mark_upload_status(
        self,
        user_id: str,
        upload_id: str,
        status: str,
        error: str | None = None,
        report_keys: dict[str, str] | None = None,
    ) -> UploadMetadata:
        upload = self.get_upload(user_id, upload_id)
        if not upload:
            raise FileNotFoundError(upload_id)
        upload["status"] = status
        upload["error"] = error
        upload["updated_at"] = datetime.now(timezone.utc).isoformat()
        if report_keys is not None:
            upload["report_keys"] = report_keys
        metadata = UploadMetadata(**upload)
        self.save_upload(metadata)
        return metadata
