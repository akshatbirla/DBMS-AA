const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

const createUserValidator = [
  body('full_name').trim().isLength({ min: 3, max: 100 }).withMessage('Full name must be 3-100 characters'),
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').isIn(['admin', 'organizer', 'student']).withMessage('Role must be admin, organizer, or student'),
];

router.use(auth);

router.get('/', authorize('admin'), userController.getUsers);
router.post('/', authorize('admin'), createUserValidator, validate, userController.createUser);
router.get('/:id', userController.getUserById);
router.put('/:id', userController.updateUser);
router.delete('/:id', authorize('admin'), userController.deleteUser);
router.put('/:id/toggle-active', authorize('admin'), userController.toggleActiveUser);

module.exports = router;
