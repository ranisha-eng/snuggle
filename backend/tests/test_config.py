import pytest

from app.config import load_settings


def test_defaults_are_for_development():
    settings = load_settings({})
    assert settings.app_env == "dev"
    assert settings.database_url == "sqlite:///./snuggle.db"
    assert settings.cors_origins == ["http://localhost:5173"]


def test_several_origins_are_split():
    settings = load_settings({"CORS_ORIGINS": "http://a.test, http://b.test"})
    assert settings.cors_origins == ["http://a.test", "http://b.test"]


def test_unknown_app_env_is_refused():
    with pytest.raises(ValueError, match="APP_ENV"):
        load_settings({"APP_ENV": "production"})


@pytest.mark.parametrize("key", [None, "", "change-me"])
def test_prod_needs_a_real_secret_key(key):
    env = {"APP_ENV": "prod"}
    if key is not None:
        env["SECRET_KEY"] = key
    with pytest.raises(ValueError, match="SECRET_KEY"):
        load_settings(env)


def test_prod_starts_with_a_secret_key():
    settings = load_settings({"APP_ENV": "prod", "SECRET_KEY": "a-long-random-value"})
    assert settings.secret_key == "a-long-random-value"
