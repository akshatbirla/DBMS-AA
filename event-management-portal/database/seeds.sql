-- ============================================================================
-- EventSphere - Seed Data (Demo Environment)
-- Run after schema.sql, views.sql, functions.sql, triggers.sql
-- Demo account credentials are documented in README.md and PROJECT_MASTER.md.
-- ============================================================================

-- 1. USERS (1 Admin, 2 Organizers, 10 Students)
INSERT INTO users (id, full_name, email, phone, password_hash, organization, department, academic_year, role, is_active) VALUES
('11111111-1111-4111-8111-111111111101', 'Aarav Sharma', 'admin@eventsphere.local', '9876543210', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'Administration', NULL, 'admin', TRUE),
('11111111-1111-4111-8111-111111111102', 'Priya Patel', 'priya@eventsphere.local', '9876543211', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'CSE', NULL, 'organizer', TRUE),
('11111111-1111-4111-8111-111111111103', 'Rohan Mehta', 'rohan@eventsphere.local', '9876543212', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'ECE', NULL, 'organizer', TRUE),
('11111111-1111-4111-8111-111111111104', 'Ananya Gupta', 'ananya@eventsphere.local', '9876543213', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'CSE', 3, 'student', TRUE),
('11111111-1111-4111-8111-111111111105', 'Vikram Singh', 'vikram@eventsphere.local', '9876543214', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'ME', 4, 'student', TRUE),
('11111111-1111-4111-8111-111111111106', 'Sneha Joshi', 'sneha@eventsphere.local', '9876543215', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'ECE', 2, 'student', TRUE),
('11111111-1111-4111-8111-111111111107', 'Arjun Nair', 'arjun@eventsphere.local', '9876543216', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'CSE', 2, 'student', TRUE),
('11111111-1111-4111-8111-111111111108', 'Kavya Reddy', 'kavya@eventsphere.local', '9876543217', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'CE', 3, 'student', TRUE),
('11111111-1111-4111-8111-111111111109', 'Aditya Kumar', 'aditya@eventsphere.local', '9876543218', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'CSE', 1, 'student', TRUE),
('11111111-1111-4111-8111-111111111110', 'Ishita Verma', 'ishita@eventsphere.local', '9876543219', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'ECE', 4, 'student', TRUE),
('11111111-1111-4111-8111-111111111111', 'Rahul Yadav', 'rahul@eventsphere.local', '9876543220', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'ME', 2, 'student', TRUE),
('11111111-1111-4111-8111-111111111112', 'Pooja Sharma', 'pooja@eventsphere.local', '9876543221', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'CE', 1, 'student', TRUE),
('11111111-1111-4111-8111-111111111113', 'Nikhil Jain', 'nikhil@eventsphere.local', '9876543222', '$2a$10$VFuRtkMKLal5VfZK5IYXau0TSBqvyIP2fTiRzknryWJmjrrmuwj56', 'Acropolis Institute of Technology & Research', 'CSE', 3, 'student', TRUE)
ON CONFLICT (id) DO NOTHING;

-- 2. CATEGORIES (8)
INSERT INTO categories (id, category_name, description, color) VALUES
('22222222-2222-4222-8222-222222222201', 'Technical', 'Technical symposiums, coding challenges, and engineering showcases', '#4F46E5'),
('22222222-2222-4222-8222-222222222202', 'Cultural', 'Music, dance, drama, and annual cultural celebrations', '#4F46E5'),
('22222222-2222-4222-8222-222222222203', 'Sports', 'Inter-college and intra-college athletic tournaments', '#4F46E5'),
('22222222-2222-4222-8222-222222222204', 'Workshop', 'Hands-on skill-building and lab training sessions', '#4F46E5'),
('22222222-2222-4222-8222-222222222205', 'Seminar', 'Expert talks, guest lectures, and academic panels', '#4F46E5'),
('22222222-2222-4222-8222-222222222206', 'Competition', 'Debates, quizzes, and competitive programming contests', '#4F46E5'),
('22222222-2222-4222-8222-222222222207', 'Social', 'Community outreach, charity drives, and awareness campaigns', '#4F46E5'),
('22222222-2222-4222-8222-222222222208', 'Hackathon', '24-hour and 36-hour product building marathons', '#4F46E5')
ON CONFLICT (id) DO NOTHING;

