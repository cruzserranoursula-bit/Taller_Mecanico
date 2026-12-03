"""Datos obligatorios al iniciar una base de datos vacía."""

from sqlalchemy import inspect, select, text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.role import Role
from app.models.user import User
from app.services.password_service import hash_password


DEFAULT_ROLES = (
    "ADMIN",
    "ASESOR DE SERVICIO",
    "CLIENTE",
    "RECEPCIONISTA",
    "SISTEMA",
    "TECNICO",
)


def seed_initial_data(database: Session) -> None:
    """Crea roles y el administrador inicial solo si no existen."""
    for role_name in DEFAULT_ROLES:
        if database.scalar(select(Role).where(Role.name == role_name)) is None:
            database.add(Role(name=role_name))
    database.flush()

    admin_user = database.scalar(select(User).where(User.email == settings.initial_admin_email))
    admin_username = settings.initial_admin_username.strip().lower()
    if admin_user is None:
        admin_role = database.scalar(select(Role).where(Role.name == "ADMIN"))
        password_hash, password_salt = hash_password(settings.initial_admin_password)
        username_taken = database.scalar(select(User).where(User.username == admin_username)) is not None
        database.add(
            User(
                first_name=settings.initial_admin_first_name,
                paternal_surname=settings.initial_admin_paternal_surname,
                maternal_surname=settings.initial_admin_maternal_surname,
                username=None if username_taken else admin_username,
                phone=settings.initial_admin_phone,
                email=settings.initial_admin_email,
                password_hash=password_hash,
                password_salt=password_salt,
                role=admin_role,
                roles=[admin_role],
            )
        )
    elif not admin_user.username and admin_username:
        if database.scalar(select(User).where(User.username == admin_username, User.id != admin_user.id)) is None:
            admin_user.username = admin_username
    database.commit()


def migrate_user_name_columns(database: Session) -> None:
    """Migra full_name sin borrar los datos heredados de usuarios existentes."""
    columns = {column["name"] for column in inspect(database.bind).get_columns("users")}
    additions = []
    for name in ("first_name", "paternal_surname", "maternal_surname"):
        if name not in columns:
            additions.append(f"ADD COLUMN {name} VARCHAR(80) NULL")
    if additions:
        database.execute(text(f"ALTER TABLE users {', '.join(additions)}"))
        existing_users = database.execute(text("SELECT id, full_name FROM users")).mappings().all()
        for existing_user in existing_users:
            parts = (existing_user["full_name"] or "").split()
            first_name = parts[0] if parts else "Sin nombre"
            paternal_surname = parts[1] if len(parts) > 1 else ""
            maternal_surname = " ".join(parts[2:]) if len(parts) > 2 else ""
            database.execute(
                text("UPDATE users SET first_name=:first_name, paternal_surname=:paternal_surname, maternal_surname=:maternal_surname WHERE id=:id"),
                {"id": existing_user["id"], "first_name": first_name, "paternal_surname": paternal_surname, "maternal_surname": maternal_surname},
            )
        # Las columnas antiguas se conservan para no perder datos, pero dejan de ser obligatorias.
        database.execute(text("ALTER TABLE users MODIFY full_name VARCHAR(150) NULL, MODIFY age INT NULL, MODIFY username VARCHAR(80) NULL"))
        database.execute(text("ALTER TABLE users MODIFY first_name VARCHAR(80) NOT NULL, MODIFY paternal_surname VARCHAR(80) NOT NULL, MODIFY maternal_surname VARCHAR(80) NOT NULL"))
        database.commit()


