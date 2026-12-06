from conf.responses import CustomJSONResponse
from fastapi import HTTPException
from models import User
from utils.password import verify_password
from utils.tokens import get_tokens

from .schemas import LoginPayload


async def app_user_login_view(payload: LoginPayload):
    user = await User.get_or_none(username=payload.username, is_admin=False)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if not verify_password(payload.password, user.password):
        raise HTTPException(status_code=401, detail="Invalid password")

    tokens = get_tokens(sub=str(user.id))
    return CustomJSONResponse(
        content={"token": tokens, "has_updated_password": user.has_updated_password}
    )


async def admin_login_view(payload: LoginPayload):
    admin = await User.get_or_none(username=payload.username, is_admin=True)
    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")

    if not verify_password(payload.password, admin.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    tokens = get_tokens(sub=str(admin.id))
    return CustomJSONResponse(content={"token": tokens})
