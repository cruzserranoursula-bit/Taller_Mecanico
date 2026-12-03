"""Cliente independiente, asociado a un taller sin requerir cuenta de acceso."""

from sqlalchemy import Boolean, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


class Client(Base):
    __tablename__ = "clients"

    id: Mapped[int] = mapped_column(primary_key=True)
    # Conserva la asociación de la estructura anterior, solo para datos heredados.
    legacy_user_id: Mapped[int | None] = mapped_column("user_id", ForeignKey("users.id"), unique=True, nullable=True)
    workshop_id: Mapped[int | None] = mapped_column(ForeignKey("workshops.id"), nullable=True, index=True)
    first_name: Mapped[str | None] = mapped_column(String(80), nullable=True)
    paternal_surname: Mapped[str | None] = mapped_column(String(80), nullable=True)
    maternal_surname: Mapped[str | None] = mapped_column(String(80), nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True)
    phone_primary: Mapped[str | None] = mapped_column(String(30), nullable=True)
    phone_secondary: Mapped[str | None] = mapped_column(String(30), nullable=True)
    worker_phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    street: Mapped[str | None] = mapped_column(String(150), nullable=True)
    street_number: Mapped[str | None] = mapped_column(String(30), nullable=True)
    state: Mapped[str | None] = mapped_column(String(100), nullable=True)
    municipality: Mapped[str | None] = mapped_column(String(100), nullable=True)
    postal_code: Mapped[str | None] = mapped_column(String(10), nullable=True)
    neighborhood: Mapped[str | None] = mapped_column(String(100), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    workshop: Mapped["Workshop | None"] = relationship(back_populates="clients")
    # Se indica la FK explícita porque `vehicles` conserva una FK heredada
    # (`client_user_id`) únicamente para lectura de datos antiguos.
    vehicles: Mapped[list["Vehicle"]] = relationship(
        back_populates="client",
        foreign_keys="Vehicle.client_id",
        cascade="all, delete-orphan",
    )
