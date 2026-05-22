"""ORM models — SHER (PostgreSQL). Import side effects register metadata on Base."""

from __future__ import annotations

import uuid
from datetime import date, datetime, time
from decimal import Decimal
from typing import Any, Optional

from sqlalchemy import (
    BigInteger,
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    Time,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, INET, JSONB, UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Commissionerate(Base):
    __tablename__ = "commissionerates"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    headquarters: Mapped[Optional[str]] = mapped_column(String(200))
    cp_rank: Mapped[str] = mapped_column(String(20), default="IG")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Range(Base):
    __tablename__ = "ranges"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    commissionerate_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("commissionerates.id"))
    ig_name: Mapped[Optional[str]] = mapped_column(String(200))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class District(Base):
    __tablename__ = "districts"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    range_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("ranges.id"))
    headquarters: Mapped[Optional[str]] = mapped_column(String(200))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Station(Base):
    __tablename__ = "stations"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    district_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("districts.id"), nullable=False)
    commissionerate_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("commissionerates.id"))
    station_type: Mapped[str] = mapped_column(String(30), default="regular")
    address: Mapped[Optional[str]] = mapped_column(Text)
    phone: Mapped[Optional[str]] = mapped_column(String(20))
    latitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 8))
    longitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(11, 8))
    jurisdiction_geojson: Mapped[Optional[dict[str, Any]]] = mapped_column(JSONB)
    population: Mapped[Optional[int]] = mapped_column(Integer)
    area_sq_km: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2))
    cctv_count: Mapped[int] = mapped_column(Integer, default=0)
    last_patrol_log_date: Mapped[Optional[date]] = mapped_column(Date)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class User(Base):
    __tablename__ = "users"
    __table_args__ = (UniqueConstraint("badge_number", name="uq_users_badge"),)

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    badge_number: Mapped[str] = mapped_column(String(20), nullable=False)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    rank: Mapped[str] = mapped_column(String(20), nullable=False)
    rank_level: Mapped[int] = mapped_column(Integer, nullable=False)
    station_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"))
    district_ids: Mapped[list[uuid.UUID] | None] = mapped_column(ARRAY(PGUUID(as_uuid=True)), nullable=True)
    commissionerate_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("commissionerates.id"))
    email: Mapped[Optional[str]] = mapped_column(String(200), unique=True)
    phone: Mapped[Optional[str]] = mapped_column(String(15))
    hashed_password: Mapped[str] = mapped_column(Text, nullable=False)
    mfa_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    mfa_secret: Mapped[Optional[str]] = mapped_column(Text)
    assistant_name: Mapped[Optional[str]] = mapped_column(String(100))
    preferred_language: Mapped[str] = mapped_column(String(5), default="te")
    ui_mode: Mapped[str] = mapped_column(String(5), default="3d")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    last_login: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    failed_login_attempts: Mapped[int] = mapped_column(Integer, default=0)
    locked_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    force_password_change: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class Beat(Base):
    __tablename__ = "beats"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    beat_number: Mapped[str] = mapped_column(String(20), nullable=False)
    name: Mapped[Optional[str]] = mapped_column(String(200))
    assigned_hc_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    area_description: Mapped[Optional[str]] = mapped_column(Text)
    beat_geojson: Mapped[Optional[dict[str, Any]]] = mapped_column(JSONB)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class LawSection(Base):
    __tablename__ = "law_sections"
    __table_args__ = (UniqueConstraint("law_type", "section_number", name="uq_law_section"),)

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    law_type: Mapped[str] = mapped_column(String(15), nullable=False)
    section_number: Mapped[str] = mapped_column(String(20), nullable=False)
    section_name: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[Optional[str]] = mapped_column(String(50))
    severity_score: Mapped[Optional[int]] = mapped_column(Integer)
    is_cognizable: Mapped[bool] = mapped_column(Boolean, default=True)
    is_bailable: Mapped[bool] = mapped_column(Boolean, default=False)
    is_compoundable: Mapped[bool] = mapped_column(Boolean, default=False)
    min_punishment_years: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 1))
    max_punishment_years: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 1))
    is_death_penalty: Mapped[bool] = mapped_column(Boolean, default=False)
    is_life_imprisonment: Mapped[bool] = mapped_column(Boolean, default=False)
    bns_equivalent: Mapped[Optional[str]] = mapped_column(String(20))
    ipc_equivalent: Mapped[Optional[str]] = mapped_column(String(20))
    bnss_procedure_ref: Mapped[Optional[str]] = mapped_column(String(20))
    charge_sheet_days: Mapped[Optional[int]] = mapped_column(Integer)
    remand_max_days: Mapped[Optional[int]] = mapped_column(Integer)
    applicable_from: Mapped[Optional[date]] = mapped_column(Date)
    keywords: Mapped[Optional[list[str]]] = mapped_column(ARRAY(Text))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Playbook(Base):
    __tablename__ = "playbooks"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    applicable_sections: Mapped[Optional[list[str]]] = mapped_column(ARRAY(Text))
    steps: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)
    law_references: Mapped[Optional[list[str]]] = mapped_column(ARRAY(Text))
    version: Mapped[str] = mapped_column(String(10), default="1.0")
    last_verified_date: Mapped[Optional[date]] = mapped_column(Date)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Person(Base):
    __tablename__ = "persons"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    full_name: Mapped[str] = mapped_column(Text, nullable=False)
    aliases: Mapped[Optional[list[str]]] = mapped_column(ARRAY(Text), server_default=text("'{}'::text[]"))
    date_of_birth: Mapped[Optional[date]] = mapped_column(Date)
    age_approx: Mapped[Optional[int]] = mapped_column(Integer)
    gender: Mapped[Optional[str]] = mapped_column(String(10))
    photo_path: Mapped[Optional[str]] = mapped_column(Text)
    address: Mapped[Optional[str]] = mapped_column(Text)
    district: Mapped[Optional[str]] = mapped_column(String(100))
    state: Mapped[str] = mapped_column(String(100), default="Andhra Pradesh")
    nationality: Mapped[str] = mapped_column(String(50), default="Indian")
    occupation: Mapped[Optional[str]] = mapped_column(Text)
    father_name: Mapped[Optional[str]] = mapped_column(Text)
    mother_name: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class PersonIdentifier(Base):
    __tablename__ = "person_identifiers"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    person_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("persons.id"), nullable=False)
    identifier_type: Mapped[str] = mapped_column(String(30), nullable=False)
    identifier_value: Mapped[str] = mapped_column(Text, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Case(Base):
    __tablename__ = "cases"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    fir_number: Mapped[Optional[str]] = mapped_column(String(50))
    case_number: Mapped[Optional[str]] = mapped_column(String(50), unique=True)
    fir_origin_station_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"))
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    transfer_history: Mapped[list[Any]] = mapped_column(JSONB, nullable=False, server_default=text("'[]'::jsonb"))
    title: Mapped[str] = mapped_column(Text, nullable=False)
    incident_date: Mapped[date] = mapped_column(Date, nullable=False)
    incident_time: Mapped[Optional[time]] = mapped_column(Time)
    reported_date: Mapped[date] = mapped_column(Date, server_default=func.current_date())
    law_applicable: Mapped[str] = mapped_column(String(5), default="BNS")
    sections_charged: Mapped[Optional[list[str]]] = mapped_column(ARRAY(Text))
    category: Mapped[Optional[str]] = mapped_column(String(50))
    priority_score: Mapped[int] = mapped_column(Integer, default=0)
    priority_level: Mapped[str] = mapped_column(String(20), default="low")
    status: Mapped[str] = mapped_column(String(50), default="registered")
    location: Mapped[Optional[str]] = mapped_column(Text)
    latitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 8))
    longitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(11, 8))
    beat_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("beats.id"))
    victim_count: Mapped[int] = mapped_column(Integer, default=1)
    victim_vulnerability_max: Mapped[int] = mapped_column(Integer, default=30)
    assigned_io_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    is_pocso: Mapped[bool] = mapped_column(Boolean, default=False)
    is_ndps: Mapped[bool] = mapped_column(Boolean, default=False)
    is_cybercrime: Mapped[bool] = mapped_column(Boolean, default=False)
    is_sc_st_act: Mapped[bool] = mapped_column(Boolean, default=False)
    is_uapa: Mapped[bool] = mapped_column(Boolean, default=False)
    trafficking_risk_score: Mapped[int] = mapped_column(Integer, default=0)
    charge_sheet_deadline: Mapped[Optional[date]] = mapped_column(Date)
    charge_sheet_status: Mapped[str] = mapped_column(String(20), default="not_prepared")
    charge_sheet_draft_text: Mapped[Optional[str]] = mapped_column(Text)
    status_history: Mapped[list[Any]] = mapped_column(JSONB, nullable=False, server_default=text("'[]'::jsonb"))
    ai_summary: Mapped[Optional[str]] = mapped_column(Text)
    ai_highlights: Mapped[Optional[dict[str, Any]]] = mapped_column(JSONB)
    mo_fingerprint: Mapped[Optional[str]] = mapped_column(Text)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class CasePerson(Base):
    __tablename__ = "case_persons"
    __table_args__ = (UniqueConstraint("case_id", "person_id", "role", name="uq_case_person_role"),)

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    case_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"), nullable=False)
    person_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("persons.id"), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    bail_status: Mapped[Optional[str]] = mapped_column(String(20))
    bail_date: Mapped[Optional[date]] = mapped_column(Date)
    custody_since: Mapped[Optional[date]] = mapped_column(Date)
    is_juvenile: Mapped[bool] = mapped_column(Boolean, default=False)
    vulnerability_category: Mapped[Optional[str]] = mapped_column(String(30))
    is_redacted: Mapped[bool] = mapped_column(Boolean, default=False)
    notes: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"))
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    original_filename: Mapped[str] = mapped_column(Text, nullable=False)
    file_type: Mapped[Optional[str]] = mapped_column(String(20))
    mime_type: Mapped[Optional[str]] = mapped_column(String(100))
    storage_path: Mapped[str] = mapped_column(Text, nullable=False)
    file_size_bytes: Mapped[Optional[int]] = mapped_column(Integer)
    sha256_hash: Mapped[str] = mapped_column(Text, nullable=False)
    document_category: Mapped[Optional[str]] = mapped_column(String(50))
    extracted_text: Mapped[Optional[str]] = mapped_column(Text)
    extracted_fields: Mapped[Optional[dict[str, Any]]] = mapped_column(JSONB)
    ocr_confidence: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))
    ocr_language: Mapped[Optional[str]] = mapped_column(String(5))
    is_embedded: Mapped[bool] = mapped_column(Boolean, default=False)
    embedding_ids: Mapped[Optional[list[Any]]] = mapped_column(JSONB)
    is_encrypted: Mapped[bool] = mapped_column(Boolean, default=True)
    encryption_key_id: Mapped[Optional[str]] = mapped_column(Text)
    data_classification: Mapped[str] = mapped_column(String(15), default="SECRET")
    uploaded_by: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    processing_status: Mapped[str] = mapped_column(String(20), default="pending")
    processing_error: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AuditLog(Base):
    __tablename__ = "audit_log"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True))
    user_badge: Mapped[Optional[str]] = mapped_column(String(20))
    user_rank: Mapped[Optional[str]] = mapped_column(String(20))
    user_rank_level: Mapped[Optional[int]] = mapped_column(Integer)
    station_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True))
    action: Mapped[str] = mapped_column(String(100), nullable=False)
    resource_type: Mapped[Optional[str]] = mapped_column(String(50))
    resource_id: Mapped[Optional[str]] = mapped_column(Text)
    ip_address: Mapped[Optional[str]] = mapped_column(INET)
    user_agent: Mapped[Optional[str]] = mapped_column(Text)
    request_hash: Mapped[Optional[str]] = mapped_column(Text)
    response_status: Mapped[Optional[int]] = mapped_column(Integer)
    hmac_signature: Mapped[str] = mapped_column(Text, nullable=False)


