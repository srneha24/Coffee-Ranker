from typing import Annotated

from conf.permissions import IsAppUser, IsAuthenticated
from fastapi import APIRouter, Depends, File, Path, Query, Request, UploadFile

from .schemas import (
    AddBranchToCafe,
    AddCoffeeToCafePayload,
    CreateCafePayload,
    CreateCoffeePayload,
    ImageFor,
    UpdateCoffeeInCafePayload,
)
from .views import (
    add_branch_to_cafe_view,
    add_coffee_to_cafe_view,
    create_cafe_view,
    create_coffee_view,
    get_cafe_view,
    get_cafes_view,
    get_coffee_in_cafe_view,
    get_coffee_view,
    get_coffees_in_cafe_view,
    get_coffees_view,
    update_coffee_in_cafe_view,
    upload_images_view,
)

router = APIRouter(
    prefix="/cafes",
    tags=["cafes"],
    responses={404: {"description": "Not found"}},
    dependencies=[
        Depends(IsAppUser()),
    ],
)

auth_level_router = APIRouter(
    prefix="/cafes",
    tags=["cafes"],
    responses={404: {"description": "Not found"}},
    dependencies=[
        Depends(IsAuthenticated()),
    ],
)


@auth_level_router.get("")
async def get_cafes(
    request: Request,
    search: str | None = Query(None, min_length=1),
    with_coffees: bool = Query(False),
):
    return await get_cafes_view(
        is_admin=request.state.is_admin, search=search, with_coffees=with_coffees
    )


@router.get("/{cafe_id}")
async def get_cafe(_request: Request, cafe_id: int = Path(...)):
    return await get_cafe_view(cafe_id=cafe_id)


@router.post("")
async def create_cafe(request: Request, payload: CreateCafePayload):
    return await create_cafe_view(payload=payload, created_by=request.state.user)


@router.post("/{cafe_id}/branches")
async def add_branch_to_cafe(
    _request: Request, payload: AddBranchToCafe, cafe_id: int = Path(...)
):
    return await add_branch_to_cafe_view(payload=payload, cafe_id=cafe_id)


@auth_level_router.post("/{cafe_id}/coffees")
async def add_coffee_to_cafe(
    request: Request, payload: AddCoffeeToCafePayload, cafe_id: int = Path(...)
):
    return await add_coffee_to_cafe_view(
        payload=payload,
        cafe_id=cafe_id,
        is_admin=request.state.is_admin,
        user_id=request.state.user,
    )


@auth_level_router.patch("/{cafe_id}/coffees/{cafe_coffee_id}")
async def update_coffee_in_cafe(
    request: Request,
    payload: UpdateCoffeeInCafePayload,
    cafe_id: int = Path(...),
    cafe_coffee_id: int = Path(...),
):
    return await update_coffee_in_cafe_view(
        payload=payload,
        cafe_id=cafe_id,
        cafe_coffee_id=cafe_coffee_id,
        is_admin=request.state.is_admin,
        user_id=request.state.user,
    )


@auth_level_router.get("/{cafe_id}/coffees")
async def get_coffees_in_cafe(
    request: Request,
    cafe_id: int = Path(...),
    search: str | None = Query(None, min_length=1),
):
    return await get_coffees_in_cafe_view(
        cafe_id=cafe_id,
        is_admin=request.state.is_admin,
        user_id=request.state.user,
        search=search,
    )


@router.get("/{cafe_id}/coffees/{cafe_coffee_id}")
async def get_coffee_in_cafe(
    request: Request, cafe_id: int = Path(...), cafe_coffee_id: int = Path(...)
):
    return await get_coffee_in_cafe_view(
        cafe_id=cafe_id, cafe_coffee_id=cafe_coffee_id, user_id=request.state.user
    )


@auth_level_router.get("/coffees")
async def get_coffees(request: Request, search: str | None = Query(None, min_length=1)):
    return await get_coffees_view(
        is_admin=request.state.is_admin, user_id=request.state.user, search=search
    )


@router.get("/coffees/{coffee_id}")
async def get_coffee(request: Request, coffee_id: int = Path(...)):
    return await get_coffee_view(coffee_id=coffee_id, user_id=request.state.user)


@auth_level_router.post("/coffees")
async def create_coffee(request: Request, payload: CreateCoffeePayload):
    return await create_coffee_view(
        payload=payload, created_by=request.state.user, is_admin=request.state.is_admin
    )


@auth_level_router.post("/upload")
async def upload_images(
    request: Request,
    file: Annotated[UploadFile, File()],
    image_for: Annotated[ImageFor, Query(...)],
):
    return await upload_images_view(
        user_id=request.state.user,
        is_admin=request.state.is_admin,
        uploaded_file=file,
        image_for=image_for,
    )
