-- DWG import for World Drive Build (worker/drive/dwg.js). Applied by the deploy (npm run deploy:drive).
--
-- dwg_days: conversions started each UTC day (`day`, YYYY-MM-DD) by everyone, against DWG_DAILY.
-- dwg_accounts: each account's that day, against DWG_PER_ACCOUNT_DAILY. Only today's rows are kept:
-- the first count of a new day deletes the rest.
-- dwg_cache: a converted DXF, gzipped, by its DWG's SHA-256, kept 30 days so the same file isn't
-- converted (and billed) again; only when no R2 bucket is bound as DWG_CACHE, and only those that
-- gzip small enough for a D1 row.
CREATE TABLE dwg_days (
	day TEXT PRIMARY KEY,
	count INTEGER NOT NULL
);
CREATE TABLE dwg_accounts (
	day TEXT NOT NULL,
	account TEXT NOT NULL,
	count INTEGER NOT NULL,
	PRIMARY KEY ( day, account )
);
CREATE TABLE dwg_cache (
	sha256 TEXT PRIMARY KEY,
	dxf BLOB NOT NULL,
	at INTEGER NOT NULL
);
CREATE INDEX dwg_cache_by_time ON dwg_cache ( at );
