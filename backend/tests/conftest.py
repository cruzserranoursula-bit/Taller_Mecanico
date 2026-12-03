"""Configuración aislada para las pruebas de integración de la API."""

from pathlib import Path
import os

# Debe ejecutarse antes de importar la aplicación para impedir el uso de taller.db.
TEST_DATABASE = Path(__file__).parent / "test_taller.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DATABASE.as_posix()}"
os.environ["AUTH_SECRET_KEY"] = "clave-de-prueba-no-usar-en-produccion"
os.environ["INITIAL_ADMIN_FIRST_NAME"] = "Admin"
os.environ["INITIAL_ADMIN_PATERNAL_SURNAME"] = "Pruebas"
os.environ["INITIAL_ADMIN_MATERNAL_SURNAME"] = "Sistema"
os.environ["INITIAL_ADMIN_PHONE"] = "5512345678"
os.environ["INITIAL_ADMIN_EMAIL"] = "admin@taller.test"
os.environ["INITIAL_ADMIN_PASSWORD"] = "Admin2026"

import pytest
from fastapi.testclient import TestClient

from app.database.session import Base, engine
from app.main import app


@pytest.fixture(autouse=True)
def clean_database():
    """Reconstruye las tablas antes de cada prueba sin usar datos locales."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def admin_headers(client):
    response = client.post(
        "/api/auth/login",
        json={"identifier": "admin@taller.test", "password": "Admin2026"},
    )
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}
