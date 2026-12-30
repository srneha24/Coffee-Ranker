from enum import Enum
from typing import Any

from tortoise import Tortoise, fields
from tortoise.contrib.postgres.fields import ArrayField
from tortoise.contrib.postgres.indexes import GinIndex
from tortoise.exceptions import ConfigurationError
from tortoise.indexes import Index
from tortoise.models import Model
from tortoise.validators import MaxValueValidator, MinValueValidator


class _OpClassField(str):
    """Renders as '"col" gin_trgm_ops' but slices like the bare column name."""

    def __new__(cls, column: str):
        obj = super().__new__(cls, f'"{column}" gin_trgm_ops')
        obj.column = column
        return obj

    def __getitem__(self, key):
        return self.column[key]


class TrigramGinIndex(GinIndex):
    @property
    def field_names(self) -> list[str]:
        if not self.fields:
            raise ConfigurationError("TrigramGinIndex requires `fields`.")
        return [_OpClassField(f) for f in self.fields]


class User(Model):
    id = fields.IntField(pk=True)
    name = fields.CharField(max_length=100)
    username = fields.CharField(max_length=50, unique=True)
    password = fields.CharField(max_length=128)
    coffee_preferences = ArrayField(element_type="text", default=[])
    flavour_note_preferences = ArrayField(element_type="text", default=[])
    has_updated_password = fields.BooleanField(default=False)
    is_admin = fields.BooleanField(default=False, db_index=True)
    created_by = fields.ForeignKeyField(
        "models.User", related_name="created_users", on_delete=fields.CASCADE, null=True
    )
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "users"


class Cafe(Model):
    id = fields.IntField(pk=True)
    name = fields.CharField(max_length=100)
    branches = ArrayField(element_type="text", default=[])
    created_by = fields.ForeignKeyField(
        "models.User", related_name="cafes", on_delete=fields.CASCADE
    )
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "cafes"
        indexes = (
            TrigramGinIndex(
                fields=["name"],
            ),
        )


class Coffee(Model):
    class IsMilkBased(Enum):
        YES = "yes"
        NO = "no"
        PARTIALLY = "partially"

    id = fields.IntField(pk=True)
    name = fields.CharField(max_length=100)
    description = fields.TextField()
    is_milk_based = fields.CharEnumField(
        enum_type=IsMilkBased, max_length=20, default=IsMilkBased.NO
    )
    image_id = fields.CharField(max_length=255, null=True)
    created_by = fields.ForeignKeyField(
        "models.User", related_name="coffees", on_delete=fields.CASCADE
    )
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "coffees"
        indexes = (
            TrigramGinIndex(
                fields=["name"],
            ),
        )


class CafeCoffee(Model):
    id = fields.IntField(pk=True)
    cafe = fields.ForeignKeyField(
        "models.Cafe",
        related_name="cafe_coffees",
        on_delete=fields.CASCADE,
        db_index=True,
    )
    coffee = fields.ForeignKeyField(
        "models.Coffee",
        related_name="cafe_coffees",
        on_delete=fields.CASCADE,
        db_index=True,
    )
    name = fields.CharField(max_length=100)
    price: fields.JSONField[dict[str, float]] = fields.JSONField(default=dict)
    description = fields.TextField(null=True)
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "cafe_coffees"
        indexes = (
            TrigramGinIndex(
                fields=["name"],
            ),
            Index(fields=("cafe_id", "coffee_id")),
        )


class UserCoffeeRating(Model):
    id = fields.IntField(pk=True)
    user = fields.ForeignKeyField(
        "models.User",
        related_name="user_coffee_ratings",
        on_delete=fields.CASCADE,
        db_index=True,
    )
    cafe_coffee = fields.ForeignKeyField(
        "models.CafeCoffee",
        related_name="user_coffee_ratings",
        on_delete=fields.CASCADE,
        db_index=True,
    )
    rating = fields.FloatField(
        validators=[MinValueValidator(0.0), MaxValueValidator(5.0)]
    )
    branch = fields.CharField(max_length=100)
    visit_date = fields.DateField()
    coffee_additions = ArrayField(element_type="text", default=[])
    notes = fields.TextField(null=True)
    image_id = fields.CharField(max_length=255, null=True)
    sleep_quality = fields.IntField(
        null=True, validators=[MinValueValidator(1), MaxValueValidator(10)]
    )
    tags = ArrayField(element_type="text", default=[])
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "user_coffee_ratings"
        indexes = (Index(fields=("user_id", "cafe_coffee_id")),)


class UserCoffeeRank(Model):
    id = fields.IntField(pk=True)
    user = fields.ForeignKeyField(
        "models.User",
        related_name="user_coffee_ranks",
        on_delete=fields.CASCADE,
        db_index=True,
    )
    coffee = fields.ForeignKeyField(
        "models.Coffee",
        related_name="user_coffee_ranks",
        on_delete=fields.CASCADE,
        db_index=True,
    )
    rank = fields.IntField(validators=[MinValueValidator(1)])
    history: fields.JSONField[list[dict[str, Any]]] = fields.JSONField(default=list)
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "user_coffee_ranks"
        unique_together = ("user", "coffee")


class UserSavedCafeCoffee(Model):
    id = fields.IntField(pk=True)
    user = fields.ForeignKeyField(
        "models.User",
        related_name="user_saved_cafe_coffees",
        on_delete=fields.CASCADE,
    )
    cafe_coffee = fields.ForeignKeyField(
        "models.CafeCoffee",
        related_name="user_saved_cafe_coffees",
        on_delete=fields.CASCADE,
    )
    created_at = fields.DatetimeField(auto_now_add=True)

    class Meta:
        table = "user_saved_cafe_coffees"
        unique_together = ("user", "cafe_coffee")


class UserSavedCoffee(Model):
    id = fields.IntField(pk=True)
    user = fields.ForeignKeyField(
        "models.User",
        related_name="user_saved_coffees",
        on_delete=fields.CASCADE,
    )
    coffee = fields.ForeignKeyField(
        "models.Coffee",
        related_name="user_saved_coffees",
        on_delete=fields.CASCADE,
    )
    created_at = fields.DatetimeField(auto_now_add=True)

    class Meta:
        table = "user_saved_coffees"
        unique_together = ("user", "coffee")


Tortoise.init_models(["models"], "models")
