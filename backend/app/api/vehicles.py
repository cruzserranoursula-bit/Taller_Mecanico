"""Registro controlado de vehículos."""

from pathlib import Path
import re
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import WithJsonSchema
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.security import get_current_user, require_roles
from app.database.session import get_db
from app.models.client import Client
from app.models.user import User
from app.models.vehicle import Vehicle, VehiclePhoto
from app.schemas.vehicle import TechnicianResponse, VehicleResponse, VehicleStatusRequest


router = APIRouter(prefix="/api/vehicles", tags=["Vehículos"])
VIN_PATTERN = re.compile(r"^[A-HJ-NPR-Z0-9]{17}$", re.IGNORECASE)
PLATE_PATTERN = re.compile(r"^[A-Z0-9-]{5,10}$", re.IGNORECASE)
ALLOWED_IMAGE_TYPES = {"image/jpeg": ".jpg", "image/jpg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
MAX_IMAGE_SIZE = 15 * 1024 * 1024
UPLOAD_DIRECTORY = Path(__file__).resolve().parents[2] / "uploads" / "vehicles"


def serialize_vehicle(vehicle: Vehicle) -> VehicleResponse:
    return VehicleResponse(
        vin=vehicle.vin, client_id=vehicle.client_id, plate=vehicle.plate,
        brand=vehicle.brand, model=vehicle.model, vehicle_year=vehicle.vehicle_year,
        version=vehicle.version, color=vehicle.color,
        assigned_technician_user_id=vehicle.assigned_technician_user_id,
        photo_path=vehicle.photo_path,
        photo_paths=[photo.path for photo in vehicle.photos],
        is_saved=vehicle.is_saved, is_active=vehicle.is_active,
    )


async def save_vehicle_photo(photo: UploadFile) -> str:
    if photo.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="La foto debe ser JPG, PNG o WebP.")
    content = await photo.read()
    if len(content) == 0:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="La foto seleccionada está vacía.")
    if len(content) > MAX_IMAGE_SIZE:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="La foto no puede exceder 15 MB.")
    UPLOAD_DIRECTORY.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid4()}{ALLOWED_IMAGE_TYPES[photo.content_type]}"
    (UPLOAD_DIRECTORY / filename).write_bytes(content)
    return f"/uploads/vehicles/{filename}"


VehiclePhotosUpload = list[
    Annotated[
        UploadFile | str,
        WithJsonSchema({"type": "string", "contentMediaType": "application/octet-stream"}),
    ]
]


async def save_vehicle_photos(photos: list[UploadFile | str]) -> list[str]:
    valid_photos = [photo for photo in photos if not isinstance(photo, str) and (photo.filename or "").strip()]
    return [await save_vehicle_photo(photo) for photo in valid_photos]


def _validate_vehicle_fields(
    plate: str, brand: str, model: str, version: str, color: str,
    client_id: int, assigned_technician_user_id: int, database: Session,
) -> tuple[str, str, str, str, str]:
    normalized_plate = plate.strip().lower()
    if not PLATE_PATTERN.fullmatch(normalized_plate):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="La placa tiene un formato inválido.")
    cleaned_brand = brand.strip().lower()
    cleaned_model = model.strip().lower()
    cleaned_version = version.strip().lower()
    cleaned_color = color.strip().lower()
    if len(cleaned_brand) < 2 or not cleaned_model or not cleaned_version or len(cleaned_color) < 2:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Completa marca, modelo, versión y color del vehículo.")
    client = database.get(Client, client_id)
    if client is None or not client.is_active:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="El cliente debe existir y estar activo.")
    technician = database.get(User, assigned_technician_user_id)
    if technician is None or not technician.is_active or not technician.has_role("TECNICO"):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="El técnico asignado no existe, está inactivo o no tiene el rol TECNICO.")
    return normalized_plate, cleaned_brand, cleaned_model, cleaned_version, cleaned_color


@router.get("", response_model=list[VehicleResponse])
def list_vehicles(client_id: int | None = None, database: Session = Depends(get_db), _: User = Depends(get_current_user)) -> list[VehicleResponse]:
    statement = select(Vehicle).options(selectinload(Vehicle.photos)).order_by(Vehicle.brand, Vehicle.model)
    if client_id is not None:
        statement = statement.where(Vehicle.client_id == client_id)
    vehicles = database.scalars(statement).all()
    return [serialize_vehicle(vehicle) for vehicle in vehicles]


@router.get("/technicians", response_model=list[TechnicianResponse])
def list_technicians(database: Session = Depends(get_db), _: User = Depends(get_current_user)) -> list[TechnicianResponse]:
    """Devuelve únicamente cuentas que tienen el rol TECNICO."""
    users = database.scalars(
        select(User).options(selectinload(User.roles), selectinload(User.role)).order_by(User.first_name, User.paternal_surname)
    ).all()
    return [TechnicianResponse(id=user.id, full_name=user.full_name) for user in users if user.is_active and user.has_role("TECNICO")]


