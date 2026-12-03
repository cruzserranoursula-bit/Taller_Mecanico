"""Rutas HTTP de la API."""

from app.api.auth import router as auth_router
from app.api.clients import router as clients_router
from app.api.roles import router as roles_router
from app.api.users import router as users_router
from app.api.workshops import router as workshops_router
from app.api.vehicles import router as vehicles_router

__all__ = ["auth_router", "clients_router", "roles_router", "users_router", "workshops_router", "vehicles_router"]
