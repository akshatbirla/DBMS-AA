# EventSphere — User Flows

1. **Public Registration Flow**: Landing (`/`) → Register (`/register`) → inline validation → `POST /api/auth/register` (role forced to `student`) → JWT stored → auto-redirect to `/user/dashboard` + welcome notification.
2. **Role-Based Login Flow**: Login (`/login`) → `POST /api/auth/login` → JWT + user saved → redirect by role (`admin -> /admin/dashboard`, `organizer -> /organizer/dashboard`, `student -> /user/dashboard`, or back to `?redirect=`).
3. **Password Reset Flow**: `/forgot-password` → `POST /api/auth/forgot-password` → demo token displayed on screen → `/reset-password?token=...` → `POST /api/auth/reset-password` → login with new password.
4. **Admin Event Lifecycle Flow**: `/admin/events/create` → Save as Draft (`draft`, hidden from public) → Publish (`published`) → Open Registration (`registration_open`, visible on `/events`) → Close Registration → Start (`ongoing`) → Complete (`completed`).
5. **Transactional Seat Registration Flow**: `/events` → `/events/:id` → Register Now modal → `POST /api/registrations` (`BEGIN` → `SELECT ... FOR UPDATE` → 6 checks → `INSERT` → `COMMIT`) → Confirmation modal with Registration ID + seat count decrements + notification trigger fires.
6. **Duplicate / Full / Late Guards**: Duplicate returns `409`, full event disables button and returns `400`, expired deadline disables button and returns `400`.
7. **Participant Cancellation Flow**: `/user/my-events` → Cancel button → Confirmation modal → `PUT /api/registrations/:id/cancel` → status becomes `cancelled`, seat immediately freed via `get_available_seats()`.
8. **Organizer Assignment Flow**: `/admin/events/:id` → Assign Organizer dropdown → `POST /api/events/:id/organizers` → organizer sees event under `/organizer/events`.
9. **Attendance Marking Flow**: `/admin/attendance` or `/organizer/events/:id/attendance` → Mark Present/Absent or Mark All Present → `POST /api/attendance` (`ON CONFLICT (registration_id) DO UPDATE`) → updates `attendance` and syncs `registrations.registration_status`.
10. **Reports & CSV Export Flow**: `/admin/reports` → loads SQL views and Recharts charts → Export Events CSV / Export Registrations CSV downloads `.csv` files.
11. **Category Safety Flow**: `/admin/categories` → deleting a category with events returns `400` with count; deleting an empty category succeeds after confirmation modal.
12. **Light/Dark Theme Flow**: Navbar toggle switches Light/Dark mode, persists in `localStorage`, and applies across all pages.
