-- Customer reviews and enquiries for futurenest. Apply once to the Cloudflare D1 database:
--   npx wrangler d1 execute <database-name> --remote --file=db/schema.sql
-- (or paste it into the D1 console in the Cloudflare dashboard).
--
-- Safe to apply again: every statement is "IF NOT EXISTS". Note that this also means a
-- table created from an older copy of this file keeps its older shape; the site works with
-- both (the length limits below are also enforced by the server before anything is saved).
--
-- Backups: D1 keeps its own history ("Time Travel": 7 days on the free plan, 30 on paid),
-- and a full copy can be taken at any time with
--   npx wrangler d1 export <database-name> --remote --output=futurenest-backup.sql
-- See docs/security-audit.md, "Backup and recovery".

CREATE TABLE IF NOT EXISTS reviews (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  google_sub  TEXT    NOT NULL UNIQUE,              -- the Google account; one review per account
  name        TEXT    NOT NULL CHECK (length(name) <= 80),   -- shown as first name and last initial
  email       TEXT    NOT NULL CHECK (length(email) <= 320), -- moderators only, never shown on the site
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body        TEXT    NOT NULL CHECK (length(body) BETWEEN 1 AND 1200),
  status      TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reply       TEXT    CHECK (reply IS NULL OR length(reply) <= 800), -- the firm's public answer, if any
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS reviews_status_created ON reviews (status, created_at DESC);

-- Enquiries from the contact form. Seen only in the admin area.
CREATE TABLE IF NOT EXISTS enquiries (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL CHECK (length(name) <= 80),
  phone       TEXT    NOT NULL CHECK (length(phone) <= 16),
  plan        TEXT    NOT NULL DEFAULT '' CHECK (length(plan) <= 60),
  message     TEXT    NOT NULL DEFAULT '' CHECK (length(message) <= 2000),
  status      TEXT    NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'called')),
  visitor     TEXT    NOT NULL,                     -- scrambled network address, for the hourly limit
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- The hourly limit for one visitor, and the daily limit for everyone (lib/enquiries.ts).
CREATE INDEX IF NOT EXISTS enquiries_visitor_created ON enquiries (visitor, created_at);
CREATE INDEX IF NOT EXISTS enquiries_created ON enquiries (created_at);
