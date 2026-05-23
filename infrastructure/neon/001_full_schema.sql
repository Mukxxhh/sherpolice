-- ============================================================================
-- SHER — Andhra Pradesh Police Command Intelligence Platform
-- Full schema for Neon PostgreSQL (serverless)
-- Run this in Neon SQL Editor to bootstrap the database.
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- ORGANIZATIONAL HIERARCHY
-- ============================================================================

CREATE TABLE IF NOT EXISTS commissionerates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    headquarters VARCHAR(200),
    cp_rank VARCHAR(20) DEFAULT 'IG',
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS ranges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    commissionerate_id UUID REFERENCES commissionerates(id),
    ig_name VARCHAR(200),
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS districts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    range_id UUID REFERENCES ranges(id),
    headquarters VARCHAR(200),
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS stations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    district_id UUID NOT NULL REFERENCES districts(id),
    commissionerate_id UUID REFERENCES commissionerates(id),
    station_type VARCHAR(30) DEFAULT 'regular',
    address TEXT,
    phone VARCHAR(20),
    latitude NUMERIC(10, 8),
    longitude NUMERIC(11, 8),
    jurisdiction_geojson JSONB,
    population INTEGER,
    area_sq_km NUMERIC(10, 2),
    cctv_count INTEGER DEFAULT 0,
    last_patrol_log_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- USERS / AUTH
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    badge_number VARCHAR(20) NOT NULL,
    full_name VARCHAR(200) NOT NULL,
    rank VARCHAR(20) NOT NULL,
    rank_level INTEGER NOT NULL,
    station_id UUID REFERENCES stations(id),
    district_ids UUID[],
    commissionerate_id UUID REFERENCES commissionerates(id),
    email VARCHAR(200) UNIQUE,
    phone VARCHAR(15),
    hashed_password TEXT NOT NULL,
    mfa_enabled BOOLEAN DEFAULT FALSE,
    mfa_secret TEXT,
    assistant_name VARCHAR(100),
    preferred_language VARCHAR(5) DEFAULT 'en',
    ui_mode VARCHAR(5) DEFAULT '3d',
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMPTZ,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMPTZ,
    force_password_change BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT uq_users_badge UNIQUE (badge_number)
);

-- ============================================================================
-- BEATS
-- ============================================================================

CREATE TABLE IF NOT EXISTS beats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    beat_number VARCHAR(20) NOT NULL,
    name VARCHAR(200),
    assigned_hc_id UUID REFERENCES users(id),
    area_description TEXT,
    beat_geojson JSONB,
    is_active BOOLEAN DEFAULT TRUE
);

-- ============================================================================
-- LAW SECTIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS law_sections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    law_type VARCHAR(15) NOT NULL,
    section_number VARCHAR(20) NOT NULL,
    section_name TEXT NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50),
    severity_score INTEGER,
    is_cognizable BOOLEAN DEFAULT TRUE,
    is_bailable BOOLEAN DEFAULT FALSE,
    is_compoundable BOOLEAN DEFAULT FALSE,
    min_punishment_years NUMERIC(4, 1),
    max_punishment_years NUMERIC(4, 1),
    is_death_penalty BOOLEAN DEFAULT FALSE,
    is_life_imprisonment BOOLEAN DEFAULT FALSE,
    bns_equivalent VARCHAR(20),
    ipc_equivalent VARCHAR(20),
    bnss_procedure_ref VARCHAR(20),
    charge_sheet_days INTEGER,
    remand_max_days INTEGER,
    applicable_from DATE,
    keywords TEXT[],
    is_active BOOLEAN DEFAULT TRUE,
    CONSTRAINT uq_law_section UNIQUE (law_type, section_number)
);

-- ============================================================================
-- PLAYBOOKS
-- ============================================================================

CREATE TABLE IF NOT EXISTS playbooks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    title TEXT NOT NULL,
    applicable_sections TEXT[],
    steps JSONB NOT NULL,
    law_references TEXT[],
    version VARCHAR(10) DEFAULT '1.0',
    last_verified_date DATE,
    is_active BOOLEAN DEFAULT TRUE
);

-- ============================================================================
-- PERSONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS persons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name TEXT NOT NULL,
    aliases TEXT[] DEFAULT '{}'::text[],
    date_of_birth DATE,
    age_approx INTEGER,
    gender VARCHAR(10),
    photo_path TEXT,
    address TEXT,
    district VARCHAR(100),
    state VARCHAR(100) DEFAULT 'Andhra Pradesh',
    nationality VARCHAR(50) DEFAULT 'Indian',
    occupation TEXT,
    father_name TEXT,
    mother_name TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS person_identifiers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    person_id UUID NOT NULL REFERENCES persons(id),
    identifier_type VARCHAR(30) NOT NULL,
    identifier_value TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- CASES (FIR)
