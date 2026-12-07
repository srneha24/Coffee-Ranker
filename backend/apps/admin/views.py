from conf.responses import CustomJSONResponse
from fastapi import HTTPException, Response
from models import Cafe, CafeCoffee, Coffee, User
from tortoise.exceptions import IntegrityError
from utils.json_actions import simplify_json
from utils.password import hash_password

from .schemas import (
    AddCoffeeToCafePayload,
    BulkAddCoffeesToCafePayload,
    BulkCreateCafesPayload,
    BulkCreateCoffeesPayload,
    CafeCoffeeResponse,
    CafeResponse,
    CoffeeResponse,
    CreateCafePayload,
    CreateCoffeePayload,
    CreateUserPayload,
    UpdateCafePayload,
    UpdateCoffeeInCafePayload,
    UpdateCoffeePayload,
    UserAdminResponse,
)


async def create_user_view(payload: CreateUserPayload, created_by: int):
    try:
        user = await User.create(
            name=payload.name,
            username=payload.username,
            password=hash_password(payload.password),
            is_admin=False,
            created_by_id=created_by,
        )
        return CustomJSONResponse(
            message="User created successfully",
            content={"user_id": user.id},
            status_code=201,
        )
    except IntegrityError:
        raise HTTPException(status_code=400, detail="Username already exists")


async def get_users_view():
    users = (
        await User.filter(is_admin=False)
        .select_related("created_by")
        .all()
        .order_by("id")
    )
    return CustomJSONResponse(
        message="Users retrieved successfully",
        content=[
            simplify_json(UserAdminResponse.model_validate(user).model_dump())
            for user in users
        ],
        status_code=200,
    )


async def delete_user_view(user_id: int):
    user = await User.get_or_none(id=user_id, is_admin=False)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    await user.delete()
    return Response(status_code=204)


async def create_cafe_view(payload: CreateCafePayload, created_by: int):
    cafe = await Cafe.create(
        name=payload.name, branches=payload.branches, created_by_id=created_by
    )
    await cafe.fetch_related("created_by")
    return CustomJSONResponse(
        message="Cafe created successfully",
        content=simplify_json(CafeResponse.model_validate(cafe).model_dump()),
        status_code=201,
    )


async def bulk_create_cafe_view(payload: BulkCreateCafesPayload, created_by: int):
    await Cafe.bulk_create(
        [
            Cafe(name=cafe.name, branches=cafe.branches, created_by_id=created_by)
            for cafe in payload.cafes
        ]
    )
    return CustomJSONResponse(
        message="Cafes created successfully",
        content={},
        status_code=201,
    )


async def get_cafes_view():
    cafes = await Cafe.all().select_related("created_by").order_by("name")
    return CustomJSONResponse(
        message="Cafes retrieved successfully",
        content=[
            simplify_json(CafeResponse.model_validate(cafe).model_dump())
            for cafe in cafes
        ],
        status_code=200,
    )


async def update_cafe_view(payload: UpdateCafePayload, cafe_id: int):
    cafe = await Cafe.get_or_none(id=cafe_id).select_related("created_by")
    if not cafe:
        raise HTTPException(status_code=404, detail="Cafe not found")

    if payload.branches:
        payload.branches = list(set(payload.branches + cafe.branches))

    if payload.remove_branches:
        branches_removed = [
            branch for branch in cafe.branches if branch not in payload.remove_branches
        ]
        payload.branches = list(
            set(
                (payload.branches if payload.branches is not None else [])
                + branches_removed
            )
        )

    cafe.update_from_dict(
        payload.model_dump(
            exclude_unset=True, exclude_none=True, exclude=("remove_branches",)
        )
    )
    await cafe.save()
    return CustomJSONResponse(
        message="Cafe updated successfully",
        content=simplify_json(CafeResponse.model_validate(cafe).model_dump()),
        status_code=200,
    )


async def delete_cafe_view(cafe_id: int):
    cafe = await Cafe.get_or_none(id=cafe_id)
    if not cafe:
        raise HTTPException(status_code=404, detail="Cafe not found")

    await cafe.delete()
    return Response(status_code=204)


async def add_coffee_to_cafe_view(payload: AddCoffeeToCafePayload, cafe_id: int):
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
            content=simplify_json(
                CafeCoffeeResponse.model_validate(cafe_coffee).model_dump()
            ),
            status_code=201,
        )
    except IntegrityError:
        raise HTTPException(status_code=400, detail="Coffee already added to cafe")


