CREATE TABLE IF NOT EXISTS tp_case_dupe_keys (owner TEXT NOT NULL, slot TEXT NOT NULL, hash TEXT NOT NULL, kind TEXT NOT NULL, PRIMARY KEY(owner,slot,hash));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS tp_case_dupe_lookup ON tp_case_dupe_keys(owner,hash);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS tp_case_dupe_index (owner TEXT NOT NULL, slot TEXT NOT NULL, rev TEXT NOT NULL, PRIMARY KEY(owner,slot));
--> statement-breakpoint
ALTER TABLE tp_case_store ADD COLUMN dupe_keys TEXT NOT NULL DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE tp_case_store ADD COLUMN dupe_guard INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TRIGGER tp_dupe_insert_check BEFORE INSERT ON tp_case_store
WHEN NEW.slot LIKE 'case-%' AND NEW.dupe_guard=1
BEGIN
 SELECT RAISE(ABORT,'DUPLICATE_CASE') WHERE EXISTS (SELECT 1 FROM tp_case_dupe_keys WHERE owner=NEW.owner AND slot<>NEW.slot AND hash IN (SELECT json_extract(value,'$.hash') FROM json_each(NEW.dupe_keys)));
END;
--> statement-breakpoint
CREATE TRIGGER tp_dupe_update_check BEFORE UPDATE OF dupe_keys ON tp_case_store
WHEN NEW.slot LIKE 'case-%' AND NEW.dupe_guard=1
BEGIN
 SELECT RAISE(ABORT,'DUPLICATE_CASE') WHERE EXISTS (SELECT 1 FROM tp_case_dupe_keys WHERE owner=NEW.owner AND slot<>NEW.slot AND hash IN (SELECT json_extract(value,'$.hash') FROM json_each(NEW.dupe_keys)));
END;
--> statement-breakpoint
CREATE TRIGGER tp_dupe_insert_keys AFTER INSERT ON tp_case_store
WHEN NEW.slot LIKE 'case-%' AND NEW.dupe_guard=1
BEGIN
 INSERT OR IGNORE INTO tp_case_dupe_keys(owner,slot,hash,kind) SELECT NEW.owner,NEW.slot,json_extract(value,'$.hash'),json_extract(value,'$.kind') FROM json_each(NEW.dupe_keys);
 INSERT OR REPLACE INTO tp_case_dupe_index(owner,slot,rev) VALUES(NEW.owner,NEW.slot,NEW.rev);
END;
--> statement-breakpoint
CREATE TRIGGER tp_dupe_update_keys AFTER UPDATE OF dupe_keys ON tp_case_store
WHEN NEW.slot LIKE 'case-%'
BEGIN
 DELETE FROM tp_case_dupe_keys WHERE owner=NEW.owner AND slot=NEW.slot;
 INSERT OR IGNORE INTO tp_case_dupe_keys(owner,slot,hash,kind) SELECT NEW.owner,NEW.slot,json_extract(value,'$.hash'),json_extract(value,'$.kind') FROM json_each(NEW.dupe_keys);
 INSERT OR REPLACE INTO tp_case_dupe_index(owner,slot,rev) VALUES(NEW.owner,NEW.slot,NEW.rev);
END;
