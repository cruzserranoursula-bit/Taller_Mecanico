"""Registro central de los módulos HTTP de Taller Mecánico 3.

Este registro funciona como el coordinador técnico de la API: declara los
routers disponibles, evita prefijos duplicados y permite verificar que ningún
módulo funcional quede sin conectarse al objeto FastAPI.
"""

from dataclasses import dataclass
import logging

from fastapi import APIRouter, FastAPI

from app.api import auth_router, clients_router, roles_router, users_router, vehicles_router, workshops_router


logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class ModuleDefinition:
    """Describe un módulo conectado a la API."""

    name: str
    router: APIRouter
    description: str


MODULES: tuple[ModuleDefinition, ...] = (
    ModuleDefinition("autenticacion", auth_router, "Registro, login y recuperación de contraseña."),
    ModuleDefinition("usuarios", users_router, "Administración de cuentas de usuario."),
    ModuleDefinition("roles", roles_router, "Catálogo y asignación de roles."),
    ModuleDefinition("talleres", workshops_router, "Alta y mantenimiento de talleres."),
    ModuleDefinition("clientes", clients_router, "Alta y mantenimiento de clientes."),
    ModuleDefinition("vehiculos", vehicles_router, "Registro y mantenimiento de vehículos."),
)


def register_modules(application: FastAPI) -> None:
    """Conecta todos los routers una vez y registra su trazabilidad de inicio."""
    prefixes: set[str] = set()
    for module in MODULES:
        prefix = module.router.prefix
        if prefix in prefixes:
            raise RuntimeError(f"Prefijo de API duplicado: {prefix}")
        prefixes.add(prefix)
        application.include_router(module.router)
        logger.info("Módulo conectado: %s (%s)", module.name, prefix)


def module_inventory() -> tuple[dict[str, str], ...]:
    """Expone inventario para pruebas y documentación del proyecto."""
    return tuple(
        {"name": module.name, "prefix": module.router.prefix, "description": module.description}
        for module in MODULES
    )