-- 3. EVENTS (8, covering every lifecycle status)
INSERT INTO events (
    id, title, description, category_id, event_date, start_time, end_time,
    venue, max_participants, registration_deadline, status, created_by
) VALUES
(
    '33333333-3333-4333-8333-333333333301',
    'TechFest 2026 — National Level Hackathon',
    'A 24-hour national-level hackathon challenging student teams to build real-world software and hardware prototypes.',
    '22222222-2222-4222-8222-222222222208',
    '2026-12-28', '09:00', '21:00',
    'Innovation Center & Main Auditorium', 200, '2026-12-25 23:59:00+05:30',
    'registration_open', '11111111-1111-4111-8111-111111111101'
),
(
    '33333333-3333-4333-8333-333333333302',
    'Cultural Night — Annual Fest',
    'An evening celebrating campus talent with classical and contemporary music, dance performances, and theater.',
    '22222222-2222-4222-8222-222222222202',
    '2027-01-15', '17:00', '22:00',
    'Open Air Amphitheater', 500, '2027-01-12 23:59:00+05:30',
    'published', '11111111-1111-4111-8111-111111111101'
),
(
    '33333333-3333-4333-8333-333333333303',
    'Inter-College Cricket Tournament',
    'Annual T20 knockout cricket tournament featuring engineering colleges across the region.',
    '22222222-2222-4222-8222-222222222203',
    '2027-01-22', '08:00', '18:00',
    'University Sports Ground', 150, '2027-01-18 23:59:00+05:30',
    'registration_open', '11111111-1111-4111-8111-111111111101'
),
(
    '33333333-3333-4333-8333-333333333304',
    'AI & Machine Learning Workshop',
    'Hands-on lab workshop covering supervised learning, feature engineering, and model evaluation with Python.',
    '22222222-2222-4222-8222-222222222204',
    '2027-01-08', '10:00', '16:00',
    'CS Lab 302, Block B', 10, '2027-01-05 23:59:00+05:30',
    'registration_closed', '11111111-1111-4111-8111-111111111101'
),
(
    '33333333-3333-4333-8333-333333333305',
    'DBMS Seminar — Database Design in Practice',
    'Industry seminar on relational modeling, normalization, ACID transactions, and query optimization.',
    '22222222-2222-4222-8222-222222222205',
    '2026-11-20', '11:00', '14:00',
    'Seminar Hall 1, Block A', 120, '2026-11-18 23:59:00+05:30',
    'completed', '11111111-1111-4111-8111-111111111101'
),
(
    '33333333-3333-4333-8333-333333333306',
    'Code Clash — Competitive Programming',
    'Timed algorithmic problem-solving contest testing data structures, dynamic programming, and graph theory.',
    '22222222-2222-4222-8222-222222222206',
    '2026-12-11', '14:00', '18:00',
    'Central Computing Center', 100, '2026-12-10 23:59:00+05:30',
    'ongoing', '11111111-1111-4111-8111-111111111101'
),
(
    '33333333-3333-4333-8333-333333333307',
    'Robotics Expo 2026',
    'Showcase of autonomous rovers, line followers, and IoT robotics projects built by students.',
    '22222222-2222-4222-8222-222222222201',
    '2027-02-10', '10:00', '17:00',
    'Mechanical Atrium', 180, '2027-02-05 23:59:00+05:30',
    'draft', '11111111-1111-4111-8111-111111111101'
),
(
    '33333333-3333-4333-8333-333333333308',
    'Charity Run 2026',
    '5K campus marathon raising funds for local primary education.',
    '22222222-2222-4222-8222-222222222207',
    '2027-02-18', '06:30', '09:30',
    'Main Campus Gate', 300, '2027-02-15 23:59:00+05:30',
    'cancelled', '11111111-1111-4111-8111-111111111101'
)
ON CONFLICT (id) DO NOTHING;

-- 4. EVENT_ORGANIZERS (Priya -> events 1, 3; Rohan -> events 2, 6)
INSERT INTO event_organizers (id, event_id, organizer_id, assigned_by) VALUES
('44444444-4444-4444-8444-444444444401', '33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111102', '11111111-1111-4111-8111-111111111101'),
('44444444-4444-4444-8444-444444444402', '33333333-3333-4333-8333-333333333303', '11111111-1111-4111-8111-111111111102', '11111111-1111-4111-8111-111111111101'),
('44444444-4444-4444-8444-444444444403', '33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111103', '11111111-1111-4111-8111-111111111101'),
('44444444-4444-4444-8444-444444444404', '33333333-3333-4333-8333-333333333306', '11111111-1111-4111-8111-111111111103', '11111111-1111-4111-8111-111111111101')
ON CONFLICT (event_id, organizer_id) DO NOTHING;

-- 5. REGISTRATIONS (28 registrations across events 1-6; event 4 is 9/10 nearly full)
INSERT INTO registrations (id, user_id, event_id, registration_date, registration_status) VALUES
-- Event 1: TechFest 2026
('55555555-5555-4555-8555-555555555501', '11111111-1111-4111-8111-111111111104', '33333333-3333-4333-8333-333333333301', '2026-11-28 10:15:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555502', '11111111-1111-4111-8111-111111111105', '33333333-3333-4333-8333-333333333301', '2026-11-29 14:20:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555503', '11111111-1111-4111-8111-111111111107', '33333333-3333-4333-8333-333333333301', '2026-12-01 09:30:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555504', '11111111-1111-4111-8111-111111111109', '33333333-3333-4333-8333-333333333301', '2026-12-02 16:45:00+05:30', 'cancelled'),
('55555555-5555-4555-8555-555555555505', '11111111-1111-4111-8111-111111111113', '33333333-3333-4333-8333-333333333301', '2026-12-03 11:00:00+05:30', 'registered'),

