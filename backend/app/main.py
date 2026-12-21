from fastapi import FastAPI

from app.config import Settings, settings
from app.errors import add_error_handlers
from app.routers import account, auth, pets


def create_app(settings: Settings) -> FastAPI:
    app = FastAPI(title="Snuggle API")
    add_error_handlers(app)

    @app.get("/health")
    def health():
        return {"status": "ok"}

    app.include_router(auth.router)
    app.include_router(account.router)
    app.include_router(pets.router)

    if settings.app_env == "test":
        from app import test_support

        app.include_router(test_support.router)

    return app


app = create_app(settings)
