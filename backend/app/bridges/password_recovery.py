"""Bridge: desacopla la recuperación de contraseña del canal de notificación."""

from abc import ABC, abstractmethod
import logging


class RecoveryNotificationChannel(ABC):
    """Implementación: define cómo se informa una recuperación."""

    @abstractmethod
    def notify_password_changed(self, email: str) -> None:
        raise NotImplementedError


class ApplicationLogChannel(RecoveryNotificationChannel):
    """Canal local; puede sustituirse por correo sin cambiar el flujo de recuperación."""

    def notify_password_changed(self, email: str) -> None:
        logging.getLogger(__name__).info("Contraseña actualizada para %s", email)


class PasswordRecoveryBridge:
    """Abstracción del patrón Bridge usada por el endpoint de recuperación."""

    def __init__(self, channel: RecoveryNotificationChannel) -> None:
        self._channel = channel

    def confirm_change(self, email: str) -> None:
        self._channel.notify_password_changed(email)
