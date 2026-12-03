"""Modelo de taller mecánico registrado en el sistema."""

from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


class Workshop(Base):
    __tablename__ = "workshops"

    id: Mapped[int] = mapped_column(primary_key=True)
    # name representa "Nombre del taller"; local_name identifica el local o sucursal.
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    local_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    rfc: Mapped[str] = mapped_column(String(13), unique=True, nullable=False)
    contact_email: Mapped[str] = mapped_column(String(255), nullable=False)
    street_address: Mapped[str] = mapped_column(String(180), nullable=False)
    street: Mapped[str | None] = mapped_column(String(150), nullable=True)
    street_number: Mapped[str | None] = mapped_column(String(30), nullable=True)
    neighborhood: Mapped[str] = mapped_column(String(100), nullable=False)
    postal_code: Mapped[str] = mapped_column(String(10), nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    municipality: Mapped[str] = mapped_column(String(100), nullable=False)
    photo_path: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    clients: Mapped[list["Client"]] = relationship(back_populates="workshop")
