from models import User
from pydantic import BaseModel, Field, field_validator
from tortoise.contrib.pydantic import pydantic_model_creator


class UpdatePasswordPayload(BaseModel):
    old_password: str
    new_password: str


class UpdateUserPayload(BaseModel):
    name: str | None = Field(None)
    coffee_preferences: list[str] | None = Field(None)

    @field_validator("coffee_preferences", mode="after")
    def update_coffee_preference_case(cls, value):
        if value is not None:
            return [pref.capitalize() for pref in value]
        return value


UserResponse = pydantic_model_creator(
    User,
    name="UserResponse",
    exclude=(
        "password",
        "has_updated_password",
        "is_admin",
        "created_by_id",
        "user_coffee_ratings",
        "user_coffee_ranks",
        "created_by",
        "created_users",
        "cafes",
        "coffees",
    ),
)
