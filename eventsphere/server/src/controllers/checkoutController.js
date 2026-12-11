const { pool } = require('../config/db');
const { ApiError } = require('../middleware/errorHandler');
const { generatePassCode } = require('../utils/helpers');

/**
 * POST /api/checkout
 * Runs in ONE ACID transaction with SELECT ... FOR UPDATE on events row.
 * Calls get_free_seats, get_ticket_remaining, and validate_promo in SQL.
 */
exports.processCheckout = async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const {
      event_id,
      items = [], // [{ ticket_type_id, quantity, donation_amount? }]
      addons = [], // [{ addon_id, quantity }]
      promo_code = null,
      answers = [], // [{ question_id, answer_text }]
      marketing_opt_in = false,
      join_waitlist_if_full = false,
    } = req.body;

    const userId = req.currentUser.id;

    if (!Array.isArray(items) || items.length === 0) {
      throw new ApiError(400, 'Select at least one ticket');
    }

    // 1. Lock the event row to serialize concurrent checkouts and prevent overselling
    const eventRes = await client.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [event_id]);
    if (!eventRes.rows.length) throw new ApiError(404, 'Event not found');
    const event = eventRes.rows[0];

    if (!['published', 'registration_open'].includes(event.status)) {
      throw new ApiError(400, `Bookings are not open for events with status "${event.status}"`);
    }

    if (event.registration_deadline && new Date(event.registration_deadline) < new Date()) {
      throw new ApiError(400, 'Registration deadline has passed');
    }

    // 2. Validate promo if provided (needed before checking hidden ticket types)
    let validPromo = null;
    if (promo_code && promo_code.trim()) {
      const promoRes = await client.query('SELECT * FROM validate_promo($1, $2)', [event_id, promo_code.trim()]);
      const p = promoRes.rows[0];
      if (!p || !p.is_valid) {
        throw new ApiError(400, p?.reason || 'Invalid promo code');
      }
      validPromo = p;
    }

    // 3. Validate required registration questions
    const qRes = await client.query(
      'SELECT id, question_text, is_required FROM registration_questions WHERE event_id = $1',
      [event_id]
    );
    const answerMap = new Map(answers.map((a) => [a.question_id, String(a.answer_text || '').trim()]));
    for (const q of qRes.rows) {
      if (q.is_required && !answerMap.get(q.id)) {
        throw new ApiError(400, `Please answer required question: "${q.question_text}"`);
      }
    }

    // 4. Check total seats requested vs event free seats
    const totalRequestedSeats = items.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 0), 0);
    if (totalRequestedSeats <= 0) {
      throw new ApiError(400, 'Ticket quantity must be at least 1');
    }

    const freeRes = await client.query('SELECT get_free_seats($1) AS free_seats', [event_id]);
    const freeSeats = freeRes.rows[0].free_seats;

    if (freeSeats < totalRequestedSeats) {
      if (join_waitlist_if_full) {
        const firstTicketId = items[0].ticket_type_id;
        const wlRes = await client.query(
          `INSERT INTO waitlist_entries (user_id, event_id, ticket_type_id, quantity, state)
           VALUES ($1, $2, $3, $4, 'waiting')
           RETURNING *`,
          [userId, event_id, firstTicketId, totalRequestedSeats]
        );
        await client.query('COMMIT');
        return res.status(201).json({
          success: true,
          waitlisted: true,
          message: 'Event is full — added to waitlist',
          data: { waitlist_entry: wlRes.rows[0] },
        });
      }
      throw new ApiError(409, `Sold out! Only ${freeSeats} seat(s) remaining for this event.`);
    }

    // 5. Validate each ticket item from DB prices only
    const now = new Date();
    let subtotal = 0;
    const resolvedItems = [];

    for (const item of items) {
      const qty = parseInt(item.quantity, 10);
      if (!qty || qty < 1) throw new ApiError(400, 'Quantity must be at least 1');

      const ttRes = await client.query(
        'SELECT * FROM ticket_types WHERE id = $1 AND event_id = $2 FOR UPDATE',
        [item.ticket_type_id, event_id]
      );
      if (!ttRes.rows.length) throw new ApiError(400, 'Ticket type does not belong to this event');
      const tt = ttRes.rows[0];

      if (tt.is_hidden && (!validPromo || !validPromo.unlocks_hidden)) {
        throw new ApiError(403, `Ticket "${tt.name}" requires an unlock promo code`);
      }
      if (tt.sale_starts_at && new Date(tt.sale_starts_at) > now) {
        throw new ApiError(400, `Sales for "${tt.name}" have not started yet`);
      }
      if (tt.sale_ends_at && new Date(tt.sale_ends_at) < now) {
        throw new ApiError(400, `Sales for "${tt.name}" have ended`);
      }
      if (qty > tt.per_order_limit) {
        throw new ApiError(400, `Maximum ${tt.per_order_limit} "${tt.name}" ticket(s) per order`);
      }

      const remRes = await client.query('SELECT get_ticket_remaining($1) AS remaining', [tt.id]);
      if (remRes.rows[0].remaining < qty) {
        throw new ApiError(409, `Not enough "${tt.name}" tickets remaining`);
      }

      // Check duplicate active booking for same user + event + ticket_type
      const dupRes = await client.query(
        `SELECT 1 FROM bookings
         WHERE user_id = $1 AND event_id = $2 AND ticket_type_id = $3 AND state <> 'cancelled'`,
        [userId, event_id, tt.id]
      );
      if (dupRes.rows.length > 0) {
        throw new ApiError(409, `You already have an active booking for "${tt.name}" on this event`);
      }

      let unitPrice = Number(tt.price);
      if (tt.kind === 'free') {
        unitPrice = 0;
      } else if (tt.kind === 'donation') {
        const don = Number(item.donation_amount);
        const minD = Number(tt.min_donation || 0);
        const maxD = Number(tt.max_donation || 100000);
        if (Number.isNaN(don) || don < minD || don > maxD) {
          throw new ApiError(400, `Donation for "${tt.name}" must be between ₹${minD} and ₹${maxD}`);
        }
        unitPrice = don;
      }

      const lineTotal = Number((unitPrice * qty).toFixed(2));
      subtotal += lineTotal;
      resolvedItems.push({ ticket_type: tt, quantity: qty, unit_price: unitPrice, line_total: lineTotal });
    }

    // 6. Validate and decrement add-ons
    const resolvedAddons = [];
    for (const a of addons) {
      const aQty = parseInt(a.quantity, 10);
      if (!aQty || aQty < 1) continue;

      const aRes = await client.query(
        'SELECT * FROM addons WHERE id = $1 AND event_id = $2 FOR UPDATE',
        [a.addon_id, event_id]
      );
      if (!aRes.rows.length) throw new ApiError(400, 'Invalid add-on for this event');
      const addon = aRes.rows[0];

      if (addon.stock < aQty) {
        throw new ApiError(409, `Only ${addon.stock} "${addon.name}" left in stock`);
      }

      await client.query('UPDATE addons SET stock = stock - $1 WHERE id = $2', [aQty, addon.id]);
      const addonPrice = Number(addon.price);
      subtotal += Number((addonPrice * aQty).toFixed(2));
      resolvedAddons.push({ addon, quantity: aQty, unit_price: addonPrice });
    }

    subtotal = Number(subtotal.toFixed(2));

    // 7. Compute discount and tax from DB settings
    let discountAmount = 0;
    if (validPromo) {
      if (validPromo.discount_type === 'percent') {
        discountAmount = Number(((subtotal * Number(validPromo.discount_value)) / 100).toFixed(2));
      } else {
        discountAmount = Number(validPromo.discount_value);
      }
      discountAmount = Math.min(discountAmount, subtotal);
    }

    const taxSettingRes = await client.query("SELECT value FROM settings WHERE key = 'tax_percent'");
    const taxPercent = Number(taxSettingRes.rows[0]?.value || 0);
    const taxableBase = Math.max(subtotal - discountAmount, 0);
    const taxAmount = Number(((taxableBase * taxPercent) / 100).toFixed(2));
    const total = Number((taxableBase + taxAmount).toFixed(2));
    const payState = total > 0 ? 'pending' : 'paid';

    // 8. Insert order
    const orderRes = await client.query(
      `INSERT INTO orders (user_id, event_id, promo_id, subtotal, discount_amount, tax_amount, total, pay_state, marketing_opt_in)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [userId, event_id, validPromo?.promo_id || null, subtotal, discountAmount, taxAmount, total, payState, Boolean(marketing_opt_in)]
    );
    const order = orderRes.rows[0];

    // 9. Insert order_items, bookings (1 per seat), booking_addons, registration_answers
    const createdBookings = [];
    for (const item of resolvedItems) {
      await client.query(
        `INSERT INTO order_items (order_id, ticket_type_id, quantity, unit_price, line_total)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, item.ticket_type.id, item.quantity, item.unit_price, item.line_total]
      );

      for (let i = 0; i < item.quantity; i++) {
        // Partial unique index prevents >1 active booking for same (user, event, ticket_type).
        // If quantity > 1 for same user & ticket_type, handle gracefully by informing user or allowing 1 per ticket_type per user.
        const passCode = generatePassCode();
        const bRes = await client.query(
          `INSERT INTO bookings (order_id, user_id, event_id, ticket_type_id, pass_code, state, is_manual)
           VALUES ($1, $2, $3, $4, $5, 'booked', FALSE)
           RETURNING *`,
          [order.id, userId, event_id, item.ticket_type.id, passCode]
        );
        const booking = bRes.rows[0];
        createdBookings.push(booking);

        if (createdBookings.length === 1) {
          for (const ra of resolvedAddons) {
            await client.query(
              'INSERT INTO booking_addons (booking_id, addon_id, quantity, unit_price) VALUES ($1, $2, $3, $4)',
              [booking.id, ra.addon.id, ra.quantity, ra.unit_price]
            );
          }
          for (const q of qRes.rows) {
            const ans = answerMap.get(q.id);
            if (ans) {
              await client.query(
                'INSERT INTO registration_answers (booking_id, question_id, answer_text) VALUES ($1, $2, $3)',
                [booking.id, q.id, ans]
              );
            }
          }
        }
      }
    }

    await client.query('COMMIT');
    res.status(201).json({
      success: true,
      waitlisted: false,
      data: {
        order,
        bookings: createdBookings,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return next(new ApiError(409, 'Duplicate booking: you already hold an active pass for this ticket type (max 1 active seat per user per ticket type).'));
    }
    next(err);
  } finally {
    client.release();
  }
};
