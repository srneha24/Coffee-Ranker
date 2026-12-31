from collections import defaultdict
from datetime import UTC, datetime

from apps.cafe.schemas import CoffeeResponse
from conf.responses import CustomJSONResponse
from fastapi import BackgroundTasks, HTTPException, Response
from models import (
    CafeCoffee,
    Coffee,
    UserCoffeeRank,
    UserCoffeeRating,
    UserSavedCafeCoffee,
    UserSavedCoffee,
)
from tortoise.exceptions import IntegrityError
from tortoise.expressions import Q
from tortoise.functions import Avg, Count
from tortoise.query_utils import Prefetch
from tortoise.transactions import in_transaction
from utils.attach_data import (
    attach_user_data_to_cafe_coffee,
    attach_user_data_to_coffees,
)
from utils.file_handler import get_file_url
from utils.json_actions import simplify_json

from ..rankers import rank_entry, rerank_coffees
from ..schemas import (
    AddCoffeeRating,
    CafeCoffeeRatingsListResponse,
    CafeNameRef,
    CoffeeNameRef,
    CoffeeRankSummary,
    HighestRankedCoffeeResponse,
    RankedCoffeeSummaryResponse,
    SavedCafeCoffeeSummaryResponse,
    SavedCafeGroupResponse,
    UpdateCoffeeRating,
    UpsertRankPayload,
    UserCafeCoffeeRatingSummaryResponse,
    UserCoffeeRatingResponse,
)


async def add_coffee_rating_view(
    payload: AddCoffeeRating, cafe_coffee_id: int, user_id: int
):
    cafe_coffee = await CafeCoffee.get_or_none(id=cafe_coffee_id).select_related("cafe")
    if not cafe_coffee:
        raise HTTPException(status_code=404, detail="Cafe coffee not found")

    if payload.branch not in cafe_coffee.cafe.branches:
        raise HTTPException(status_code=400, detail="Unknown branch")

    coffee_rating = await UserCoffeeRating.create(
        **payload.model_dump(exclude_none=True, exclude_unset=True),
        user_id=user_id,
        cafe_coffee=cafe_coffee,
    )
    return CustomJSONResponse(
        message="Coffee rating added successfully",
        content={"id": coffee_rating.id},
        status_code=201,
    )


async def get_coffee_ratings_view(cafe_coffee_id: int, user_id: int):
    if not await CafeCoffee.filter(id=cafe_coffee_id).exists():
        raise HTTPException(status_code=404, detail="Cafe coffee not found")

    ratings = await UserCoffeeRating.filter(
        cafe_coffee_id=cafe_coffee_id, user_id=user_id
    )
    response_payload = CafeCoffeeRatingsListResponse(
        user_coffee_ratings=[
            UserCoffeeRatingResponse.model_validate(rating) for rating in ratings
        ]
    )

    return CustomJSONResponse(
        message="Cafe coffee ratings retrieved successfully",
        content=simplify_json(response_payload.model_dump()),
    )


