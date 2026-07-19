from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.request_id import request_id_middleware


def create_application() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="SRAS API",
        version="0.1.0",
        description="School Result Automation System API",
        openapi_url="/api/v1/openapi.json",
        docs_url="/api/v1/docs",
        redoc_url="/api/v1/redoc",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE"],
        allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
    )
    app.middleware("http")(request_id_middleware)
    app.include_router(api_router, prefix="/api/v1")
    return app


app = create_application()
