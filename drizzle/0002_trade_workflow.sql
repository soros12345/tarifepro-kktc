CREATE TABLE IF NOT EXISTS trade_product_cards (
  owner_id TEXT NOT NULL,
  tax_no TEXT NOT NULL,
  product_key TEXT NOT NULL,
  card TEXT NOT NULL,
  history TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL,
  PRIMARY KEY(owner_id,tax_no,product_key)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS trade_workflow_settings (
  owner_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  entry_key TEXT NOT NULL,
  entry TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY(owner_id,kind,entry_key)
);
