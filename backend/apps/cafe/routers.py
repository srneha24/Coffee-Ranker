from conf.permissions import IsAppUser
from fastapi import APIRouter, Depends, Path, Request

router = APIRouter(
    prefix="/cafes",
    tags=["cafes"],
    responses={404: {"description": "Not found"}},
    dependencies=[
        Depends(IsAppUser()),
    ],
)


@router.get("/cafes")
async def get_cafes(_request: Request):
    pass


@router.get("/cafes/{cafe_id}")
async def get_cafe(_request: Request, cafe_id: int = Path(...)):
    pass


@router.get("/coffees")
async def get_coffees(_request: Request):
    pass


@router.get("/coffees/{coffee_id}")
async def get_coffee(_request: Request, coffee_id: int = Path(...)):
    pass
