from pydantic import BaseModel, Field


class CreateUserPayload(BaseModel):
    name: str
    username: str
    password: str = Field(..., min_length=8, max_length=32)
