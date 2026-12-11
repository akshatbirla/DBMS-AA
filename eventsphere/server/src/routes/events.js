const router = require('express').Router();
const { body } = require('express-validator');
const eventsCtrl = require('../controllers/eventsController');
const ticketTypesCtrl = require('../controllers/ticketTypesController');
const addonsCtrl = require('../controllers/addonsController');
const promosCtrl = require('../controllers/promosController');
const questionsCtrl = require('../controllers/questionsController');
const checkinsCtrl = require('../controllers/checkinsController');
const { currentUser, optionalUser } = require('../middleware/currentUser');
const { requireRole, requireAdminOrAssignedOrganizer } = require('../middleware/requireRole');
const { validate } = require('../middleware/validate');

router.get('/', optionalUser, eventsCtrl.listEvents);
router.get('/:idOrSlug', optionalUser, eventsCtrl.getEventByIdOrSlug);

router.post(
  '/',
  currentUser,
  requireRole('admin'),
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('category_id').isUUID().withMessage('Category is required'),
    body('venue_id').isUUID().withMessage('Venue is required'),
    body('capacity').isInt({ min: 1 }).withMessage('Capacity must be >= 1'),
    validate,
  ],
  eventsCtrl.createEvent
);

router.put('/:id', currentUser, requireAdminOrAssignedOrganizer, eventsCtrl.updateEvent);
router.delete('/:id', currentUser, requireRole('admin'), eventsCtrl.deleteEvent);
router.post('/:id/duplicate', currentUser, requireRole('admin'), eventsCtrl.duplicateEvent);
router.put(
  '/:id/status',
  currentUser,
  requireRole('admin'),
  [
    body('status')
      .isIn(['draft', 'published', 'registration_open', 'registration_closed', 'ongoing', 'completed', 'cancelled'])
      .withMessage('Invalid status'),
    validate,
  ],
  eventsCtrl.updateEventStatus
);

router.post(
  '/:id/organizers',
  currentUser,
  requireRole('admin'),
  [body('user_id').isUUID().withMessage('Valid user_id is required'), validate],
  eventsCtrl.assignOrganizer
);
router.delete('/:id/organizers/:userId', currentUser, requireRole('admin'), eventsCtrl.removeOrganizer);

router.get('/:id/attendees', currentUser, requireAdminOrAssignedOrganizer, eventsCtrl.getEventAttendees);
router.get('/:id/stats', currentUser, requireAdminOrAssignedOrganizer, eventsCtrl.getEventStats);

router.get('/:id/dates', optionalUser, eventsCtrl.getEventDates);
router.post('/:id/dates', currentUser, requireRole('admin'), eventsCtrl.addEventDate);
router.put('/:id/dates/:dateId', currentUser, requireRole('admin'), eventsCtrl.updateEventDate);
router.delete('/:id/dates/:dateId', currentUser, requireRole('admin'), eventsCtrl.deleteEventDate);

router.get('/:id/ticket-types', optionalUser, ticketTypesCtrl.listByEvent);
router.get('/:id/addons', optionalUser, addonsCtrl.listByEvent);
router.get('/:id/promos', currentUser, requireAdminOrAssignedOrganizer, promosCtrl.listByEvent);
router.get('/:id/questions', optionalUser, questionsCtrl.listByEvent);
router.get('/:id/checkins', currentUser, requireAdminOrAssignedOrganizer, checkinsCtrl.getEventCheckins);

module.exports = router;
