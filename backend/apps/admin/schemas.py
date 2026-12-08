from apps.cafe.schemas import AddCoffeeToCafePayload, CreateCoffeePayload
from models import Cafe, CafeCoffee, Coffee, User
from pydantic import BaseModel, Field, field_validator
from tortoise.contrib.pydantic import pydantic_model_creator


class CreateUserPayload(BaseModel):
    name: str
    username: str
    password: str = Field(..., min_length=8, max_length=32)


CreatedByUserResponse = pydantic_model_creator(
    User, name="CreatedByUserResponse", include=("id", "name", "username", "is_admin")
)


_UserAdminResponseBase = pydantic_model_creator(
    User,
    name="UserAdminResponseBase",
    exclude=(
        "password",
        "is_admin",
        "user_coffee_ratings",
        "user_coffee_ranks",
        "created_users",
        "cafes",
        "coffees",
    ),
)


class UserAdminResponse(_UserAdminResponseBase):
    created_by: CreatedByUserResponse  # type: ignore


class AdminCreateCafePayload(BaseModel):
    name: str
    branches: list[str] = Field(default_factory=list, min_length=1)

    @field_validator("name", mode="after")
    def capitalise_name(cls, value):
        if value:
            value = value.title()
        return value

    @field_validator("branches", mode="after")
    def capitalise_and_sort_branches(cls, value):
        if value:
            value = sorted([v.title() for v in value])
        return value


class BulkCreateCafesPayload(BaseModel):
    cafes: list[AdminCreateCafePayload] = Field(..., min_length=1, max_length=10)


class UpdateCafePayload(BaseModel):
    name: str | None = Field(default=None)
    branches: list[str] | None = Field(
        default=None, description="Adds set values to existing list of branches."
    )
    remove_branches: list[str] | None = Field(
        default=None, description="Removes set values from existing list of branches."
    )

    @field_validator("name", mode="after")
    def capitalise_name(cls, value):
        if value:
            value = value.title()
        return value

    @field_validator("branches", mode="after")
    def capitalise_and_sort_branches(cls, value):
        if value:
            value = sorted([v.title() for v in value])
        return value


_AdminCafeResponseBase = pydantic_model_creator(
    Cafe,
    name="AdminCafeResponseBase",
    include=("id", "name", "branches", "created_by", "created_at", "updated_at"),
)


class AdminCafeResponse(_AdminCafeResponseBase):
    created_by: CreatedByUserResponse  # type: ignore

    @field_validator("branches", mode="after")
    def sort_branches(cls, value):
        if value:
            value = sorted(value)
        return value


class BulkCreateCoffeesPayload(BaseModel):
    coffees: list[CreateCoffeePayload] = Field(..., min_length=1, max_length=10)


class UpdateCoffeePayload(BaseModel):
    name: str | None = Field(default=None)
    description: str | None = Field(default=None)
    is_milk_based: Coffee.IsMilkBased | None = Field(default=None)
    image_url: str | None = Field(default=None)

    @field_validator("name", mode="after")
    def capitalise_name(cls, value):
        if value:
            value = value.title()
        return value


_AdminCoffeeResponseBase = pydantic_model_creator(
    Coffee,
    name="AdminCoffeeResponseBase",
    exclude=(
        "cafe_coffees",
        "user_coffee_ranks",
    ),
)


class AdminCoffeeResponse(_AdminCoffeeResponseBase):
    created_by: CreatedByUserResponse  # type: ignore
    is_milk_based: Coffee.IsMilkBased


class BulkAddCoffeesToCafePayload(BaseModel):
    coffees: list[AddCoffeeToCafePayload] = Field(..., min_length=1, max_length=10)


_AdminCafeCoffeeItemResponseBase = pydantic_model_creator(
    CafeCoffee,
    name="AdminCafeCoffeeItemResponseBase",
    include=(
        "id",
        "coffee",
        "price",
        "description",
        "created_at",
        "updated_at",
    ),
)


class AdminCafeCoffeeItemResponse(_AdminCafeCoffeeItemResponseBase):
    coffee: AdminCoffeeResponse


class AdminCafeCoffeeResponse(AdminCafeCoffeeItemResponse):
    cafe: AdminCafeResponse


class AdminCafeWithCoffeesResponse(AdminCafeResponse):
    cafe_coffees: list[AdminCafeCoffeeItemResponse]
