# EventSphere — Campus Event Portal with Ticketing

A full-stack **Campus Event Management & Ticketing Portal** built as an academic **DBMS** project using **React 18 + Vite 5 + Tailwind CSS**, **Node.js + Express**, and **PostgreSQL 15+** with native SQL (`pg` driver, no ORM).

> **No Login Mode:** This build has no login or passwords. Switch between **Admin**, **Organizers**, and **Participants** instantly using the **Person Switcher dropdown** in the top-right corner of the navbar. *(The `x-user-id` header is a demo person-selector, not production authentication.)*

## Tech Stack
- **Frontend:** React 18, Vite 5, JavaScript, Tailwind CSS 3.4, React Router DOM 6, Lucide React, Recharts, React Hot Toast, Axios
- **Backend:** Node.js 20, Express 4.19, `pg` 8.12, `cors`, `dotenv`, `express-validator`, `morgan`
- **Database:** PostgreSQL 15+ (21 core tables + `settings`, 7 views, 5 functions, 6 triggers, 20 indexes)

## Local Setup Instructions

1. **Create the PostgreSQL / Supabase database (`eventsphere_db`) and run SQL files in exact order:**
   ```bash
   psql "$DATABASE_URL" -f database/schema.sql
   psql "$DATABASE_URL" -f database/views.sql
   psql "$DATABASE_URL" -f database/functions.sql
   psql "$DATABASE_URL" -f database/triggers.sql
   psql "$DATABASE_URL" -f database/seeds.sql
   ```

2. **Configure environment variables:**
   - Copy `server/.env.example` to `server/.env` and set `DATABASE_URL`.
   - Copy `client/.env.example` to `client/.env` (defaults to `http://localhost:5000/api`).

3. **Install dependencies & run both servers:**
   ```bash
   cd server && npm install && npm run dev
   cd client && npm install && npm run dev
   ```

4. **Open `http://localhost:5173`** — defaults to Admin **Aarav Sharma**. Use the top-right **Switch person** dropdown to switch roles.

## Demo Persons (No Passwords — Switch from Top-Right Dropdown)
- **Admin:** Aarav Sharma (`admin@eventsphere.local`)
- **Organizers:** Priya Patel (`priya@eventsphere.local`), Rohan Mehta (`rohan@eventsphere.local`)
- **Participants:** Ananya Gupta, Vikram Singh, Sneha Joshi, Arjun Nair, Kavya Reddy, Aditya Kumar, Ishita Verma, Rahul Yadav, Pooja Sharma, Nikhil Jain

## Documentation
- [DATABASE.md](./DATABASE.md) — Complete ER diagram, 22-table dictionary, keys, constraints, 3NF/BCNF, ACID transaction, and 15 viva queries.
- [PROJECT_MASTER.md](./PROJECT_MASTER.md) — Architecture, routes, roles, and flows.
- [docs/postman_collection.json](./docs/postman_collection.json) — Postman collection for all API endpoints.
