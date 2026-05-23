"""Application configuration (12-factor)."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_ENV_FILE = Path(".env")
if not _ENV_FILE.is_file():
    _ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_ENV_FILE if _ENV_FILE.is_file() else None,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "SHER API"
    environment: str = "development"
    database_url: str = "postgresql+psycopg_async://sher_admin:change_me@localhost:5432/sher_police"
    database_ssl: bool = False
    jwt_secret_key: str = "change_me_jwt_min_32_chars_random_string_here"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 480
    refresh_token_expire_days: int = 7
    audit_hmac_secret: str = "change_me_audit_hmac_min_32_chars"
    mfa_encryption_key: str = "change_me_mfa_aes_32_bytes_exactly_"
    login_max_failed_attempts: int = 5
    login_lockout_minutes: int = 15
    mfa_required_min_rank_level: int = 6
    rate_limit_login_per_minute: int = 10
    rate_limit_ai_per_minute: int = 10
    rate_limit_default_per_minute: int = 100
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    redis_url: str = "redis://:change_me@localhost:6379/0"
    qdrant_url: str = "http://localhost:6333"
    qdrant_api_key: str | None = None
    groq_api_key: str | None = None
    ollama_host: str = "http://localhost:11434"
    minio_endpoint: str = "http://localhost:9000"
    minio_root_user: str = "sher_minio"
    minio_root_password: str = "change_me"
    minio_bucket: str = "sher-documents"
    minio_secure: bool = False

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
