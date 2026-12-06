from conf.responses import CustomJSONResponse
from fastapi import HTTPException
from models import User
from tortoise.exceptions import IntegrityError
from utils.password import hash_password

from .schemas import CreateUserPayload


async def create_user_view(payload: CreateUserPayload):
    try:
        user = await User.create(
            name=payload.name,
            username=payload.username,
            password=hash_password(payload.password),
            is_admin=False,
        )
        return CustomJSONResponse(
            message="User created successfully",
            content={"user_id": user.id},
            status_code=201,
        )
    except IntegrityError:
        raise HTTPException(status_code=400, detail="Username already exists")
