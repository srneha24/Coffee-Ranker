from conf.responses import CustomJSONResponse
from fastapi import HTTPException, Response
from models import Cafe, CafeCoffee, Coffee, User
from tortoise.exceptions import IntegrityError
from utils.json_actions import simplify_json
from utils.password import hash_password
from utils.text import title_case

from .schemas import (
    AdminCafeResponse,
    AdminCoffeeResponse,
    AdminCreateCafePayload,
    BulkAddCoffeesToCafePayload,
    BulkCreateCafesPayload,
    BulkCreateCoffeesPayload,
    CreateUserPayload,
    UpdateCafePayload,
    UpdateCoffeePayload,
    UpdateUserPayload,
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


async def update_user_view(user_id: int, payload: UpdateUserPayload):
    user = await User.get_or_none(id=user_id, is_admin=False).select_related(
        "created_by"
    )
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    elif user.has_updated_password:
        raise HTTPException(
            status_code=400,
            detail="Cannot update user info of user who has an active account",
        )

    if payload.password:
        payload.password = hash_password(payload.password)

    user.update_from_dict(payload.model_dump(exclude_none=True, exclude_unset=True))
    await user.save()

    return CustomJSONResponse(
        message="User updated successfully",
        content=simplify_json(UserAdminResponse.model_validate(user).model_dump()),
    )


async def delete_user_view(user_id: int):
    user = await User.get_or_none(id=user_id, is_admin=False)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    await user.delete()
    return Response(status_code=204)


async def create_cafe_view(payload: AdminCreateCafePayload, created_by: int):
    cafe = await Cafe.create(
        name=payload.name, branches=payload.branches, created_by_id=created_by
    )
    await cafe.fetch_related("created_by")
    return CustomJSONResponse(
        message="Cafe created successfully",
        content=simplify_json(AdminCafeResponse.model_validate(cafe).model_dump()),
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


async def update_cafe_view(payload: UpdateCafePayload, cafe_id: int):
    cafe = await Cafe.get_or_none(id=cafe_id).select_related("created_by")
    if not cafe:
        raise HTTPException(status_code=404, detail="Cafe not found")

    if payload.branches:
        payload.branches = list(set(payload.branches + cafe.branches))
    else:
        payload.branches = None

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
        content=simplify_json(AdminCafeResponse.model_validate(cafe).model_dump()),
        status_code=200,
    )


async def delete_cafe_view(cafe_id: int):
    cafe = await Cafe.get_or_none(id=cafe_id)
    if not cafe:
        raise HTTPException(status_code=404, detail="Cafe not found")

    await cafe.delete()
    return Response(status_code=204)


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
                price[title_case(coffee_price.size)] = coffee_price.value

        coffee_name = payload_coffee.name
        if not coffee_name:
            coffee_name = coffee.name

        coffees_to_add.append(
            CafeCoffee(
                cafe=cafe,
                coffee=coffee,
                name=coffee_name,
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


async def remove_coffee_from_cafe_view(cafe_id: int, coffee_id: int):
    cafe_coffee = await CafeCoffee.get_or_none(cafe_id=cafe_id, coffee_id=coffee_id)
    if not cafe_coffee:
        raise HTTPException(status_code=404, detail="Coffee not found in cafe")

    await cafe_coffee.delete()
    return Response(status_code=204)


async def bulk_create_coffee_view(payload: BulkCreateCoffeesPayload, created_by: int):
    await Coffee.bulk_create(
        [
            Coffee(
                name=coffee.name,
                description=coffee.description,
                is_milk_based=coffee.is_milk_based,
                image_id=coffee.image_id,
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


async def update_coffee_view(payload: UpdateCoffeePayload, coffee_id: int):
    coffee = await Coffee.get_or_none(id=coffee_id).select_related("created_by")
    if not coffee:
        raise HTTPException(status_code=404, detail="Coffee not found")

    coffee.update_from_dict(payload.model_dump(exclude_unset=True, exclude_none=True))
    await coffee.save()
    return CustomJSONResponse(
        message="Coffee updated successfully",
        content=simplify_json(AdminCoffeeResponse.model_validate(coffee).model_dump()),
        status_code=200,
    )


async def delete_coffee_view(coffee_id: int):
    coffee = await Coffee.get_or_none(id=coffee_id)
    if not coffee:
        raise HTTPException(status_code=404, detail="Coffee not found")

    await coffee.delete()
    return Response(status_code=204)
