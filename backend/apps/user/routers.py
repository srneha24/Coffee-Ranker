from conf.permissions import IsAppUser
from fastapi import APIRouter, BackgroundTasks, Depends, Path, Query, Request

from .schemas import (
    AddCoffeeRating,
    UpdateCoffeeRating,
    UpdatePasswordPayload,
    UpdateUserPayload,
    UpsertRankPayload,
)
from .views import (
    add_coffee_rating_view,
    delete_coffee_rating_view,
    get_all_coffee_ratings_view,
    get_coffee_ratings_view,
    get_coffees_ranked_view,
    get_highest_ranked_coffee_view,
    get_highest_rated_cafe_coffee_view,
    get_saved_cafe_coffees_view,
    get_saved_coffees_view,
    get_user_view,
    remove_coffee_from_ranking_view,
    save_cafe_coffee_view,
    save_coffee_view,
    trigger_coffee_ranking_view,
    unsave_cafe_coffee_view,
    unsave_coffee_view,
    update_coffee_rating_view,
    update_password_view,
    update_user_view,
    upsert_coffee_rank_view,
)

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


@router.post("/cafe-coffees/{cafe_coffee_id}/ratings")
async def add_coffee_rating(
    request: Request, payload: AddCoffeeRating, cafe_coffee_id: int = Path(...)
):
    return await add_coffee_rating_view(
        payload=payload, cafe_coffee_id=cafe_coffee_id, user_id=request.state.user
    )


@router.get("/cafe-coffees/{cafe_coffee_id}/ratings")
async def get_coffee_ratings(request: Request, cafe_coffee_id: int = Path(...)):
    return await get_coffee_ratings_view(
        cafe_coffee_id=cafe_coffee_id, user_id=request.state.user
    )


@router.post("/cafe-coffees/{cafe_coffee_id}/saves")
async def save_cafe_coffee(request: Request, cafe_coffee_id: int = Path(...)):
    return await save_cafe_coffee_view(
        cafe_coffee_id=cafe_coffee_id, user_id=request.state.user
    )


@router.delete("/cafe-coffees/{cafe_coffee_id}/saves")
async def unsave_cafe_coffee(request: Request, cafe_coffee_id: int = Path(...)):
    return await unsave_cafe_coffee_view(
        cafe_coffee_id=cafe_coffee_id, user_id=request.state.user
    )


@router.get("/cafe-coffees/saves")
async def get_saved_cafe_coffees(
    request: Request, search: str | None = Query(None, min_length=1)
):
    return await get_saved_cafe_coffees_view(user_id=request.state.user, search=search)


@router.get("/ratings")
async def get_all_coffee_ratings(
    request: Request, search: str | None = Query(None, min_length=1)
):
    return await get_all_coffee_ratings_view(user_id=request.state.user, search=search)


@router.get("/ratings/highest")
async def get_highest_rated_cafe_coffee(request: Request):
    return await get_highest_rated_cafe_coffee_view(user_id=request.state.user)


@router.patch("/ratings/{rating_id}")
async def update_coffee_rating(
    request: Request,
    payload: UpdateCoffeeRating,
    rating_id: int = Path(...),
):
    return await update_coffee_rating_view(
        payload=payload, rating_id=rating_id, user_id=request.state.user
    )


@router.delete("/ratings/{rating_id}")
async def delete_coffee_rating(request: Request, rating_id: int = Path(...)):
    return await delete_coffee_rating_view(
        rating_id=rating_id, user_id=request.state.user
    )


@router.post("/coffees/{coffee_id}/rank")
async def upsert_coffee_rank(
    request: Request,
    payload: UpsertRankPayload,
    bg_task: BackgroundTasks,
    coffee_id: int = Path(...),
):
    return await upsert_coffee_rank_view(
        payload=payload,
        coffee_id=coffee_id,
        user_id=request.state.user,
        bg_task=bg_task,
    )


@router.delete("/coffees/{coffee_id}/rank")
async def remove_coffee_from_ranking(
    request: Request, bg_task: BackgroundTasks, coffee_id: int = Path(...)
):
    return await remove_coffee_from_ranking_view(
        coffee_id=coffee_id, user_id=request.state.user, bg_task=bg_task
    )


@router.post("/coffees/{coffee_id}/saves")
async def save_coffee(request: Request, coffee_id: int = Path(...)):
    return await save_coffee_view(coffee_id=coffee_id, user_id=request.state.user)


@router.delete("/coffees/{coffee_id}/saves")
async def unsave_coffee(request: Request, coffee_id: int = Path(...)):
    return await unsave_coffee_view(coffee_id=coffee_id, user_id=request.state.user)


@router.get("/coffees/saves")
async def get_saved_coffees(
    request: Request, search: str | None = Query(None, min_length=1)
):
    return await get_saved_coffees_view(user_id=request.state.user, search=search)


@router.post("/coffees/rank")
async def trigger_coffee_ranking(request: Request):
    return await trigger_coffee_ranking_view(user_id=request.state.user)


@router.get("/coffees/rank")
async def get_coffees_ranked(request: Request):
    return await get_coffees_ranked_view(user_id=request.state.user)


@router.get("/coffees/ranks/highest")
async def get_highest_ranked_coffee(request: Request):
    return await get_highest_ranked_coffee_view(user_id=request.state.user)
