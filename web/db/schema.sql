-- Customer reviews and enquiries for futurenest. Apply once to the Cloudflare D1 database:
--   npx wrangler d1 execute <database-name> --remote --file=db/schema.sql
-- (or paste it into the D1 console in the Cloudflare dashboard).

CREATE TABLE IF NOT EXISTS reviews (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  google_sub  TEXT    NOT NULL UNIQUE,              -- the Google account; one review per account
  name        TEXT    NOT NULL,                     -- shown as first name and last initial
  email       TEXT    NOT NULL,                     -- moderators only, never shown on the site
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body        TEXT    NOT NULL,
  status      TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reply       TEXT,                                 -- the firm's public answer, if any
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS reviews_status_created ON reviews (status, created_at DESC);

-- Enquiries from the contact form. Seen only in the admin area.
CREATE TABLE IF NOT EXISTS enquiries (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  phone       TEXT    NOT NULL,
  plan        TEXT    NOT NULL DEFAULT '',
  message     TEXT    NOT NULL DEFAULT '',
  status      TEXT    NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'called')),
  visitor     TEXT    NOT NULL,                     -- scrambled address, for the hourly limit
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS enquiries_visitor_created ON enquiries (visitor, created_at);
