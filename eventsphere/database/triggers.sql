-- EventSphere Triggers (6 triggers)
-- Note: Capacity/oversell protection lives ONLY in the checkout transaction, not in triggers.

-- 1. refresh_updated_at: Automatically sets updated_at = NOW() before any UPDATE
CREATE OR REPLACE FUNCTION fn_refresh_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'users', 'organizers', 'venues', 'categories', 'events', 'event_dates',
      'event_organizers', 'ticket_types', 'addons', 'promo_codes',
      'registration_questions', 'orders', 'order_items', 'bookings',
      'booking_addons', 'registration_answers', 'waitlist_entries',
      'checkins', 'refunds', 'alerts', 'settings'
    ])
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_refresh_updated_at_%I ON %I;', tbl, tbl);
    EXECUTE format('CREATE TRIGGER trg_refresh_updated_at_%I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION fn_refresh_updated_at();', tbl, tbl);
  END LOOP;
END $$;

-- 2. log_event_changes: Writes INSERT/UPDATE on events into activity_log
CREATE OR REPLACE FUNCTION fn_log_event_changes()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO activity_log (user_id, action, entity_type, entity_id, details)
    VALUES (NEW.created_by, 'EVENT_CREATED', 'event', NEW.id, jsonb_build_object('title', NEW.title, 'status', NEW.status));
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO activity_log (user_id, action, entity_type, entity_id, details)
    VALUES (NEW.created_by, 'EVENT_UPDATED', 'event', NEW.id, jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status, 'title', NEW.title));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_log_event_changes ON events;
CREATE TRIGGER trg_log_event_changes
AFTER INSERT OR UPDATE ON events
FOR EACH ROW EXECUTE FUNCTION fn_log_event_changes();

-- 3. log_booking_changes: Writes INSERT/UPDATE on bookings into activity_log
CREATE OR REPLACE FUNCTION fn_log_booking_changes()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO activity_log (user_id, action, entity_type, entity_id, details)
    VALUES (NEW.user_id, 'BOOKING_CREATED', 'booking', NEW.id, jsonb_build_object('pass_code', NEW.pass_code, 'event_id', NEW.event_id, 'state', NEW.state));
  ELSIF TG_OP = 'UPDATE' AND OLD.state IS DISTINCT FROM NEW.state THEN
    INSERT INTO activity_log (user_id, action, entity_type, entity_id, details)
    VALUES (NEW.user_id, 'BOOKING_STATE_CHANGED', 'booking', NEW.id, jsonb_build_object('pass_code', NEW.pass_code, 'old_state', OLD.state, 'new_state', NEW.state));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_log_booking_changes ON bookings;
CREATE TRIGGER trg_log_booking_changes
AFTER INSERT OR UPDATE ON bookings
FOR EACH ROW EXECUTE FUNCTION fn_log_booking_changes();

-- 4. alert_on_booking: Creates an in-app alert for the buyer when a booking is created
CREATE OR REPLACE FUNCTION fn_alert_on_booking()
RETURNS TRIGGER AS $$
DECLARE
  v_event_title VARCHAR;
BEGIN
  IF NEW.state = 'booked' THEN
    SELECT title INTO v_event_title FROM events WHERE id = NEW.event_id;
    INSERT INTO alerts (user_id, title, message, type, related_event_id)
    VALUES (
      NEW.user_id,
      'Booking Confirmed',
      format('Your pass %s for "%s" is confirmed.', NEW.pass_code, COALESCE(v_event_title, 'Event')),
      'booking',
      NEW.event_id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_alert_on_booking ON bookings;
CREATE TRIGGER trg_alert_on_booking
AFTER INSERT ON bookings
FOR EACH ROW EXECUTE FUNCTION fn_alert_on_booking();

-- 5. increment_promo_usage: Increments promo_codes.times_used when an order is inserted with a promo_id
CREATE OR REPLACE FUNCTION fn_increment_promo_usage()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.promo_id IS NOT NULL THEN
    UPDATE promo_codes
    SET times_used = times_used + 1
    WHERE id = NEW.promo_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_increment_promo_usage ON orders;
CREATE TRIGGER trg_increment_promo_usage
AFTER INSERT ON orders
FOR EACH ROW EXECUTE FUNCTION fn_increment_promo_usage();

-- 6. alert_on_waitlist_offer: Sends an alert when a waitlist entry transitions to 'offered'
CREATE OR REPLACE FUNCTION fn_alert_on_waitlist_offer()
RETURNS TRIGGER AS $$
DECLARE
  v_event_title VARCHAR;
BEGIN
  IF NEW.state = 'offered' AND (OLD.state IS NULL OR OLD.state <> 'offered') THEN
    SELECT title INTO v_event_title FROM events WHERE id = NEW.event_id;
    INSERT INTO alerts (user_id, title, message, type, related_event_id)
    VALUES (
      NEW.user_id,
      'Waitlist Spot Available!',
      format('A seat opened up for "%s". Accept your waitlist offer in My Waitlist.', COALESCE(v_event_title, 'Event')),
      'waitlist',
      NEW.event_id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_alert_on_waitlist_offer ON waitlist_entries;
CREATE TRIGGER trg_alert_on_waitlist_offer
AFTER UPDATE ON waitlist_entries
FOR EACH ROW EXECUTE FUNCTION fn_alert_on_waitlist_offer();
