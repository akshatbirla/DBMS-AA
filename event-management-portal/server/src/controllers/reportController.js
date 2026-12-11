const { query } = require('../config/db');
const reportService = require('../services/reportService');
const { toCsv } = require('../utils/csvHelper');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/reports/dashboard (admin)
const getDashboard = asyncHandler(async (req, res) => {
  const data = await reportService.getDashboardStats();
  res.json({ success: true, data });
});

// GET /api/reports/organizer-dashboard (organizer — filtered to assigned events only)
const getOrganizerDashboard = asyncHandler(async (req, res) => {
  const organizerId = req.user.id;

  const [totalsRes, upcomingRes, recentRegsRes] = await Promise.all([
    query(
      `SELECT
         COUNT(DISTINCT eo.event_id)::INT AS assigned_events,
         COUNT(DISTINCT eo.event_id) FILTER (WHERE e.event_date >= CURRENT_DATE AND e.status != 'cancelled')::INT AS upcoming_events,
         COUNT(r.id) FILTER (WHERE r.registration_status != 'cancelled')::INT AS total_registrations,
         COALESCE(SUM(e.max_participants), 0)::INT AS total_capacity
       FROM event_organizers eo
       INNER JOIN events e ON e.id = eo.event_id
       LEFT JOIN registrations r ON r.event_id = e.id
       WHERE eo.organizer_id = $1`,
      [organizerId]
    ),
    query(
      `SELECT e.id, e.title, e.event_date, e.venue, e.status, e.max_participants,
              get_available_seats(e.id) AS available_seats, c.category_name
       FROM event_organizers eo
       INNER JOIN events e ON e.id = eo.event_id
       INNER JOIN categories c ON c.id = e.category_id
       WHERE eo.organizer_id = $1
       ORDER BY e.event_date ASC
       LIMIT 5`,
      [organizerId]
    ),
    query(
      `SELECT r.id, u.full_name, u.email, e.title AS event_title,
              r.registration_date, r.registration_status
       FROM event_organizers eo
       INNER JOIN events e ON e.id = eo.event_id
       INNER JOIN registrations r ON r.event_id = e.id
       INNER JOIN users u ON u.id = r.user_id
       WHERE eo.organizer_id = $1
       ORDER BY r.registration_date DESC
       LIMIT 5`,
      [organizerId]
    ),
  ]);

  res.json({
    success: true,
    data: {
      totals: totalsRes.rows[0],
      upcomingEvents: upcomingRes.rows,
      recentRegistrations: recentRegsRes.rows,
    },
  });
});

// GET /api/reports/event-statistics (admin)
const getEventStatistics = asyncHandler(async (req, res) => {
  const data = await reportService.getEventStatistics();
  res.json({ success: true, data });
});

// GET /api/reports/attendance (admin)
const getAttendanceReport = asyncHandler(async (req, res) => {
  const data = await reportService.getAttendanceReport();
  res.json({ success: true, data });
});

// GET /api/reports/monthly-registrations (admin)
const getMonthlyRegistrations = asyncHandler(async (req, res) => {
  const data = await reportService.getMonthlyRegistrations();
  res.json({ success: true, data });
});

// GET /api/reports/popular-events (admin)
const getPopularEvents = asyncHandler(async (req, res) => {
  const data = await reportService.getPopularEvents();
  res.json({ success: true, data });
});

// GET /api/reports/category-wise (admin)
const getCategoryWise = asyncHandler(async (req, res) => {
  const data = await reportService.getCategoryWiseReport();
  res.json({ success: true, data });
});

// GET /api/reports/export/events.csv (admin)
const exportEventsCsv = asyncHandler(async (req, res) => {
  const rows = await reportService.getEventsForCsv();
  const headers = [
    { key: 'id', label: 'Event ID' },
    { key: 'title', label: 'Title' },
    { key: 'category_name', label: 'Category' },
    { key: 'event_date', label: 'Event Date' },
    { key: 'start_time', label: 'Start Time' },
    { key: 'end_time', label: 'End Time' },
    { key: 'venue', label: 'Venue' },
    { key: 'status', label: 'Status' },
    { key: 'max_participants', label: 'Max Capacity' },
    { key: 'active_registrations', label: 'Active Registrations' },
    { key: 'available_seats', label: 'Available Seats' },
    { key: 'capacity_utilization_pct', label: 'Utilization %' },
  ];

  const csv = toCsv(headers, rows);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="events_report.csv"');
  res.status(200).send(csv);
});

// GET /api/reports/export/registrations.csv (admin)
const exportRegistrationsCsv = asyncHandler(async (req, res) => {
  const rows = await reportService.getRegistrationsForCsv();
  const headers = [
    { key: 'registration_id', label: 'Registration ID' },
    { key: 'full_name', label: 'Participant Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'department', label: 'Department' },
    { key: 'academic_year', label: 'Year' },
    { key: 'event_title', label: 'Event' },
    { key: 'event_date', label: 'Event Date' },
    { key: 'registration_date', label: 'Registered At' },
    { key: 'registration_status', label: 'Status' },
  ];

  const csv = toCsv(headers, rows);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="registrations_report.csv"');
  res.status(200).send(csv);
});

module.exports = {
  getDashboard,
  getOrganizerDashboard,
  getEventStatistics,
  getAttendanceReport,
  getMonthlyRegistrations,
  getPopularEvents,
  getCategoryWise,
  exportEventsCsv,
  exportRegistrationsCsv,
};
