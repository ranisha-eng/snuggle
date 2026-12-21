"""The logged-in user's own account."""

from fastapi import APIRouter, Depends

from app.models import User
from app.schemas import AccountResponse
from app.security import get_current_user

router = APIRouter(prefix="/account", tags=["account"])


@router.get("", response_model=AccountResponse)
def view_account(user: User = Depends(get_current_user)):
    return user
