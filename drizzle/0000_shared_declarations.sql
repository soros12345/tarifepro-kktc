CREATE TABLE shared_declarations (
  id TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT NOT NULL,
  reviewer_email TEXT NOT NULL,
  company TEXT NOT NULL,
  reference TEXT NOT NULL,
  snapshot TEXT NOT NULL,
  review_note TEXT NOT NULL DEFAULT '',
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX shared_declarations_owner ON shared_declarations(owner_id, updated_at);
--> statement-breakpoint
CREATE INDEX shared_declarations_reviewer ON shared_declarations(reviewer_email, updated_at);
