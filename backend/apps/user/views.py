from conf.responses import CustomJSONResponse
from fastapi import HTTPException
from models import User
from utils.json_actions import simplify_json
from utils.password import hash_password, verify_password

from .schemas import (
    UpdatePasswordPayload,
    UpdateUserPayload,
    UserResponse,
)


async def update_password_view(payload: UpdatePasswordPayload, user_id: int):
    user = await User.get_or_none(id=user_id, is_admin=False)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if not verify_password(payload.old_password, user.password):
        raise HTTPException(status_code=401, detail="Invalid password")

    if payload.old_password == payload.new_password:
        raise HTTPException(
            status_code=400, detail="New password cannot be the same as the old password"
        )

    user.password = hash_password(payload.new_password)
    user.has_updated_password = True
    await user.save()

    return CustomJSONResponse(message="Password updated successfully", content={})


async def update_user_view(payload: UpdateUserPayload, user_id: int):
    user = await User.get_or_none(id=user_id, is_admin=False)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if payload.coffee_preferences:
        payload.coffee_preferences = list(
            set(user.coffee_preferences + payload.coffee_preferences)
        )

    user.update_from_dict(payload.dict(exclude_unset=True, exclude_none=True))
    await user.save()

    return CustomJSONResponse(
        message="User updated successfully",
        content=simplify_json(UserResponse.model_validate(user).model_dump()),
    )
