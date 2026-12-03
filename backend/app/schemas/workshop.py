"""Respuestas del módulo de talleres."""

from pydantic import BaseModel, EmailStr


class WorkshopCreateRequest(BaseModel):
    name: str
    local_name: str
    rfc: str
    contact_email: EmailStr
    street: str
    street_number: str
    postal_code: str
    neighborhood: str
    state: str
    municipality: str


class WorkshopResponse(BaseModel):
    id: int
    name: str
    local_name: str | None
    rfc: str
    contact_email: EmailStr
    street_address: str
    street: str | None
    street_number: str | None
    neighborhood: str
    postal_code: str
    state: str
    municipality: str
    photo_path: str | None
    is_active: bool


class WorkshopStatusRequest(BaseModel):
    is_active: bool
