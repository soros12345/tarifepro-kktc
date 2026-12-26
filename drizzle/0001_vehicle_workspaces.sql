CREATE TABLE vehicle_workspaces (
  dossier_id TEXT PRIMARY KEY NOT NULL REFERENCES shared_declarations(id),
  logistics_email TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '{}',
  shipment TEXT NOT NULL DEFAULT '{}',
  task_due TEXT NOT NULL DEFAULT '',
  task_done INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1
);
--> statement-breakpoint
CREATE INDEX vehicle_workspaces_logistics ON vehicle_workspaces(logistics_email);
--> statement-breakpoint
CREATE TABLE vehicle_documents (
  id TEXT PRIMARY KEY NOT NULL,
  dossier_id TEXT NOT NULL REFERENCES shared_declarations(id),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  vehicle_id TEXT NOT NULL DEFAULT '',
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  uploaded_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX vehicle_documents_dossier ON vehicle_documents(dossier_id);
