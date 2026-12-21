-- The one free try of the real 3D Earth (docs/world-drive.md, "What a visit costs, and how it's
-- capped"). Applied by the deploy (npm run deploy:drive).
--
-- One row an account that has had its free try (worker/drive/earth-try.js), so signing in on another
-- browser doesn't bring another. Signed out, only the browser's own cookie says so: nothing here.
CREATE TABLE earth_tries (
	account_id INTEGER PRIMARY KEY REFERENCES accounts ( id ) ON DELETE CASCADE,
	used_at INTEGER NOT NULL
);