-- ============================================================================

CREATE TABLE IF NOT EXISTS cases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fir_number VARCHAR(50),
    case_number VARCHAR(50) UNIQUE,
    fir_origin_station_id UUID REFERENCES stations(id),
    station_id UUID NOT NULL REFERENCES stations(id),
    transfer_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    title TEXT NOT NULL,
    incident_date DATE NOT NULL,
    incident_time TIME,
    reported_date DATE DEFAULT CURRENT_DATE,
    law_applicable VARCHAR(5) DEFAULT 'BNS',
    sections_charged TEXT[],
    category VARCHAR(50),
    priority_score INTEGER DEFAULT 0,
    priority_level VARCHAR(20) DEFAULT 'low',
    status VARCHAR(50) DEFAULT 'registered',
    location TEXT,
    latitude NUMERIC(10, 8),
    longitude NUMERIC(11, 8),
    beat_id UUID REFERENCES beats(id),
    victim_count INTEGER DEFAULT 1,
    victim_vulnerability_max INTEGER DEFAULT 30,
    assigned_io_id UUID REFERENCES users(id),
    is_pocso BOOLEAN DEFAULT FALSE,
    is_ndps BOOLEAN DEFAULT FALSE,
    is_cybercrime BOOLEAN DEFAULT FALSE,
    is_sc_st_act BOOLEAN DEFAULT FALSE,
    is_uapa BOOLEAN DEFAULT FALSE,
    trafficking_risk_score INTEGER DEFAULT 0,
    charge_sheet_deadline DATE,
    charge_sheet_status VARCHAR(20) DEFAULT 'not_prepared',
    charge_sheet_draft_text TEXT,
    status_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    ai_summary TEXT,
    ai_highlights JSONB,
    mo_fingerprint TEXT,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS case_persons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES cases(id),
    person_id UUID NOT NULL REFERENCES persons(id),
    role VARCHAR(20) NOT NULL,
    bail_status VARCHAR(20),
    bail_date DATE,
    custody_since DATE,
    is_juvenile BOOLEAN DEFAULT FALSE,
    vulnerability_category VARCHAR(30),
    is_redacted BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT uq_case_person_role UNIQUE (case_id, person_id, role)
);

-- ============================================================================
-- DOCUMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID REFERENCES cases(id),
    station_id UUID NOT NULL REFERENCES stations(id),
    original_filename TEXT NOT NULL,
    file_type VARCHAR(20),
    mime_type VARCHAR(100),
    storage_path TEXT NOT NULL,
    file_size_bytes INTEGER,
    sha256_hash TEXT NOT NULL,
    document_category VARCHAR(50),
    extracted_text TEXT,
    extracted_fields JSONB,
    ocr_confidence NUMERIC(5, 2),
    ocr_language VARCHAR(5),
    is_embedded BOOLEAN DEFAULT FALSE,
    embedding_ids JSONB,
    is_encrypted BOOLEAN DEFAULT TRUE,
    encryption_key_id TEXT,
    data_classification VARCHAR(15) DEFAULT 'SECRET',
    uploaded_by UUID REFERENCES users(id),
    processing_status VARCHAR(20) DEFAULT 'pending',
    processing_error TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- AUDIT LOG
-- ============================================================================

CREATE TABLE IF NOT EXISTS audit_log (
    id BIGSERIAL PRIMARY KEY,
    timestamp TIMESTAMPTZ DEFAULT now(),
    user_id UUID,
    user_badge VARCHAR(20),
    user_rank VARCHAR(20),
    user_rank_level INTEGER,
    station_id UUID,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id TEXT,
    ip_address INET,
    user_agent TEXT,
    request_hash TEXT,
    response_status INTEGER,
    hmac_signature TEXT NOT NULL
);

-- ============================================================================
-- TASKS
-- ============================================================================

CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    case_id UUID REFERENCES cases(id),
    title TEXT NOT NULL,
    description TEXT,
    task_type VARCHAR(30),
    source VARCHAR(20) DEFAULT 'manual',
    assigned_to_id UUID REFERENCES users(id),
    assigned_by_id UUID REFERENCES users(id),
    due_date DATE NOT NULL,
    due_time TIME,
    priority VARCHAR(20) DEFAULT 'medium',
    status VARCHAR(20) DEFAULT 'open',
    ai_recommendation TEXT,
    completed_at TIMESTAMPTZ,
    completed_by_id UUID REFERENCES users(id),
    completion_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- ALERTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    alert_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) DEFAULT 'medium',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    case_id UUID REFERENCES cases(id),
    person_id UUID REFERENCES persons(id),
    is_read BOOLEAN DEFAULT FALSE,
    read_by_id UUID REFERENCES users(id),
    read_at TIMESTAMPTZ,
    auto_created BOOLEAN DEFAULT TRUE,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- GD (General Diary)
