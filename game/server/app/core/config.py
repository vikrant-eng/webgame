from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = "development"
    app_host: str = "0.0.0.0"
    app_port: int = 8000
    database_url: str = "postgresql+asyncpg://postgres:admin789@localhost:5433/webgame"
    redis_url: str = "redis://127.0.0.1:6379/0"
    client_origin: str = "http://127.0.0.1:5173"
    server_tick_rate: int = 20
    snapshot_rate: int = 12
    heartbeat_timeout_ms: int = 10000
    chat_rate_limit: int = 4
    max_message_length: int = 220


@lru_cache
def get_settings() -> Settings:
    return Settings()