async def get_all_coffee_ratings_view(user_id: int, search: str | None):
    cafe_coffees = (
        CafeCoffee.filter(user_coffee_ratings__user_id=user_id)
        .distinct()
        .select_related("cafe", "coffee")
        .order_by("cafe_id", "name")
    )
    if search:
        cafe_coffees = cafe_coffees.filter(
            Q(cafe__name__icontains=search) | Q(coffee__name__icontains=search)
        )
    cafe_coffees = await cafe_coffees

    cafe_coffee_ids = [cafe_coffee.id for cafe_coffee in cafe_coffees]
    rating_totals = []
    if cafe_coffee_ids:
        rating_totals = await (
            UserCoffeeRating.filter(
                user_id=user_id, cafe_coffee_id__in=cafe_coffee_ids
            )
            .group_by("cafe_coffee_id")
            .annotate(average_rating=Avg("rating"), total_ratings=Count("id"))
            .values("cafe_coffee_id", "average_rating", "total_ratings")
        )
    rating_totals_by_cafe_coffee_id = {
        rating_total["cafe_coffee_id"]: rating_total for rating_total in rating_totals
    }
    cafe_coffees.sort(
        key=lambda cafe_coffee: (
            -rating_totals_by_cafe_coffee_id[cafe_coffee.id]["average_rating"],
            cafe_coffee.cafe_id,
            cafe_coffee.name,
        )
    )

    return CustomJSONResponse(
        message="Cafe coffee ratings retrieved successfully",
        content=[
            simplify_json(
                UserCafeCoffeeRatingSummaryResponse(
                    id=cafe_coffee.id,
                    name=cafe_coffee.name,
                    cafe=CafeNameRef(
                        id=cafe_coffee.cafe.id,
                        name=cafe_coffee.cafe.name,
                        created_at=cafe_coffee.cafe.created_at,
                        updated_at=cafe_coffee.cafe.updated_at,
                    ),
                    coffee=CoffeeNameRef(
                        id=cafe_coffee.coffee.id,
                        name=cafe_coffee.coffee.name,
                        created_at=cafe_coffee.coffee.created_at,
                        updated_at=cafe_coffee.coffee.updated_at,
                    ),
                    average_rating=rating_totals_by_cafe_coffee_id[
                        cafe_coffee.id
                    ]["average_rating"],
                    total_ratings=rating_totals_by_cafe_coffee_id[
                        cafe_coffee.id
                    ]["total_ratings"],
                    created_at=cafe_coffee.created_at,
                    updated_at=cafe_coffee.updated_at,
                ).model_dump()
            )
            for cafe_coffee in cafe_coffees
        ],
    )


async def update_coffee_rating_view(
    payload: UpdateCoffeeRating, rating_id: int, user_id: int
):
    coffee_rating = await UserCoffeeRating.get_or_none(
        id=rating_id, user_id=user_id
    ).select_related("cafe_coffee", "cafe_coffee__cafe")
    if not coffee_rating:
        raise HTTPException(status_code=404, detail="Rating not found")

    if payload.branch and payload.branch not in coffee_rating.cafe_coffee.cafe.branches:
        raise HTTPException(status_code=400, detail="Unknown branch")

    coffee_rating.update_from_dict(
        payload.model_dump(exclude_none=True, exclude_unset=True)
    )
    await coffee_rating.save()

    return CustomJSONResponse(
        message="Coffee rating updated successfully",
        content={"id": coffee_rating.id},
        status_code=200,
    )


async def delete_coffee_rating_view(rating_id: int, user_id: int):
    coffee_rating = await UserCoffeeRating.get_or_none(id=rating_id, user_id=user_id)
    if not coffee_rating:
        raise HTTPException(status_code=404, detail="Rating not found")

    await coffee_rating.delete()
    return Response(status_code=204)


async def get_highest_rated_cafe_coffee_view(user_id: int):
    coffee_ratings = await (
        UserCoffeeRating.filter(user_id=user_id)
        .group_by("cafe_coffee_id")
        .annotate(avg_rating=Avg("rating"), total=Count("id"))
        .order_by("-avg_rating", "-total")
        .limit(1)
        .values("cafe_coffee_id", "avg_rating", "total")
    )
    highest_rated = None
    if coffee_ratings:
        highest_rated = await (
            CafeCoffee.filter(id=coffee_ratings[0]["cafe_coffee_id"])
            .select_related("cafe", "coffee")
            .get()
        )

    if not highest_rated:
        raise HTTPException(status_code=404, detail="No coffee ratings found")

    return CustomJSONResponse(
        message="Cafe coffee ratings retrieved successfully",
        content=simplify_json(
            UserCafeCoffeeRatingSummaryResponse(
                id=highest_rated.id,
                name=highest_rated.name,
                cafe=CafeNameRef(
                    id=highest_rated.cafe.id,
                    name=highest_rated.cafe.name,
                    created_at=highest_rated.cafe.created_at,
                    updated_at=highest_rated.cafe.updated_at,
                ),
                coffee=CoffeeNameRef(
                    id=highest_rated.coffee.id,
                    name=highest_rated.coffee.name,
                    created_at=highest_rated.coffee.created_at,
                    updated_at=highest_rated.coffee.updated_at,
                ),
                average_rating=coffee_ratings[0]["avg_rating"],
                total_ratings=coffee_ratings[0]["total"],
                created_at=highest_rated.created_at,
                updated_at=highest_rated.updated_at,
            ).model_dump()
        ),
    )


