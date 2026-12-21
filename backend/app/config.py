"""Application settings, loaded from environment variables / backend/.env."""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/mathquiz"
    frontend_url: str = "http://localhost:3000"
    environment: str = "development"
    auto_create_tables: bool = True

    clerk_jwks_url: str = ""
    clerk_issuer: str = ""

    llm_provider: str = ""
    openai_api_key: str = ""
    openai_model: str = "gpt-5.1"
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-sonnet-5"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash"

    generate_rate_limit: int = 15
    generate_rate_window_seconds: int = 60
    attempt_rate_limit: int = 30
    attempt_rate_window_seconds: int = 60

    @property
    def is_production(self) -> bool:
        return self.environment.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
