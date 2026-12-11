const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');

router.use(auth);

router.get('/organizer-dashboard', authorize('organizer'), reportController.getOrganizerDashboard);

router.use(authorize('admin'));

router.get('/dashboard', reportController.getDashboard);
router.get('/event-statistics', reportController.getEventStatistics);
router.get('/attendance', reportController.getAttendanceReport);
router.get('/monthly-registrations', reportController.getMonthlyRegistrations);
router.get('/popular-events', reportController.getPopularEvents);
router.get('/category-wise', reportController.getCategoryWise);
router.get('/export/events.csv', reportController.exportEventsCsv);
router.get('/export/registrations.csv', reportController.exportRegistrationsCsv);

module.exports = router;
