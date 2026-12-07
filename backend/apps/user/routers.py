from conf.permissions import IsAppUser
from fastapi import APIRouter, Depends, Request

from .schemas import UpdatePasswordPayload, UpdateUserPayload
from .views import get_user_view, update_password_view, update_user_view

router = APIRouter(
    prefix="/users",
    tags=["users"],
    responses={404: {"description": "Not found"}},
    dependencies=[
        Depends(IsAppUser()),
    ],
)


@router.put("/update-password")
async def update_password(request: Request, payload: UpdatePasswordPayload):
    return await update_password_view(payload=payload, user_id=request.state.user)


@router.patch("")
async def update_user(request: Request, payload: UpdateUserPayload):
    return await update_user_view(payload=payload, user_id=request.state.user)


@router.get("/me")
async def get_user(request: Request):
    return await get_user_view(user_id=request.state.user)
