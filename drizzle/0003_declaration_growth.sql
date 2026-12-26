CREATE TABLE IF NOT EXISTS declaration_growth (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  data TEXT NOT NULL,
  revision INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS declaration_growth_by_owner ON declaration_growth(owner_id,updated_at);
