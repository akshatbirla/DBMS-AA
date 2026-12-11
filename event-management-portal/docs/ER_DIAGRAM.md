# EventSphere — Entity-Relationship Diagram

This ER diagram matches `database/schema.sql` exactly.

```mermaid
erDiagram
    USERS {
        uuid id PK
        varchar full_name
        varchar email UK
        varchar phone
        text password_hash
        varchar organization
        varchar department
        int academic_year
        varchar role
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    CATEGORIES {
        uuid id PK
        varchar category_name UK
        text description
        varchar color
        timestamptz created_at
    }

    EVENTS {
        uuid id PK
        varchar title
        text description
        uuid category_id FK
        date event_date
        time start_time
        time end_time
        varchar venue
        int max_participants
        timestamptz registration_deadline
        numeric registration_fee
        text image_url
        varchar status
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    EVENT_ORGANIZERS {
        uuid id PK
        uuid event_id FK
        uuid organizer_id FK
        uuid assigned_by FK
        timestamptz assigned_at
    }

    REGISTRATIONS {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        timestamptz registration_date
        varchar registration_status
        varchar payment_status
    }

    ATTENDANCE {
        uuid id PK
        uuid registration_id UK,FK
        varchar attendance_status
        uuid marked_by FK
        timestamptz marked_at
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        varchar title
        text message
        boolean is_read
        timestamptz created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid user_id FK
        varchar action
        varchar entity_type
        uuid entity_id
        text description
        timestamptz created_at
    }

    PASSWORD_RESETS {
        uuid id PK
        uuid user_id FK
        text token_hash
        timestamptz expires_at
        boolean used
        timestamptz created_at
    }

    CATEGORIES ||--o{ EVENTS : "categorizes (1:N)"
    USERS ||--o{ EVENTS : "creates (1:N)"
    EVENTS ||--o{ EVENT_ORGANIZERS : "assigned_to (1:N)"
    USERS ||--o{ EVENT_ORGANIZERS : "organizes (1:N)"
    USERS ||--o{ REGISTRATIONS : "registers (1:N)"
    EVENTS ||--o{ REGISTRATIONS : "receives (1:N)"
    REGISTRATIONS ||--o| ATTENDANCE : "tracks (1:1)"
    USERS ||--o{ ATTENDANCE : "marks (1:N)"
    USERS ||--o{ NOTIFICATIONS : "receives (1:N)"
    USERS ||--o{ AUDIT_LOGS : "triggers (1:N)"
    USERS ||--o{ PASSWORD_RESETS : "requests (1:N)"
```
