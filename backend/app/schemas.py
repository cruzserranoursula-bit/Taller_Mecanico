from pydantic import BaseModel, EmailStr, Field
from datetime import datetime

class Login(BaseModel): email: EmailStr; password: str = Field(min_length=8)
class Register(Login): name: str = Field(min_length=3); role: str = 'cliente'
class Token(BaseModel): access_token: str; token_type: str = 'bearer'
class ClientIn(BaseModel): full_name: str; email: EmailStr; phone: str; address: str | None = None
class VehicleIn(BaseModel): client_id: int; plate: str; brand: str; model: str; year: int; vin: str | None = None; mileage: int | None = None
class OrderIn(BaseModel): vehicle_id: int; description: str; priority: str = 'MEDIA'; estimated_cost: float | None = None
class StatusIn(BaseModel): status: str; note: str | None = None
class DiagnosticIn(BaseModel): findings: str; recommendation: str
