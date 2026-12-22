CREATE TABLE IF NOT EXISTS memberships (
 owner TEXT NOT NULL, audience TEXT NOT NULL, plan TEXT NOT NULL,
 ref TEXT NOT NULL UNIQUE, provider TEXT UNIQUE, state TEXT NOT NULL,
 until_ms INTEGER NOT NULL DEFAULT 0, checked INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(owner,audience)
);
CREATE TABLE IF NOT EXISTS promotions (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL, membership_ref TEXT NOT NULL, merchant TEXT NOT NULL,
 discount INTEGER NOT NULL, terms TEXT NOT NULL, place TEXT NOT NULL,
 starts TEXT NOT NULL, ends TEXT NOT NULL, state TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS promotion_owner ON promotions(owner,state);
CREATE INDEX IF NOT EXISTS promotion_feed ON promotions(state,ends);
CREATE TABLE IF NOT EXISTS promo_activity (
 promo TEXT NOT NULL, viewer TEXT NOT NULL, saved INTEGER NOT NULL DEFAULT 0,
 code TEXT UNIQUE, expires INTEGER, redeemed INTEGER,
 PRIMARY KEY(promo,viewer)
);
