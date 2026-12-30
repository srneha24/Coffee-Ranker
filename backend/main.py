from contextlib import asynccontextmanager

from apps.admin.routers import router as admin_router
from apps.auth.routers import router as auth_router
from apps.cafe.routers import auth_level_router as cafe_auth_level_router
from apps.cafe.routers import router as cafe_router
from apps.user.routers import router as user_router
from conf.database import register_orm
from conf.excpetion_handlers import exception_handlers
from conf.middlewares import AuthenticationMiddleware
from conf.settings import ADMIN_PANEL_URL
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware import Middleware
from utils.log import Log


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with register_orm(app):
        Log.info("Database Connected")
        yield
        Log.info("Closing Database Connection")


middlewares = [
    Middleware(
        CORSMiddleware,
        allow_origins=[ADMIN_PANEL_URL],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    ),
    Middleware(AuthenticationMiddleware),
]


app = FastAPI(
    title="Coffee Ranker API",
    lifespan=lifespan,
    exception_handlers=exception_handlers,
    middleware=middlewares,
)

app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(cafe_auth_level_router)
app.include_router(cafe_router)
app.include_router(user_router)


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok"}