-- Event 2: Cultural Night
('55555555-5555-4555-8555-555555555506', '11111111-1111-4111-8111-111111111106', '33333333-3333-4333-8333-333333333302', '2026-12-04 12:10:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555507', '11111111-1111-4111-8111-111111111108', '33333333-3333-4333-8333-333333333302', '2026-12-05 15:00:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555508', '11111111-1111-4111-8111-111111111110', '33333333-3333-4333-8333-333333333302', '2026-12-06 18:20:00+05:30', 'registered'),

-- Event 3: Inter-College Cricket Tournament
('55555555-5555-4555-8555-555555555509', '11111111-1111-4111-8111-111111111105', '33333333-3333-4333-8333-333333333303', '2026-12-07 08:45:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555510', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333303', '2026-12-08 09:15:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555511', '11111111-1111-4111-8111-111111111112', '33333333-3333-4333-8333-333333333303', '2026-12-09 13:30:00+05:30', 'cancelled'),

-- Event 4: AI & Machine Learning Workshop (9/10 nearly full)
('55555555-5555-4555-8555-555555555512', '11111111-1111-4111-8111-111111111104', '33333333-3333-4333-8333-333333333304', '2026-11-25 10:00:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555513', '11111111-1111-4111-8111-111111111105', '33333333-3333-4333-8333-333333333304', '2026-11-26 11:00:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555514', '11111111-1111-4111-8111-111111111106', '33333333-3333-4333-8333-333333333304', '2026-11-27 12:00:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555515', '11111111-1111-4111-8111-111111111107', '33333333-3333-4333-8333-333333333304', '2026-11-28 13:00:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555516', '11111111-1111-4111-8111-111111111108', '33333333-3333-4333-8333-333333333304', '2026-11-29 14:00:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555517', '11111111-1111-4111-8111-111111111109', '33333333-3333-4333-8333-333333333304', '2026-11-30 15:00:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555518', '11111111-1111-4111-8111-111111111110', '33333333-3333-4333-8333-333333333304', '2026-12-01 16:00:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555519', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333304', '2026-12-02 17:00:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555520', '11111111-1111-4111-8111-111111111113', '33333333-3333-4333-8333-333333333304', '2026-12-03 18:00:00+05:30', 'registered'),

-- Event 5: DBMS Seminar (completed, attended/absent)
('55555555-5555-4555-8555-555555555521', '11111111-1111-4111-8111-111111111104', '33333333-3333-4333-8333-333333333305', '2026-11-10 10:00:00+05:30', 'attended'),
('55555555-5555-4555-8555-555555555522', '11111111-1111-4111-8111-111111111106', '33333333-3333-4333-8333-333333333305', '2026-11-11 11:30:00+05:30', 'attended'),
('55555555-5555-4555-8555-555555555523', '11111111-1111-4111-8111-111111111107', '33333333-3333-4333-8333-333333333305', '2026-11-12 12:15:00+05:30', 'absent'),
('55555555-5555-4555-8555-555555555524', '11111111-1111-4111-8111-111111111110', '33333333-3333-4333-8333-333333333305', '2026-11-13 14:40:00+05:30', 'attended'),
('55555555-5555-4555-8555-555555555525', '11111111-1111-4111-8111-111111111112', '33333333-3333-4333-8333-333333333305', '2026-11-14 16:00:00+05:30', 'attended'),

-- Event 6: Code Clash (ongoing)
('55555555-5555-4555-8555-555555555526', '11111111-1111-4111-8111-111111111104', '33333333-3333-4333-8333-333333333306', '2026-12-05 10:30:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555527', '11111111-1111-4111-8111-111111111107', '33333333-3333-4333-8333-333333333306', '2026-12-06 11:45:00+05:30', 'registered'),
('55555555-5555-4555-8555-555555555528', '11111111-1111-4111-8111-111111111113', '33333333-3333-4333-8333-333333333306', '2026-12-07 15:20:00+05:30', 'registered')
ON CONFLICT (user_id, event_id) DO NOTHING;

-- 6. ATTENDANCE (for completed event 5)
INSERT INTO attendance (id, registration_id, attendance_status, marked_by, marked_at) VALUES
('66666666-6666-4666-8666-666666666601', '55555555-5555-4555-8555-555555555521', 'present', '11111111-1111-4111-8111-111111111101', '2026-11-20 11:30:00+05:30'),
('66666666-6666-4666-8666-666666666602', '55555555-5555-4555-8555-555555555522', 'present', '11111111-1111-4111-8111-111111111101', '2026-11-20 11:31:00+05:30'),
('66666666-6666-4666-8666-666666666603', '55555555-5555-4555-8555-555555555523', 'absent',  '11111111-1111-4111-8111-111111111101', '2026-11-20 11:32:00+05:30'),
('66666666-6666-4666-8666-666666666604', '55555555-5555-4555-8555-555555555524', 'present', '11111111-1111-4111-8111-111111111101', '2026-11-20 11:33:00+05:30'),
('66666666-6666-4666-8666-666666666605', '55555555-5555-4555-8555-555555555525', 'present', '11111111-1111-4111-8111-111111111101', '2026-11-20 11:34:00+05:30')
ON CONFLICT (registration_id) DO NOTHING;

-- Note: trg_notify_on_registration automatically inserts notifications for each registration above.
