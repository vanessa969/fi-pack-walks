CREATE TABLE IF NOT EXISTS signups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  type TEXT, walk_id TEXT NOT NULL, first_name TEXT, last_name TEXT, email TEXT NOT NULL,
  phone TEXT, dog_names TEXT, dog_count TEXT, has_fi TEXT, heard TEXT,
  user_city TEXT, zip TEXT, wants_to_host INTEGER, waiver_accepted INTEGER, waiver_signature TEXT,
  waiver_version TEXT, media_consent INTEGER, sheet_synced INTEGER DEFAULT 0, sheet_result TEXT,
  UNIQUE (walk_id, email)
);
