const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');

router.use(auth);
router.use(authorize('admin', 'organizer'));

router.get('/event/:eventId', attendanceController.getEventAttendance);
router.post('/', attendanceController.markAttendance);
router.put('/:id', attendanceController.updateAttendance);

module.exports = router;