-- ============================================================================

CREATE TABLE IF NOT EXISTS gd_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    gd_number VARCHAR(30) NOT NULL,
    entry_date DATE DEFAULT CURRENT_DATE,
    entry_time TIME,
    entry_type VARCHAR(30),
    summary TEXT NOT NULL,
    entered_by_id UUID REFERENCES users(id),
    case_id UUID REFERENCES cases(id),
    fir_registered BOOLEAN DEFAULT FALSE,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- FIR ACKNOWLEDGMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS fir_acknowledgments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES cases(id),
    fir_number VARCHAR(50) NOT NULL,
    complainant_name TEXT,
    complainant_phone VARCHAR(15),
    issued_at TIMESTAMPTZ DEFAULT now(),
    issued_by_id UUID REFERENCES users(id),
    sms_sent BOOLEAN DEFAULT FALSE,
    physical_copy_given BOOLEAN DEFAULT FALSE
);

-- ============================================================================
-- WARRANTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS warrants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID REFERENCES cases(id),
    station_id UUID NOT NULL REFERENCES stations(id),
    warrant_type VARCHAR(30),
    warrant_number VARCHAR(50),
    issued_by_court TEXT,
    issued_date DATE,
    accused_name TEXT,
    person_id UUID REFERENCES persons(id),
    status VARCHAR(30) DEFAULT 'pending',
    assigned_to_id UUID REFERENCES users(id),
    execution_deadline DATE,
    draft_status VARCHAR(20) DEFAULT 'not_drafted',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- COURT DATES
-- ============================================================================

CREATE TABLE IF NOT EXISTS court_dates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID REFERENCES cases(id),
    station_id UUID NOT NULL REFERENCES stations(id),
    court_name TEXT,
    court_type VARCHAR(30),
    hearing_date DATE NOT NULL,
    hearing_time TIME,
    purpose TEXT,
    io_id UUID REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'upcoming',
    outcome TEXT,
    next_date DATE,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- BAIL CONDITIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS bail_conditions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID REFERENCES cases(id),
    person_id UUID REFERENCES persons(id),
    station_id UUID NOT NULL REFERENCES stations(id),
    accused_name TEXT,
    bail_type VARCHAR(30) DEFAULT 'regular',
    conditions TEXT NOT NULL,
    granted_date DATE NOT NULL,
    review_date DATE,
    status VARCHAR(20) DEFAULT 'active',
    violation_notes TEXT,
    created_by_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- BOLO (Be On Lookout)
-- ============================================================================

CREATE TABLE IF NOT EXISTS bolos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    person_id UUID REFERENCES persons(id),
    subject_name TEXT NOT NULL,
    description TEXT NOT NULL,
    last_seen_location TEXT,
    alert_level VARCHAR(20) DEFAULT 'medium',
    status VARCHAR(20) DEFAULT 'active',
    issued_by_id UUID REFERENCES users(id),
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- LOCKUP REGISTER
-- ============================================================================

CREATE TABLE IF NOT EXISTS lockup_register (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    case_id UUID REFERENCES cases(id),
    person_id UUID REFERENCES persons(id),
    detainee_name TEXT NOT NULL,
    cell_number VARCHAR(20),
    in_time TIMESTAMPTZ DEFAULT now(),
    out_time TIMESTAMPTZ,
    medical_flags TEXT,
    status VARCHAR(20) DEFAULT 'in_custody',
    entered_by_id UUID REFERENCES users(id),
    notes TEXT
);

-- ============================================================================
-- INQUEST RECORDS
-- ============================================================================

