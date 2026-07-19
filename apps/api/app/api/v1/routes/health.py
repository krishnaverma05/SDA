from fastapi import APIRouter, status
from pydantic import BaseModel

from app.core.config import get_settings

router = APIRouter()


class HealthResponse(BaseModel):
    status: str
    environment: str


@router.get("/live", response_model=HealthResponse, status_code=status.HTTP_200_OK)
async def liveness() -> HealthResponse:
    """Return process liveness without probing dependencies."""

    settings = get_settings()
    return HealthResponse(status="ok", environment=settings.environment)


@router.get("/ready", response_model=HealthResponse, status_code=status.HTTP_200_OK)
async def readiness() -> HealthResponse:
    """Temporary readiness endpoint; dependency probes arrive with the DB module."""

    settings = get_settings()
    return HealthResponse(status="ok", environment=settings.environment)
