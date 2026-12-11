const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');
const emailService = require('./emailService');

const registerForEvent = async (userId, eventId) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Lock the event row to prevent concurrent overbooking
    const eventRes = await client.query(
      'SELECT * FROM events WHERE id = $1 FOR UPDATE',
      [eventId]
    );

    if (eventRes.rows.length === 0) {
      throw new ApiError(404, 'Event not found');
    }

    const event = eventRes.rows[0];

    if (event.status === 'cancelled') {
      throw new ApiError(400, 'Event is cancelled');
    }

    if (!['published', 'registration_open'].includes(event.status)) {
      throw new ApiError(400, 'Registration is not open for this event');
    }

    if (new Date() > new Date(event.registration_deadline)) {
      throw new ApiError(400, 'Registration deadline has passed');
    }

    const existingRes = await client.query(
      'SELECT id, registration_status FROM registrations WHERE user_id = $1 AND event_id = $2',
      [userId, eventId]
    );

    if (
      existingRes.rows.length > 0 &&
      existingRes.rows[0].registration_status !== 'cancelled'
    ) {
      throw new ApiError(409, 'You are already registered for this event');
    }

    const seatRes = await client.query(
      'SELECT get_available_seats($1) AS available_seats',
      [eventId]
    );
    const availableSeats = parseInt(seatRes.rows[0].available_seats, 10);

    if (availableSeats <= 0) {
      throw new ApiError(400, 'Event is full');
    }

    let registration;
    if (existingRes.rows.length > 0) {
      const updateRes = await client.query(
        `UPDATE registrations
         SET registration_status = 'registered',
             registration_date = NOW()
         WHERE id = $1
         RETURNING *`,
        [existingRes.rows[0].id]
      );
      registration = updateRes.rows[0];

      await client.query(
        'INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
        [userId, 'Registration Confirmed', `Registration confirmed for ${event.title}`]
      );
    } else {
      const insertRes = await client.query(
        `INSERT INTO registrations (user_id, event_id, registration_status)
         VALUES ($1, $2, 'registered')
         RETURNING *`,
        [userId, eventId]
      );
      registration = insertRes.rows[0];
    }

    const userRes = await client.query('SELECT full_name, email FROM users WHERE id = $1', [userId]);

    await client.query('COMMIT');

    // Send confirmation email asynchronously (non-blocking)
    if (userRes.rows[0]) {
      emailService
        .sendRegistrationConfirmationEmail({
          to: userRes.rows[0].email,
          fullName: userRes.rows[0].full_name,
          eventTitle: event.title,
          eventDate: new Date(event.event_date).toDateString(),
          venue: event.venue,
        })
        .catch((e) => console.error('[Email] Registration confirmation failed:', e.message));
    }

    return {
      ...registration,
      event_title: event.title,
      event_date: event.event_date,
      venue: event.venue,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const cancelRegistration = async (registrationId, actorUser) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const regRes = await client.query(
      `SELECT r.*, e.event_date, e.status AS event_status, e.title AS event_title,
              u.full_name, u.email
       FROM registrations r
       INNER JOIN events e ON e.id = r.event_id
       INNER JOIN users u ON u.id = r.user_id
       WHERE r.id = $1
       FOR UPDATE OF r`,
      [registrationId]
    );

    if (regRes.rows.length === 0) {
      throw new ApiError(404, 'Registration not found');
    }

    const reg = regRes.rows[0];

    if (actorUser.role !== 'admin' && reg.user_id !== actorUser.id) {
      throw new ApiError(403, 'You can only cancel your own registration');
    }

    if (reg.registration_status !== 'registered') {
      throw new ApiError(400, `Cannot cancel a registration with status "${reg.registration_status}"`);
    }

    if (['ongoing', 'completed', 'cancelled'].includes(reg.event_status)) {
      throw new ApiError(400, `Cannot cancel registration because event is ${reg.event_status}`);
    }

    const today = new Date().toISOString().slice(0, 10);
    const eventDate = new Date(reg.event_date).toISOString().slice(0, 10);
    if (eventDate < today && actorUser.role !== 'admin') {
      throw new ApiError(400, 'Cannot cancel registration after the event date has passed');
    }

    const updatedRes = await client.query(
      `UPDATE registrations
       SET registration_status = 'cancelled'
       WHERE id = $1
       RETURNING *`,
      [registrationId]
    );

    await client.query(
      'INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3)',
      [
        reg.user_id,
        'Registration Cancelled',
        `Your registration for ${reg.event_title} has been cancelled.`,
      ]
    );

    await client.query('COMMIT');

    emailService
      .sendCancellationEmail({
        to: reg.email,
        fullName: reg.full_name,
        eventTitle: reg.event_title,
      })
      .catch((e) => console.error('[Email] Cancellation email failed:', e.message));

    return updatedRes.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

module.exports = {
  registerForEvent,
  cancelRegistration,
};
