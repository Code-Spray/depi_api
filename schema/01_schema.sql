-- =====================================================
-- depi_api : Travel Agency schema (PostgreSQL)
-- شغّله على داتابيز جديدة:  psql "$databaseUrl" -f db/01_schema.sql
-- =====================================================

BEGIN;

-- ---------- Enums ----------
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('user', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE booking_status AS ENUM ('New', 'Contacted', 'Confirmed', 'Cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------- updated_at trigger ----------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------- 01 Auth : users_data ----------
-- نفس اسم الجدول والأعمدة اللي بيستخدمها auth_controler.js
CREATE TABLE IF NOT EXISTS users_data (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username   VARCHAR(50)  NOT NULL UNIQUE,
  email      VARCHAR(255) NOT NULL UNIQUE,
  password   TEXT         NOT NULL,              -- bcrypt hash
  nickname   VARCHAR(50)  NOT NULL,
  role       user_role    NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------- 03 Hotels ----------
CREATE TABLE IF NOT EXISTS hotels (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  city        VARCHAR(100),
  country     VARCHAR(100),
  address     TEXT,
  stars       SMALLINT CHECK (stars BETWEEN 1 AND 5),
  description TEXT,
  image_url   TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 02 Trips ----------
CREATE TABLE IF NOT EXISTS trips (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title         VARCHAR(200)  NOT NULL,
  destination   VARCHAR(150)  NOT NULL,
  description   TEXT,
  price         NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  duration_days INTEGER       NOT NULL CHECK (duration_days > 0),
  image_url     TEXT,
  hotel_id      INTEGER REFERENCES hotels(id) ON DELETE SET NULL,
  is_visible    BOOLEAN       NOT NULL DEFAULT TRUE,   -- PATCH /admin/trips/:id/visibility
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_trips_hotel   ON trips(hotel_id);
CREATE INDEX IF NOT EXISTS idx_trips_visible ON trips(is_visible);

-- برنامج الرحلة يوم بيوم
CREATE TABLE IF NOT EXISTS trip_itinerary (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  trip_id     INTEGER  NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  day_number  SMALLINT NOT NULL CHECK (day_number > 0),
  title       VARCHAR(200) NOT NULL,
  description TEXT,
  UNIQUE (trip_id, day_number)
);

-- ---------- 04 Bookings ----------
CREATE TABLE IF NOT EXISTS bookings (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  trip_id        INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  user_id        INTEGER REFERENCES users_data(id) ON DELETE SET NULL,  -- POST /booking عام، فالزائر ممكن يبقى NULL
  full_name      VARCHAR(150) NOT NULL,
  email          VARCHAR(255) NOT NULL,
  phone          VARCHAR(30)  NOT NULL,
  travelers      SMALLINT     NOT NULL DEFAULT 1 CHECK (travelers > 0),
  preferred_date DATE,
  notes          TEXT,
  status         booking_status NOT NULL DEFAULT 'New',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bookings_trip   ON bookings(trip_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);

-- ---------- 05 Company Info (صف واحد بس) ----------
CREATE TABLE IF NOT EXISTS company_info (
  id              SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name            VARCHAR(150) NOT NULL,
  about_us        TEXT,
  whatsapp_number VARCHAR(30),
  email           VARCHAR(255),
  phone           VARCHAR(30),
  address         TEXT,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- 06 Reviews ----------
CREATE TABLE IF NOT EXISTS reviews (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  trip_id       INTEGER REFERENCES trips(id) ON DELETE SET NULL,
  reviewer_name VARCHAR(100) NOT NULL,
  rating        SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment       TEXT NOT NULL,
  is_visible    BOOLEAN NOT NULL DEFAULT TRUE,   -- PATCH /admin/reviews/:id/visibility
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_reviews_visible ON reviews(is_visible);

-- ---------- triggers ----------
CREATE TRIGGER trg_hotels_updated   BEFORE UPDATE ON hotels       FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_trips_updated    BEFORE UPDATE ON trips        FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_bookings_updated BEFORE UPDATE ON bookings     FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_company_updated  BEFORE UPDATE ON company_info FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
