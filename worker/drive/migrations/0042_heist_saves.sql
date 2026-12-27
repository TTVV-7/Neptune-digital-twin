-- Highway Heist's garage, kept with the account (docs/world-drive.md, "Highway Heist"; heist-saves.js).
-- Applied by the deploy (npm run deploy:drive).
--
-- One row an account. save: jobs.js's readSave, as JSON; rev: goes up by one each time it's written; marks:
-- the last few writes' own ids, so a browser that never heard back can tell whether its one went in.
CREATE TABLE heist_saves (
	account_id INTEGER PRIMARY KEY REFERENCES accounts ( id ) ON DELETE CASCADE,
	save TEXT NOT NULL,
	rev INTEGER NOT NULL,
	marks TEXT NOT NULL DEFAULT '[]',
	updated_at INTEGER NOT NULL
);