async def save_cafe_coffee_view(cafe_coffee_id: int, user_id: int):
    if not await CafeCoffee.filter(id=cafe_coffee_id).exists():
        raise HTTPException(status_code=404, detail="Cafe coffee not found")
    try:
        await UserSavedCafeCoffee.create(cafe_coffee_id=cafe_coffee_id, user_id=user_id)
        return CustomJSONResponse(
            message="Cafe coffee successfully saved", content={}, status_code=201
        )
    except IntegrityError:
        raise HTTPException(status_code=400, detail="Cafe coffee is already saved")


async def unsave_cafe_coffee_view(cafe_coffee_id: int, user_id: int):
    saved_cafe_coffee = await UserSavedCafeCoffee.get_or_none(
        cafe_coffee_id=cafe_coffee_id, user_id=user_id
    )
    if not saved_cafe_coffee:
        raise HTTPException(status_code=404, detail="Saved cafe coffee not found")
    await saved_cafe_coffee.delete()
    return Response(status_code=204)


async def get_saved_cafe_coffees_view(user_id: int, search: str | None):
    cafe_coffees = (
        CafeCoffee.filter(user_saved_cafe_coffees__user_id=user_id)
        .select_related("cafe")
        .order_by("cafe__name", "name", "coffee__name")
    )

    if search:
        cafe_coffees = cafe_coffees.filter(
            Q(name__icontains=search)
            | Q(coffee__name__icontains=search)
            | Q(cafe__name__icontains=search)
        )

    cafe_coffees = await cafe_coffees

    await attach_user_data_to_cafe_coffee(
        cafe_coffees=cafe_coffees,
        user_id=user_id,
        include_coffee_data=False,
        include_saved_cafe_coffee=False,
    )

    cafes_by_id = {}
    for cafe_coffee in cafe_coffees:
        if cafe_coffee.cafe_id not in cafes_by_id:
            cafes_by_id[cafe_coffee.cafe_id] = (cafe_coffee.cafe, [])
        cafes_by_id[cafe_coffee.cafe_id][1].append(cafe_coffee)

    return CustomJSONResponse(
        message="Cafe coffees retrieved successfully",
        content=[
            simplify_json(
                SavedCafeGroupResponse(
                    id=cafe.id,
                    name=cafe.name,
                    cafe_coffees=[
                        SavedCafeCoffeeSummaryResponse(
                            id=cafe_coffee.id,
                            name=cafe_coffee.name,
                            average_rating=getattr(cafe_coffee, "average_rating", None),
                            created_at=cafe_coffee.created_at,
                            updated_at=cafe_coffee.updated_at,
                        )
                        for cafe_coffee in items
                    ],
                    created_at=cafe.created_at,
                    updated_at=cafe.updated_at,
                ).model_dump()
            )
            for cafe, items in cafes_by_id.values()
        ],
    )


