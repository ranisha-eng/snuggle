"""The shape of requests and responses."""

from typing import Annotated

from pydantic import AfterValidator, BaseModel, EmailStr, StringConstraints

# Lower case, so Sam@Example.com and sam@example.com are the same account.
Email = Annotated[EmailStr, AfterValidator(str.lower)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
NewPassword = Annotated[str, StringConstraints(min_length=8, max_length=128)]


class SignupRequest(BaseModel):
    name: Name
    email: Email
    password: NewPassword


class LoginRequest(BaseModel):
    email: Email
    password: Annotated[str, StringConstraints(min_length=1, max_length=128)]


class ForgotPasswordRequest(BaseModel):
    email: Email


class ResetPasswordRequest(BaseModel):
    token: Annotated[str, StringConstraints(max_length=200)]
    password: NewPassword


class AccountResponse(BaseModel):
    """What the frontend may know about a user. Never add the password hash."""

    id: int
    name: str
    email: str
