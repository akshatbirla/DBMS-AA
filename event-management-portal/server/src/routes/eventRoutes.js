const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();
const eventController = require('../controllers/eventController');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { JWT_SECRET } = require('../config/jwt');
const { createEventValidator, updateEventValidator } = require('../validators/eventValidator');

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ') && JWT_SECRET) {
    try {
      const token = authHeader.split(' ')[1];
      req.user = jwt.verify(token, JWT_SECRET);
    } catch {
      // Ignore invalid token on public routes
    }
  }
  next();
};

router.get('/', optionalAuth, eventController.getEvents);
router.get('/organizer/assigned', auth, authorize('organizer'), eventController.getOrganizerEvents);
router.get('/:id', optionalAuth, eventController.getEventById);

router.post('/', auth, authorize('admin'), createEventValidator, validate, eventController.createEvent);
router.put('/:id', auth, authorize('admin', 'organizer'), updateEventValidator, validate, eventController.updateEvent);
router.delete('/:id', auth, authorize('admin'), eventController.deleteEvent);

router.put('/:id/publish', auth, authorize('admin'), eventController.publishEvent);
router.put('/:id/open-registration', auth, authorize('admin'), eventController.openRegistration);
router.put('/:id/close-registration', auth, authorize('admin'), eventController.closeRegistration);
router.put('/:id/start', auth, authorize('admin', 'organizer'), eventController.startEvent);
router.put('/:id/complete', auth, authorize('admin', 'organizer'), eventController.completeEvent);
router.put('/:id/cancel', auth, authorize('admin'), eventController.cancelEvent);

router.get('/:id/organizers', auth, authorize('admin'), eventController.getEventOrganizers);
router.post('/:id/organizers', auth, authorize('admin'), eventController.assignOrganizer);
router.delete('/:id/organizers/:organizerId', auth, authorize('admin'), eventController.removeOrganizer);

module.exports = router;
