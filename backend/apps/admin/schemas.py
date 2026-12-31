from datetime import datetime

from apps.cafe.schemas import (
    AddCoffeeToCafePayload,
    CafeCoffeeSummaryResponse,
    CafeSummaryResponse,
    CreateCoffeePayload,
)
from models import Cafe, CafeCoffee, Coffee, User
from pydantic import BaseModel, Field, field_validator, model_validator
from tortoise.contrib.pydantic import pydantic_model_creator
from utils.file_handler import get_file_url
from utils.text import title_case


class CreateUserPayload(BaseModel):
    name: str = Field(..., min_length=1)
    username: str = Field(..., min_length=1)
    password: str = Field(..., min_length=8, max_length=32)


class UpdateUserPayload(BaseModel):
    name: str | None = Field(None, min_length=1)
    username: str | None = Field(None, min_length=1)
    password: str | None = Field(None, min_length=8, max_length=32)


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
        "user_saved_cafe_coffees",
        "user_saved_coffees",
    ),
)


class UserAdminResponse(_UserAdminResponseBase):
    created_by: CreatedByUserResponse  # type: ignore


UserAdminMutationResponse = pydantic_model_creator(
    User,
    name="UserAdminMutationResponse",
    exclude=(
        "password",
        "is_admin",
        "created_by",
        "created_by_id",
        "user_coffee_ratings",
        "user_coffee_ranks",
        "created_users",
        "cafes",
        "coffees",
        "user_saved_cafe_coffees",
        "user_saved_coffees",
    ),
)


class AdminCreateCafePayload(BaseModel):
    name: str
    branches: list[str] = Field(default_factory=list, min_length=1)

    @field_validator("name", mode="after")
    def capitalise_name(cls, value):
        if value:
            value = title_case(value)
        return value

    @field_validator("branches", mode="after")
    def capitalise_and_sort_branches(cls, value):
        if value:
            value = sorted([title_case(branch) for branch in value])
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
            value = title_case(value)
        return value

    @field_validator("branches", mode="after")
    def capitalise_and_sort_branches(cls, value):
        if value:
            value = sorted([title_case(branch) for branch in value])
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


_AdminCafeMutationResponseBase = pydantic_model_creator(
    Cafe,
    name="AdminCafeMutationResponseBase",
    include=("id", "name", "branches", "created_at", "updated_at"),
)


class AdminCafeMutationResponse(_AdminCafeMutationResponseBase):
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
    image_id: str | None = Field(default=None)

    @field_validator("name", mode="after")
    def capitalise_name(cls, value):
        if value:
            value = title_case(value)
        return value


_AdminCoffeeResponseBase = pydantic_model_creator(
    Coffee,
    name="AdminCoffeeResponseBase",
    exclude=(
        "cafe_coffees",
        "user_coffee_ranks",
        "user_saved_coffees",
    ),
)


class AdminCoffeeResponse(_AdminCoffeeResponseBase):
    image_id: str | None = Field(None, exclude=True)
    image_url: str | None = Field(None)
    created_by: CreatedByUserResponse  # type: ignore
    is_milk_based: Coffee.IsMilkBased

    @model_validator(mode="after")
    def set_image_url(self):
        if self.image_id:
            self.image_url = get_file_url(key=self.image_id)

        return self


_AdminCoffeeMutationResponseBase = pydantic_model_creator(
    Coffee,
    name="AdminCoffeeMutationResponseBase",
    exclude=(
        "created_by",
        "created_by_id",
        "cafe_coffees",
        "user_coffee_ranks",
        "user_saved_coffees",
    ),
)


class AdminCoffeeMutationResponse(_AdminCoffeeMutationResponseBase):
    image_id: str | None = Field(None, exclude=True)
    image_url: str | None = Field(None)
    is_milk_based: Coffee.IsMilkBased

    @model_validator(mode="after")
    def set_image_url(self):
        if self.image_id:
            self.image_url = get_file_url(key=self.image_id)

        return self


class BulkAddCoffeesToCafePayload(BaseModel):
    coffees: list[AddCoffeeToCafePayload] = Field(..., min_length=1, max_length=10)


_AdminCafeCoffeeItemResponseBase = pydantic_model_creator(
    CafeCoffee,
    name="AdminCafeCoffeeItemResponseBase",
    include=(
        "id",
        "coffee",
        "name",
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


class AdminCafeCoffeeDescriptionRef(BaseModel):
    description: str
    created_at: datetime
    updated_at: datetime


_AdminCafeMenuCoffeeItemResponseBase = pydantic_model_creator(
    CafeCoffee,
    name="AdminCafeMenuCoffeeItemResponseBase",
    include=(
        "id",
        "name",
        "price",
        "description",
        "created_at",
        "updated_at",
    ),
)


class AdminCafeMenuCoffeeItemResponse(_AdminCafeMenuCoffeeItemResponseBase):
    coffee: AdminCafeCoffeeDescriptionRef


class AdminCafeWithMenuResponse(CafeSummaryResponse):
    cafe_coffees: list[AdminCafeMenuCoffeeItemResponse]


class AdminCafeWithCoffeeSummariesResponse(CafeSummaryResponse):
    cafe_coffees: list[CafeCoffeeSummaryResponse] # type: ignore


class AdminCafeWithCoffeesResponse(AdminCafeResponse):
    cafe_coffees: list[AdminCafeCoffeeItemResponse]
