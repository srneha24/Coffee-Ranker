from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPBearer
from utils.log import Log

bearer_scheme = HTTPBearer(auto_error=False)


class IsAuthenticated:
    """Permission Class For Authencation of Users"""

    async def __call__(self, request: Request, _=Depends(bearer_scheme)):  # noqa: B008
        if not request.state.is_authenticated:
            Log.warning(message=f"Authentication Failed | path: {request.url.path}")
            raise HTTPException(
                detail="Authentication Failed! Invalid Credentials!", status_code=401
            )


class IsAppUser(IsAuthenticated):
    async def __call__(self, request: Request, _=Depends(bearer_scheme)):  # noqa: B008
        await super().__call__(request, _)

        if request.state.is_admin:
            Log.warning(message=f"Admin Access Denied | path: {request.url.path}")
            raise HTTPException(
                detail="Access Denied! Admins are not allowed to access this resource.",
                status_code=403,
            )


class IsAdmin(IsAuthenticated):
    async def __call__(self, request: Request, _=Depends(bearer_scheme)):  # noqa: B008
        await super().__call__(request, _)

        if not request.state.is_admin:
            Log.warning(message=f"Access Denied | path: {request.url.path}")
            raise HTTPException(detail="Access Denied!", status_code=403)