@router.get("/{vin}", response_model=VehicleResponse)
def get_vehicle(vin: str, database: Session = Depends(get_db), _: User = Depends(get_current_user)) -> VehicleResponse:
    vehicle = database.scalar(select(Vehicle).options(selectinload(Vehicle.photos)).where(Vehicle.vin == vin.strip().lower()))
    if vehicle is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehículo no encontrado.")
    return serialize_vehicle(vehicle)


@router.put("/{vin}", response_model=VehicleResponse)
async def update_vehicle(
    vin: str,
    client_id: int = Form(gt=0),
    plate: str = Form(min_length=5, max_length=10),
    brand: str = Form(min_length=2, max_length=80),
    model: str = Form(min_length=1, max_length=80),
    vehicle_year: int = Form(ge=1886, le=2100),
    version: str = Form(min_length=1, max_length=100),
    color: str = Form(min_length=2, max_length=50),
    assigned_technician_user_id: int = Form(gt=0),
    photos: VehiclePhotosUpload = File(default=[]),
    database: Session = Depends(get_db),
    _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA")),
) -> VehicleResponse:
    """Actualiza los datos principales de un vehículo existente.

    El VIN no se modifica: es la llave funcional del vehículo y mantiene la
    asociación con sus fotos y registros relacionados.
    """
    normalized_vin = vin.strip().lower()
    vehicle = database.get(Vehicle, normalized_vin)
    if vehicle is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehículo no encontrado.")
    normalized_plate, cleaned_brand, cleaned_model, cleaned_version, cleaned_color = _validate_vehicle_fields(
        plate, brand, model, version, color, client_id, assigned_technician_user_id, database
    )

    duplicate_plate = database.scalar(
        select(Vehicle).where(Vehicle.plate == normalized_plate, Vehicle.vin != normalized_vin)
    )
    if duplicate_plate is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="La placa ya está asignada a otro vehículo.")

    new_photo_paths = await save_vehicle_photos(photos)
    vehicle.client_id = client_id
    vehicle.plate = normalized_plate
    vehicle.brand = cleaned_brand
    vehicle.model = cleaned_model
    vehicle.vehicle_year = vehicle_year
    vehicle.version = cleaned_version
    vehicle.color = cleaned_color
    vehicle.assigned_technician_user_id = assigned_technician_user_id
    vehicle.is_saved = True
    if new_photo_paths:
        for path in new_photo_paths:
            vehicle.photos.append(VehiclePhoto(path=path))
        if not vehicle.photo_path:
            vehicle.photo_path = new_photo_paths[0]
    database.commit()
    database.refresh(vehicle)
    return serialize_vehicle(vehicle)


@router.patch("/{vin}/status", response_model=VehicleResponse)
def update_vehicle_status(vin: str, payload: VehicleStatusRequest, database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA"))) -> VehicleResponse:
    vehicle = database.get(Vehicle, vin.strip().lower())
    if vehicle is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehículo no encontrado.")
    vehicle.is_active = payload.is_active
    database.commit(); database.refresh(vehicle)
    return serialize_vehicle(vehicle)


@router.delete("/{vin}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vehicle(vin: str, database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA"))) -> None:
    vehicle = database.get(Vehicle, vin.strip().lower())
    if vehicle is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehículo no encontrado.")
    database.delete(vehicle); database.commit()


@router.post("", response_model=VehicleResponse, status_code=status.HTTP_201_CREATED)
async def create_vehicle(
    vin: str = Form(min_length=17, max_length=17),
    client_id: int = Form(gt=0),
    plate: str = Form(min_length=5, max_length=10),
    brand: str = Form(min_length=2, max_length=80),
    model: str = Form(min_length=1, max_length=80),
    vehicle_year: int = Form(ge=1886, le=2100),
    version: str = Form(min_length=1, max_length=100),
    color: str = Form(min_length=2, max_length=50),
    assigned_technician_user_id: int = Form(gt=0),
    photos: VehiclePhotosUpload = File(default=[]),
    database: Session = Depends(get_db),
    _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA")),
) -> VehicleResponse:
    """Registra usando el VIN como identificador funcional, sin un ID técnico extra."""
    normalized_vin = vin.strip().lower()
    if not VIN_PATTERN.fullmatch(normalized_vin):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="El VIN debe contener 17 caracteres válidos (sin I, O ni Q).")
    normalized_plate, cleaned_brand, cleaned_model, cleaned_version, cleaned_color = _validate_vehicle_fields(
        plate, brand, model, version, color, client_id, assigned_technician_user_id, database
    )
    if database.get(Vehicle, normalized_vin) is not None or database.scalar(select(Vehicle).where(Vehicle.plate == normalized_plate)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ya existe un vehículo con este VIN o placa.")
    photo_paths = await save_vehicle_photos(photos)
    vehicle = Vehicle(
        vin=normalized_vin, client_id=client_id, plate=normalized_plate,
        brand=cleaned_brand, model=cleaned_model, vehicle_year=vehicle_year,
        version=cleaned_version, color=cleaned_color,
        assigned_technician_user_id=assigned_technician_user_id,
        photo_path=photo_paths[0] if photo_paths else None, is_saved=True,
    )
    vehicle.photos = [VehiclePhoto(path=path) for path in photo_paths]
    database.add(vehicle)
    database.commit()
    database.refresh(vehicle)
    return serialize_vehicle(vehicle)
