"""Catálogo fijo de roles y asignaciones controladas por ADMIN."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.security import require_roles
from app.database.session import get_db
from app.models.role import Role
from app.models.user import User
from app.schemas.role import AssignedUserResponse, RoleAssignmentRequest, RoleResponse


router = APIRouter(prefix="/api/roles", tags=["Roles"])


def serialize_user(user: User) -> AssignedUserResponse:
    return AssignedUserResponse(
        id=user.id,
        full_name=user.full_name,
        username=user.username,
        email=user.email,
        roles=sorted(role.name for role in user.roles),
    )


@router.get("", response_model=list[RoleResponse])
def list_roles(
    database: Session = Depends(get_db),
    _: User = Depends(require_roles("ADMIN")),
) -> list[RoleResponse]:
    """Devuelve el catálogo fijo y el total de usuarios asignados por rol."""
    roles = database.scalars(select(Role).options(selectinload(Role.assigned_users)).order_by(Role.name)).all()
    return [RoleResponse(id=role.id, name=role.name, users_count=len(role.assigned_users)) for role in roles]


@router.get("/assignments", response_model=list[AssignedUserResponse])
def list_assignments(
    database: Session = Depends(get_db),
    _: User = Depends(require_roles("ADMIN")),
) -> list[AssignedUserResponse]:
    """Lista usuarios y todos sus roles asignados para la tabla administrativa."""
    users = database.scalars(select(User).options(selectinload(User.roles)).order_by(User.first_name)).all()
    return [serialize_user(user) for user in users]


@router.post("/assignments", response_model=AssignedUserResponse, status_code=status.HTTP_201_CREATED)
def assign_role(
    payload: RoleAssignmentRequest,
    database: Session = Depends(get_db),
    _: User = Depends(require_roles("ADMIN")),
) -> AssignedUserResponse:
    """Asigna un rol existente sin eliminar las asignaciones actuales."""
    user = database.scalar(select(User).options(selectinload(User.roles)).where(User.id == payload.user_id))
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")

    role = database.scalar(select(Role).where(Role.name == payload.role_name.strip().upper()))
    if role is None:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="El rol no pertenece al catálogo permitido.")
    if any(assigned_role.id == role.id for assigned_role in user.roles):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="El usuario ya tiene este rol asignado.")

    user.roles.append(role)
    database.commit()
    database.refresh(user)
    return serialize_user(user)


@router.delete("/assignments/{user_id}/{role_id}", response_model=AssignedUserResponse)
def remove_role_assignment(
    user_id: int,
    role_id: int,
    database: Session = Depends(get_db),
    _: User = Depends(require_roles("ADMIN")),
) -> AssignedUserResponse:
    """Quita una asignación sin permitir que el usuario quede sin ningún rol."""
    user = database.scalar(select(User).options(selectinload(User.roles)).where(User.id == user_id))
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")
    role = next((assigned_role for assigned_role in user.roles if assigned_role.id == role_id), None)
    if role is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asignación de rol no encontrada.")
    if len(user.roles) == 1:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Todo usuario debe conservar al menos un rol.")

    user.roles.remove(role)
    database.commit()
    database.refresh(user)
    return serialize_user(user)
