const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const registrationController = require('../controllers/registrationController');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

router.use(auth);

router.post(
  '/',
  authorize('student'),
  [body('event_id').isUUID().withMessage('Valid event ID is required')],
  validate,
  registrationController.createRegistration
);

router.get('/', authorize('admin'), registrationController.getAllRegistrations);
router.get('/my', registrationController.getMyRegistrations);
router.get('/event/:eventId', authorize('admin', 'organizer'), registrationController.getEventRegistrations);
router.put('/:id/cancel', registrationController.cancelRegistration);
router.get('/:id', registrationController.getRegistrationById);

module.exports = router;
