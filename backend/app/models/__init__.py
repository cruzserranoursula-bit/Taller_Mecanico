"""Modelos de persistencia."""

from app.models.role import Role
from app.models.user import User
from app.models.workshop import Workshop
from app.models.client import Client
from app.models.vehicle import Vehicle, VehiclePhoto

__all__ = ["Role", "User", "Workshop", "Client", "Vehicle", "VehiclePhoto"]
