from fastapi import FastAPI

from app.config import Settings, settings


def create_app(settings: Settings) -> FastAPI:
    app = FastAPI(title="Snuggle API")

    @app.get("/health")
    def health():
        return {"status": "ok"}

    if settings.app_env == "test":
        from app import test_support

        app.include_router(test_support.router)

    return app


app = create_app(settings)
