from conf.responses import CustomJSONResponse
from fastapi import HTTPException
from models import Coffee, User
from utils.json_actions import simplify_json
from utils.password import hash_password, verify_password

from ..schemas import (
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
            status_code=400,
            detail="New password cannot be the same as the old password",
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

    if payload.coffee_preference_ids:
        coffee_names = (
            await Coffee.filter(id__in=payload.coffee_preference_ids)
            .order_by("name")
            .values_list("name", flat=True)
        )
        payload.coffee_preferences = list(
            set(payload.coffee_preferences + coffee_names)
        )

    if payload.flavour_note_preferences:
        payload.flavour_note_preferences = list(
            set(user.flavour_note_preferences + payload.flavour_note_preferences)
        )

    if payload.remove_coffee_preferences:
        coffee_perferences_removed = [
            pref
            for pref in user.coffee_preferences
            if pref not in payload.remove_coffee_preferences
        ]
        payload.coffee_preferences = list(
            set(
                (
                    payload.coffee_preferences
                    if payload.coffee_preferences is not None
                    else []
                )
                + coffee_perferences_removed
            )
        )

    if payload.remove_coffee_preference_ids:
        coffee_names_to_remove = (
            await Coffee.filter(id__in=payload.remove_coffee_preference_ids)
            .order_by("name")
            .values_list("name", flat=True)
        )
        coffee_perferences_removed = [
            pref
            for pref in user.coffee_preferences
            if pref not in coffee_names_to_remove
        ]
        payload.coffee_preferences = list(
            set(
                (
                    payload.coffee_preferences
                    if payload.coffee_preferences is not None
                    else []
                )
                + coffee_perferences_removed
            )
        )

    if payload.remove_flavour_note_preferences:
        flavour_note_preferences_removed = [
            pref
            for pref in user.flavour_note_preferences
            if pref not in payload.remove_flavour_note_preferences
        ]
        payload.flavour_note_preferences = list(
            set(
                (
                    payload.flavour_note_preferences
                    if payload.flavour_note_preferences is not None
                    else []
                )
                + flavour_note_preferences_removed
            )
        )

    user.update_from_dict(
        payload.model_dump(
            exclude_unset=True, exclude_none=True, exclude=("coffee_preference_ids",)
        )
    )
    await user.save()

    return CustomJSONResponse(
        message="User updated successfully",
        content=simplify_json(UserResponse.model_validate(user).model_dump()),
    )


async def get_user_view(user_id: int):
    user = await User.get_or_none(id=user_id, is_admin=False)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return CustomJSONResponse(
        message="User retrieved successfully",
        content=simplify_json(UserResponse.model_validate(user).model_dump()),
    )
