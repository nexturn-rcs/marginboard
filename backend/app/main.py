from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routes import auth, dashboard, reports, uploads


settings = get_settings()

app = FastAPI(
    title="Project Analytics Dashboard API",
    description="FastAPI service for Excel upload, S3-backed processing, analytics, and exports.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(uploads.router)
app.include_router(dashboard.router)
app.include_router(reports.router)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "environment": settings.environment}
