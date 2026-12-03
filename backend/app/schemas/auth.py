"""Contratos HTTP del módulo de autenticación."""

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RegisterRequest(BaseModel):
    model_config = ConfigDict(json_schema_extra={
        "example": {
            "first_name": "Andrea",
            "paternal_surname": "Gómez",
            "maternal_surname": "Pérez",
            "phone": "5512345678",
            "email": "andrea.gomez@example.com",
            "password": "[contraseña definida por el usuario]",
        }
    })

    first_name: str = Field(min_length=2, max_length=80)
    paternal_surname: str = Field(min_length=2, max_length=80)
    maternal_surname: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=7, max_length=30, pattern=r"^[0-9+()\-\s]+$")
    email: EmailStr
    password: str


class RegisteredUserResponse(BaseModel):
    id: int
    first_name: str
    email: EmailStr
    role: str


class LoginRequest(BaseModel):
    model_config = ConfigDict(json_schema_extra={
        "example": {
            "identifier": "admin",
            "password": "[contraseña definida en el entorno local]",
        }
    })

    identifier: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str
    full_name: str
    role: str
    roles: list[str] = Field(default_factory=list)


class PasswordRecoveryRequest(BaseModel):
    email: EmailStr
    new_password: str


class PasswordRecoveryResponse(BaseModel):
    message: str


class UserCreateRequest(BaseModel):
    """Alta administrativa sin asignación automática de roles."""

    model_config = ConfigDict(json_schema_extra={
        "example": {
            "full_name": "Carlos Méndez López",
            "age": 30,
            "username": "carlos.mendez",
            "email": "carlos.mendez@example.com",
            "phone": "5512345678",
            "password": "[contraseña definida por el administrador]",
        }
    })

    full_name: str = Field(min_length=2, max_length=240)
    age: int = Field(ge=1, le=120)
    username: str = Field(min_length=3, max_length=80, pattern=r"^[A-Za-z0-9._-]+$")
    email: EmailStr
    phone: str = Field(min_length=7, max_length=30, pattern=r"^[0-9+()\-\s]+$")
    password: str


class UserUpdateRequest(UserCreateRequest):
    password: str | None = None


class UserResponse(BaseModel):
    id: int
    first_name: str
    paternal_surname: str
    maternal_surname: str
    username: str
    email: EmailStr
    phone: str
    age: int | None
    role: str | None
    is_active: bool


class UserStatusRequest(BaseModel):
    is_active: bool
