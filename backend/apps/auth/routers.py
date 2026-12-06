from fastapi import APIRouter, Request

from .schemas import LoginPayload
from .views import admin_login_view, app_user_login_view

router = APIRouter(
    prefix="/auth",
    tags=["auth"],
    responses={404: {"description": "Not found"}},
)


@router.post("/login")
async def app_user_login(_request: Request, payload: LoginPayload):
    return await app_user_login_view(payload=payload)


@router.post("/admin-login")
async def admin_login(_request: Request, payload: LoginPayload):
    return await admin_login_view(payload=payload)
