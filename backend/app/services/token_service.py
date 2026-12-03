"""Creación de tokens firmados para representar una sesión autenticada."""

from datetime import datetime, timedelta, timezone

import jwt

from app.core.config import settings
from app.models.user import User


TOKEN_DURATION_HOURS = 8


def create_access_token(user: User) -> str:
    """Genera un token firmado, con los datos mínimos de sesión y su caducidad."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "username": user.first_name,
        "role": user.primary_role_name,
        "iat": now,
        "exp": now + timedelta(hours=TOKEN_DURATION_HOURS),
    }
    return jwt.encode(payload, settings.auth_secret_key, algorithm="HS256")
