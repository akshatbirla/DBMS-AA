# EventSphere — API Documentation

Base URL: `http://localhost:5000/api`

Standard Response Envelope:
- Success: `{ "success": true, "data": ... }` (paginated lists also include `"pagination": { page, limit, total, totalPages }`)
- Error: `{ "success": false, "message": "...", "errors"?: { field: msg } }`

## Auth
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register participant (always forces `role = 'student'`) |
| POST | `/auth/login` | Public | Login with email + password, returns JWT (24h) |
| POST | `/auth/logout` | Public | Logout confirmation |
| POST | `/auth/forgot-password` | Public | Generates SHA-256 reset token (returns demo token) |
| POST | `/auth/reset-password` | Public | Verifies token + updates password |
| GET | `/auth/me` | Auth | Returns current user profile |

## Users
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/users` | Admin | List/search/filter users with pagination |
| GET | `/users/:id` | Admin / Self | Get user details |
| POST | `/users` | Admin | Create user with explicit role (`admin`/`organizer`/`student`) |
| PUT | `/users/:id` | Admin / Self | Update profile or password (self cannot change own role) |
| DELETE | `/users/:id` | Admin | Delete user (blocks self & last admin) |
| PUT | `/users/:id/toggle-active` | Admin | Activate/deactivate user |

## Categories
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/categories` | Public | List categories with event counts |
| POST | `/categories` | Admin | Create category |
| PUT | `/categories/:id` | Admin | Update category |
| DELETE | `/categories/:id` | Admin | Delete category (blocked if events reference it) |

## Events
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/events` | Public / Admin | Discover events (draft/cancelled hidden from public) |
| GET | `/events/organizer/assigned` | Organizer | List events assigned to logged-in organizer |
| GET | `/events/:id` | Public / Auth | Event details + `available_seats` + stats + organizers |
| POST | `/events` | Admin | Create event (draft or published) |
| PUT | `/events/:id` | Admin / Assigned Org | Admin full edit; Organizer limited edit |
| DELETE | `/events/:id` | Admin | Hard-delete if 0 registrations; sets `cancelled` otherwise |
| PUT | `/events/:id/publish` | Admin | `draft -> published` |
| PUT | `/events/:id/open-registration` | Admin | `published/registration_closed -> registration_open` |
| PUT | `/events/:id/close-registration` | Admin | `registration_open -> registration_closed` |
| PUT | `/events/:id/start` | Admin / Assigned Org | `-> ongoing` |
| PUT | `/events/:id/complete` | Admin / Assigned Org | `ongoing -> completed` |
| PUT | `/events/:id/cancel` | Admin | `-> cancelled` |
| GET | `/events/:id/organizers` | Admin | List assigned organizers |
| POST | `/events/:id/organizers` | Admin | Assign organizer (`{ organizer_id }`) |
| DELETE | `/events/:id/organizers/:organizerId` | Admin | Remove organizer |

## Registrations
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/registrations` | Student | Transactional registration (`FOR UPDATE` row lock) |
| GET | `/registrations` | Admin | List all registrations with filters |
| GET | `/registrations/my` | Auth | Current user's registrations |
| GET | `/registrations/event/:eventId` | Admin / Assigned Org | Event participant roster |
| PUT | `/registrations/:id/cancel` | Owner / Admin | Transactional cancellation |
| GET | `/registrations/:id` | Owner / Admin / Org | Single registration details |

## Attendance
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/attendance/event/:eventId` | Admin / Assigned Org | Event attendance sheet + summary |
| POST | `/attendance` | Admin / Assigned Org | Upsert single or bulk attendance (`ON CONFLICT`) |
| PUT | `/attendance/:id` | Admin / Assigned Org | Update attendance record |

## Reports & Exports
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/reports/dashboard` | Admin | Totals, recent events, recent registrations, trends |
| GET | `/reports/organizer-dashboard` | Organizer | Filtered stats for assigned events only |
| GET | `/reports/event-statistics` | Admin | Queries `event_registration_summary` view |
| GET | `/reports/attendance` | Admin | Queries `event_attendance_summary` view |
| GET | `/reports/monthly-registrations` | Admin | Queries `monthly_registration_stats` view |
| GET | `/reports/popular-events` | Admin | Top 10 events by active registrations |
| GET | `/reports/category-wise` | Admin | Category aggregation |
| GET | `/reports/export/events.csv` | Admin | Download events CSV |
| GET | `/reports/export/registrations.csv` | Admin | Download registrations CSV |

## Notifications
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/notifications/my` | Auth | User notifications + unread count |
| PUT | `/notifications/:id/read` | Auth | Mark single notification read |
| PUT | `/notifications/read-all` | Auth | Mark all notifications read |