async def upsert_coffee_rank_view(
    payload: UpsertRankPayload, coffee_id: int, user_id: int, bg_task: BackgroundTasks
):
    if not await Coffee.exists(id=coffee_id):
        raise HTTPException(status_code=404, detail="Coffee not found")

    existing = await UserCoffeeRank.get_or_none(coffee_id=coffee_id, user_id=user_id)
    total = await UserCoffeeRank.filter(user_id=user_id).count()
    max_rank = total + (0 if existing else 1)

    if payload.rank > max_rank:
        raise HTTPException(
            status_code=400, detail=f"Rank must be between 1 and {max_rank}"
        )
    rank = payload.rank

    if existing is None:
        coffee_rank = await UserCoffeeRank.create(
            user_id=user_id, coffee_id=coffee_id, rank=rank, history=[rank_entry(rank)]
        )
        created = True
    elif existing.rank != rank:
        existing.rank = rank
        existing.history = [*existing.history, rank_entry(rank)]
        await existing.save(update_fields=["rank", "history", "updated_at"])
        coffee_rank, created = existing, False
    else:
        return CustomJSONResponse(
            message="Coffee ranked successfully", content={}, status_code=200
        )

    bg_task.add_task(
        rerank_coffees, user_id=user_id, created_coffee_rank_id=coffee_rank.id
    )
    return CustomJSONResponse(
        message="Coffee ranked successfully",
        content={},
        status_code=201 if created else 200,
    )


async def remove_coffee_from_ranking_view(
    coffee_id: int, user_id: int, bg_task: BackgroundTasks
):
    coffee_rank = await UserCoffeeRank.get_or_none(coffee_id=coffee_id, user_id=user_id)
    if not coffee_rank:
        raise HTTPException(status_code=404, detail="Coffee rank not found")

    await coffee_rank.delete()
    bg_task.add_task(rerank_coffees, user_id=user_id)
    return Response(status_code=204)


async def trigger_coffee_ranking_view(user_id: int):
    async with in_transaction():
        existing = {
            user_coffee_rank.coffee_id: user_coffee_rank
            for user_coffee_rank in await UserCoffeeRank.filter(
                user_id=user_id
            ).select_for_update()
        }
        by_coffee = defaultdict(list)
        rows = await UserCoffeeRating.filter(user_id=user_id).values_list(
            "cafe_coffee__coffee_id", "rating"
        )
        for coffee_id, rating in rows:
            by_coffee[coffee_id].append(rating)
        avg = {c: sum(v) / len(v) for c, v in by_coffee.items()}

        pinned = sorted((existing[c].rank, c) for c in existing if c not in avg)
        rated = sorted(
            avg,
            key=lambda c: (
                -avg[c],
                existing[c].rank if c in existing else float("inf"),
                c,
            ),
        )

        n = len(rated) + len(pinned)
        slots: list[int | None] = [None] * n
        for rank, coffee_id in pinned:
            i = min(rank, n) - 1
            while slots[i] is not None:  # collision or clamped overflow: next free slot
                i = (i + 1) % n
            slots[i] = coffee_id

        rated_iter = iter(rated)
        ordered = [c if c is not None else next(rated_iter) for c in slots]

        now = datetime.now(UTC)
        to_create, to_update = [], []
        for pos, coffee_id in enumerate(ordered, 1):
            user_coffee_rank = existing.get(coffee_id)
            if user_coffee_rank is None:
                to_create.append(
                    UserCoffeeRank(
                        user_id=user_id,
                        coffee_id=coffee_id,
                        rank=pos,
                        history=[rank_entry(pos)],
                    )
                )
            elif user_coffee_rank.rank != pos:
                user_coffee_rank.rank = pos
                user_coffee_rank.history = [*user_coffee_rank.history, rank_entry(pos)]
                user_coffee_rank.updated_at = now
                to_update.append(user_coffee_rank)

        if to_create:
            await UserCoffeeRank.bulk_create(to_create)
        if to_update:
            await UserCoffeeRank.bulk_update(
                to_update, fields=["rank", "history", "updated_at"]
            )

    return CustomJSONResponse(message="Coffees ranked successfully", content={})


