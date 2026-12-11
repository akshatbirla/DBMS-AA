-- ============================================================================
-- EventSphere - PostgreSQL Database Schema
-- DBMS Academic Project
-- Run order: 1. schema.sql -> 2. views.sql -> 3. functions.sql -> 4. triggers.sql -> 5. seeds.sql
-- ============================================================================

-- Enable pgcrypto if not already enabled (for gen_random_uuid() on older PG)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. USERS TABLE
-- Stores all system users across the three fixed roles: admin, organizer, student.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(15),
    password_hash TEXT,
    google_id VARCHAR(255) UNIQUE,
    avatar_url TEXT,
    organization VARCHAR(150),
    department VARCHAR(100),
    academic_year INT CHECK (academic_year BETWEEN 1 AND 5),
    role VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'organizer', 'student')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index on users(email): Speeds up login and duplicate-email checks during registration.
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Index on users(role): Speeds up admin filtering by role (e.g., listing organizers for assignment).
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- ----------------------------------------------------------------------------
-- 2. CATEGORIES TABLE
-- Stores normalized event categories (3NF: category metadata lives here only).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_name VARCHAR(80) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7) NOT NULL DEFAULT '#4F46E5',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. EVENTS TABLE
-- Stores all events, capacity limits, deadlines, fees, and lifecycle status.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    event_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    venue VARCHAR(200) NOT NULL,
    max_participants INT NOT NULL CHECK (max_participants > 0 AND max_participants <= 5000),
    registration_deadline TIMESTAMPTZ NOT NULL,
    image_url TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'draft' CHECK (
        status IN (
            'draft',
            'published',
            'registration_open',
            'registration_closed',
            'ongoing',
            'completed',
            'cancelled'
        )
    ),
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_events_time_order CHECK (end_time > start_time),
    CONSTRAINT chk_events_deadline_before_date CHECK (registration_deadline::DATE <= event_date)
);

-- Index on events(category_id): Speeds up category-based event filtering and joins with categories.
CREATE INDEX IF NOT EXISTS idx_events_category_id ON events(category_id);

-- Index on events(event_date): Speeds up chronological sorting and upcoming/past event queries.
CREATE INDEX IF NOT EXISTS idx_events_event_date ON events(event_date);

-- Index on events(status): Speeds up filtering public vs draft/cancelled events and lifecycle queries.
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);

-- Index on events(created_by): Speeds up lookups of events created by a specific admin.
CREATE INDEX IF NOT EXISTS idx_events_created_by ON events(created_by);

-- ----------------------------------------------------------------------------
-- 4. EVENT_ORGANIZERS TABLE (Junction Table: M:N between events and organizers)
-- Admin assigns one or more organizers to specific events.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS event_organizers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    organizer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, organizer_id)
);

-- Index on event_organizers(event_id): Speeds up fetching assigned organizers for an event.
CREATE INDEX IF NOT EXISTS idx_event_organizers_event_id ON event_organizers(event_id);

-- Index on event_organizers(organizer_id): Speeds up fetching events assigned to a logged-in organizer.
CREATE INDEX IF NOT EXISTS idx_event_organizers_organizer_id ON event_organizers(organizer_id);

-- ----------------------------------------------------------------------------
-- 5. REGISTRATIONS TABLE (Junction Table: M:N between users and events)
-- Tracks student registrations, status, and payment status.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    registration_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    registration_status VARCHAR(20) NOT NULL DEFAULT 'registered' CHECK (
        registration_status IN ('registered', 'waitlisted', 'cancelled', 'attended', 'absent')
    ),
    UNIQUE (user_id, event_id)
);

-- Index on registrations(user_id): Speeds up "My Events" queries for a participant.
CREATE INDEX IF NOT EXISTS idx_registrations_user_id ON registrations(user_id);

-- Index on registrations(event_id): Speeds up participant lists and seat availability counts per event.
CREATE INDEX IF NOT EXISTS idx_registrations_event_id ON registrations(event_id);

-- Index on registrations(registration_status): Speeds up counting active ('registered') seats.
CREATE INDEX IF NOT EXISTS idx_registrations_status ON registrations(registration_status);

-- ----------------------------------------------------------------------------
-- 6. ATTENDANCE TABLE (1:1 with registrations)
-- UNIQUE(registration_id) guarantees at most one attendance record per registration.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_id UUID NOT NULL UNIQUE REFERENCES registrations(id) ON DELETE CASCADE,
    attendance_status VARCHAR(20) NOT NULL CHECK (attendance_status IN ('present', 'absent')),
    marked_by UUID REFERENCES users(id) ON DELETE SET NULL,
    marked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index on attendance(registration_id): Speeds up attendance lookups and upsert conflict checks.
CREATE UNIQUE INDEX IF NOT EXISTS idx_attendance_registration_id ON attendance(registration_id);

-- ----------------------------------------------------------------------------
-- 7. NOTIFICATIONS TABLE
-- Stores user-facing notifications (e.g., registration confirmations).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Composite index on notifications(user_id, is_read): Speeds up unread badge counts and user inbox queries.
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);

-- ----------------------------------------------------------------------------
-- 8. AUDIT_LOGS TABLE
-- Automatically populated by triggers for events and registrations changes.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Composite index on audit_logs(entity_type, entity_id): Speeds up audit trail lookups per entity.
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);

-- ----------------------------------------------------------------------------
-- 9. PASSWORD_RESETS TABLE
-- Stores SHA-256 hashed password reset tokens with 1-hour expiry and single-use flag.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS password_resets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