def migrate_module_columns(database: Session) -> None:
    """Añade campos nuevos y conserva columnas antiguas para no perder registros."""
    connection = database.connection()
    inspector = inspect(connection)

    # Migra el antiguo perfil Cliente (user_id como llave primaria) a Cliente independiente.
    client_columns_before = {column["name"] for column in inspector.get_columns("clients")}
    if "id" not in client_columns_before:
        foreign_keys = database.execute(
            text("SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='vehicles' AND REFERENCED_TABLE_NAME='clients'")
        ).scalars().all()
        for foreign_key in foreign_keys:
            database.execute(text(f"ALTER TABLE vehicles DROP FOREIGN KEY `{foreign_key}`"))
        database.execute(text("ALTER TABLE clients ADD COLUMN id INT NOT NULL AUTO_INCREMENT FIRST, DROP PRIMARY KEY, MODIFY user_id INT NULL, ADD PRIMARY KEY (id), ADD UNIQUE KEY uq_clients_legacy_user_id (user_id)"))

        vehicle_columns_before = {column["name"] for column in inspector.get_columns("vehicles")}
        if "client_id" not in vehicle_columns_before:
            database.execute(text("ALTER TABLE vehicles ADD COLUMN client_id INT NULL"))
        database.execute(text("ALTER TABLE vehicles MODIFY client_user_id INT NULL"))
        database.execute(text("UPDATE vehicles v JOIN clients c ON v.client_user_id=c.user_id SET v.client_id=c.id WHERE v.client_id IS NULL"))

    additions = {
        "workshops": {
            "local_name": "VARCHAR(150) NULL",
            "street": "VARCHAR(150) NULL",
            "street_number": "VARCHAR(30) NULL",
            "is_active": "TINYINT(1) NOT NULL DEFAULT 1",
        },
        "clients": {
            "first_name": "VARCHAR(80) NULL",
            "paternal_surname": "VARCHAR(80) NULL",
            "maternal_surname": "VARCHAR(80) NULL",
            "email": "VARCHAR(255) NULL",
            "phone_primary": "VARCHAR(30) NULL",
            "phone_secondary": "VARCHAR(30) NULL",
            "worker_phone": "VARCHAR(30) NULL",
            "street": "VARCHAR(150) NULL",
            "street_number": "VARCHAR(30) NULL",
            "state": "VARCHAR(100) NULL",
            "municipality": "VARCHAR(100) NULL",
            "postal_code": "VARCHAR(10) NULL",
            "neighborhood": "VARCHAR(100) NULL",
        },
        "vehicles": {
            "color": "VARCHAR(50) NULL",
            "assigned_technician_user_id": "INT NULL",
            "is_active": "TINYINT(1) NOT NULL DEFAULT 1",
        },
        "users": {
            "is_active": "TINYINT(1) NOT NULL DEFAULT 1",
        },
    }
    for table_name, table_columns in additions.items():
        existing_columns = {column["name"] for column in inspector.get_columns(table_name)}
        pending = [f"ADD COLUMN {name} {definition}" for name, definition in table_columns.items() if name not in existing_columns]
        if pending:
            database.execute(text(f"ALTER TABLE {table_name} {', '.join(pending)}"))

    # Copia los datos de antiguos clientes ligados a Usuario a los campos independientes.
    database.execute(text("UPDATE clients c JOIN users u ON c.user_id=u.id SET c.first_name=COALESCE(c.first_name, u.first_name), c.paternal_surname=COALESCE(c.paternal_surname, u.paternal_surname), c.maternal_surname=COALESCE(c.maternal_surname, u.maternal_surname), c.email=COALESCE(c.email, u.email), c.phone_primary=COALESCE(c.phone_primary, u.phone) WHERE c.user_id IS NOT NULL"))

    # Los campos de vehículo sustituidos quedan opcionales mientras se conserva su historial.
    vehicle_columns = {column["name"] for column in inspector.get_columns("vehicles")}
    if "mileage" in vehicle_columns and "serial_number" in vehicle_columns:
        database.execute(text("ALTER TABLE vehicles MODIFY mileage INT NULL, MODIFY serial_number VARCHAR(50) NULL"))

    # Migra el catálogo existente a los nombres exactos solicitados sin cambiar sus IDs.
    role_renames = {
        "Recepcionista": "RECEPCIONISTA",
        "Asesor de servicio": "ASESOR DE SERVICIO",
        "Técnico experto en mecánica": "TECNICO",
        "Cliente": "CLIENTE",
        "Sistema": "SISTEMA",
    }
    for previous_name, new_name in role_renames.items():
        database.execute(text("UPDATE roles SET name=:new_name WHERE name=:previous_name"), {"new_name": new_name, "previous_name": previous_name})

    # user_roles fue creado por SQLAlchemy; se preservan las asignaciones existentes de role_id.
    database.execute(text("INSERT IGNORE INTO user_roles (user_id, role_id) SELECT id, role_id FROM users WHERE role_id IS NOT NULL"))
    database.commit()
