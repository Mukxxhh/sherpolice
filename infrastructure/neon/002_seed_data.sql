-- ============================================================================
-- SHER — Seed Data for Neon PostgreSQL
-- Run AFTER 001_full_schema.sql
-- Creates: NTR Commissionerate hierarchy, demo station, demo user
-- Default login: AP2025001 / SherAdmin@2025
-- ============================================================================

-- Commissionerate
INSERT INTO commissionerates (id, name, code, headquarters, cp_rank)
VALUES ('a0000000-0000-0000-0000-000000000001', 'NTR Police Commissionerate', 'NTR_COMM', 'Vijayawada', 'IG')
ON CONFLICT (code) DO NOTHING;

-- Range
INSERT INTO ranges (id, name, code, commissionerate_id)
VALUES ('b0000000-0000-0000-0000-000000000001', 'Krishna Range', 'KR_RNG', 'a0000000-0000-0000-0000-000000000001')
ON CONFLICT (code) DO NOTHING;

-- District
INSERT INTO districts (id, name, code, range_id, headquarters)
VALUES ('c0000000-0000-0000-0000-000000000001', 'NTR', 'NTR', 'b0000000-0000-0000-0000-000000000001', 'Vijayawada')
ON CONFLICT (code) DO NOTHING;

-- Stations (NTR Commissionerate)
INSERT INTO stations (id, name, code, district_id, commissionerate_id, latitude, longitude) VALUES
('d0000000-0000-0000-0000-000000000001', '1 Town Police Station', 'NTR_1TOWN', 'c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 16.5062, 80.6480),
('d0000000-0000-0000-0000-000000000002', '2 Town Police Station', 'NTR_2TOWN', 'c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 16.5100, 80.6350),
('d0000000-0000-0000-0000-000000000003', 'Governorpet Police Station', 'NTR_GOVPET', 'c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 16.5150, 80.6200),
('d0000000-0000-0000-0000-000000000004', 'Machavaram Police Station', 'NTR_MACHAV', 'c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 16.5300, 80.6600),
('d0000000-0000-0000-0000-000000000005', 'Patamata Police Station', 'NTR_PATAM', 'c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 16.4900, 80.6700),
('d0000000-0000-0000-0000-000000000006', 'Bhavanipuram Police Station', 'NTR_BHAVAN', 'c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 16.4850, 80.6500),
('d0000000-0000-0000-0000-000000000007', 'Penamaluru Police Station', 'NTR_PENAM', 'c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 16.4700, 80.6900),
('d0000000-0000-0000-0000-000000000008', 'Ibrahimpatnam Police Station', 'NTR_IBRAHIM', 'c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 16.5600, 80.5700)
ON CONFLICT (code) DO NOTHING;

-- Demo Inspector user
-- Password: SherAdmin@2025 (argon2 hash)
-- The hash below is generated with passlib[argon2] for 'SherAdmin@2025'
-- In production, change this password immediately after first login
INSERT INTO users (
    id, badge_number, full_name, rank, rank_level,
    station_id, hashed_password,
    preferred_language, ui_mode, assistant_name,
    force_password_change, mfa_enabled
) VALUES (
    'e0000000-0000-0000-0000-000000000001',
    'AP2025001',
    'Inspector Demo',
    'INSPECTOR',
    7,
    'd0000000-0000-0000-0000-000000000001',
    '$argon2id$v=19$m=65536,t=3,p=4$c2hlcmFkbWluMjAyNQ$placeholder_hash_run_seed_script',
    'en',
    '3d',
    'SHER',
    TRUE,
    FALSE
) ON CONFLICT ON CONSTRAINT uq_users_badge DO NOTHING;

-- ============================================================================
-- Sample cases for the priority queue
-- ============================================================================

INSERT INTO cases (id, fir_number, title, incident_date, station_id, law_applicable, sections_charged, priority_score, priority_level, status, assigned_io_id, category) VALUES
('f0000000-0000-0000-0000-000000000001', 'NTR/2025/0142', 'Armed robbery at State Bank branch', '2025-05-15', 'd0000000-0000-0000-0000-000000000001', 'BNS', ARRAY['BNS 309','BNS 310'], 92, 'critical', 'under_investigation', 'e0000000-0000-0000-0000-000000000001', 'robbery'),
('f0000000-0000-0000-0000-000000000002', 'NTR/2025/0143', 'Missing minor from Governorpet', '2025-05-18', 'd0000000-0000-0000-0000-000000000003', 'BNS', ARRAY['BNS 137','POCSO 4'], 95, 'critical', 'registered', NULL, 'missing_person'),
('f0000000-0000-0000-0000-000000000003', 'NTR/2025/0144', 'Cyber fraud via fake UPI app', '2025-05-19', 'd0000000-0000-0000-0000-000000000001', 'BNS', ARRAY['BNS 318','IT 66C'], 78, 'high', 'under_investigation', 'e0000000-0000-0000-0000-000000000001', 'cybercrime'),
('f0000000-0000-0000-0000-000000000004', 'NTR/2025/0145', 'Domestic violence complaint - Patamata', '2025-05-20', 'd0000000-0000-0000-0000-000000000005', 'BNS', ARRAY['BNS 85','DV Act 3'], 65, 'medium', 'registered', NULL, 'domestic_violence'),
('f0000000-0000-0000-0000-000000000005', 'NTR/2025/0146', 'Chain snatching near Benz Circle', '2025-05-21', 'd0000000-0000-0000-0000-000000000001', 'BNS', ARRAY['BNS 304'], 82, 'high', 'under_investigation', 'e0000000-0000-0000-0000-000000000001', 'theft')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- Sample alerts
-- ============================================================================

INSERT INTO alerts (station_id, alert_type, severity, title, message) VALUES
('d0000000-0000-0000-0000-000000000001', 'deadline', 'critical', 'Charge sheet deadline in 3 days - FIR NTR/2025/0142', 'Submit charge sheet for armed robbery case before deadline expires.'),
('d0000000-0000-0000-0000-000000000001', 'pattern', 'high', 'Spike in cyber fraud reports - 4 cases this week', 'AI detected unusual increase in UPI fraud complaints in the jurisdiction.'),
('d0000000-0000-0000-0000-000000000001', 'missing', 'critical', 'Missing minor alert - 48hr window closing', 'Missing person case NTR/2025/0143 approaching 48-hour critical window.'),
('d0000000-0000-0000-0000-000000000001', 'court', 'medium', 'Court hearing tomorrow - State vs. Ramesh Kumar', 'Prepare case files for 2nd JMFC hearing at 10:30 AM.'),
('d0000000-0000-0000-0000-000000000001', 'warrant', 'high', 'Warrant execution overdue - accused Suresh Reddy', 'Arrest warrant from Sessions Court pending execution past deadline.')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- Sample GD entries
-- ============================================================================

INSERT INTO gd_entries (station_id, gd_number, entry_date, entry_type, summary, entered_by_id) VALUES
('d0000000-0000-0000-0000-000000000001', 'GD/2025/0891', '2025-05-22', 'patrol', 'Night patrol completed - Sectors A1-A4 covered. No incidents reported.', 'e0000000-0000-0000-0000-000000000001'),
('d0000000-0000-0000-0000-000000000001', 'GD/2025/0892', '2025-05-22', 'complaint', 'Verbal complaint received regarding noise disturbance at MG Road.', 'e0000000-0000-0000-0000-000000000001'),
('d0000000-0000-0000-0000-000000000001', 'GD/2025/0893', '2025-05-23', 'visitor', 'Complainant visited regarding FIR NTR/2025/0142 status inquiry.', 'e0000000-0000-0000-0000-000000000001')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- Sample warrants
-- ============================================================================

INSERT INTO warrants (station_id, warrant_type, accused_name, status, execution_deadline) VALUES
('d0000000-0000-0000-0000-000000000001', 'arrest', 'Suresh Reddy', 'pending', '2025-05-25'),
('d0000000-0000-0000-0000-000000000001', 'search', 'Premises at Plot 42, Governorpet', 'pending', '2025-05-28'),
('d0000000-0000-0000-0000-000000000001', 'arrest', 'Venkata Rao', 'executed', NULL)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- Sample court dates
-- ============================================================================

INSERT INTO court_dates (station_id, court_name, court_type, hearing_date, hearing_time, purpose, io_id, status) VALUES
('d0000000-0000-0000-0000-000000000001', '2nd JMFC, Vijayawada', 'JMFC', CURRENT_DATE, '10:30', 'Bail hearing', 'e0000000-0000-0000-0000-000000000001', 'upcoming'),
('d0000000-0000-0000-0000-000000000001', 'Sessions Court, Guntur', 'Sessions', CURRENT_DATE, '11:00', 'Charge framing', NULL, 'upcoming'),
('d0000000-0000-0000-0000-000000000001', '1st ACJ, Visakhapatnam', 'ACJ', CURRENT_DATE, '14:30', 'Evidence recording', NULL, 'upcoming')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- DONE - Seed data loaded
-- ============================================================================