CREATE TABLE IF NOT EXISTS inquest_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    case_id UUID REFERENCES cases(id),
    deceased_name TEXT NOT NULL,
    inquest_date DATE NOT NULL,
    magistrate_name TEXT,
    place_of_death TEXT,
    status VARCHAR(20) DEFAULT 'scheduled',
    io_id UUID REFERENCES users(id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- MALKHANA (Evidence Room)
-- ============================================================================

CREATE TABLE IF NOT EXISTS malkhana_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    case_id UUID REFERENCES cases(id),
    item_description TEXT NOT NULL,
    seized_date DATE DEFAULT CURRENT_DATE,
    storage_location VARCHAR(100),
    quantity VARCHAR(50),
    status VARCHAR(20) DEFAULT 'in_custody',
    chain_notes TEXT,
    registered_by_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- CCTV CAMERAS
-- ============================================================================

CREATE TABLE IF NOT EXISTS cctv_cameras (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    camera_id VARCHAR(50) NOT NULL,
    location_name TEXT,
    latitude NUMERIC(10, 8),
    longitude NUMERIC(11, 8),
    status VARCHAR(20) DEFAULT 'active',
    last_seen_at TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT TRUE
);

-- ============================================================================
-- ACCIDENT BLACKSPOTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS accident_blackspots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    location_name TEXT NOT NULL,
    latitude NUMERIC(10, 8) NOT NULL,
    longitude NUMERIC(11, 8) NOT NULL,
    accident_count INTEGER DEFAULT 0,
    severity VARCHAR(20) DEFAULT 'medium',
    notes TEXT,
    is_active BOOLEAN DEFAULT TRUE
);

-- ============================================================================
-- MEDIATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS mediation_cases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    case_id UUID REFERENCES cases(id),
    parties_summary TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'open',
    scheduled_date DATE,
    mediator_id UUID REFERENCES users(id),
    outcome TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- VICTIM COMPENSATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS victim_compensation_claims (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    case_id UUID REFERENCES cases(id),
    victim_display TEXT NOT NULL,
    amount_requested NUMERIC(12, 2),
    status VARCHAR(20) DEFAULT 'submitted',
    scheme_code VARCHAR(30),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- DAILY CRIME REPORTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS daily_crime_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID NOT NULL REFERENCES stations(id),
    report_date DATE NOT NULL,
    summary TEXT NOT NULL,
    fir_registered INTEGER DEFAULT 0,
    gd_entries INTEGER DEFAULT 0,
    arrests INTEGER DEFAULT 0,
    submitted_by_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- REMAND HISTORY
-- ============================================================================

CREATE TABLE IF NOT EXISTS remand_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES cases(id),
    station_id UUID NOT NULL REFERENCES stations(id),
    remand_date DATE NOT NULL,
    days_granted INTEGER DEFAULT 0,
    court_name TEXT,
    magistrate_name TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- DOCUMENT TEMPLATES
-- ============================================================================

CREATE TABLE IF NOT EXISTS document_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_id UUID REFERENCES stations(id),
    code VARCHAR(50) NOT NULL,
    title TEXT NOT NULL,
    body_template TEXT NOT NULL,
    law_type VARCHAR(10),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- SYNC IDEMPOTENCY
-- ============================================================================

CREATE TABLE IF NOT EXISTS sync_idempotency (
    id VARCHAR(64) PRIMARY KEY,
    officer_id UUID NOT NULL REFERENCES users(id),
    mutation_id VARCHAR(64) NOT NULL,
    path TEXT NOT NULL,
    processed_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- INDEXES for performance
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_cases_station ON cases(station_id);
CREATE INDEX IF NOT EXISTS idx_cases_priority ON cases(priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_cases_status ON cases(status);
CREATE INDEX IF NOT EXISTS idx_cases_incident_date ON cases(incident_date);
CREATE INDEX IF NOT EXISTS idx_cases_fir_number ON cases(fir_number);

CREATE INDEX IF NOT EXISTS idx_users_station ON users(station_id);
CREATE INDEX IF NOT EXISTS idx_users_badge ON users(badge_number);

CREATE INDEX IF NOT EXISTS idx_alerts_station ON alerts(station_id);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity);
CREATE INDEX IF NOT EXISTS idx_alerts_created ON alerts(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tasks_station ON tasks(station_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_date);

CREATE INDEX IF NOT EXISTS idx_warrants_station ON warrants(station_id);
CREATE INDEX IF NOT EXISTS idx_warrants_status ON warrants(status);

CREATE INDEX IF NOT EXISTS idx_gd_station ON gd_entries(station_id);
CREATE INDEX IF NOT EXISTS idx_gd_date ON gd_entries(entry_date);

CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_log(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_log(user_id);

CREATE INDEX IF NOT EXISTS idx_documents_station ON documents(station_id);
CREATE INDEX IF NOT EXISTS idx_documents_case ON documents(case_id);

CREATE INDEX IF NOT EXISTS idx_court_dates_hearing ON court_dates(hearing_date);
CREATE INDEX IF NOT EXISTS idx_court_dates_station ON court_dates(station_id);

CREATE INDEX IF NOT EXISTS idx_lockup_station ON lockup_register(station_id);
CREATE INDEX IF NOT EXISTS idx_lockup_status ON lockup_register(status);

-- ============================================================================
-- DONE
-- ============================================================================
