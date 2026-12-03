"""Modelo de cuenta de usuario."""

from sqlalchemy import Boolean, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base
from app.models.role import user_roles


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    first_name: Mapped[str] = mapped_column(String(80), nullable=False)
    paternal_surname: Mapped[str] = mapped_column(String(80), nullable=False)
    maternal_surname: Mapped[str] = mapped_column(String(80), nullable=False)
    username: Mapped[str | None] = mapped_column(String(80), unique=True, nullable=True)
    phone: Mapped[str] = mapped_column(String(30), nullable=False)
    age: Mapped[int | None] = mapped_column(Integer, nullable=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(128), nullable=False)
    password_salt: Mapped[str] = mapped_column(String(64), nullable=False)
    role_id: Mapped[int | None] = mapped_column(ForeignKey("roles.id"), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    role: Mapped["Role | None"] = relationship(back_populates="users")
    roles: Mapped[list["Role"]] = relationship(secondary=user_roles, back_populates="assigned_users")

    @property
    def full_name(self) -> str:
        """Nombre derivado para tablas, tokens y detección de duplicados."""
        return " ".join(filter(None, (self.first_name, self.paternal_surname, self.maternal_surname)))

    @property
    def all_role_names(self) -> list[str]:
        """Devuelve todos los roles asignados al usuario sin duplicados."""
        assigned_names = {role.name for role in self.roles}
        if self.role is not None:
            assigned_names.add(self.role.name)
        return sorted(assigned_names)

    @property
    def primary_role_name(self) -> str:
        """Devuelve el rol principal o un respaldo seguro si role_id es nulo."""
        if self.role is not None:
            return self.role.name
        if self.roles:
            return self.roles[0].name
        return "SISTEMA"

    def has_role(self, *role_names: str) -> bool:
        """Comprueba todas las asignaciones, incluida la relación principal heredada."""
        return bool(set(self.all_role_names).intersection(role_names))
