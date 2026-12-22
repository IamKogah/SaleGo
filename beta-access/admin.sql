CREATE TABLE IF NOT EXISTS company_records (
 kind TEXT NOT NULL, target TEXT NOT NULL, actor TEXT NOT NULL,
 value TEXT NOT NULL, note TEXT NOT NULL, stamp INTEGER NOT NULL,
 PRIMARY KEY(kind,target)
);
