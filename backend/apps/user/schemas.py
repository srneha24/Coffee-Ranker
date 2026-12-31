from datetime import date, datetime

from apps.cafe.schemas import CafeCoffeeResponse, CafeResponse, CoffeeResponse
from models import CafeCoffee, User, UserCoffeeRating
from pydantic import BaseModel, Field, field_validator, model_validator
from tortoise.contrib.pydantic import pydantic_model_creator
from utils.file_handler import get_file_url
from utils.text import title_case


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
            return [title_case(preference) for preference in value]
        return value

    @field_validator("flavour_note_preferences", mode="after")
    def update_flavour_note_preference_case(cls, value):
        if value is not None:
            return [title_case(preference) for preference in value]
        return value

    @field_validator("remove_coffee_preferences", mode="after")
    def update_remove_coffee_preference_case(cls, value):
        if value is not None:
            return [title_case(preference) for preference in value]
        return value

    @field_validator("remove_flavour_note_preferences", mode="after")
    def update_remove_flavour_note_preference_case(cls, value):
        if value is not None:
            return [title_case(preference) for preference in value]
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
        "user_saved_cafe_coffees",
        "user_saved_coffees",
    ),
)


class AddCoffeeRating(BaseModel):
    branch: str
    visit_date: date
    rating: float = Field(..., ge=0.0, le=5.0)
    coffee_additions: list[str] | None = Field(None, min_length=1)
    notes: str | None = Field(None, min_length=1)
    image_id: str | None = Field(None)
    tags: list[str] | None = Field(None, min_length=1)

    @field_validator("rating", mode="after")
    def round_out_rating(cls, value):
        if value:
            value = round(value, 1)
        return value

    @field_validator("branch", mode="after")
    def capitalise_branch(cls, value):
        if value:
            value = title_case(value)
        return value

    @field_validator("coffee_additions", mode="after")
    def update_coffee_additions_case(cls, value):
        if value is not None:
            return [title_case(addition) for addition in value]
        return value

    @field_validator("tags", mode="after")
    def update_tags_case(cls, value):
        if value is not None:
            return [title_case(tag) for tag in value]
        return value


class UpdateCoffeeRating(AddCoffeeRating):
    branch: str | None = Field(None)
    visit_date: date | None = Field(None)
    rating: float | None = Field(None, ge=0.0, le=5.0)
    sleep_quality: int | None = Field(None, ge=1, le=10)


_CoffeeRatingResponseBase = pydantic_model_creator(
    UserCoffeeRating, name="CoffeeRatingResponseBase", exclude=("user", "user_id")
)


class CoffeeRatingResponse(_CoffeeRatingResponseBase):
    cafe_coffee: CafeCoffeeResponse
    image_id: str | None = Field(None, exclude=True)
    image_url: str | None = Field(None)

    @model_validator(mode="after")
    def set_image_url(self):
        if self.image_id:
            self.image_url = get_file_url(key=self.image_id)

        return self


_UserCoffeeRatingResponseBase = pydantic_model_creator(
    UserCoffeeRating,
    name="UserCoffeeRatingResponseBase",
    include=(
        "id",
        "branch",
        "visit_date",
        "rating",
        "sleep_quality",
        "coffee_additions",
        "notes",
        "tags",
        "image_id",
        "created_at",
        "updated_at",
    ),
)


class UserCoffeeRatingResponse(_UserCoffeeRatingResponseBase):
    image_id: str | None = Field(None, exclude=True)
    image_url: str | None = Field(None)

    @model_validator(mode="after")
    def set_image_url(self):
        if self.image_id:
            self.image_url = get_file_url(key=self.image_id)

        return self


_UserCafeCoffeeRatingResponseBase = pydantic_model_creator(
    CafeCoffee,
    name="UserCafeCoffeeRatingResponseBase",
    include=(
        "id",
        "cafe",
        "coffee",
        "price",
        "description",
        "created_at",
        "updated_at",
        "user_coffee_ratings",
    ),
)


class CafeNameRef(BaseModel):
    id: int
    name: str
    created_at: datetime
    updated_at: datetime


class CoffeeNameRef(BaseModel):
    id: int
    name: str
    created_at: datetime
    updated_at: datetime


class CafeCoffeeRatingsListResponse(BaseModel):
    user_coffee_ratings: list[UserCoffeeRatingResponse]  # type: ignore


class UserCafeCoffeeRatingSummaryResponse(BaseModel):
    id: int
    name: str
    cafe: CafeNameRef
    coffee: CoffeeNameRef
    average_rating: float | None = Field(None, ge=0.0, le=5.0)
    total_ratings: int | None = Field(None)
    created_at: datetime
    updated_at: datetime


class SavedCafeCoffeeSummaryResponse(BaseModel):
    id: int
    name: str
    average_rating: float | None = Field(None, ge=0.0, le=5.0)
    created_at: datetime
    updated_at: datetime


class SavedCafeGroupResponse(BaseModel):
    id: int
    name: str
    cafe_coffees: list[SavedCafeCoffeeSummaryResponse]
    created_at: datetime
    updated_at: datetime


class UserCafeCoffeeRatingResponse(_UserCafeCoffeeRatingResponseBase):
    cafe: CafeResponse
    coffee: CoffeeResponse
    average_rating: float | None = Field(None, ge=0.0, le=5.0)
    total_ratings: int | None = Field(None)
    user_coffee_ratings: list[UserCoffeeRatingResponse]  # type: ignore


class UpsertRankPayload(BaseModel):
    rank: int = Field(..., ge=1)


class CoffeeRank(BaseModel):
    class History(BaseModel):
        rank: int = Field(..., ge=1)
        created_at: datetime

    value: int = Field(..., ge=1)
    created_at: datetime
    updated_at: datetime
    history: list[History]
    highest_rank: int = Field(..., ge=1)


class CoffeeRankSummary(BaseModel):
    value: int = Field(..., ge=1)
    highest_rank: int = Field(..., ge=1)
    created_at: datetime
    updated_at: datetime


class RankedCoffeeSummaryResponse(BaseModel):
    id: int
    name: str
    average_rating: float | None = Field(None, ge=0.0, le=5.0)
    rank: CoffeeRankSummary
    created_at: datetime
    updated_at: datetime


class HighestRankedCoffeeResponse(BaseModel):
    id: int
    name: str
    description: str
    image_url: str | None = None
    average_rating: float | None = Field(None, ge=0.0, le=5.0)
    rank: int = Field(..., ge=1)
    created_at: datetime
    updated_at: datetime
