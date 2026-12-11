# EventSphere Database Setup Guide

This directory contains the complete PostgreSQL 15+ database definition for EventSphere.
**Note:** Database connectivity is intentionally excluded from automated setup. Run these SQL files manually in order against your PostgreSQL or Supabase database.

## Execution Order

Run the files in the exact order listed below:

```bash
psql "$DATABASE_URL" -f database/schema.sql
psql "$DATABASE_URL" -f database/views.sql
psql "$DATABASE_URL" -f database/functions.sql
psql "$DATABASE_URL" -f database/triggers.sql
psql "$DATABASE_URL" -f database/seeds.sql
```

If using local `psql` without `DATABASE_URL`:

```bash
createdb eventsphere
psql -d eventsphere -f database/schema.sql
psql -d eventsphere -f database/views.sql
psql -d eventsphere -f database/functions.sql
psql -d eventsphere -f database/triggers.sql
psql -d eventsphere -f database/seeds.sql
```

## File Summary

| File | Purpose |
|---|---|
| `schema.sql` | Creates all 9 tables, PKs, FKs, UNIQUEs, CHECKs, and indexes |
| `views.sql` | Creates 4 reporting and roster views |
| `functions.sql` | Creates 3 PL/pgSQL & SQL functions (`get_available_seats`, `get_event_registration_stats`, `get_participants_for_event`) |
| `triggers.sql` | Creates 4 triggers (`updated_at` maintenance, `events` audit, `registrations` audit, registration notification) |
| `seeds.sql` | Inserts demo users, categories, events, organizer assignments, registrations, attendance, and notifications |
| `sample_queries.sql` | 20 viva-ready SQL queries demonstrating joins, subqueries, aggregates, views, and functions |
