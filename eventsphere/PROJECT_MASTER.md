# EventSphere — Project Master Documentation

> **Single Source of Truth for the Application**  
> **Project:** EventSphere — Campus Event Portal with Ticketing  
> **Stack:** React 18 + Vite 5 + Tailwind CSS 3.4 | Node.js 20 + Express 4.19 | PostgreSQL 15+ (`pg`, no ORM)

---

## 1. Overview & Architecture Decisions

1. **Original EventSphere Light SaaS UI:** Fixed left sidebar (`240px`) + top navbar + `max-w-[1200px]` content area, Indigo `#4F46E5` primary accent, light/dark theme toggle, Inter font.
2. **No Login / No Auth by Design:** There is no login page, no registration page, no password column, and no JWT/session. The active person is selected from the **Person Switcher dropdown** in the top-right corner of the navbar. The frontend sends `x-user-id` on every API request; the backend loads the user from PostgreSQL and enforces role permissions (`401` if missing/unknown, `403` for unauthorized role or unassigned organizer). **Note:** This is a demo person-selector for academic evaluation, not production authentication.
3. **Database-First (`pg`):** All queries use parameterized native SQL (`$1, $2`). Checkout runs in a single ACID transaction with `SELECT ... FOR UPDATE`.
4. **Payments:** No real payment gateway is integrated. Paid orders start with `pay_state = 'pending'`; admins or assigned organizers can mark orders paid offline, and admins can issue full or partial refunds.

---

## 2. Roles & Person Switcher

- **Admin (`admin`):** Full portal access — events (create/edit/duplicate/status/delete), venues, categories, users, assign organizers, orders, refunds, insights, activity log, settings.
- **Organizer (`organizer`):** Assigned events only (`event_organizers`) — view assigned events, manage attendees, manual attendees, door check-in, event stats, CSV export, broadcast alerts. Returns `403` for admin routes or unassigned events.
- **Participant (`student`):** Explore events, ticket/add-on checkout, promo codes, registration questions, waitlist, My Passes (`ES-XXXXXX`), My Orders, cancel own booking, notifications, profile. Returns `403` for admin/organizer routes.

### Seeded Persons (`database/seeds.sql`)
- **Admin:** Aarav Sharma (`admin@eventsphere.local`)
- **Organizers:** Priya Patel (`priya@eventsphere.local`), Rohan Mehta (`rohan@eventsphere.local`)
- **Participants (Students):** Ananya Gupta, Vikram Singh, Sneha Joshi, Arjun Nair, Kavya Reddy, Aditya Kumar, Ishita Verma, Rahul Yadav, Pooja Sharma, Nikhil Jain (`firstname@eventsphere.local`)

---

## 3. Complete Route Map

- **Public (any person):** `/explore`, `/events/:slug`, `/organizers/:slug`
- **Participant (`/user/*`):** `/user/dashboard`, `/user/passes`, `/user/orders`, `/user/waitlist`, `/user/notifications`, `/user/profile`
- **Organizer (`/organizer/*`):** `/organizer/dashboard`, `/organizer/events`, `/organizer/events/:id/attendees`, `/organizer/events/:id/checkin`, `/organizer/events/:id/stats`, `/organizer/notifications`, `/organizer/profile`
- **Admin (`/admin/*`):** `/admin/dashboard`, `/admin/events`, `/admin/events/new`, `/admin/events/:id/edit`, `/admin/events/:id/attendees`, `/admin/events/:id/checkin`, `/admin/users`, `/admin/categories`, `/admin/venues`, `/admin/orders`, `/admin/insights`, `/admin/activity-log`, `/admin/settings`, `/admin/notifications`, `/admin/profile`

---

## 4. Known Issues & Future Enhancements

- **Known Limitations:** Live database connectivity is excluded from automated build setup (configured via `.env`). In-app notifications use the `alerts` table rather than external email/SMS.
- **Future Enhancements:** Reserved seating maps, Stripe/Razorpay payment gateway, automated email/SMS reminders, SSO/OAuth login, ticket resale marketplace, mobile scanner app.
