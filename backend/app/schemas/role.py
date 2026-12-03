"""Contratos para el catálogo de roles y sus asignaciones."""

from pydantic import BaseModel, ConfigDict, Field


class RoleResponse(BaseModel):
    id: int
    name: str
    users_count: int


class RoleAssignmentRequest(BaseModel):
    model_config = ConfigDict(json_schema_extra={
        "example": {
            "user_id": 2,
            "role_name": "TECNICO",
        }
    })

    user_id: int
    role_name: str = Field(min_length=3, max_length=80)


class AssignedUserResponse(BaseModel):
    id: int
    full_name: str
    username: str | None
    email: str
    roles: list[str]