async def bulk_add_coffee_to_cafe_view(
    payload: BulkAddCoffeesToCafePayload, cafe_id: int
):
    cafe = await Cafe.get_or_none(id=cafe_id)
    if not cafe:
        raise HTTPException(status_code=404, detail="Cafe not found")

    coffees_to_add = []
    coffee_ids_to_add = []

    for payload_coffee in payload.coffees:
        coffee = await Coffee.get_or_none(id=payload_coffee.coffee_id)
        if not coffee:
            raise HTTPException(
                status_code=404,
                detail={"message": "Coffee not found", "id": payload_coffee.coffee_id},
            )

        if await CafeCoffee.filter(coffee=coffee, cafe=cafe).exists():
            raise HTTPException(
                status_code=400,
                detail={
                    "message": "Coffee already added to cafe",
                    "id": payload_coffee.coffee_id,
                },
            )

        if payload_coffee.coffee_id in coffee_ids_to_add:
            continue

        price = None
        if payload_coffee.price:
            price = {}
            for coffee_price in payload_coffee.price:
                price[coffee_price.size.title()] = coffee_price.value

        coffees_to_add.append(
            CafeCoffee(
                cafe=cafe,
                coffee=coffee,
                price=price,
                description=payload_coffee.description,
            )
        )
        coffee_ids_to_add.append(payload_coffee.coffee_id)

    await CafeCoffee.bulk_create(coffees_to_add)
    return CustomJSONResponse(
        message="Coffees added to cafe successfully",
        content={},
        status_code=201,
    )


async def get_coffees_in_cafe_view(cafe_id: int):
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
            simplify_json(CafeCoffeeResponse.model_validate(cafe_coffee).model_dump())
            for cafe_coffee in cafe_coffees
        ],
    )


async def update_coffee_in_cafe_view(
    payload: UpdateCoffeeInCafePayload, cafe_id: int, coffee_id: int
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
        content=simplify_json(
            CafeCoffeeResponse.model_validate(cafe_coffee).model_dump()
        ),
        status_code=200,
    )


async def remove_coffee_from_cafe_view(cafe_id: int, coffee_id: int):
    cafe_coffee = await CafeCoffee.get_or_none(cafe_id=cafe_id, coffee_id=coffee_id)
    if not cafe_coffee:
        raise HTTPException(status_code=404, detail="Coffee not found in cafe")

    await cafe_coffee.delete()
    return Response(status_code=204)


async def create_coffee_view(payload: CreateCoffeePayload, created_by: int):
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
        content=simplify_json(CoffeeResponse.model_validate(coffee).model_dump()),
        status_code=201,
    )


async def bulk_create_coffee_view(payload: BulkCreateCoffeesPayload, created_by: int):
    await Coffee.bulk_create(
        [
            Coffee(
                name=coffee.name,
                description=coffee.description,
                is_milk_based=coffee.is_milk_based,
                image_url=coffee.image_url,
                created_by_id=created_by,
            )
            for coffee in payload.coffees
        ]
    )
    return CustomJSONResponse(
        message="Coffees created successfully",
        content={},
        status_code=201,
    )


async def get_coffees_view():
    coffees = await Coffee.all().select_related("created_by").order_by("name")
    return CustomJSONResponse(
        message="Coffees retrieved successfully",
        content=[
            simplify_json(CoffeeResponse.model_validate(coffee).model_dump())
            for coffee in coffees
        ],
        status_code=200,
    )


async def update_coffee_view(payload: UpdateCoffeePayload, coffee_id: int):
    coffee = await Coffee.get_or_none(id=coffee_id).select_related("created_by")
    if not coffee:
        raise HTTPException(status_code=404, detail="Coffee not found")

    coffee.update_from_dict(payload.model_dump(exclude_unset=True, exclude_none=True))
    await coffee.save()
    return CustomJSONResponse(
        message="Coffee updated successfully",
        content=simplify_json(CoffeeResponse.model_validate(coffee).model_dump()),
        status_code=200,
    )


async def delete_coffee_view(coffee_id: int):
    coffee = await Coffee.get_or_none(id=coffee_id)
    if not coffee:
        raise HTTPException(status_code=404, detail="Coffee not found")

    await coffee.delete()
    return Response(status_code=204)
