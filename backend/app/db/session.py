"""Async engine and session factory."""

from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import get_settings
from app.db.base import Base

# Import models for metadata registration
import app.models  # noqa: F401

settings = get_settings()

# Build engine kwargs — Neon requires SSL
_engine_kwargs: dict = {
    "echo": settings.environment == "development",
    "pool_pre_ping": True,
}

# Neon serverless endpoints use SSL by default
if "neon.tech" in settings.database_url or settings.database_ssl:
    _engine_kwargs["connect_args"] = {"sslmode": "require"}

engine = create_async_engine(settings.database_url, **_engine_kwargs)
SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False, autoflush=False)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with SessionLocal() as session:
        yield session


async def init_db_schema() -> None:
    """Dev helper: create tables from models (use Alembic in production)."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
