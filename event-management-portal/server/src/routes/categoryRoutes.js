const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { categoryValidator } = require('../validators/categoryValidator');

router.get('/', categoryController.getCategories);
router.post('/', auth, authorize('admin'), categoryValidator, validate, categoryController.createCategory);
router.put('/:id', auth, authorize('admin'), categoryValidator, validate, categoryController.updateCategory);
router.delete('/:id', auth, authorize('admin'), categoryController.deleteCategory);

module.exports = router;
