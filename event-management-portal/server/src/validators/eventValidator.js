const { body } = require('express-validator');

const createEventValidator = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Event title must be between 3 and 200 characters'),
  body('description')
    .trim()
    .isLength({ min: 10 })
    .withMessage('Description must be at least 10 characters'),
  body('category_id')
    .isUUID()
    .withMessage('Valid category is required'),
  body('event_date')
    .isISO8601()
    .withMessage('Valid event date is required')
    .custom((val) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const eventDate = new Date(val);
      if (eventDate < today) {
        throw new Error('Event date must be today or in the future');
      }
      return true;
    }),
  body('start_time')
    .matches(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/)
    .withMessage('Valid start time (HH:MM) is required'),
  body('end_time')
    .matches(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/)
    .withMessage('Valid end time (HH:MM) is required')
    .custom((val, { req }) => {
      if (req.body.start_time && val <= req.body.start_time) {
        throw new Error('End time must be after start time');
      }
      return true;
    }),
  body('venue')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Venue is required (max 200 characters)'),
  body('max_participants')
    .isInt({ min: 1, max: 5000 })
    .withMessage('Max participants must be between 1 and 5000'),
  body('registration_deadline')
    .isISO8601()
    .withMessage('Valid registration deadline is required')
    .custom((val, { req }) => {
      if (req.body.event_date) {
        const deadlineDate = new Date(val).toISOString().slice(0, 10);
        const eventDate = new Date(req.body.event_date).toISOString().slice(0, 10);
        if (deadlineDate > eventDate) {
          throw new Error('Registration deadline must be on or before the event date');
        }
      }
      return true;
    }),
];

const updateEventValidator = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Event title must be between 3 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10 })
    .withMessage('Description must be at least 10 characters'),
  body('category_id')
    .optional()
    .isUUID()
    .withMessage('Valid category is required'),
  body('event_date')
    .optional()
    .isISO8601()
    .withMessage('Valid event date is required'),
  body('start_time')
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/)
    .withMessage('Valid start time is required'),
  body('end_time')
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/)
    .withMessage('Valid end time is required'),
  body('venue')
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Venue must be between 2 and 200 characters'),
  body('max_participants')
    .optional()
    .isInt({ min: 1, max: 5000 })
    .withMessage('Max participants must be between 1 and 5000'),
  body('registration_deadline')
    .optional()
    .isISO8601()
    .withMessage('Valid registration deadline is required'),
];

module.exports = {
  createEventValidator,
  updateEventValidator,
};
