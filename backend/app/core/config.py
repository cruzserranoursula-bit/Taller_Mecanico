"""Configuración cargada desde las variables locales del backend."""

from dataclasses import dataclass
from pathlib import Path
import os

from dotenv import load_dotenv


load_dotenv(Path(__file__).resolve().parents[2] / ".env")


@dataclass(frozen=True)
class Settings:
    app_name: str = os.getenv("APP_NAME", "Taller Mecánico 3")
    database_url: str = os.environ["DATABASE_URL"]
    auth_secret_key: str = os.environ["AUTH_SECRET_KEY"]
    initial_admin_first_name: str = os.environ["INITIAL_ADMIN_FIRST_NAME"]
    initial_admin_paternal_surname: str = os.environ["INITIAL_ADMIN_PATERNAL_SURNAME"]
    initial_admin_maternal_surname: str = os.environ["INITIAL_ADMIN_MATERNAL_SURNAME"]
    initial_admin_username: str = os.getenv("INITIAL_ADMIN_USERNAME", "admin")
    initial_admin_phone: str = os.environ["INITIAL_ADMIN_PHONE"]
    initial_admin_email: str = os.environ["INITIAL_ADMIN_EMAIL"]
    initial_admin_password: str = os.environ["INITIAL_ADMIN_PASSWORD"]


settings = Settings()
