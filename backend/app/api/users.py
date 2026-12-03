"""Endpoints administrativos del módulo de Usuarios."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import require_roles
from app.database.session import get_db
from app.models.role import Role
from app.models.user import User
from app.models.vehicle import Vehicle
from app.schemas.auth import UserCreateRequest, UserResponse, UserStatusRequest, UserUpdateRequest
from app.services.password_service import hash_password
from app.strategies.password_validation import SecurePasswordValidator


router = APIRouter(prefix="/api/users", tags=["Usuarios"])


def _split_and_validate_user_fields(full_name: str, phone: str) -> tuple[str, str, str, str]:
    name_parts = full_name.strip().split()
    if not name_parts or len(" ".join(name_parts)) < 2:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="El nombre completo es obligatorio.")
    cleaned_phone = phone.strip()
    if len(cleaned_phone) < 7:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="El teléfono debe tener al menos 7 dígitos.")
    first_name = name_parts[0]
    paternal_surname = name_parts[1] if len(name_parts) > 1 else ""
    maternal_surname = " ".join(name_parts[2:]) if len(name_parts) > 2 else ""
    return first_name, paternal_surname, maternal_surname, cleaned_phone


def serialize_user(user: User) -> UserResponse:
    return UserResponse(
        id=user.id, first_name=user.first_name, paternal_surname=user.paternal_surname,
        maternal_surname=user.maternal_surname, username=user.username or "",
        email=user.email, phone=user.phone, age=user.age,
        role=user.role.name if user.role else None, is_active=user.is_active,
    )


@router.get("", response_model=list[UserResponse])
def list_users(database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN"))) -> list[UserResponse]:
    """Listado administrativo de usuarios creados."""
    users = database.scalars(select(User).order_by(User.first_name, User.paternal_surname)).all()
    return [serialize_user(user) for user in users]


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreateRequest,
    database: Session = Depends(get_db),
    _: User = Depends(require_roles("ADMIN")),
) -> UserResponse:
    """Crea usuarios; el rol se asigna después desde el módulo de Roles."""
    SecurePasswordValidator().validate(payload.password)
    first_name, paternal_surname, maternal_surname, cleaned_phone = _split_and_validate_user_fields(
        payload.full_name, payload.phone
    )
    normalized_email = str(payload.email).strip().lower()
    if database.scalar(select(User).where(func.lower(User.email) == normalized_email)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="El correo ya está registrado.")
    normalized_username = payload.username.strip().lower()
    if database.scalar(select(User).where(func.lower(User.username) == normalized_username)):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="El username ya está registrado.")

    password_hash, password_salt = hash_password(payload.password)
    system_role = database.scalar(select(Role).where(Role.name == "SISTEMA"))
    if system_role is None:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Rol SISTEMA no disponible.")
    user = User(
        first_name=first_name,
        paternal_surname=paternal_surname,
        maternal_surname=maternal_surname,
        username=normalized_username,
        email=normalized_email,
        phone=cleaned_phone, age=payload.age,
        password_hash=password_hash,
        password_salt=password_salt,
        role=system_role,
    )
    database.add(user)
    database.commit()
    database.refresh(user)

    return serialize_user(user)


@router.put("/{user_id}", response_model=UserResponse)
def update_user(user_id: int, payload: UserUpdateRequest, database: Session = Depends(get_db), _: User = Depends(require_roles("ADMIN"))) -> UserResponse:
    user = database.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")
    first_name, paternal_surname, maternal_surname, cleaned_phone = _split_and_validate_user_fields(
        payload.full_name, payload.phone
    )
    normalized_email = str(payload.email).strip().lower()
    normalized_username = payload.username.strip().lower()
    duplicate_email = database.scalar(select(User).where(User.id != user_id, func.lower(User.email) == normalized_email))
    duplicate_username = database.scalar(select(User).where(User.id != user_id, func.lower(User.username) == normalized_username))
    if duplicate_email or duplicate_username:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="El correo o username ya pertenece a otro usuario.")
    user.first_name, user.paternal_surname, user.maternal_surname = first_name, paternal_surname, maternal_surname
    user.age, user.phone, user.username, user.email = payload.age, cleaned_phone, normalized_username, normalized_email
    if payload.password:
        SecurePasswordValidator().validate(payload.password)
        user.password_hash, user.password_salt = hash_password(payload.password)
    database.commit(); database.refresh(user)
    return serialize_user(user)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: int, database: Session = Depends(get_db), current_user: User = Depends(require_roles("ADMIN"))) -> None:
    user = database.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")
    if user.id == current_user.id:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="No puedes eliminar tu propia cuenta.")
    for vehicle in database.scalars(select(Vehicle).where(Vehicle.assigned_technician_user_id == user_id)).all():
        vehicle.assigned_technician_user_id = None
    database.delete(user); database.commit()


@router.patch("/{user_id}/status", response_model=UserResponse)
def update_user_status(user_id: int, payload: UserStatusRequest, database: Session = Depends(get_db), current_user: User = Depends(require_roles("ADMIN"))) -> UserResponse:
    user = database.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")
    if user.id == current_user.id and not payload.is_active:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="No puedes desactivar tu propia cuenta.")
    user.is_active = payload.is_active
    database.commit(); database.refresh(user)
    return serialize_user(user)
