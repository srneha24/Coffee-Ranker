from apps.admin.schemas import (
    AdminCafeCoffeeResponse,
    AdminCafeResponse,
    AdminCoffeeResponse,
)
from conf.responses import CustomJSONResponse
from fastapi import HTTPException
from models import Cafe, CafeCoffee, Coffee
from tortoise.exceptions import IntegrityError
from utils.json_actions import simplify_json

from .schemas import (
    AddBranchToCafe,
    AddCoffeeToCafePayload,
    CafeCoffeeResponse,
    CafeResponse,
    CoffeeResponse,
    CreateCafePayload,
    CreateCoffeePayload,
    UpdateCoffeeInCafePayload,
)


async def create_cafe_view(payload: CreateCafePayload, created_by: int):
    cafe = await Cafe.create(
        name=payload.name, branches=[payload.branch], created_by_id=created_by
    )
    return CustomJSONResponse(
        message="Cafe created successfully",
        content=simplify_json(CafeResponse.model_validate(cafe).model_dump()),
        status_code=201,
    )


async def get_cafes_view(is_admin: bool):
    cafes = await Cafe.all().select_related("created_by").order_by("name")
    return CustomJSONResponse(
        message="Cafes retrieved successfully",
        content=[
            (
                simplify_json(CafeResponse.model_validate(cafe).model_dump())
                if not is_admin
                else simplify_json(AdminCafeResponse.model_validate(cafe).model_dump())
            )
            for cafe in cafes
        ],
        status_code=200,
    )


async def get_cafe_view(cafe_id: int):
    cafe = await Cafe.get_or_none(id=cafe_id)
    if not cafe:
        raise HTTPException(status_code=404, detail="Cafe not found")
    return CustomJSONResponse(
        message="Cafe retrieved successfully",
        content=simplify_json(CafeResponse.model_validate(cafe).model_dump()),
        status_code=200,
    )


async def add_branch_to_cafe_view(payload: AddBranchToCafe, cafe_id: int):
    cafe = await Cafe.get_or_none(id=cafe_id)
    if not cafe:
        raise HTTPException(status_code=404, detail="Cafe not found")

    cafe_branches = cafe.branches.copy()
    cafe_branches.append(payload.branch)
    cafe.branches = list(set(cafe_branches))
    await cafe.save()

    return CustomJSONResponse(
        message="Branch added to cafe successfully",
        content=simplify_json(CafeResponse.model_validate(cafe).model_dump()),
        status_code=200,
    )


async def add_coffee_to_cafe_view(
    payload: AddCoffeeToCafePayload, cafe_id: int, is_admin: bool
):
    cafe = await Cafe.get_or_none(id=cafe_id)
    if not cafe:
        raise HTTPException(status_code=404, detail="Cafe not found")

    coffee = await Coffee.get_or_none(id=payload.coffee_id)
    if not coffee:
        raise HTTPException(status_code=404, detail="Coffee not found")

    price = None
    if payload.price:
        price = {}
        for coffee_price in payload.price:
            price[coffee_price.size.title()] = coffee_price.value

    try:
        cafe_coffee = await CafeCoffee.create(
            cafe=cafe,
            coffee=coffee,
            price=price,
            description=payload.description,
        )
        await cafe_coffee.fetch_related(
            "cafe", "cafe__created_by", "coffee", "coffee__created_by"
        )
        return CustomJSONResponse(
            message="Coffee added to cafe successfully",
            content=(
                simplify_json(
                    CafeCoffeeResponse.model_validate(cafe_coffee).model_dump()
                )
                if not is_admin
                else simplify_json(
                    AdminCafeCoffeeResponse.model_validate(cafe_coffee).model_dump()
                )
            ),
            status_code=201,
        )
    except IntegrityError:
        raise HTTPException(status_code=400, detail="Coffee already added to cafe")


