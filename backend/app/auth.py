from __future__ import annotations

from datetime import datetime, timedelta, timezone
import secrets
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from passlib.context import CryptContext

from app.config import Settings, get_settings
from app.schemas import CurrentUser


pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()


def _verify_password(plain_password: str, user_config: dict) -> bool:
    password_hash = user_config.get("password_hash")
    if password_hash:
        return pwd_context.verify(plain_password, password_hash)
    expected_password = str(user_config.get("password", ""))
    return secrets.compare_digest(plain_password, expected_password)


def authenticate_user(email: str, password: str, settings: Settings) -> CurrentUser | None:
    user_config = settings.app_users.get(email)
    if not user_config or not _verify_password(password, user_config):
        return None
    return CurrentUser(
        user_id=str(user_config.get("user_id") or email),
        email=email,
        name=user_config.get("name"),
    )


def create_access_token(user: CurrentUser, settings: Settings) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_expire_minutes)
    payload = {
        "sub": user.user_id,
        "email": user.email,
        "name": user.name,
        "exp": expires_at,
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> CurrentUser:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        user_id = payload.get("sub")
        email = payload.get("email")
        if not user_id or not email:
            raise credentials_exception
        return CurrentUser(user_id=str(user_id), email=str(email), name=payload.get("name"))
    except JWTError as exc:
        raise credentials_exception from exc
