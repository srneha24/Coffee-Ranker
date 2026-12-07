from models import User
from pydantic import BaseModel, Field, field_validator
from tortoise.contrib.pydantic import pydantic_model_creator


class UpdatePasswordPayload(BaseModel):
    old_password: str
    new_password: str


class UpdateUserPayload(BaseModel):
    name: str | None = Field(None)
    coffee_preferences: list[str] | None = Field(
        None,
        description="Adds set values to the existing coffee preferences saved in the database.",
    )
    flavour_note_preferences: list[str] | None = Field(
        None,
        description="Adds set values to the existing flavour note preferences saved in the database.",
    )
    coffee_preference_ids: list[int] | None = Field(
        None,
        description="Adds the names of the coffee IDs, retreiving them from the Coffee model, "
        "to the existing coffee preferences saved in the database.",
    )
    remove_coffee_preferences: list[str] | None = Field(
        None,
        description="Removes set values from the existing coffee preferences saved in the database.",
    )
    remove_flavour_note_preferences: list[str] | None = Field(
        None,
        description="Removes set values from existing flavour note preferences saved in the database.",
    )
    remove_coffee_preference_ids: list[int] | None = Field(
        None,
        description="Removes the names of the coffee IDs, retreiving them from the Coffee model, "
        "from the existing coffee preferences saved in the database.",
    )

    @field_validator("coffee_preferences", mode="after")
    def update_coffee_preference_case(cls, value):
        if value is not None:
            return [pref.capitalize() for pref in value]
        return value

    @field_validator("flavour_note_preferences", mode="after")
    def update_flavour_note_preference_case(cls, value):
        if value is not None:
            return [pref.capitalize() for pref in value]
        return value

    @field_validator("remove_coffee_preferences", mode="after")
    def update_remove_coffee_preference_case(cls, value):
        if value is not None:
            return [pref.capitalize() for pref in value]
        return value

    @field_validator("remove_flavour_note_preferences", mode="after")
    def update_remove_flavour_note_preference_case(cls, value):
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
