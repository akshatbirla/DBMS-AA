const { query } = require('../config/db');

const getDashboardStats = async () => {
  const [
    eventStatsRes,
    userCountRes,
    regStatsRes,
    attendanceStatsRes,
    recentEventsRes,
    recentRegsRes,
    upcomingEventsRes,
    monthlyTrendRes,
    categoryDistRes,
    tableCountRes,
  ] = await Promise.all([
    query(`
      SELECT
        COUNT(*)::INT AS total_events,
        COUNT(*) FILTER (WHERE status IN ('published', 'registration_open', 'registration_closed', 'ongoing'))::INT AS upcoming_events,
        COUNT(*) FILTER (WHERE status = 'completed')::INT AS completed_events,
        COUNT(*) FILTER (WHERE status = 'draft')::INT AS draft_events,
        COUNT(*) FILTER (WHERE status = 'cancelled')::INT AS cancelled_events
      FROM events
    `),
    query(`SELECT COUNT(*)::INT AS total_users FROM users`),
    query(`
      SELECT
        COUNT(*) FILTER (WHERE registration_status != 'cancelled')::INT AS total_registrations
      FROM registrations
    `),
    query(`
      SELECT
        COALESCE(ROUND(AVG(attendance_pct), 2), 0)::NUMERIC AS avg_attendance_pct
      FROM event_attendance_summary
      WHERE total_registrations > 0
    `),
    query(`
      SELECT e.id, e.title, e.event_date, e.status, c.category_name,
             get_available_seats(e.id) AS available_seats, e.max_participants
      FROM events e
      INNER JOIN categories c ON c.id = e.category_id
      ORDER BY e.created_at DESC
      LIMIT 5
    `),
    query(`
      SELECT r.id, u.full_name, u.email, e.title AS event_title,
             r.registration_date, r.registration_status
      FROM registrations r
      INNER JOIN users u ON u.id = r.user_id
      INNER JOIN events e ON e.id = r.event_id
      ORDER BY r.registration_date DESC
      LIMIT 5
    `),
    query(`
      SELECT e.id, e.title, e.event_date, e.venue, e.status,
             get_available_seats(e.id) AS available_seats, e.max_participants
      FROM events e
      WHERE e.event_date >= CURRENT_DATE
        AND e.status IN ('published', 'registration_open', 'registration_closed', 'ongoing')
      ORDER BY e.event_date ASC
      LIMIT 5
    `),
    query(`SELECT month, total_registrations, distinct_events, distinct_users FROM monthly_registration_stats`),
    query(`
      SELECT c.category_name, COUNT(e.id)::INT AS event_count
      FROM categories c
      LEFT JOIN events e ON e.category_id = c.id
      GROUP BY c.id, c.category_name
      ORDER BY event_count DESC, c.category_name ASC
    `),
    query(`
      SELECT COUNT(*)::INT AS table_count
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    `),
  ]);

  return {
    totals: {
      ...eventStatsRes.rows[0],
      total_users: userCountRes.rows[0].total_users,
      ...regStatsRes.rows[0],
      avg_attendance_pct: Number(attendanceStatsRes.rows[0].avg_attendance_pct || 0),
      table_count: tableCountRes.rows[0].table_count,
    },
    recentEvents: recentEventsRes.rows,
    recentRegistrations: recentRegsRes.rows,
    upcomingEvents: upcomingEventsRes.rows,
    monthlyTrend: monthlyTrendRes.rows,
    categoryDistribution: categoryDistRes.rows,
  };
};

const getEventStatistics = async () => {
  const { rows } = await query(`
    SELECT * FROM event_registration_summary
    ORDER BY event_date DESC
  `);
  return rows;
};

const getAttendanceReport = async () => {
  const { rows } = await query(`
    SELECT * FROM event_attendance_summary
    ORDER BY event_date DESC
  `);
  return rows;
};

const getMonthlyRegistrations = async () => {
  const { rows } = await query(`
    SELECT * FROM monthly_registration_stats
  `);
  return rows;
};

const getPopularEvents = async () => {
  const { rows } = await query(`
    SELECT
      e.id,
      e.title,
      c.category_name,
      e.event_date,
      e.status,
      e.max_participants,
      COUNT(r.id) FILTER (WHERE r.registration_status != 'cancelled')::INT AS active_registrations,
      ROUND(
        (COUNT(r.id) FILTER (WHERE r.registration_status != 'cancelled') * 100.0) / NULLIF(e.max_participants, 0),
        2
      ) AS capacity_utilization_pct
    FROM events e
    INNER JOIN categories c ON c.id = e.category_id
    LEFT JOIN registrations r ON r.event_id = e.id
    GROUP BY e.id, e.title, c.category_name, e.event_date, e.status, e.max_participants
    ORDER BY active_registrations DESC, capacity_utilization_pct DESC
    LIMIT 10
  `);
  return rows;
};

const getCategoryWiseReport = async () => {
  const { rows } = await query(`
    SELECT
      c.id,
      c.category_name,
      COUNT(DISTINCT e.id)::INT AS total_events,
      COUNT(r.id) FILTER (WHERE r.registration_status != 'cancelled')::INT AS total_registrations,
      COALESCE(SUM(e.max_participants), 0)::INT AS total_capacity
    FROM categories c
    LEFT JOIN events e ON e.category_id = c.id
    LEFT JOIN registrations r ON r.event_id = e.id
    GROUP BY c.id, c.category_name
    ORDER BY total_registrations DESC, total_events DESC
  `);
  return rows;
};

const getEventsForCsv = async () => {
  const { rows } = await query(`
    SELECT
      e.id,
      e.title,
      c.category_name,
      TO_CHAR(e.event_date, 'YYYY-MM-DD') AS event_date,
      e.start_time::TEXT,
      e.end_time::TEXT,
      e.venue,
      e.status,
      e.max_participants,
      ers.active_registrations,
      ers.available_seats,
      ers.capacity_utilization_pct
    FROM events e
    INNER JOIN categories c ON c.id = e.category_id
    LEFT JOIN event_registration_summary ers ON ers.event_id = e.id
    ORDER BY e.event_date DESC
  `);
  return rows;
};

const getRegistrationsForCsv = async () => {
  const { rows } = await query(`
    SELECT
      registration_id,
      full_name,
      email,
      phone,
      department,
      academic_year,
      event_title,
      TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
      TO_CHAR(registration_date, 'YYYY-MM-DD HH24:MI') AS registration_date,
      registration_status
    FROM participant_event_details
    ORDER BY registration_date DESC
  `);
  return rows;
};

module.exports = {
  getDashboardStats,
  getEventStatistics,
  getAttendanceReport,
  getMonthlyRegistrations,
  getPopularEvents,
  getCategoryWiseReport,
  getEventsForCsv,
  getRegistrationsForCsv,
};
