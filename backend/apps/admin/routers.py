from conf.permissions import IsAdmin
from fastapi import APIRouter, Depends, Path, Request

from .schemas import CreateUserPayload
from .views import create_user_view

router = APIRouter(
    prefix="/admin",
    tags=["admins"],
    responses={404: {"description": "Not found"}},
    dependencies=[
        Depends(IsAdmin()),
    ],
)


@router.post("/users")
async def create_user(_request: Request, payload: CreateUserPayload):
    return await create_user_view(payload=payload)


@router.get("/users")
async def get_users(_request: Request):
    pass


@router.post("/cafes")
async def create_cafe(_request: Request, payload):
    pass


@router.get("/cafes")
async def get_cafes(_request: Request):
    pass


@router.patch("/cafes/{cafe_id}")
async def update_cafe(_request: Request, payload, cafe_id: int = Path(...)):
    pass


@router.delete("/cafes/{cafe_id}")
async def delete_cafe(_request: Request, cafe_id: int = Path(...)):
    pass


@router.post("/coffees")
async def create_coffee(_request: Request, payload):
    pass


@router.get("/coffees")
async def get_coffees(_request: Request):
    pass
