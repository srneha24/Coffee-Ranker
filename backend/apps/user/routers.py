from conf.permissions import IsAppUser
from fastapi import APIRouter, Depends, Request

from .schemas import UpdatePasswordPayload, UpdateUserPayload
from .views import update_password_view, update_user_view

router = APIRouter(
    prefix="/users",
    tags=["users"],
    responses={404: {"description": "Not found"}},
    dependencies=[
        Depends(IsAppUser()),
    ],
)


@router.put("/update-password")
async def update_password(_request: Request, payload: UpdatePasswordPayload):
    return await update_password_view(payload=payload, user_id=_request.state.user)


@router.patch("/update")
async def update_user(_request: Request, payload: UpdateUserPayload):
    return await update_user_view(payload=payload, user_id=_request.state.user)
