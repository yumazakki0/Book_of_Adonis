from fastapi import APIRouter, Depends

from server.api.dependencies import require_firebase_user
from server.integrations.firebase import FirebaseUser


router = APIRouter(prefix="/auth", tags=["authentication"])


@router.get("/me")
async def auth_me(user: FirebaseUser = Depends(require_firebase_user)) -> dict:
    return {
        "uid": user.uid,
        "email": user.email,
        "display_name": user.display_name,
        "email_verified": user.email_verified,
    }
