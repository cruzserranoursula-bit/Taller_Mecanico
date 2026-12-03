"""Administración de clientes independientes y su asociación con talleres."""

import re

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.security import get_current_user, require_roles
from app.database.session import get_db
from app.models.client import Client
from app.models.user import User
from app.models.workshop import Workshop
from app.schemas.client import ClientCreateRequest, ClientResponse, ClientStatusRequest, ClientUpdateRequest, DuplicateClientResponse, WorkshopAssociationRequest


router = APIRouter(prefix="/api/clients", tags=["Clientes"])


def serialize_client(client: Client) -> ClientResponse:
    return ClientResponse(
        id=client.id, workshop_id=client.workshop_id, first_name=client.first_name,
        paternal_surname=client.paternal_surname, maternal_surname=client.maternal_surname,
        email=client.email, phone_primary=client.phone_primary, phone_secondary=client.phone_secondary,
        worker_phone=client.worker_phone, street=client.street, street_number=client.street_number,
        state=client.state, municipality=client.municipality, postal_code=client.postal_code,
        neighborhood=client.neighborhood, is_active=client.is_active,
    )


def get_client_or_404(client_id: int, database: Session) -> Client:
    client = database.get(Client, client_id)
    if client is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cliente no encontrado.")
    return client


def normalize_name(value: str) -> str:
    return " ".join(value.lower().split())


def normalize_phone(value: str) -> str:
    return re.sub(r"\D", "", value)


def _clean_client_fields(payload: ClientCreateRequest | ClientUpdateRequest) -> dict[str, str]:
    cleaned = {
        field: str(value).strip().lower() if field == "email" else str(value).strip()
        for field, value in payload.model_dump(exclude={"workshop_id"}).items()
    }
    if any(len(cleaned[f]) < 2 for f in ("first_name", "paternal_surname", "maternal_surname", "street", "state", "municipality", "neighborhood")):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Completa los campos de nombre y domicilio del cliente.")
    if not cleaned["street_number"]:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="El número de domicilio es obligatorio.")
    if any(len(cleaned[f]) < 7 for f in ("phone_primary", "phone_secondary", "worker_phone")):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Cada teléfono debe tener al menos 7 dígitos.")
    return cleaned


@router.post("", response_model=ClientResponse, status_code=status.HTTP_201_CREATED)
def create_client(payload: ClientCreateRequest, database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA"))) -> ClientResponse:
    """Registra un cliente sin crear una cuenta de inicio de sesión."""
    if payload.workshop_id is not None and database.get(Workshop, payload.workshop_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Taller no encontrado.")
    cleaned = _clean_client_fields(payload)
    duplicate = database.scalar(select(Client).where(or_(func.lower(Client.email) == cleaned["email"], Client.phone_primary == cleaned["phone_primary"])))
    if duplicate:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ya existe un cliente con el mismo correo o teléfono principal.")
    client = Client(workshop_id=payload.workshop_id, **cleaned)
    database.add(client); database.commit(); database.refresh(client)
    return serialize_client(client)


@router.get("", response_model=list[ClientResponse])
def list_clients(database: Session = Depends(get_db), _: User = Depends(get_current_user)) -> list[ClientResponse]:
    clients = database.scalars(select(Client).order_by(Client.first_name)).all()
    return [serialize_client(client) for client in clients]


@router.get("/duplicates", response_model=list[DuplicateClientResponse])
def find_duplicate_clients(database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA"))) -> list[DuplicateClientResponse]:
    clients = database.scalars(select(Client)).all()
    groups: dict[str, dict[str, list[Client]]] = {"correo": {}, "teléfono": {}, "nombre": {}}
    for client in clients:
        if client.email: groups["correo"].setdefault(client.email.lower().strip(), []).append(client)
        if client.phone_primary: groups["teléfono"].setdefault(normalize_phone(client.phone_primary), []).append(client)
        full_name = " ".join(filter(None, (client.first_name, client.paternal_surname, client.maternal_surname)))
        if full_name: groups["nombre"].setdefault(normalize_name(full_name), []).append(client)
    match_by_client: dict[int, set[str]] = {}
    for field, values in groups.items():
        for candidates in values.values():
            if len(candidates) > 1:
                for candidate in candidates: match_by_client.setdefault(candidate.id, set()).add(field)
    return [DuplicateClientResponse(id=client.id, first_name=client.first_name, email=client.email, phone_primary=client.phone_primary, matches=sorted(match_by_client[client.id])) for client in clients if client.id in match_by_client]


@router.get("/{client_id}", response_model=ClientResponse)
def get_client(client_id: int, database: Session = Depends(get_db), _: User = Depends(get_current_user)) -> ClientResponse:
    return serialize_client(get_client_or_404(client_id, database))


@router.put("/{client_id}", response_model=ClientResponse)
def update_client(client_id: int, payload: ClientUpdateRequest, database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA"))) -> ClientResponse:
    """Actualiza datos propios del cliente; no modifica su taller."""
    client = get_client_or_404(client_id, database)
    cleaned = _clean_client_fields(payload)
    duplicate = database.scalar(select(Client).where(Client.id != client_id, or_(func.lower(Client.email) == cleaned["email"], Client.phone_primary == cleaned["phone_primary"])))
    if duplicate:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="El correo o teléfono principal ya pertenecen a otro cliente.")
    for field, value in cleaned.items():
        setattr(client, field, value)
    database.commit(); database.refresh(client)
    return serialize_client(client)


@router.put("/{client_id}/workshop", response_model=ClientResponse)
def associate_client_to_workshop(client_id: int, payload: WorkshopAssociationRequest, database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA"))) -> ClientResponse:
    client = get_client_or_404(client_id, database)
    if payload.workshop_id is not None and database.get(Workshop, payload.workshop_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Taller no encontrado.")
    client.workshop_id = payload.workshop_id
    database.commit(); database.refresh(client)
    return serialize_client(client)


@router.patch("/{client_id}/deactivate", response_model=ClientResponse)
def deactivate_client(client_id: int, database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA"))) -> ClientResponse:
    client = get_client_or_404(client_id, database)
    client.is_active = False
    database.commit(); database.refresh(client)
    return serialize_client(client)


@router.patch("/{client_id}/status", response_model=ClientResponse)
def update_client_status(client_id: int, payload: ClientStatusRequest, database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA"))) -> ClientResponse:
    client = get_client_or_404(client_id, database)
    client.is_active = payload.is_active
    database.commit(); database.refresh(client)
    return serialize_client(client)


@router.delete("/{client_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_client(client_id: int, database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN", "RECEPCIONISTA"))) -> None:
    client = get_client_or_404(client_id, database)
    database.delete(client); database.commit()
