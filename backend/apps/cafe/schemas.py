from datetime import datetime
from enum import Enum

from models import Cafe, CafeCoffee, Coffee
from pydantic import BaseModel, Field, field_validator, model_validator
from tortoise.contrib.pydantic import pydantic_model_creator
from utils.file_handler import get_file_url
from utils.text import title_case


class CreateCafePayload(BaseModel):
    name: str
    branch: str

    @field_validator("name", mode="after")
    def capitalise_name(cls, value):
        if value:
            value = title_case(value)
        return value

    @field_validator("branch", mode="after")
    def capitalise_and_sort_branches(cls, value):
        if value:
            value = title_case(value)
        return value


class AddBranchToCafe(BaseModel):
    branch: str

    @field_validator("branch", mode="after")
    def capitalise_and_sort_branches(cls, value):
        if value:
            value = title_case(value)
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


_CafeSummaryResponseBase = pydantic_model_creator(
    Cafe,
    name="CafeSummaryResponseBase",
    include=("id", "name", "branches", "created_at", "updated_at"),
)


class CafeSummaryResponse(_CafeSummaryResponseBase):
    @field_validator("branches", mode="after")
    def sort_branches(cls, value):
        return sorted(value) if value else value


class CoffeeNameResponse(BaseModel):
    id: int
    name: str
    created_at: datetime
    updated_at: datetime


class CreateCoffeePayload(BaseModel):
    name: str
    description: str
    is_milk_based: Coffee.IsMilkBased = Field(default=Coffee.IsMilkBased.NO)
    image_id: str | None = Field(default=None)

    @field_validator("name", mode="after")
    def capitalise_name(cls, value):
        if value:
            value = title_case(value)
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
    image_id: str | None = Field(None, exclude=True)
    image_url: str | None = Field(None)
    is_milk_based: Coffee.IsMilkBased
    rank: int | None = Field(None, ge=1)
    average_rating: float | None = Field(None, ge=0.0, le=5.0)
    is_saved: bool | None = Field(None)

    @model_validator(mode="after")
    def set_image_url(self):
        if self.image_id:
            self.image_url = get_file_url(key=self.image_id)

        return self


class _CafeCoffeePrice(BaseModel):
    size: str
    value: float


class AddCoffeeToCafePayload(BaseModel):
    coffee_id: int
    name: str | None = Field(default=None, min_length=1)
    price: list[_CafeCoffeePrice] | None = Field(default=None, min_length=1)
    description: str | None = Field(default=None)

    @field_validator("name", mode="after")
    def capitalise_name(cls, value):
        if value:
            value = title_case(value)
        return value


class UpdateCoffeeInCafePayload(BaseModel):
    name: str | None = Field(default=None, min_length=1)
    price: list[_CafeCoffeePrice] | None = Field(default=None, min_length=1)
    description: str | None = Field(default=None)

    @field_validator("name", mode="after")
    def capitalise_name(cls, value):
        if value:
            value = title_case(value)
        return value


CafeCoffeeSummaryResponse = pydantic_model_creator(
    CafeCoffee,
    name="CafeCoffeeSummaryResponse",
    include=("id", "name", "created_at", "updated_at"),
)


class CafeWithCoffeeSummariesResponse(CafeSummaryResponse):
    cafe_coffees: list[CafeCoffeeSummaryResponse] # type: ignore


_CafeCoffeeMenuItemResponseBase = pydantic_model_creator(
    CafeCoffee,
    name="CafeCoffeeMenuItemResponseBase",
    include=(
        "id",
        "name",
        "price",
        "description",
        "created_at",
        "updated_at",
    ),
)


class CafeCoffeeMenuItemResponse(_CafeCoffeeMenuItemResponseBase):
    average_rating: float | None = Field(None, ge=0.0, le=5.0)
    total_ratings: int | None = Field(None)
    is_saved: bool | None = Field(None)


class CafeWithMenuResponse(CafeSummaryResponse):
    cafe_coffees: list[CafeCoffeeMenuItemResponse]


_CafeCoffeeItemResponseBase = pydantic_model_creator(
    CafeCoffee,
    name="CafeCoffeeItemResponseBase",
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


class CafeCoffeeItemResponse(_CafeCoffeeItemResponseBase):
    coffee: CoffeeResponse
    average_rating: float | None = Field(None, ge=0.0, le=5.0)
    total_ratings: int | None = Field(None)
    is_saved: bool | None = Field(None)


class CafeCoffeeResponse(CafeCoffeeItemResponse):
    cafe: CafeResponse


class CafeCoffeeDetailResponse(BaseModel):
    id: int
    name: str
    price: dict[str, float] | None
    description: str | None
    average_rating: float | None = Field(None, ge=0.0, le=5.0)
    total_ratings: int | None = Field(None)
    is_saved: bool | None = Field(None)
    created_at: datetime
    updated_at: datetime
    cafe: CafeSummaryResponse
    coffee: CoffeeNameResponse


class CafeWithCoffeesResponse(CafeResponse):
    cafe_coffees: list[CafeCoffeeItemResponse]


class ImageFor(str, Enum):
    COFFEE = "coffee"
    USER_CAFE_COFFEE = "user_cafe_coffee"
