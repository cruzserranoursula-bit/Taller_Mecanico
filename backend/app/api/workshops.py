"""Endpoints de alta de talleres mecánicos."""

from pathlib import Path
import re
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import EmailStr
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import get_current_user, require_roles
from app.database.session import get_db
from app.models.user import User
from app.models.workshop import Workshop
from app.schemas.workshop import WorkshopResponse, WorkshopStatusRequest


router = APIRouter(prefix="/api/workshops", tags=["Talleres"])

ALLOWED_IMAGE_TYPES = {"image/jpeg": ".jpg", "image/jpg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
MAX_IMAGE_SIZE = 15 * 1024 * 1024
RFC_PATTERN = re.compile(r"^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$")
UPLOAD_DIRECTORY = Path(__file__).resolve().parents[2] / "uploads" / "workshops"


OptionalPhotoUpload = UploadFile | None


async def save_workshop_photo(photo: UploadFile | None) -> str | None:
    """Valida y guarda una foto permitida con nombre no predecible."""
    if photo is None or not (photo.filename or "").strip():
        return None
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
    return f"/uploads/workshops/{filename}"


def _validate_workshop_fields(
    name: str, rfc: str, street: str, street_number: str,
    neighborhood: str, postal_code: str, state: str, municipality: str,
) -> dict[str, str]:
    cleaned = {
        "name": name.strip(),
        "rfc": rfc.strip().upper(),
        "street": street.strip(),
        "street_number": street_number.strip(),
        "neighborhood": neighborhood.strip(),
        "postal_code": postal_code.strip(),
        "state": state.strip(),
        "municipality": municipality.strip(),
    }
    if len(cleaned["name"]) < 3:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="El nombre del taller debe tener al menos 3 caracteres.")
    if not RFC_PATTERN.fullmatch(cleaned["rfc"]):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="El RFC no tiene un formato válido.")
    if not re.fullmatch(r"\d{5}", cleaned["postal_code"]):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="El código postal debe tener exactamente 5 dígitos.")
    if any(len(cleaned[field]) < 2 for field in ("street", "neighborhood", "state", "municipality")) or not cleaned["street_number"]:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Completa todos los campos del domicilio del taller.")
    return cleaned


@router.post("", response_model=WorkshopResponse, status_code=status.HTTP_201_CREATED)
async def create_workshop(
    name: str = Form(min_length=3, max_length=150),
    rfc: str = Form(min_length=12, max_length=13),
    contact_email: EmailStr = Form(),
    street: str = Form(min_length=2, max_length=150),
    street_number: str = Form(min_length=1, max_length=30),
    neighborhood: str = Form(min_length=2, max_length=100),
    postal_code: str = Form(min_length=5, max_length=10),
    state: str = Form(min_length=2, max_length=100),
    municipality: str = Form(min_length=2, max_length=100),
    photo: OptionalPhotoUpload = File(default=None),
    database: Session = Depends(get_db),
    _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA")),
) -> WorkshopResponse:
    """Registra un taller; solo ADMIN y Recepcionista pueden modificar esta información."""
    fields = _validate_workshop_fields(name, rfc, street, street_number, neighborhood, postal_code, state, municipality)
    if database.scalar(select(Workshop).where(Workshop.rfc == fields["rfc"])):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ya existe un taller con este RFC.")

    photo_path = await save_workshop_photo(photo)
    workshop = Workshop(
        name=fields["name"], local_name=fields["name"], rfc=fields["rfc"], contact_email=str(contact_email).strip().lower(),
        street=fields["street"], street_number=fields["street_number"], street_address=f"{fields['street']} {fields['street_number']}",
        neighborhood=fields["neighborhood"], postal_code=fields["postal_code"],
        state=fields["state"], municipality=fields["municipality"], photo_path=photo_path,
    )
    database.add(workshop)
    database.commit()
    database.refresh(workshop)
    return WorkshopResponse.model_validate(workshop, from_attributes=True)


@router.get("", response_model=list[WorkshopResponse])
def list_workshops(
    database: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[WorkshopResponse]:
    """Lista talleres para la tabla y el selector de asociación de clientes."""
    workshops = database.scalars(select(Workshop).order_by(Workshop.name)).all()
    return [WorkshopResponse.model_validate(workshop, from_attributes=True) for workshop in workshops]


@router.get("/{workshop_id}", response_model=WorkshopResponse)
def get_workshop(
    workshop_id: int,
    database: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> WorkshopResponse:
    workshop = database.get(Workshop, workshop_id)
    if workshop is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Taller no encontrado.")
    return WorkshopResponse.model_validate(workshop, from_attributes=True)


@router.patch("/{workshop_id}/status", response_model=WorkshopResponse)
def update_workshop_status(workshop_id: int, payload: WorkshopStatusRequest, database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA"))) -> WorkshopResponse:
    workshop = database.get(Workshop, workshop_id)
    if workshop is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Taller no encontrado.")
    workshop.is_active = payload.is_active
    database.commit(); database.refresh(workshop)
    return WorkshopResponse.model_validate(workshop, from_attributes=True)


@router.put("/{workshop_id}", response_model=WorkshopResponse)
async def update_workshop(
    workshop_id: int,
    name: str = Form(min_length=3, max_length=150),
    rfc: str = Form(min_length=12, max_length=13),
    contact_email: EmailStr = Form(),
    street: str = Form(min_length=2, max_length=150),
    street_number: str = Form(min_length=1, max_length=30),
    neighborhood: str = Form(min_length=2, max_length=100),
    postal_code: str = Form(min_length=5, max_length=10),
    state: str = Form(min_length=2, max_length=100),
    municipality: str = Form(min_length=2, max_length=100),
    photo: OptionalPhotoUpload = File(default=None),
    database: Session = Depends(get_db),
    _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA")),
) -> WorkshopResponse:
    """Actualiza un taller y conserva su foto actual si no se adjunta una nueva."""
    workshop = database.get(Workshop, workshop_id)
    if workshop is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Taller no encontrado.")
    fields = _validate_workshop_fields(name, rfc, street, street_number, neighborhood, postal_code, state, municipality)
    duplicate = database.scalar(select(Workshop).where(Workshop.rfc == fields["rfc"], Workshop.id != workshop_id))
    if duplicate:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ya existe un taller con este RFC.")

    workshop.name = fields["name"]
    workshop.local_name = fields["name"]
    workshop.rfc = fields["rfc"]
    workshop.contact_email = str(contact_email).strip().lower()
    workshop.street = fields["street"]
    workshop.street_number = fields["street_number"]
    workshop.street_address = f"{workshop.street} {workshop.street_number}"
    workshop.neighborhood = fields["neighborhood"]
    workshop.postal_code = fields["postal_code"]
    workshop.state = fields["state"]
    workshop.municipality = fields["municipality"]
    new_photo_path = await save_workshop_photo(photo)
    if new_photo_path:
        workshop.photo_path = new_photo_path
    database.commit()
    database.refresh(workshop)
    return WorkshopResponse.model_validate(workshop, from_attributes=True)


@router.delete("/{workshop_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_workshop(workshop_id: int, database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA"))) -> None:
    workshop = database.get(Workshop, workshop_id)
    if workshop is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Taller no encontrado.")
    for client in workshop.clients:
        client.workshop_id = None
    database.delete(workshop); database.commit()