class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"))
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    task_type: Mapped[Optional[str]] = mapped_column(String(30))
    source: Mapped[str] = mapped_column(String(20), default="manual")
    assigned_to_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    assigned_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
    due_time: Mapped[Optional[time]] = mapped_column(Time)
    priority: Mapped[str] = mapped_column(String(20), default="medium")
    status: Mapped[str] = mapped_column(String(20), default="open")
    ai_recommendation: Mapped[Optional[str]] = mapped_column(Text)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    completed_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    completion_notes: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    alert_type: Mapped[str] = mapped_column(String(50), nullable=False)
    severity: Mapped[str] = mapped_column(String(20), default="medium")
    title: Mapped[str] = mapped_column(Text, nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"))
    person_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("persons.id"))
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    read_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    read_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    auto_created: Mapped[bool] = mapped_column(Boolean, default=True)
    expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class GdEntry(Base):
    __tablename__ = "gd_entries"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    gd_number: Mapped[str] = mapped_column(String(30), nullable=False)
    entry_date: Mapped[date] = mapped_column(Date, server_default=func.current_date())
    entry_time: Mapped[Optional[time]] = mapped_column(Time)
    entry_type: Mapped[Optional[str]] = mapped_column(String(30))
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    entered_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"))
    fir_registered: Mapped[bool] = mapped_column(Boolean, default=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class FirAcknowledgment(Base):
    __tablename__ = "fir_acknowledgments"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    case_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"), nullable=False)
    fir_number: Mapped[str] = mapped_column(String(50), nullable=False)
    complainant_name: Mapped[Optional[str]] = mapped_column(Text)
    complainant_phone: Mapped[Optional[str]] = mapped_column(String(15))
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    issued_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    sms_sent: Mapped[bool] = mapped_column(Boolean, default=False)
    physical_copy_given: Mapped[bool] = mapped_column(Boolean, default=False)


class Warrant(Base):
    __tablename__ = "warrants"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"))
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    warrant_type: Mapped[Optional[str]] = mapped_column(String(30))
    warrant_number: Mapped[Optional[str]] = mapped_column(String(50))
    issued_by_court: Mapped[Optional[str]] = mapped_column(Text)
    issued_date: Mapped[Optional[date]] = mapped_column(Date)
    accused_name: Mapped[Optional[str]] = mapped_column(Text)
    person_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("persons.id"))
    status: Mapped[str] = mapped_column(String(30), default="pending")
    assigned_to_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    execution_deadline: Mapped[Optional[date]] = mapped_column(Date)
    draft_status: Mapped[str] = mapped_column(String(20), default="not_drafted")
    notes: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class CourtDate(Base):
    __tablename__ = "court_dates"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"))
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    court_name: Mapped[Optional[str]] = mapped_column(Text)
    court_type: Mapped[Optional[str]] = mapped_column(String(30))
    hearing_date: Mapped[date] = mapped_column(Date, nullable=False)
    hearing_time: Mapped[Optional[time]] = mapped_column(Time)
    purpose: Mapped[Optional[str]] = mapped_column(Text)
    io_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    status: Mapped[str] = mapped_column(String(20), default="upcoming")
    outcome: Mapped[Optional[str]] = mapped_column(Text)
    next_date: Mapped[Optional[date]] = mapped_column(Date)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class BailCondition(Base):
    __tablename__ = "bail_conditions"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"))
    person_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("persons.id"))
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    accused_name: Mapped[Optional[str]] = mapped_column(Text)
    bail_type: Mapped[str] = mapped_column(String(30), default="regular")
    conditions: Mapped[str] = mapped_column(Text, nullable=False)
    granted_date: Mapped[date] = mapped_column(Date, nullable=False)
    review_date: Mapped[Optional[date]] = mapped_column(Date)
    status: Mapped[str] = mapped_column(String(20), default="active")
    violation_notes: Mapped[Optional[str]] = mapped_column(Text)
    created_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Bolo(Base):
    __tablename__ = "bolos"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    person_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("persons.id"))
    subject_name: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    last_seen_location: Mapped[Optional[str]] = mapped_column(Text)
    alert_level: Mapped[str] = mapped_column(String(20), default="medium")
    status: Mapped[str] = mapped_column(String(20), default="active")
    issued_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class LockupEntry(Base):
    __tablename__ = "lockup_register"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"))
    person_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("persons.id"))
    detainee_name: Mapped[str] = mapped_column(Text, nullable=False)
    cell_number: Mapped[Optional[str]] = mapped_column(String(20))
    in_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    out_time: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    medical_flags: Mapped[Optional[str]] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="in_custody")
    entered_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    notes: Mapped[Optional[str]] = mapped_column(Text)


