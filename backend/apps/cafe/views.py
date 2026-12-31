from apps.admin.schemas import (
    AdminCafeCoffeeDescriptionRef,
    AdminCafeMenuCoffeeItemResponse,
    AdminCafeResponse,
    AdminCafeWithCoffeeSummariesResponse,
    AdminCafeWithMenuResponse,
    AdminCoffeeResponse,
)
from conf.responses import CustomJSONResponse
from fastapi import File, HTTPException
from models import Cafe, CafeCoffee, Coffee, UserCoffeeRank, UserSavedCoffee
from tortoise.expressions import Q
from tortoise.functions import Avg
from tortoise.query_utils import Prefetch
from utils.attach_data import attach_user_data_to_cafe_coffee
from utils.file_handler import compress_image_for_upload, upload_file_to_bucket
from utils.json_actions import simplify_json
from utils.text import title_case

from .schemas import (
    AddBranchToCafe,
    AddCoffeeToCafePayload,
    CafeCoffeeDetailResponse,
    CafeCoffeeMenuItemResponse,
    CafeResponse,
    CafeSummaryResponse,
    CafeWithCoffeeSummariesResponse,
    CafeWithMenuResponse,
    CoffeeResponse,
    CreateCafePayload,
    CreateCoffeePayload,
    ImageFor,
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


async def get_cafes_view(is_admin: bool, search: str | None, with_coffees: bool):
    cafes = Cafe.all().order_by("name")

    if is_admin:
        cafes = cafes.select_related("created_by")

    if search:
        cafes = cafes.filter(
            Q(name__icontains=search)
            | Q(cafe_coffees__name__icontains=search)
            | Q(cafe_coffees__coffee__name__icontains=search)
        ).distinct()

    if with_coffees:
        cafes = cafes.prefetch_related("cafe_coffees")

    cafes = await cafes

    if with_coffees:
        return CustomJSONResponse(
            message="Cafes retrieved successfully",
            content=[
                (
                    simplify_json(
                        CafeWithCoffeeSummariesResponse.model_validate(
                            cafe
                        ).model_dump()
                    )
                    if not is_admin
                    else simplify_json(
                        AdminCafeWithCoffeeSummariesResponse.model_validate(
                            cafe
                        ).model_dump()
                    )
                )
                for cafe in cafes
            ],
            status_code=200,
        )
    else:
        return CustomJSONResponse(
            message="Cafes retrieved successfully",
            content=[
                (
                    simplify_json(CafeResponse.model_validate(cafe).model_dump())
                    if not is_admin
                    else simplify_json(
                        AdminCafeResponse.model_validate(cafe).model_dump()
                    )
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
    payload: AddCoffeeToCafePayload, cafe_id: int
):
    if not await Cafe.filter(id=cafe_id).exists():
        raise HTTPException(status_code=404, detail="Cafe not found")

    coffee = await Coffee.get_or_none(id=payload.coffee_id)
    if not coffee:
        raise HTTPException(status_code=404, detail="Coffee not found")

    price = None
    if payload.price:
        price = {}
        for coffee_price in payload.price:
            price[title_case(coffee_price.size)] = coffee_price.value

    coffee_name = payload.name
    if not coffee_name:
        coffee_name = coffee.name

    cafe_coffee = await CafeCoffee.create(
        cafe_id=cafe_id,
        coffee=coffee,
        name=coffee_name,
        price=price,
        description=payload.description,
    )
    return CustomJSONResponse(
        message="Coffee added to cafe successfully",
        content=simplify_json(
            {
                "id": cafe_coffee.id,
                "created_at": cafe_coffee.created_at,
                "updated_at": cafe_coffee.updated_at,
            }
        ),
        status_code=201,
    )


async def get_coffees_in_cafe_view(
    cafe_id: int, is_admin: bool, user_id: int, search: str | None
):
    cafe = await Cafe.get_or_none(id=cafe_id)
    if not cafe:
        raise HTTPException(status_code=404, detail="Cafe not found")

    cafe_coffees = CafeCoffee.filter(cafe_id=cafe_id).order_by("name", "coffee__name")
    if is_admin:
        cafe_coffees = cafe_coffees.select_related("coffee")
    if search:
        cafe_coffees = cafe_coffees.filter(
            Q(name__icontains=search) | Q(coffee__name__icontains=search)
        )

    cafe_coffees = await cafe_coffees
    if not is_admin:
        await attach_user_data_to_cafe_coffee(
            cafe_coffees=cafe_coffees,
            user_id=user_id,
            include_coffee_data=False,
        )
        response_payload = CafeWithMenuResponse(
            **CafeSummaryResponse.model_validate(cafe).model_dump(),
            cafe_coffees=[
                CafeCoffeeMenuItemResponse.model_validate(cafe_coffee)
                for cafe_coffee in cafe_coffees
            ],
        )
    else:
        response_payload = AdminCafeWithMenuResponse(
            **CafeSummaryResponse.model_validate(cafe).model_dump(),
            cafe_coffees=[
                AdminCafeMenuCoffeeItemResponse(
                    id=cafe_coffee.id,
                    name=cafe_coffee.name,
                    price=cafe_coffee.price,
                    description=cafe_coffee.description,
                    created_at=cafe_coffee.created_at,
                    updated_at=cafe_coffee.updated_at,
                    coffee=AdminCafeCoffeeDescriptionRef(
                        description=cafe_coffee.coffee.description,
                        created_at=cafe_coffee.coffee.created_at,
                        updated_at=cafe_coffee.coffee.updated_at,
                    ),
                )
                for cafe_coffee in cafe_coffees
            ],
        )

    return CustomJSONResponse(
        message="Cafe coffees retrieved successfully",
        content=simplify_json(response_payload.model_dump()),
    )


async def get_coffee_in_cafe_view(cafe_id: int, cafe_coffee_id: int, user_id: int):
    cafe_coffee = await CafeCoffee.get_or_none(
        id=cafe_coffee_id, cafe_id=cafe_id
    ).select_related("cafe", "coffee")
    if not cafe_coffee:
        raise HTTPException(status_code=404, detail="Coffee not found in cafe")

    await attach_user_data_to_cafe_coffee(
        cafe_coffees=[cafe_coffee],
        user_id=user_id,
        include_coffee_data=False,
    )

    return CustomJSONResponse(
        message="Coffee retrieved successfully for cafe",
        content=simplify_json(
            CafeCoffeeDetailResponse(
                id=cafe_coffee.id,
                name=cafe_coffee.name,
                price=cafe_coffee.price,
                description=cafe_coffee.description,
                average_rating=getattr(cafe_coffee, "average_rating", None),
                total_ratings=getattr(cafe_coffee, "total_ratings", None),
                is_saved=getattr(cafe_coffee, "is_saved", None),
                created_at=cafe_coffee.created_at,
                updated_at=cafe_coffee.updated_at,
                cafe={
                    "id": cafe_coffee.cafe.id,
                    "name": cafe_coffee.cafe.name,
                    "branches": cafe_coffee.cafe.branches,
                    "created_at": cafe_coffee.cafe.created_at,
                    "updated_at": cafe_coffee.cafe.updated_at,
                },
                coffee={
                    "id": cafe_coffee.coffee.id,
                    "name": cafe_coffee.coffee.name,
                    "created_at": cafe_coffee.coffee.created_at,
                    "updated_at": cafe_coffee.coffee.updated_at,
                },
            ).model_dump()
        ),
    )


async def update_coffee_in_cafe_view(
    payload: UpdateCoffeeInCafePayload,
    cafe_id: int,
    cafe_coffee_id: int,
):
    cafe_coffee = await CafeCoffee.get_or_none(id=cafe_coffee_id, cafe_id=cafe_id)
    if not cafe_coffee:
        raise HTTPException(status_code=404, detail="Coffee not found in cafe")

    updates = payload.model_dump(
        exclude_none=True, exclude_unset=True, exclude=("price",)
    )
    if payload.price:
        price = cafe_coffee.price if cafe_coffee is not None else {}
        for coffee_price in payload.price:
            price[title_case(coffee_price.size)] = coffee_price.value

        updates["price"] = price

    cafe_coffee.update_from_dict(updates)
    await cafe_coffee.save()

    return CustomJSONResponse(
        message="Coffee updated to cafe successfully",
        content=simplify_json(
            {
                "id": cafe_coffee.id,
                "created_at": cafe_coffee.created_at,
                "updated_at": cafe_coffee.updated_at,
            }
        ),
        status_code=200,
    )


async def create_coffee_view(
    payload: CreateCoffeePayload, created_by: int
):
    coffee = await Coffee.create(
        name=payload.name,
        description=payload.description,
        is_milk_based=payload.is_milk_based,
        image_id=payload.image_id,
        created_by_id=created_by,
    )
    return CustomJSONResponse(
        message="Coffee created successfully",
        content=simplify_json(
            {
                "id": coffee.id,
                "created_at": coffee.created_at,
                "updated_at": coffee.updated_at,
            }
        ),
        status_code=201,
    )


async def get_coffees_view(is_admin: bool, user_id: int, search: str | None):
    query = Coffee.all().order_by("name")
    if search:
        query = query.filter(name__icontains=search)
    if not is_admin:
        coffees = await query.prefetch_related(
            Prefetch(
                "user_coffee_ranks",
                queryset=UserCoffeeRank.filter(user_id=user_id),
                to_attr="user_rank",
            ),
            Prefetch(
                "user_saved_coffees",
                queryset=UserSavedCoffee.filter(user_id=user_id),
                to_attr="user_saved",
            ),
        ).annotate(
            average_rating=Avg(
                "cafe_coffees__user_coffee_ratings__rating",
                _filter=Q(cafe_coffees__user_coffee_ratings__user_id=user_id),
            )
        )
        results = []
        for coffee in coffees:
            coffee.rank = coffee.user_rank[0].rank if coffee.user_rank else None
            coffee.is_saved = bool(coffee.user_saved)
            results.append(
                simplify_json(CoffeeResponse.model_validate(coffee).model_dump())
            )
    else:
        coffees = await query.select_related("created_by")
        results = [
            simplify_json(AdminCoffeeResponse.model_validate(coffee).model_dump())
            for coffee in coffees
        ]
    return CustomJSONResponse(
        message="Coffees retrieved successfully",
        content=results,
        status_code=200,
    )


async def get_coffee_view(coffee_id: int, user_id: int):
    coffee = (
        await Coffee.get_or_none(id=coffee_id)
        .prefetch_related(
            Prefetch(
                "user_coffee_ranks",
                queryset=UserCoffeeRank.filter(user_id=user_id),
                to_attr="user_rank",
            ),
            Prefetch(
                "user_saved_coffees",
                queryset=UserSavedCoffee.filter(user_id=user_id),
                to_attr="user_saved",
            ),
        )
        .annotate(
            average_rating=Avg(
                "cafe_coffees__user_coffee_ratings__rating",
                _filter=Q(cafe_coffees__user_coffee_ratings__user_id=user_id),
            )
        )
    )
    if not coffee:
        raise HTTPException(status_code=404, detail="Coffee not found")
    coffee.rank = coffee.user_rank[0].rank if coffee.user_rank else None
    coffee.is_saved = bool(coffee.user_saved)
    return CustomJSONResponse(
        message="Coffee retrieved successfully",
        content=simplify_json(CoffeeResponse.model_validate(coffee).model_dump()),
    )


async def upload_images_view(
    user_id: int, is_admin: bool, uploaded_file: File, image_for: ImageFor
):
    if image_for == ImageFor.USER_CAFE_COFFEE and is_admin:
        raise HTTPException(
            status_code=403, detail="Admin is not allowed to upload cafe coffee images"
        )

    if uploaded_file.content_type not in ("image/jpeg", "image/png"):
        raise HTTPException(status_code=415, detail="Unsupported file type")

    try:
        compressed_file, filename, content_type = compress_image_for_upload(
            fileobj=uploaded_file.file,
            filename=uploaded_file.filename or "upload",
            content_type=uploaded_file.content_type,
        )
    except (OSError, ValueError):
        raise HTTPException(status_code=415, detail="Invalid image file") from None

    file_path = (
        "coffees/"
        if image_for == ImageFor.COFFEE
        else f"user_cafe_coffees/{user_id!s}/"
    )
    file_id = upload_file_to_bucket(
        fileobj=compressed_file,
        file_path=file_path,
        filename=filename,
        content_type=content_type,
    )
    return CustomJSONResponse(
        message="File uploaded successfully", content={"image_id": file_id}
    )
