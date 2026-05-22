"""Settings schemas."""

from pydantic import BaseModel, Field


class AssistantNameUpdate(BaseModel):
    assistant_name: str = Field(min_length=1, max_length=100)


class LanguageUpdate(BaseModel):
    preferred_language: str = Field(pattern="^(te|en|hi)$")


class UiModeUpdate(BaseModel):
    ui_mode: str = Field(pattern="^(3d|2d)$")
