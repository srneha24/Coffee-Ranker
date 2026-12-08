from models import Cafe, CafeCoffee, Coffee
from pydantic import BaseModel, Field, field_validator
from tortoise.contrib.pydantic import pydantic_model_creator


class CreateCafePayload(BaseModel):
    name: str
    branch: str

    @field_validator("name", mode="after")
    def capitalise_name(cls, value):
        if value:
            value = value.title()
        return value

    @field_validator("branch", mode="after")
    def capitalise_and_sort_branches(cls, value):
        if value:
            value = value.title()
        return value


class AddBranchToCafe(BaseModel):
    branch: str

    @field_validator("branch", mode="after")
    def capitalise_and_sort_branches(cls, value):
        if value:
            value = value.title()
        return value


_CafeResponseBase = pydantic_model_creator(
    Cafe,
    name="CafeResponseBase",
    include=("id", "name", "branches", "created_at", "updated_at"),
)


class CafeResponse(_CafeResponseBase):
    @field_validator("branches", mode="after")
    def sort_branches(cls, value):
        if value:
            value = sorted(value)
        return value


class CreateCoffeePayload(BaseModel):
    name: str
    description: str
    is_milk_based: Coffee.IsMilkBased = Field(default=Coffee.IsMilkBased.NO)
    image_url: str | None = Field(default=None)

    @field_validator("name", mode="after")
    def capitalise_name(cls, value):
        if value:
            value = value.title()
        return value


_CoffeeResponseBase = pydantic_model_creator(
    Coffee,
    name="CoffeeResponseBase",
    exclude=(
        "cafe_coffees",
        "user_coffee_ranks",
        "user_saved_coffees",
        "created_by",
        "created_by_id",
    ),
)


class CoffeeResponse(_CoffeeResponseBase):
    is_milk_based: Coffee.IsMilkBased
    rank: int | None = Field(None, ge=1)
    average_rating: float | None = Field(None, ge=0.0, le=5.0)
    is_saved: bool | None = Field(None)


class _CafeCoffeePrice(BaseModel):
    size: str
    value: float


class AddCoffeeToCafePayload(BaseModel):
    coffee_id: int
    price: list[_CafeCoffeePrice] | None = Field(default=None, min_length=1)
    description: str | None = Field(default=None)


class UpdateCoffeeInCafePayload(BaseModel):
    price: list[_CafeCoffeePrice] | None = Field(default=None, min_length=1)
    description: str | None = Field(default=None)


_CafeCoffeeItemResponseBase = pydantic_model_creator(
    CafeCoffee,
    name="CafeCoffeeItemResponseBase",
    include=(
        "id",
        "coffee",
        "price",
        "description",
        "created_at",
        "updated_at",
    ),
)


class CafeCoffeeItemResponse(_CafeCoffeeItemResponseBase):
    coffee: CoffeeResponse
    average_rating: float | None = Field(None, ge=0.0, le=5.0)
    total_ratings: int | None = Field(None)
    is_saved: bool | None = Field(None)


class CafeCoffeeResponse(CafeCoffeeItemResponse):
    cafe: CafeResponse


class CafeWithCoffeesResponse(CafeResponse):
    cafe_coffees: list[CafeCoffeeItemResponse]
