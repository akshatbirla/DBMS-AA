const { body } = require('express-validator');

const categoryValidator = [
  body('category_name')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Category name must be between 2 and 80 characters'),
  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must be under 500 characters'),
  body('color')
    .optional({ values: 'falsy' })
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage('Color must be a valid hex code (e.g., #4F46E5)'),
];

module.exports = {
  categoryValidator,
};
