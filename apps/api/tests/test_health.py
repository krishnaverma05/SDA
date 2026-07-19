from fastapi.testclient import TestClient

from app.main import create_application


def test_liveness_returns_service_status_and_request_id() -> None:
    client = TestClient(create_application())

    response = client.get("/api/v1/health/live")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.headers["X-Request-ID"]


def test_openapi_is_versioned() -> None:
    client = TestClient(create_application())

    response = client.get("/api/v1/openapi.json")

    assert response.status_code == 200
    assert response.json()["info"]["title"] == "SRAS API"
