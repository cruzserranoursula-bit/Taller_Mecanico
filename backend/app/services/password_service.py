"""Operaciones de hash de contraseñas."""

import hashlib
import secrets


def hash_password(password: str) -> tuple[str, str]:
    """Genera un salt aleatorio y un hash SHA-512 no reversible."""
    salt = secrets.token_hex(32)
    password_hash = hashlib.sha512(f"{salt}{password}".encode("utf-8")).hexdigest()
    return password_hash, salt


def verify_password(password: str, salt: str, stored_hash: str) -> bool:
    """Compara el hash SHA-512 calculado sin exponer diferencias de tiempo."""
    calculated_hash = hashlib.sha512(f"{salt}{password}".encode("utf-8")).hexdigest()
    return secrets.compare_digest(calculated_hash, stored_hash)
