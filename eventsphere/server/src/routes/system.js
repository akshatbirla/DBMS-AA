const router = require('express').Router();
const { body } = require('express-validator');
const venuesCtrl = require('../controllers/venuesController');
const categoriesCtrl = require('../controllers/categoriesController');
const organizersCtrl = require('../controllers/organizersController');
const insightsCtrl = require('../controllers/insightsController');
const alertsCtrl = require('../controllers/alertsController');
const activityLogCtrl = require('../controllers/activityLogController');
const settingsCtrl = require('../controllers/settingsController');
const { currentUser } = require('../middleware/currentUser');
const { requireRole } = require('../middleware/requireRole');
const { validate } = require('../middleware/validate');

// Venues
router.get('/venues', venuesCtrl.list);
router.post(
  '/venues',
  currentUser,
  requireRole('admin'),
  [
    body('name').trim().notEmpty().withMessage('Venue name is required'),
    body('capacity').isInt({ min: 1 }).withMessage('Capacity must be >= 1'),
    validate,
  ],
  venuesCtrl.create
);
router.put('/venues/:id', currentUser, requireRole('admin'), venuesCtrl.update);
router.delete('/venues/:id', currentUser, requireRole('admin'), venuesCtrl.remove);

// Categories
router.get('/categories', categoriesCtrl.list);
router.post(
  '/categories',
  currentUser,
  requireRole('admin'),
  [body('name').trim().notEmpty().withMessage('Category name is required'), validate],
  categoriesCtrl.create
);
router.put('/categories/:id', currentUser, requireRole('admin'), categoriesCtrl.update);
router.delete('/categories/:id', currentUser, requireRole('admin'), categoriesCtrl.remove);

// Organizers
router.get('/organizers/:slug', organizersCtrl.getBySlug);
router.put('/organizers/:id', currentUser, requireRole('admin'), organizersCtrl.update);

// Insights (Admin only)
router.get('/insights/overview', currentUser, requireRole('admin'), insightsCtrl.getOverview);
router.get('/insights/sales-by-event', currentUser, requireRole('admin'), insightsCtrl.getSalesByEvent);
router.get('/insights/bookings-by-month', currentUser, requireRole('admin'), insightsCtrl.getBookingsByMonth);
router.get('/insights/ticket-sales', currentUser, requireRole('admin'), insightsCtrl.getTicketSales);
router.get('/insights/promo-usage', currentUser, requireRole('admin'), insightsCtrl.getPromoUsage);
router.get('/insights/turnout', currentUser, requireRole('admin'), insightsCtrl.getTurnout);

// Alerts
router.get('/alerts/my', currentUser, alertsCtrl.getMyAlerts);
router.put('/alerts/read-all', currentUser, alertsCtrl.markAllRead);
router.put('/alerts/:id/read', currentUser, alertsCtrl.markRead);
router.post(
  '/alerts/broadcast',
  currentUser,
  requireRole('admin', 'organizer'),
  [
    body('event_id').isUUID().withMessage('event_id is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('message').trim().notEmpty().withMessage('Message is required'),
    validate,
  ],
  alertsCtrl.broadcastToEvent
);

// Activity Log & Settings
router.get('/activity-log', currentUser, requireRole('admin'), activityLogCtrl.list);
router.get('/settings', settingsCtrl.getSettings);
router.put('/settings', currentUser, requireRole('admin'), settingsCtrl.updateSettings);

module.exports = router;
