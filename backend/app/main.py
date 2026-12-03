"""Punto de arranque de la aplicación FastAPI."""

from contextlib import asynccontextmanager
import logging
from pathlib import Path
from time import perf_counter
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

from sqlalchemy import inspect, text

from app.database.session import Base, SessionLocal, engine
from app.core.config import settings
from app.core.module_registry import register_modules
from app import models  # Importa los modelos antes de crear sus tablas.
from app.services.initial_data import migrate_module_columns, migrate_user_name_columns, seed_initial_data


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as database:
        # Las migraciones históricas usan sintaxis exclusiva de MySQL.
        # SQLite crea las tablas locales mediante SQLAlchemy.
        if not settings.database_url.startswith("sqlite"):
            migrate_user_name_columns(database)
            migrate_module_columns(database)
        else:
            # Migración aditiva para la base SQLite existente: no borra datos.
            user_columns = {column["name"] for column in inspect(database.bind).get_columns("users")}
            if "age" not in user_columns:
                database.execute(text("ALTER TABLE users ADD COLUMN age INTEGER"))
                database.commit()
        seed_initial_data(database)
    yield


OPENAPI_TAGS = [
    {"name": "Autenticación", "description": "Inicio de sesión (JWT), registro de cuenta y recuperación de contraseña."},
    {"name": "Usuarios", "description": "Administración de cuentas internas (solo ADMIN)."},
    {"name": "Roles", "description": "Catálogo fijo de roles y asignaciones múltiples por usuario (solo ADMIN)."},
    {"name": "Talleres", "description": "Alta, consulta, edición, cambio de estado y eliminación de talleres con fotografía."},
    {"name": "Clientes", "description": "Registro independiente de clientes, asociación a taller y detección de duplicados."},
    {"name": "Vehículos", "description": "Registro por VIN, asignación de técnico, actualización, estado y fotografías."},
]

API_DESCRIPTION = """
API REST de **Taller Mecánico 3** con base de datos SQLite local (`taller.db`) ya precargada con datos de ejemplo.

### Cómo probar en Swagger:
1. Configura las variables de `backend/.env` a partir de `.env.example`.
2. Crea o usa una cuenta administrativa local.
3. Ejecuta **POST `/api/auth/login`** y copia el campo `access_token`.
4. Pulsa **Authorize** (arriba a la derecha) y pega el token.
"""

app = FastAPI(
    title="Taller Mecánico 3 API",
    version="1.0.0",
    description=API_DESCRIPTION,
    openapi_tags=OPENAPI_TAGS,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    swagger_ui_parameters={
        "persistAuthorization": True,
        "docExpansion": "list",
        "filter": True,
        "displayRequestDuration": True,
        "tryItOutEnabled": True,
    },
    lifespan=lifespan,
)


@app.get("/", include_in_schema=False)
def redirect_to_swagger() -> RedirectResponse:
    """Redirige la raíz directamente a la documentación interactiva Swagger."""
    return RedirectResponse(url="/docs")
logger = logging.getLogger("taller_mecanico.request")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
register_modules(app)
UPLOADS_DIRECTORY = Path(__file__).resolve().parents[1] / "uploads"
UPLOADS_DIRECTORY.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIRECTORY)), name="uploads")


@app.middleware("http")
async def request_trace(request: Request, call_next):
    """Registra una traza mínima por petición sin reintentar escrituras."""
    request_id = request.headers.get("X-Request-ID", str(uuid4()))
    started_at = perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        logger.exception("request_id=%s method=%s path=%s status=500", request_id, request.method, request.url.path)
        raise
    elapsed_ms = (perf_counter() - started_at) * 1000
    response.headers["X-Request-ID"] = request_id
    logger.info(
        "request_id=%s method=%s path=%s status=%s duration_ms=%.2f",
        request_id,
        request.method,
        request.url.path,
        response.status_code,
        elapsed_ms,
    )
    return response
