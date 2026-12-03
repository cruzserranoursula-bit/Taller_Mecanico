"""Contratos del módulo de Administración de Clientes."""

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ClientResponse(BaseModel):
    id: int
    workshop_id: int | None
    first_name: str | None
    paternal_surname: str | None
    maternal_surname: str | None
    email: EmailStr | None
    phone_primary: str | None
    phone_secondary: str | None
    worker_phone: str | None
    street: str | None
    street_number: str | None
    state: str | None
    municipality: str | None
    postal_code: str | None
    neighborhood: str | None
    is_active: bool


class ClientUpdateRequest(BaseModel):
    first_name: str = Field(min_length=2, max_length=80)
    paternal_surname: str = Field(min_length=2, max_length=80)
    maternal_surname: str = Field(min_length=2, max_length=80)
    phone_primary: str = Field(min_length=7, max_length=30, pattern=r"^[0-9+()\-\s]+$")
    phone_secondary: str = Field(min_length=7, max_length=30, pattern=r"^[0-9+()\-\s]+$")
    worker_phone: str = Field(min_length=7, max_length=30, pattern=r"^[0-9+()\-\s]+$")
    email: EmailStr
    street: str = Field(min_length=2, max_length=150)
    street_number: str = Field(min_length=1, max_length=30)
    state: str = Field(min_length=2, max_length=100)
    municipality: str = Field(min_length=2, max_length=100)
    postal_code: str = Field(pattern=r"^\d{5}$")
    neighborhood: str = Field(min_length=2, max_length=100)


class ClientCreateRequest(BaseModel):
    model_config = ConfigDict(json_schema_extra={
        "example": {
            "workshop_id": 1,
            "first_name": "Roberto",
            "paternal_surname": "García",
            "maternal_surname": "Méndez",
            "email": "nuevo.cliente@example.com",
            "phone_primary": "5512345678",
            "phone_secondary": "5512345679",
            "worker_phone": "5512345670",
            "street": "Av. Reforma",
            "street_number": "120",
            "state": "Ciudad de México",
            "municipality": "Cuauhtémoc",
            "postal_code": "06500",
            "neighborhood": "Juárez",
        }
    })

    first_name: str = Field(min_length=2, max_length=80)
    paternal_surname: str = Field(min_length=2, max_length=80)
    maternal_surname: str = Field(min_length=2, max_length=80)
    email: EmailStr
    phone_primary: str = Field(min_length=7, max_length=30, pattern=r"^[0-9+()\-\s]+$")
    phone_secondary: str = Field(min_length=7, max_length=30, pattern=r"^[0-9+()\-\s]+$")
    worker_phone: str = Field(min_length=7, max_length=30, pattern=r"^[0-9+()\-\s]+$")
    workshop_id: int | None = None
    street: str = Field(min_length=2, max_length=150)
    street_number: str = Field(min_length=1, max_length=30)
    state: str = Field(min_length=2, max_length=100)
    municipality: str = Field(min_length=2, max_length=100)
    postal_code: str = Field(pattern=r"^\d{5}$")
    neighborhood: str = Field(min_length=2, max_length=100)


class WorkshopAssociationRequest(BaseModel):
    workshop_id: int | None


class DuplicateClientResponse(BaseModel):
    id: int
    first_name: str | None
    email: EmailStr | None
    phone_primary: str | None
    matches: list[str]


class ClientStatusRequest(BaseModel):
    is_active: bool
