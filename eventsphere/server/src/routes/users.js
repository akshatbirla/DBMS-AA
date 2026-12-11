const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/usersController');
const { currentUser } = require('../middleware/currentUser');
const { requireRole } = require('../middleware/requireRole');
const { validate } = require('../middleware/validate');

router.get('/personas', ctrl.getPersonas);

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('role').optional().isIn(['admin', 'organizer', 'student']).withMessage('Invalid role'),
    validate,
  ],
  ctrl.createUser
);

router.get('/', currentUser, requireRole('admin'), ctrl.listUsers);
router.get('/:id', currentUser, ctrl.getUserById);
router.put('/:id', currentUser, ctrl.updateUser);
router.put(
  '/:id/role',
  currentUser,
  requireRole('admin'),
  [body('role').isIn(['admin', 'organizer', 'student']).withMessage('Invalid role'), validate],
  ctrl.updateUserRole
);
router.delete('/:id', currentUser, requireRole('admin'), ctrl.deleteUser);

module.exports = router;
