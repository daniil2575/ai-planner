-- 0. Расширения (по желанию)
-- Можно обойтись и без uuid, но на будущее пригодится
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Пользователи
CREATE TABLE users (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email        TEXT UNIQUE,
    name         TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Задачи (то, что нужно сделать)
CREATE TABLE tasks (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id           UUID REFERENCES users(id) ON DELETE CASCADE,
    title             TEXT NOT NULL,
    description       TEXT,
    estimated_minutes INT  NOT NULL DEFAULT 60,
    deadline          TIMESTAMPTZ,
    priority          INT  NOT NULL DEFAULT 3, -- 1–5
    project           TEXT,
    status            TEXT NOT NULL DEFAULT 'pending', -- pending | scheduled | done | canceled
    source            TEXT NOT NULL DEFAULT 'manual',  -- manual | voice | system
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_tasks_user_status   ON tasks(user_id, status);
CREATE INDEX idx_tasks_user_deadline ON tasks(user_id, deadline);

-- 3. События в календаре
-- Это то, что мы отдаём во фронт в виде FullCalendar events
CREATE TABLE events (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id      UUID REFERENCES users(id) ON DELETE CASCADE, -- NULL = глобальное событие (например расписание хакатона)
    task_id      UUID REFERENCES tasks(id),
    title        TEXT NOT NULL,
    description  TEXT,
    start_time   TIMESTAMPTZ NOT NULL,
    end_time     TIMESTAMPTZ NOT NULL,
    type         TEXT NOT NULL DEFAULT 'task',   -- task | meeting | work | food | presentation | hackathon | ...
    room         TEXT,
    source       TEXT NOT NULL DEFAULT 'planner', -- planner | external | system
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_events_user_start ON events(user_id, start_time);
CREATE INDEX idx_events_type       ON events(type);

-- 4. Настройки пользователя
CREATE TABLE user_preferences (
    user_id                UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    workday_start          TIME NOT NULL DEFAULT '09:00',
    workday_end            TIME NOT NULL DEFAULT '18:00',
    timezone               TEXT NOT NULL DEFAULT 'Europe/Moscow',
    max_daily_focus_minutes INT NOT NULL DEFAULT 240
);