# EventSphere — Event Management Portal

A full-stack **Event Management Portal** built as an academic **DBMS** project using **React 18 + Vite + Tailwind CSS**, **Node.js + Express.js**, and **PostgreSQL 15+** with native SQL (`pg` driver, no ORM).

## Tech Stack
- **Frontend:** React 18, Vite 5, JavaScript, Tailwind CSS 3.4, React Router DOM 6, Lucide React, Recharts, React Hot Toast, Axios
- **Backend:** Node.js 20, Express.js 4.19, `pg` 8.12, `bcryptjs`, `jsonwebtoken`, `express-validator`, `cors`, `dotenv`, `morgan`
- **Database:** PostgreSQL 15+ (9 normalized tables, 4 views, 3 functions, 4 triggers, 10 indexes)

## Folder Structure
```text
event-management-portal/
├── client/          # React + Vite frontend
├── server/          # Express + pg REST API
├── database/        # PostgreSQL schema, views, functions, triggers, seeds, sample queries
├── docs/            # ER diagram, DB design, API docs, user flows
├── postman/         # Postman collection JSON
├── PROJECT_MASTER.md
├── CHANGELOG.md
└── README.md
```

## Prerequisites
- Node.js 20+
- PostgreSQL 15+ (local PostgreSQL or Supabase PostgreSQL)

## Local Setup Instructions

1. **Create the PostgreSQL database and run SQL files in order:**
   ```bash
   createdb eventsphere
   psql -d eventsphere -f database/schema.sql
   psql -d eventsphere -f database/views.sql
   psql -d eventsphere -f database/functions.sql
   psql -d eventsphere -f database/triggers.sql
   psql -d eventsphere -f database/seeds.sql
   ```
   *(If using Supabase or a remote `DATABASE_URL`, run `psql "$DATABASE_URL" -f ...` in the exact same order.)*

2. **Configure environment variables:**
   - Copy `server/.env.example` to `server/.env` and fill in `DATABASE_URL` and `JWT_SECRET`.
   - Copy `client/.env.example` to `client/.env` (defaults to `http://localhost:5000/api`).

3. **Install dependencies:**
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```

4. **Run both servers:**
   ```bash
   # Terminal 1 (Backend on http://localhost:5000)
   cd server && npm run dev

   # Terminal 2 (Frontend on http://localhost:5173)
   cd client && npm run dev
   ```

5. **Open the application:**
   Visit `http://localhost:5173` in your browser.

## Demo Credentials (Local Seed Data)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@eventsphere.local` | `Demo@123` |
| Organizer (Priya) | `priya@eventsphere.local` | `Demo@123` |
| Organizer (Rohan) | `rohan@eventsphere.local` | `Demo@123` |
| Student (Ananya) | `ananya@eventsphere.local` | `Demo@123` |

## DBMS Viva Preparation
See `PROJECT_MASTER.md` (Section 21) and `database/sample_queries.sql` for 20 viva-ready SQL queries, normalization proofs (1NF/2NF/3NF), ACID transaction explanations, views, functions, triggers, and indexing rationale.
