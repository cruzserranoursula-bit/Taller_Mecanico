"""Contratos del registro de vehículos."""

from pydantic import BaseModel, Field


class VehicleResponse(BaseModel):
    vin: str
    # Registros heredados pueden no tener aún el cliente independiente enlazado.
    client_id: int | None
    plate: str
    brand: str
    model: str
    vehicle_year: int
    version: str
    color: str | None
    assigned_technician_user_id: int | None
    photo_path: str | None
    photo_paths: list[str]
    is_saved: bool
    is_active: bool


class TechnicianResponse(BaseModel):
    id: int
    full_name: str


class VehicleStatusRequest(BaseModel):
    is_active: bool
