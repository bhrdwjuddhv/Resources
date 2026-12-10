CREATE TABLE resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'misc',
  tags TEXT NOT NULL DEFAULT '', -- comma separated, lowercase
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_resources_category ON resources(category);
