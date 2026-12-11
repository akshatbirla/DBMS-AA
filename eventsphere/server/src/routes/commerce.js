const router = require('express').Router();
const { body } = require('express-validator');
const checkoutCtrl = require('../controllers/checkoutController');
const ordersCtrl = require('../controllers/ordersController');
const waitlistCtrl = require('../controllers/waitlistController');
const checkinsCtrl = require('../controllers/checkinsController');
const { currentUser } = require('../middleware/currentUser');
const { requireRole } = require('../middleware/requireRole');
const { validate } = require('../middleware/validate');

// Checkout
router.post(
  '/checkout',
  currentUser,
  [
    body('event_id').isUUID().withMessage('event_id is required'),
    body('items').isArray({ min: 1 }).withMessage('At least one ticket item is required'),
    validate,
  ],
  checkoutCtrl.processCheckout
);

// Orders
router.get('/orders', currentUser, ordersCtrl.listOrders);
router.get('/orders/:id', currentUser, ordersCtrl.getOrderById);
router.post('/orders/:id/cancel', currentUser, ordersCtrl.cancelOrder);
router.post('/orders/:id/mark-paid', currentUser, requireRole('admin', 'organizer'), ordersCtrl.markPaid);
router.post(
  '/orders/:id/refund',
  currentUser,
  requireRole('admin'),
  [body('amount').optional().isFloat({ min: 0.01 }).withMessage('Amount must be positive'), validate],
  ordersCtrl.refundOrder
);

// Bookings
router.get('/bookings/my', currentUser, ordersCtrl.getMyBookings);
router.post('/bookings/:id/cancel', currentUser, ordersCtrl.cancelBooking);
router.post(
  '/bookings/manual',
  currentUser,
  requireRole('admin', 'organizer'),
  [
    body('event_id').isUUID().withMessage('event_id is required'),
    body('user_id').isUUID().withMessage('user_id is required'),
    body('ticket_type_id').isUUID().withMessage('ticket_type_id is required'),
    validate,
  ],
  ordersCtrl.createManualBooking
);

// Waitlist
router.post(
  '/waitlist',
  currentUser,
  [
    body('event_id').isUUID().withMessage('event_id is required'),
    body('ticket_type_id').isUUID().withMessage('ticket_type_id is required'),
    validate,
  ],
  waitlistCtrl.joinWaitlist
);
router.get('/waitlist/my', currentUser, waitlistCtrl.getMyWaitlist);
router.delete('/waitlist/:id', currentUser, waitlistCtrl.leaveWaitlist);
router.post('/waitlist/:id/accept', currentUser, waitlistCtrl.acceptOffer);

// Check-ins
router.post(
  '/checkins',
  currentUser,
  requireRole('admin', 'organizer'),
  [
    body('pass_code').trim().notEmpty().withMessage('pass_code is required'),
    body('event_id').isUUID().withMessage('event_id is required'),
    validate,
  ],
  checkinsCtrl.scanPassCode
);
router.put('/checkins/:id/toggle', currentUser, requireRole('admin', 'organizer'), checkinsCtrl.toggleCheckin);

module.exports = router;
