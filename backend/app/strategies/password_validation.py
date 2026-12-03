"""Reglas intercambiables de validación de contraseña."""

from abc import ABC, abstractmethod
import re

from fastapi import HTTPException, status


class PasswordRule(ABC):
    """Contrato de una regla individual de contraseña."""

    @abstractmethod
    def validate(self, password: str) -> None:
        """Lanza un error si la regla no se cumple."""


class MinimumLengthRule(PasswordRule):
    def validate(self, password: str) -> None:
        if len(password) < 8:
            raise ValueError("La contraseña debe tener al menos 8 caracteres.")


class CharacterComplexityRule(PasswordRule):
    def validate(self, password: str) -> None:
        if not all((re.search(r"[A-Z]", password), re.search(r"[a-z]", password), re.search(r"\d", password))):
            raise ValueError("La contraseña debe incluir mayúscula, minúscula y número.")


class SecurePasswordValidator:
    """
    Aplica el patrón Strategy: cada regla es intercambiable e independiente.
    Esto permite añadir o sustituir políticas sin alterar el registro de usuarios.
    """

    def __init__(self, rules: list[PasswordRule] | None = None) -> None:
        self.rules = rules or [MinimumLengthRule(), CharacterComplexityRule()]

    def validate(self, password: str) -> None:
        try:
            for rule in self.rules:
                rule.validate(password)
        except ValueError as error:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=str(error),
            ) from error
