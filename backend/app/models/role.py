"""Modelo de roles disponibles para los usuarios."""

from sqlalchemy import Column, ForeignKey, String, Table
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


user_roles = Table(
    "user_roles",
    Base.metadata,
    Column("user_id", ForeignKey("users.id"), primary_key=True),
    Column("role_id", ForeignKey("roles.id"), primary_key=True),
)


class Role(Base):
    __tablename__ = "roles"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    # Relación heredada: conserva el rol principal para compatibilidad.
    users: Mapped[list["User"]] = relationship(back_populates="role")
    # Catálogo de asignaciones: un usuario puede tener varios roles.
    assigned_users: Mapped[list["User"]] = relationship(secondary=user_roles, back_populates="roles")
