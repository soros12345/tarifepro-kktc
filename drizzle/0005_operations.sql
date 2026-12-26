CREATE TABLE tp_members (email TEXT PRIMARY KEY, role TEXT NOT NULL, team TEXT NOT NULL, changed TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE tp_versions (owner TEXT NOT NULL, slot TEXT NOT NULL, rev TEXT NOT NULL, label TEXT NOT NULL, changed TEXT NOT NULL, actor TEXT NOT NULL, PRIMARY KEY(owner,slot,rev));
--> statement-breakpoint
CREATE TABLE tp_daily (day TEXT PRIMARY KEY, created TEXT NOT NULL, total INTEGER NOT NULL, objects INTEGER NOT NULL, path TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE tp_law (url TEXT PRIMARY KEY, title TEXT NOT NULL, discovered TEXT NOT NULL, source TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE tp_runs (job TEXT PRIMARY KEY, changed TEXT NOT NULL, result TEXT NOT NULL);
