"""Motor y sesiones SQLAlchemy para la base de datos configurada."""

from collections.abc import Generator
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


def _resolve_database_url(url: str) -> str:
    if url == "sqlite:///./taller.db":
        db_path = Path(__file__).resolve().parents[2] / "taller.db"
        return f"sqlite:///{db_path.as_posix()}"
    return url


resolved_database_url = _resolve_database_url(settings.database_url)
engine_options: dict = {"pool_pre_ping": True}
if resolved_database_url.startswith("sqlite"):
    # SQLite se utiliza localmente; permite atender peticiones desde FastAPI.
    engine_options["connect_args"] = {"check_same_thread": False}

engine = create_engine(resolved_database_url, **engine_options)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    """Clase base compartida por los modelos de la aplicación."""


def get_db() -> Generator[Session, None, None]:
    """Entrega una sesión y garantiza su cierre al terminar la petición."""
    database = SessionLocal()
    try:
        yield database
    finally:
        database.close()
