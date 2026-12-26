CREATE TABLE IF NOT EXISTS tp_case_store (
 owner TEXT NOT NULL, slot TEXT NOT NULL, rev TEXT NOT NULL, label TEXT NOT NULL,
 changed TEXT NOT NULL, PRIMARY KEY(owner,slot)
);
