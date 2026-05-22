"""Import ORM modules so `Base.metadata` is populated."""

from app.models import tables  # noqa: F401

__all__ = ["tables"]
