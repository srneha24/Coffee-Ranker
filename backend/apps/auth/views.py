from conf.responses import CustomJSONResponse
from fastapi import HTTPException
from jwt import InvalidTokenError
from models import User
from tortoise.exceptions import DoesNotExist
from utils.log import Log
from utils.password import verify_password
from utils.tokens import decode_token, get_tokens

from .schemas import LoginPayload, RefreshPayload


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


async def refresh_session_view(payload: RefreshPayload):
    try:
        token_payload = decode_token(
            token=payload.refresh_token, expected_type="refresh"
        )
        sub = token_payload.get("sub")
        try:
            await User.get(id=int(sub))
            tokens = get_tokens(sub=sub)
            return CustomJSONResponse(content={"token": tokens})
        except DoesNotExist:
            Log.warning(
                message="Valid refresh token found with unknown sub", data={"sub": sub}
            )
            raise HTTPException(detail="Invalid token", status_code=400)
    except InvalidTokenError:
        raise HTTPException(detail="Invalid token", status_code=400)
