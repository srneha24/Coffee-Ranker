from datetime import UTC, datetime

from models import UserCoffeeRank
from tortoise.transactions import in_transaction
from utils.log import Log


def rank_entry(rank: int) -> dict:
    return {"rank": rank, "created_at": datetime.now(UTC).isoformat()}


async def rerank_coffees(user_id: int, created_coffee_rank_id: int | None = None):
    """Compact ranks to 1..N, placing the changed rank at its requested position."""
    async with in_transaction():
        ranks = await (
            UserCoffeeRank.filter(user_id=user_id)
            .order_by("rank", "updated_at")
            .select_for_update()
        )
        moved = next((r for r in ranks if r.id == created_coffee_rank_id), None)
        ordered = [r for r in ranks if r is not moved]
        if moved:
            ordered.insert(min(moved.rank, len(ordered) + 1) - 1, moved)

        now = datetime.now(UTC)
        changed = []
        for pos, r in enumerate(ordered, 1):
            if r.rank != pos:
                r.rank = pos
                r.history = [*r.history, rank_entry(pos)]
                r.updated_at = now  # auto_now doesn't fire on bulk_update
                changed.append(r)
        if changed:
            await UserCoffeeRank.bulk_update(
                changed, fields=["rank", "history", "updated_at"]
            )

    Log.info("Reranking Complete")
