from conf.permissions import IsAdmin
from conf.settings import ENVIRONMENT
from fastapi import APIRouter, Depends, Path, Request

from .schemas import (
    AdminCreateCafePayload,
    BulkAddCoffeesToCafePayload,
    BulkCreateCafesPayload,
    BulkCreateCoffeesPayload,
    CreateUserPayload,
    UpdateCafePayload,
    UpdateCoffeePayload,
    UpdateUserPayload,
)
from .views import (
    bulk_add_coffee_to_cafe_view,
    bulk_create_cafe_view,
    bulk_create_coffee_view,
    create_cafe_view,
    create_user_view,
    delete_cafe_view,
    delete_coffee_view,
    delete_user_view,
    get_users_view,
    remove_coffee_from_cafe_view,
    update_cafe_view,
    update_coffee_view,
    update_user_view,
)

router = APIRouter(
    prefix="/admin",
    tags=["admin"],
    responses={404: {"description": "Not found"}},
    dependencies=[
        Depends(IsAdmin()),
    ],
)


@router.post("/users")
async def create_user(request: Request, payload: CreateUserPayload):
    return await create_user_view(payload=payload, created_by=request.state.user)


@router.get("/users")
async def get_users(_request: Request):
    return await get_users_view()


@router.put("/users/{user_id}")
async def update_user(
    _request: Request, payload: UpdateUserPayload, user_id: int = Path(...)
):
    return await update_user_view(user_id=user_id, payload=payload)


@router.delete("/users/{user_id}")
async def delete_user(_request: Request, user_id: int = Path(...)):
    return await delete_user_view(user_id=user_id)


@router.post("/cafes")
async def create_cafe(request: Request, payload: AdminCreateCafePayload):
    return await create_cafe_view(payload=payload, created_by=request.state.user)


@router.post("/cafes/bulk-create")
async def bulk_create_cafe(request: Request, payload: BulkCreateCafesPayload):
    return await bulk_create_cafe_view(payload=payload, created_by=request.state.user)


@router.patch("/cafes/{cafe_id}")
async def update_cafe(
    _request: Request, payload: UpdateCafePayload, cafe_id: int = Path(...)
):
    return await update_cafe_view(payload=payload, cafe_id=cafe_id)


@router.delete("/cafes/{cafe_id}")
async def delete_cafe(_request: Request, cafe_id: int = Path(...)):
    return await delete_cafe_view(cafe_id=cafe_id)


@router.post("/cafes/{cafe_id}/coffees/bulk-create")
async def bulk_add_coffee_to_cafe(
    _request: Request, payload: BulkAddCoffeesToCafePayload, cafe_id: int = Path(...)
):
    return await bulk_add_coffee_to_cafe_view(payload=payload, cafe_id=cafe_id)


@router.delete("/cafes/{cafe_id}/coffees/{cafe_coffee_id}")
async def remove_coffee_from_cafe(
    _request: Request, cafe_id: int = Path(...), cafe_coffee_id: int = Path(...)
):
    return await remove_coffee_from_cafe_view(
        cafe_id=cafe_id, cafe_coffee_id=cafe_coffee_id
    )


@router.post("/coffees/bulk-create")
async def bulk_create_coffee(request: Request, payload: BulkCreateCoffeesPayload):
    return await bulk_create_coffee_view(payload=payload, created_by=request.state.user)


@router.patch("/coffees/{coffee_id}")
async def update_coffee(
    _request: Request, payload: UpdateCoffeePayload, coffee_id: int = Path(...)
):
    return await update_coffee_view(payload=payload, coffee_id=coffee_id)


@router.delete("/coffees/{coffee_id}")
async def delete_coffee(_request: Request, coffee_id: int = Path(...)):
    return await delete_coffee_view(coffee_id=coffee_id)


@router.get("/env")
async def get_system_environment(_request: Request):
    return {"env": ENVIRONMENT.upper()}
