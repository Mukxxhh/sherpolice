"""Pydantic schemas — auth & users."""

from __future__ import annotations

from uuid import UUID

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    badge_number: str = Field(min_length=1, max_length=20)
    password: str = Field(min_length=1, max_length=128)
    station_id: str | None = Field(default=None, description="Optional preferred station at login")


class LoginResponse(BaseModel):
    access_token: str | None = None
    token_type: str = "bearer"
    expires_in: int | None = None
    mfa_required: bool = False
    mfa_challenge_token: str | None = None


class MfaVerifyRequest(BaseModel):
    mfa_challenge_token: str
    code: str = Field(min_length=6, max_length=8)


class MfaSetupResponse(BaseModel):
    secret: str
    provisioning_uri: str
    message: str = "Scan with Google Authenticator / Aegis, then confirm with a code."


class MfaEnableRequest(BaseModel):
    code: str = Field(min_length=6, max_length=8)


class MfaDisableRequest(BaseModel):
    password: str
    code: str = Field(min_length=6, max_length=8)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class UserOut(BaseModel):
    id: UUID
    badge_number: str
    full_name: str
    rank: str
    rank_level: int
    station_id: UUID | None
    assistant_name: str | None
    preferred_language: str
    mfa_enabled: bool
    force_password_change: bool = False

    model_config = {"from_attributes": True}


class MeResponse(BaseModel):
    user: UserOut
    advisory: str = "Advisory only — IO/SHO is legally responsible for all decisions."