async def get_coffees_in_cafe_view(cafe_id: int, is_admin: bool):
    cafe = await Cafe.get_or_none(id=cafe_id).select_related("created_by")
    if not cafe:
        raise HTTPException(status_code=404, detail="Cafe not found")

    cafe_coffees = (
        await CafeCoffee.filter(cafe=cafe)
        .select_related("cafe", "cafe__created_by", "coffee", "coffee__created_by")
        .order_by("coffee__name")
    )
    return CustomJSONResponse(
        message="Cafe coffees retrieved successfully",
        content=[
            (
                simplify_json(
                    CafeCoffeeResponse.model_validate(cafe_coffee).model_dump()
                )
                if not is_admin
                else simplify_json(
                    AdminCafeCoffeeResponse.model_validate(cafe_coffee).model_dump()
                )
            )
            for cafe_coffee in cafe_coffees
        ],
    )


async def get_coffee_in_cafe_view(cafe_id: int, coffee_id: int):
    cafe = await Cafe.get_or_none(id=cafe_id)
    if not cafe:
        raise HTTPException(status_code=404, detail="Cafe not found")

    cafe_coffee = await CafeCoffee.get_or_none(
        cafe=cafe, coffee_id=coffee_id
    ).select_related("cafe", "coffee")
    if not cafe_coffee:
        raise HTTPException(status_code=404, detail="Coffee not found in cafe")

    return CustomJSONResponse(
        message="Coffee retrieved successfully for cafe",
        content=simplify_json(
            CafeCoffeeResponse.model_validate(cafe_coffee).model_dump()
        ),
    )


async def update_coffee_in_cafe_view(
    payload: UpdateCoffeeInCafePayload, cafe_id: int, coffee_id: int, is_admin: bool
):
    cafe_coffee = await CafeCoffee.get_or_none(
        cafe_id=cafe_id, coffee_id=coffee_id
    ).select_related("cafe", "cafe__created_by", "coffee", "coffee__created_by")
    if not cafe_coffee:
        raise HTTPException(status_code=404, detail="Coffee not found in cafe")

    updates = payload.model_dump(
        exclude_none=True, exclude_unset=True, exclude=("price",)
    )
    if payload.price:
        price = cafe_coffee.price if cafe_coffee is not None else {}
        for coffee_price in payload.price:
            price[coffee_price.size.title()] = coffee_price.value

        updates["price"] = price

    cafe_coffee.update_from_dict(updates)
    await cafe_coffee.save()
    return CustomJSONResponse(
        message="Coffee updated to cafe successfully",
        content=(
            simplify_json(CafeCoffeeResponse.model_validate(cafe_coffee).model_dump())
            if not is_admin
            else simplify_json(
                AdminCafeCoffeeResponse.model_validate(cafe_coffee).model_dump()
            )
        ),
        status_code=200,
    )


async def create_coffee_view(
    payload: CreateCoffeePayload, created_by: int, is_admin: bool
):
    coffee = await Coffee.create(
        name=payload.name,
        description=payload.description,
        is_milk_based=payload.is_milk_based,
        image_url=payload.image_url,
        created_by_id=created_by,
    )
    await coffee.fetch_related("created_by")
    return CustomJSONResponse(
        message="Coffee created successfully",
        content=(
            simplify_json(CoffeeResponse.model_validate(coffee).model_dump())
            if not is_admin
            else simplify_json(AdminCoffeeResponse.model_validate(coffee).model_dump())
        ),
        status_code=201,
    )


async def get_coffees_view(is_admin: bool):
    coffees = await Coffee.all().select_related("created_by").order_by("name")
    return CustomJSONResponse(
        message="Coffees retrieved successfully",
        content=[
            (
                simplify_json(CoffeeResponse.model_validate(coffee).model_dump())
                if not is_admin
                else simplify_json(
                    AdminCoffeeResponse.model_validate(coffee).model_dump()
                )
            )
            for coffee in coffees
        ],
        status_code=200,
    )


async def get_coffee_view(coffee_id: int):
    coffee = await Coffee.get_or_none(id=coffee_id)
    if not coffee:
        raise HTTPException(status_code=404, detail="Coffee not found")
    return CustomJSONResponse(
        message="Coffee retrieved successfully",
        content=simplify_json(CoffeeResponse.model_validate(coffee).model_dump()),
    )
