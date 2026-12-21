"""Gives every API error the same shape: code, message and fields."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException


class AppError(Exception):
    """Raise this in a route to send an error to the frontend."""

    def __init__(self, status: int, code: str, message: str, fields: dict[str, str] | None = None):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message
        self.fields = fields or {}


def error_response(status: int, code: str, message: str, fields=None, headers=None) -> JSONResponse:
    body = {"code": code, "message": message, "fields": fields or {}}
    return JSONResponse(body, status_code=status, headers=headers)


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def app_error(_request: Request, error: AppError):
        return error_response(error.status, error.code, error.message, error.fields)

    @app.exception_handler(RequestValidationError)
    async def invalid_input(_request: Request, error: RequestValidationError):
        # Never send back the input itself, because it may contain a password.
        fields = {str(item["loc"][-1]): item["msg"] for item in error.errors()}
        return error_response(422, "invalid_input", "Check the highlighted fields", fields)

    @app.exception_handler(HTTPException)
    async def http_error(_request: Request, error: HTTPException):
        return error_response(
            error.status_code, "http_error", str(error.detail), headers=error.headers
        )
