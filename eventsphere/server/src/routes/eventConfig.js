const router = require('express').Router();
const { body } = require('express-validator');
const ticketTypesCtrl = require('../controllers/ticketTypesController');
const addonsCtrl = require('../controllers/addonsController');
const promosCtrl = require('../controllers/promosController');
const questionsCtrl = require('../controllers/questionsController');
const { currentUser } = require('../middleware/currentUser');
const { requireRole } = require('../middleware/requireRole');
const { validate } = require('../middleware/validate');

// Ticket Types
router.post(
  '/ticket-types',
  currentUser,
  requireRole('admin', 'organizer'),
  [
    body('event_id').isUUID().withMessage('event_id is required'),
    body('name').trim().notEmpty().withMessage('Ticket name is required'),
    body('kind').isIn(['free', 'paid', 'donation', 'tiered']).withMessage('Invalid ticket kind'),
    body('quantity_limit').isInt({ min: 1 }).withMessage('quantity_limit must be >= 1'),
    validate,
  ],
  ticketTypesCtrl.create
);
router.put('/ticket-types/:id', currentUser, requireRole('admin', 'organizer'), ticketTypesCtrl.update);
router.delete('/ticket-types/:id', currentUser, requireRole('admin', 'organizer'), ticketTypesCtrl.remove);

// Add-ons
router.post(
  '/addons',
  currentUser,
  requireRole('admin', 'organizer'),
  [
    body('event_id').isUUID().withMessage('event_id is required'),
    body('name').trim().notEmpty().withMessage('Add-on name is required'),
    validate,
  ],
  addonsCtrl.create
);
router.put('/addons/:id', currentUser, requireRole('admin', 'organizer'), addonsCtrl.update);
router.delete('/addons/:id', currentUser, requireRole('admin', 'organizer'), addonsCtrl.remove);

// Promo Codes
router.post(
  '/promos/validate',
  [
    body('event_id').isUUID().withMessage('event_id is required'),
    body('code').trim().notEmpty().withMessage('Promo code is required'),
    validate,
  ],
  promosCtrl.validateCode
);
router.post(
  '/promos',
  currentUser,
  requireRole('admin', 'organizer'),
  [
    body('event_id').isUUID().withMessage('event_id is required'),
    body('code').trim().notEmpty().withMessage('Promo code is required'),
    body('discount_type').isIn(['percent', 'flat']).withMessage('Invalid discount_type'),
    body('discount_value').isFloat({ min: 0 }).withMessage('discount_value must be >= 0'),
    validate,
  ],
  promosCtrl.create
);
router.put('/promos/:id', currentUser, requireRole('admin', 'organizer'), promosCtrl.update);
router.delete('/promos/:id', currentUser, requireRole('admin', 'organizer'), promosCtrl.remove);

// Registration Questions
router.post(
  '/questions',
  currentUser,
  requireRole('admin', 'organizer'),
  [
    body('event_id').isUUID().withMessage('event_id is required'),
    body('question_text').trim().notEmpty().withMessage('Question text is required'),
    body('question_type').isIn(['text', 'single_choice', 'yes_no']).withMessage('Invalid question_type'),
    validate,
  ],
  questionsCtrl.create
);
router.put('/questions/:id', currentUser, requireRole('admin', 'organizer'), questionsCtrl.update);
router.delete('/questions/:id', currentUser, requireRole('admin', 'organizer'), questionsCtrl.remove);

module.exports = router;
