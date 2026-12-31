from collections import defaultdict

from models import (
    CafeCoffee,
    Coffee,
    UserCoffeeRank,
    UserCoffeeRating,
    UserSavedCafeCoffee,
    UserSavedCoffee,
)


async def _get_saved_coffee_ids(coffee_ids: set[int], user_id: int) -> set[int]:
    if not coffee_ids:
        return set()
    return set(
        await UserSavedCoffee.filter(
            user_id=user_id, coffee_id__in=coffee_ids
        ).values_list("coffee_id", flat=True)
    )


async def attach_user_data_to_cafe_coffee(
    cafe_coffees: list[CafeCoffee],
    user_id: int,
    include_coffee_data: bool = True,
    include_saved_cafe_coffee: bool = True,
) -> None:
    if not cafe_coffees:
        return

    cafe_coffee_ids = {cafe_coffee.id for cafe_coffee in cafe_coffees}

    saved_cafe_coffee_ids: set[int] = set()
    if include_saved_cafe_coffee:
        saved_cafe_coffee_ids = set(
            await UserSavedCafeCoffee.filter(
                user_id=user_id, cafe_coffee_id__in=cafe_coffee_ids
            ).values_list("cafe_coffee_id", flat=True)
        )

    ranks: dict[int, int] = {}
    saved_coffee_ids: set[int] = set()
    by_cafe_coffee, by_coffee = defaultdict(list), defaultdict(list)

    if include_coffee_data:
        coffee_ids = {cafe_coffee.coffee_id for cafe_coffee in cafe_coffees}
        ranks = dict(
            await UserCoffeeRank.filter(
                user_id=user_id, coffee_id__in=coffee_ids
            ).values_list("coffee_id", "rank")
        )
        saved_coffee_ids = await _get_saved_coffee_ids(coffee_ids, user_id)
        rows = await UserCoffeeRating.filter(
            user_id=user_id, cafe_coffee__coffee_id__in=coffee_ids
        ).values_list("cafe_coffee_id", "cafe_coffee__coffee_id", "rating")
        for cafe_coffee_id, coffee_id, rating in rows:
            by_cafe_coffee[cafe_coffee_id].append(rating)
            by_coffee[coffee_id].append(rating)
    else:
        rows = await UserCoffeeRating.filter(
            user_id=user_id, cafe_coffee_id__in=cafe_coffee_ids
        ).values_list("cafe_coffee_id", "rating")
        for cafe_coffee_id, rating in rows:
            by_cafe_coffee[cafe_coffee_id].append(rating)

    for cafe_coffee in cafe_coffees:
        if include_saved_cafe_coffee:
            cafe_coffee.is_saved = cafe_coffee.id in saved_cafe_coffee_ids
        if include_coffee_data:
            cafe_coffee.coffee.is_saved = cafe_coffee.coffee_id in saved_coffee_ids
            cafe_coffee.coffee.rank = ranks.get(cafe_coffee.coffee_id)
            if r := by_coffee.get(cafe_coffee.coffee_id):
                cafe_coffee.coffee.average_rating = sum(r) / len(r)
        if r := by_cafe_coffee.get(cafe_coffee.id):
            cafe_coffee.average_rating = sum(r) / len(r)
            cafe_coffee.total_ratings = len(r)


async def attach_user_data_to_ratings(
    ratings: list[UserCoffeeRating], user_id: int | None
) -> None:
    await attach_user_data_to_cafe_coffee([r.cafe_coffee for r in ratings], user_id)


async def attach_coffee_data_to_cafe_coffee(
    cafe_coffees: list[CafeCoffee], user_id: int
) -> None:
    if not cafe_coffees:
        return

    coffee_ids = {cafe_coffee.coffee_id for cafe_coffee in cafe_coffees}

    ranks = dict(
        await UserCoffeeRank.filter(
            user_id=user_id, coffee_id__in=coffee_ids
        ).values_list("coffee_id", "rank")
    )
    saved_coffee_ids = await _get_saved_coffee_ids(coffee_ids, user_id)

    by_coffee = defaultdict(list)
    rows = await UserCoffeeRating.filter(
        user_id=user_id, cafe_coffee__coffee_id__in=coffee_ids
    ).values_list("cafe_coffee__coffee_id", "rating")

    for coffee_id, rating in rows:
        by_coffee[coffee_id].append(rating)

    for cafe_coffee in cafe_coffees:
        cafe_coffee.coffee.is_saved = cafe_coffee.coffee_id in saved_coffee_ids
        cafe_coffee.coffee.rank = ranks.get(cafe_coffee.coffee_id)
        if r := by_coffee.get(cafe_coffee.coffee_id):
            cafe_coffee.coffee.average_rating = sum(r) / len(r)


async def attach_user_data_to_coffees(
    coffees: list[Coffee], user_id: int, include_saved: bool = True
) -> None:
    if not coffees:
        return

    coffee_ids = {coffee.id for coffee in coffees}
    saved_coffee_ids = (
        await _get_saved_coffee_ids(coffee_ids, user_id) if include_saved else set()
    )

    by_coffee = defaultdict(list)
    rows = await UserCoffeeRating.filter(
        user_id=user_id, cafe_coffee__coffee_id__in=coffee_ids
    ).values_list("cafe_coffee__coffee_id", "rating")

    for coffee_id, rating in rows:
        by_coffee[coffee_id].append(rating)

    for coffee in coffees:
        if include_saved:
            coffee.is_saved = coffee.id in saved_coffee_ids
        if r := by_coffee.get(coffee.id):
            coffee.average_rating = sum(r) / len(r)
