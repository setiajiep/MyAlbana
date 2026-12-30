-- One-time Passwordless Magic Login Tokens Table
-- Migration: 0017_magic_login_tokens.sql

CREATE TABLE IF NOT EXISTS magic_login_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used INTEGER DEFAULT 0,
  used_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_magic_login_token ON magic_login_tokens(token);
CREATE INDEX IF NOT EXISTS idx_magic_login_user ON magic_login_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_magic_login_expires ON magic_login_tokens(expires_at);
