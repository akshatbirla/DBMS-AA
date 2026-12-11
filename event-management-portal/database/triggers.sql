-- ============================================================================
-- EventSphere - PostgreSQL Triggers
-- Run after schema.sql
-- ============================================================================

-- 1. Generic updated_at maintenance trigger function
CREATE OR REPLACE FUNCTION fn_update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION fn_update_updated_at();

DROP TRIGGER IF EXISTS trg_events_updated_at ON events;
CREATE TRIGGER trg_events_updated_at
BEFORE UPDATE ON events
FOR EACH ROW
EXECUTE FUNCTION fn_update_updated_at();

-- 2. Audit log trigger for events table (INSERT / UPDATE / DELETE)
CREATE OR REPLACE FUNCTION fn_audit_event_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_entity_id UUID;
    v_user_id UUID;
    v_desc TEXT;
BEGIN
    IF TG_OP = 'DELETE' THEN
        v_entity_id := OLD.id;
        v_user_id := OLD.created_by;
        v_desc := 'Event deleted: ' || OLD.title;
    ELSIF TG_OP = 'INSERT' THEN
        v_entity_id := NEW.id;
        v_user_id := NEW.created_by;
        v_desc := 'Event created: ' || NEW.title || ' (status: ' || NEW.status || ')';
    ELSE
        v_entity_id := NEW.id;
        v_user_id := NEW.created_by;
        v_desc := 'Event updated: ' || NEW.title || ' (status: ' || NEW.status || ')';
    END IF;

    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description)
    VALUES (v_user_id, TG_OP, 'event', v_entity_id, v_desc);

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_event_changes ON events;
CREATE TRIGGER trg_audit_event_changes
AFTER INSERT OR UPDATE OR DELETE ON events
FOR EACH ROW
EXECUTE FUNCTION fn_audit_event_changes();

-- 3. Audit log trigger for registrations table (INSERT / UPDATE)
CREATE OR REPLACE FUNCTION fn_audit_registration_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description)
    VALUES (
        NEW.user_id,
        TG_OP,
        'registration',
        NEW.id,
        'Registration ' || TG_OP || ' for event ' || NEW.event_id || ' (status: ' || NEW.registration_status || ')'
    );
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_registration_changes ON registrations;
CREATE TRIGGER trg_audit_registration_changes
AFTER INSERT OR UPDATE ON registrations
FOR EACH ROW
EXECUTE FUNCTION fn_audit_registration_changes();

-- 4. Notification trigger on registration INSERT
-- Note: Capacity enforcement is handled exclusively in the backend transaction (FOR UPDATE).
CREATE OR REPLACE FUNCTION fn_notify_on_registration()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_event_title VARCHAR(200);
BEGIN
    SELECT title INTO v_event_title FROM events WHERE id = NEW.event_id;

    INSERT INTO notifications (user_id, title, message)
    VALUES (
        NEW.user_id,
        'Registration Confirmed',
        'Registration confirmed for ' || COALESCE(v_event_title, 'Event')
    );
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_registration ON registrations;
CREATE TRIGGER trg_notify_on_registration
AFTER INSERT ON registrations
FOR EACH ROW
EXECUTE FUNCTION fn_notify_on_registration();