class InquestRecord(Base):
    __tablename__ = "inquest_records"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"))
    deceased_name: Mapped[str] = mapped_column(Text, nullable=False)
    inquest_date: Mapped[date] = mapped_column(Date, nullable=False)
    magistrate_name: Mapped[Optional[str]] = mapped_column(Text)
    place_of_death: Mapped[Optional[str]] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="scheduled")
    io_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    notes: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class MalkhanaItem(Base):
    __tablename__ = "malkhana_items"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"))
    item_description: Mapped[str] = mapped_column(Text, nullable=False)
    seized_date: Mapped[date] = mapped_column(Date, server_default=func.current_date())
    storage_location: Mapped[Optional[str]] = mapped_column(String(100))
    quantity: Mapped[Optional[str]] = mapped_column(String(50))
    status: Mapped[str] = mapped_column(String(20), default="in_custody")
    chain_notes: Mapped[Optional[str]] = mapped_column(Text)
    registered_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class CctvCamera(Base):
    __tablename__ = "cctv_cameras"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    camera_id: Mapped[str] = mapped_column(String(50), nullable=False)
    location_name: Mapped[Optional[str]] = mapped_column(Text)
    latitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 8))
    longitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(11, 8))
    status: Mapped[str] = mapped_column(String(20), default="active")
    last_seen_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class AccidentBlackspot(Base):
    __tablename__ = "accident_blackspots"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    location_name: Mapped[str] = mapped_column(Text, nullable=False)
    latitude: Mapped[Decimal] = mapped_column(Numeric(10, 8), nullable=False)
    longitude: Mapped[Decimal] = mapped_column(Numeric(11, 8), nullable=False)
    accident_count: Mapped[int] = mapped_column(Integer, default=0)
    severity: Mapped[str] = mapped_column(String(20), default="medium")
    notes: Mapped[Optional[str]] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class MediationCase(Base):
    __tablename__ = "mediation_cases"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"))
    parties_summary: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="open")
    scheduled_date: Mapped[Optional[date]] = mapped_column(Date)
    mediator_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    outcome: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class VictimCompensationClaim(Base):
    __tablename__ = "victim_compensation_claims"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    case_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"))
    victim_display: Mapped[str] = mapped_column(Text, nullable=False)
    amount_requested: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2))
    status: Mapped[str] = mapped_column(String(20), default="submitted")
    scheme_code: Mapped[Optional[str]] = mapped_column(String(30))
    notes: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class DailyCrimeReport(Base):
    __tablename__ = "daily_crime_reports"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    report_date: Mapped[date] = mapped_column(Date, nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    fir_registered: Mapped[int] = mapped_column(Integer, default=0)
    gd_entries: Mapped[int] = mapped_column(Integer, default=0)
    arrests: Mapped[int] = mapped_column(Integer, default=0)
    submitted_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class RemandHistory(Base):
    __tablename__ = "remand_history"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    case_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("cases.id"), nullable=False)
    station_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"), nullable=False)
    remand_date: Mapped[date] = mapped_column(Date, nullable=False)
    days_granted: Mapped[int] = mapped_column(Integer, default=0)
    court_name: Mapped[Optional[str]] = mapped_column(Text)
    magistrate_name: Mapped[Optional[str]] = mapped_column(Text)
    notes: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class DocumentTemplate(Base):
    __tablename__ = "document_templates"

    id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    station_id: Mapped[Optional[uuid.UUID]] = mapped_column(PGUUID(as_uuid=True), ForeignKey("stations.id"))
    code: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    body_template: Mapped[str] = mapped_column(Text, nullable=False)
    law_type: Mapped[Optional[str]] = mapped_column(String(10))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class SyncIdempotency(Base):
    __tablename__ = "sync_idempotency"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    officer_id: Mapped[uuid.UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    mutation_id: Mapped[str] = mapped_column(String(64), nullable=False)
    path: Mapped[str] = mapped_column(Text, nullable=False)
    processed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
