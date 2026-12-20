"""One error type + handlers, so every error response has the shape { "error": "..." }."""
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app import logger


class ApiError(Exception):
    def __init__(self, status_code: int, error: str, detail: str | None = None, headers: dict | None = None):
        self.status_code = status_code
        self.error = error
        self.detail = detail
        self.headers = headers


def _body(error: str, detail: str | None = None) -> dict:
    return {"error": error, **({"detail": detail} if detail else {})}


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def api_error(_: Request, exc: ApiError):
        return JSONResponse(_body(exc.error, exc.detail), status_code=exc.status_code, headers=exc.headers)

    @app.exception_handler(HTTPException)
    async def http_error(_: Request, exc: HTTPException):
        return JSONResponse(_body(str(exc.detail)), status_code=exc.status_code, headers=getattr(exc, "headers", None))

    @app.exception_handler(RequestValidationError)
    async def validation_error(_: Request, exc: RequestValidationError):
        errors = exc.errors()
        first = errors[0] if errors else {}
        where = ".".join(str(p) for p in first.get("loc", []) if p != "body")
        message = f"Invalid request: {where}: {first.get('msg', 'invalid value')}" if where else "Invalid request."
        return JSONResponse(
            {"error": message, "details": [{"field": ".".join(str(p) for p in e["loc"]), "message": e["msg"]} for e in errors[:10]]},
            status_code=422,
        )

    @app.exception_handler(Exception)
    async def unhandled(_: Request, exc: Exception):
        logger.error("unhandled exception", error=repr(exc))
        return JSONResponse(_body("Internal server error."), status_code=500)