async def get_coffees_ranked_view(user_id: int):
    ranks = await (
        UserCoffeeRank.filter(user_id=user_id).select_related("coffee").order_by("rank")
    )
    await attach_user_data_to_coffees(
        [r.coffee for r in ranks], user_id, include_saved=False
    )

    content = []
    for rank in ranks:
        content.append(
            simplify_json(
                RankedCoffeeSummaryResponse(
                    id=rank.coffee.id,
                    name=rank.coffee.name,
                    average_rating=getattr(rank.coffee, "average_rating", None),
                    rank=CoffeeRankSummary(
                        value=rank.rank,
                        created_at=rank.created_at,
                        updated_at=rank.updated_at,
                        highest_rank=min(
                            [history["rank"] for history in rank.history],
                            default=rank.rank,
                        ),
                    ),
                    created_at=rank.coffee.created_at,
                    updated_at=rank.coffee.updated_at,
                ).model_dump()
            ),
        )

    return CustomJSONResponse(
        message="Ranked coffees retrieved successfully", content=content
    )


async def get_highest_ranked_coffee_view(user_id: int):
    top_rank = (
        await UserCoffeeRank.filter(user_id=user_id)
        .select_related("coffee")
        .order_by("rank")
        .first()
    )

    if not top_rank:
        raise HTTPException(status_code=404, detail="No ranked coffee found")

    highest_ranked = top_rank.coffee
    await attach_user_data_to_coffees(
        coffees=[highest_ranked], user_id=user_id, include_saved=False
    )
    return CustomJSONResponse(
        message="Top ranked coffee retrieved successfully",
        content=simplify_json(
            HighestRankedCoffeeResponse(
                id=highest_ranked.id,
                name=highest_ranked.name,
                description=highest_ranked.description,
                image_url=(
                    get_file_url(key=highest_ranked.image_id)
                    if highest_ranked.image_id
                    else None
                ),
                average_rating=getattr(highest_ranked, "average_rating", None),
                rank=top_rank.rank,
                created_at=highest_ranked.created_at,
                updated_at=highest_ranked.updated_at,
            ).model_dump()
        ),
    )


async def save_coffee_view(coffee_id: int, user_id: int):
    if not await Coffee.filter(id=coffee_id).exists():
        raise HTTPException(status_code=404, detail="Coffee not found")
    try:
        await UserSavedCoffee.create(coffee_id=coffee_id, user_id=user_id)
        return CustomJSONResponse(
            message="Coffee saved successfully", content={}, status_code=201
        )
    except IntegrityError:
        raise HTTPException(status_code=400, detail="Coffee is already saved")


async def unsave_coffee_view(coffee_id: int, user_id: int):
    saved_coffee = await UserSavedCoffee.get_or_none(
        coffee_id=coffee_id, user_id=user_id
    )
    if not saved_coffee:
        raise HTTPException(status_code=404, detail="Saved coffee not found")
    await saved_coffee.delete()
    return Response(status_code=204)


async def get_saved_coffees_view(user_id: int, search: str | None):
    coffees = (
        Coffee.filter(user_saved_coffees__user_id=user_id)
        .order_by("name")
        .prefetch_related(
            Prefetch(
                "user_coffee_ranks",
                queryset=UserCoffeeRank.filter(user_id=user_id),
                to_attr="user_rank",
            )
        )
        .annotate(
            average_rating=Avg(
                "cafe_coffees__user_coffee_ratings__rating",
                _filter=Q(cafe_coffees__user_coffee_ratings__user_id=user_id),
            )
        )
        .order_by("name")
    )

    if search:
        coffees = coffees.filter(name__icontains=search)

    coffees = await coffees

    results = []
    for coffee in coffees:
        coffee.rank = coffee.user_rank[0].rank if coffee.user_rank else None
        coffee.is_saved = True
        results.append(
            simplify_json(CoffeeResponse.model_validate(coffee).model_dump())
        )

    return CustomJSONResponse(
        message="Coffees retrieved successfully",
        content=results,
        status_code=200,
    )
