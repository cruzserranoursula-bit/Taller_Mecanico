"""Vehículo identificado funcionalmente por su VIN."""

from sqlalchemy import Boolean, CheckConstraint, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


class Vehicle(Base):
    __tablename__ = "vehicles"
    __table_args__ = (
        CheckConstraint("vehicle_year >= 1886", name="ck_vehicle_valid_year"),
        UniqueConstraint("plate", name="uq_vehicle_plate"),
    )

    # No se utiliza ID técnico: el VIN es la llave primaria del vehículo.
    vin: Mapped[str] = mapped_column(String(17), primary_key=True)
    # client_user_id se conserva para registros heredados; los nuevos usan client_id.
    legacy_client_user_id: Mapped[int | None] = mapped_column("client_user_id", ForeignKey("clients.user_id"), nullable=True, index=True)
    client_id: Mapped[int | None] = mapped_column(ForeignKey("clients.id"), nullable=True, index=True)
    plate: Mapped[str] = mapped_column(String(12), nullable=False)
    brand: Mapped[str] = mapped_column(String(80), nullable=False)
    model: Mapped[str] = mapped_column(String(80), nullable=False)
    vehicle_year: Mapped[int] = mapped_column(Integer, nullable=False)
    version: Mapped[str] = mapped_column(String(100), nullable=False)
    color: Mapped[str | None] = mapped_column(String(50), nullable=True)
    assigned_technician_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True, index=True)
    photo_path: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_saved: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    client: Mapped["Client | None"] = relationship(back_populates="vehicles", foreign_keys=[client_id])
    assigned_technician: Mapped["User | None"] = relationship(foreign_keys=[assigned_technician_user_id])
    photos: Mapped[list["VehiclePhoto"]] = relationship(back_populates="vehicle", cascade="all, delete-orphan")


class VehiclePhoto(Base):
    """Fotos adicionales: soporte técnico para una o varias imágenes por vehículo."""

    __tablename__ = "vehicle_photos"

    id: Mapped[int] = mapped_column(primary_key=True)
    vehicle_vin: Mapped[str] = mapped_column(ForeignKey("vehicles.vin"), nullable=False, index=True)
    path: Mapped[str] = mapped_column(String(255), nullable=False)

    vehicle: Mapped["Vehicle"] = relationship(back_populates="photos")
