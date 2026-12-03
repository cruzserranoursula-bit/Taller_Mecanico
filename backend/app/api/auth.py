"""Endpoints del módulo de registro y autenticación."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.bridges import ApplicationLogChannel, PasswordRecoveryBridge
from app.models.role import Role
from app.models.user import User
from app.schemas.auth import LoginRequest, LoginResponse, PasswordRecoveryRequest, PasswordRecoveryResponse, RegisterRequest, RegisteredUserResponse
from app.services.password_service import hash_password, verify_password
from app.services.token_service import create_access_token
from app.strategies.password_validation import SecurePasswordValidator


router = APIRouter(prefix="/api/auth", tags=["Autenticación"])


@router.post("/register", response_model=RegisteredUserResponse, status_code=status.HTTP_201_CREATED)
def register_account(payload: RegisterRequest, database: Session = Depends(get_db)) -> RegisteredUserResponse:
    """Registra una cuenta nueva con el rol Cliente, sin asignaciones automáticas extra."""
    SecurePasswordValidator().validate(payload.password)
    first_name = payload.first_name.strip()
    paternal_surname = payload.paternal_surname.strip()
    maternal_surname = payload.maternal_surname.strip()
    phone = payload.phone.strip()
    if len(first_name) < 2 or len(paternal_surname) < 2 or len(maternal_surname) < 2:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Nombre y apellidos deben tener al menos 2 caracteres.")
    if len(phone) < 7:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="El teléfono debe tener al menos 7 dígitos.")

    normalized_email = str(payload.email).strip().lower()
    existing_user = database.scalar(select(User).where(func.lower(User.email) == normalized_email))
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El correo ya está registrado.",
        )

    client_role = database.scalar(select(Role).where(Role.name == "CLIENTE"))
    if client_role is None:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Rol Cliente no disponible.")

    password_hash, password_salt = hash_password(payload.password)
    user = User(
        first_name=first_name,
        paternal_surname=paternal_surname,
        maternal_surname=maternal_surname,
        phone=phone,
        email=normalized_email,
        password_hash=password_hash,
        password_salt=password_salt,
        role=client_role,
        roles=[client_role],
    )
    database.add(user)
    database.commit()
    database.refresh(user)

    return RegisteredUserResponse(id=user.id, first_name=user.first_name, email=user.email, role=user.primary_role_name)


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, database: Session = Depends(get_db)) -> LoginResponse:
    """Autentica mediante correo o username, sin guardar contraseñas en texto plano."""
    identifier = payload.identifier.strip().lower()
    user = database.scalar(select(User).where(or_(func.lower(User.email) == identifier, func.lower(User.username) == identifier)))
    if user is None or not user.is_active or not verify_password(payload.password, user.password_salt, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario/correo o contraseña incorrectos.",
        )

    return LoginResponse(
        access_token=create_access_token(user),
        username=user.username or user.first_name,
        full_name=user.full_name,
        role=user.primary_role_name,
        roles=user.all_role_names,
    )


@router.post("/recover-password", response_model=PasswordRecoveryResponse)
def recover_password(payload: PasswordRecoveryRequest, database: Session = Depends(get_db)) -> PasswordRecoveryResponse:
    """Actualiza una contraseña y usa Bridge para notificar por un canal intercambiable."""
    SecurePasswordValidator().validate(payload.new_password)
    normalized_email = str(payload.email).strip().lower()
    user = database.scalar(select(User).where(func.lower(User.email) == normalized_email))
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No existe una cuenta con este correo.")
    password_hash, password_salt = hash_password(payload.new_password)
    user.password_hash = password_hash
    user.password_salt = password_salt
    database.commit()
    PasswordRecoveryBridge(ApplicationLogChannel()).confirm_change(user.email)
    return PasswordRecoveryResponse(message="Contraseña actualizada correctamente. Ya puedes iniciar sesión.")
